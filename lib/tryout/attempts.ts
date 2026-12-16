import crypto from "node:crypto";
import { and, asc, count, desc, eq, gte, isNull } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { readBankStore } from "./bank";
import {
  mapAttemptRow,
  readRuntimeStore,
  writeRuntimeStore,
  type AttemptRecord,
  type ExamSessionRecord,
} from "./runtime";
import { selectQuestionsForSession } from "./selector";
import { sendTryoutResultEmail } from "@/lib/email/brevo";
import {
  compareBknRank,
  evaluateSkdPassingGrade,
  extendedDurationMinutes,
  type BankQuestion,
  type JalurKebutuhan,
  type TryoutPackage,
} from "./taxonomy";

/** Toleransi jaringan setelah waktu habis. Lewat dari ini skor tetap disimpan, tetapi tidak masuk peringkat. */
export const SUBMIT_GRACE_SEC = 120;

export class ExamFlowError extends Error {
  constructor(
    message: string,
    readonly status: 404 | 409,
  ) {
    super(message);
  }
}

const ALREADY_DONE = "Anda sudah menyelesaikan tryout ini. Setiap paket tryout hanya dapat dikerjakan 1 kali.";

const norm = (email: string) => email.trim().toLowerCase();

/* ------------------------------ Baca attempt ------------------------------ */

export async function listAttemptsForUser(email: string): Promise<AttemptRecord[]> {
  const key = norm(email);
  if (!isDbConfigured()) {
    return (await readRuntimeStore()).attempts.filter((a) => norm(a.userEmail) === key);
  }
  const rows = await getDb()
    .select()
    .from(schema.appAttempts)
    .where(eq(schema.appAttempts.userEmail, key))
    .orderBy(desc(schema.appAttempts.submittedAt));
  return rows.map(mapAttemptRow);
}

export async function findAttemptById(id: string): Promise<AttemptRecord | null> {
  if (!isDbConfigured()) return (await readRuntimeStore()).attempts.find((a) => a.id === id) ?? null;
  const rows = await getDb().select().from(schema.appAttempts).where(eq(schema.appAttempts.id, id)).limit(1);
  return rows[0] ? mapAttemptRow(rows[0]) : null;
}

export async function findUserAttemptForPackage(email: string, packageId: string): Promise<AttemptRecord | null> {
  const key = norm(email);
  if (!isDbConfigured()) {
    const { attempts } = await readRuntimeStore();
    return attempts.find((a) => a.packageId === packageId && norm(a.userEmail) === key) ?? null;
  }
  const rows = await getDb()
    .select()
    .from(schema.appAttempts)
    .where(and(eq(schema.appAttempts.userEmail, key), eq(schema.appAttempts.packageId, packageId)))
    .orderBy(desc(schema.appAttempts.submittedAt))
    .limit(1);
  return rows[0] ? mapAttemptRow(rows[0]) : null;
}

export async function countAttemptsByEmail(): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (!isDbConfigured()) {
    for (const a of (await readRuntimeStore()).attempts) out.set(norm(a.userEmail), (out.get(norm(a.userEmail)) ?? 0) + 1);
    return out;
  }
  const rows = await getDb()
    .select({ email: schema.appAttempts.userEmail, n: count() })
    .from(schema.appAttempts)
    .groupBy(schema.appAttempts.userEmail);
  for (const r of rows) out.set(norm(r.email), r.n);
  return out;
}

/** Peringkat satu paket, tanpa memuat jawaban peserta. */
export async function getPackageLeaderboard(packageId: string, limit = 2000) {
  const t = schema.appAttempts;
  const rows = isDbConfigured()
    ? await getDb()
        .select({
          id: t.id,
          userName: t.userName,
          instansiSlug: t.instansiSlug,
          instansiNama: t.instansiNama,
          jalurKebutuhan: t.jalurKebutuhan,
          scoreTwk: t.scoreTwk,
          scoreTiu: t.scoreTiu,
          scoreTkp: t.scoreTkp,
          scoreTotal: t.scoreTotal,
          passedPg: t.passedPg,
          durationSec: t.durationSec,
        })
        .from(t)
        .where(and(eq(t.packageId, packageId), eq(t.isFirstAttempt, true)))
        .orderBy(
          desc(t.passedPg),
          desc(t.scoreTotal),
          desc(t.scoreTkp),
          desc(t.scoreTiu),
          desc(t.scoreTwk),
          asc(t.durationSec),
        )
        .limit(limit)
    : (await readRuntimeStore()).attempts
        .filter((a) => a.packageId === packageId && a.isFirstAttempt)
        .sort(compareBknRank)
        .slice(0, limit)
        .map((a) => ({
          id: a.id,
          userName: a.userName,
          instansiSlug: a.instansiSlug,
          instansiNama: a.instansiNama,
          jalurKebutuhan: a.jalurKebutuhan,
          scoreTwk: a.scoreTwk,
          scoreTiu: a.scoreTiu,
          scoreTkp: a.scoreTkp,
          scoreTotal: a.scoreTotal,
          passedPg: a.passedPg,
          durationSec: a.durationSec,
        }));
  return rows.map((r, i) => ({ rank: i + 1, ...r }));
}

/* ------------------------------ Sesi ujian ------------------------------ */

function mapSession(s: typeof schema.appExamSessions.$inferSelect): ExamSessionRecord {
  return {
    id: s.id,
    userEmail: s.userEmail,
    packageId: s.packageId,
    mode: s.mode === "STUDY" ? "STUDY" : "EXAM",
    questionIds: s.questionIds,
    durationSec: s.durationSec,
    startedAt: s.startedAt.toISOString(),
    submittedAt: s.submittedAt ? s.submittedAt.toISOString() : null,
  };
}

export async function findExamSession(email: string, packageId: string): Promise<ExamSessionRecord | null> {
  const key = norm(email);
  if (!isDbConfigured()) {
    const { examSessions = [] } = await readRuntimeStore();
    return examSessions.find((s) => s.packageId === packageId && s.userEmail === key) ?? null;
  }
  await ensureRuntimeSchema();
  const t = schema.appExamSessions;
  const rows = await getDb()
    .select()
    .from(t)
    .where(and(eq(t.userEmail, key), eq(t.packageId, packageId)))
    .limit(1);
  return rows[0] ? mapSession(rows[0]) : null;
}

/** ID paket yang sudah dimulai user sejak tanggal tertentu (sesi baru maupun attempt lama). */
export async function listStartedPackages(email: string, since: Date): Promise<string[]> {
  const key = norm(email);
  if (!isDbConfigured()) {
    const { attempts, examSessions = [] } = await readRuntimeStore();
    return [
      ...new Set([
        ...examSessions.filter((s) => s.userEmail === key && new Date(s.startedAt) >= since).map((s) => s.packageId),
        ...attempts.filter((a) => norm(a.userEmail) === key && new Date(a.submittedAt) >= since).map((a) => a.packageId),
      ]),
    ];
  }
  await ensureRuntimeSchema();
  const db = getDb();
  const s = schema.appExamSessions;
  const a = schema.appAttempts;
  const [sessions, attempts] = await Promise.all([
    db.select({ id: s.packageId }).from(s).where(and(eq(s.userEmail, key), gte(s.startedAt, since))),
    db.select({ id: a.packageId }).from(a).where(and(eq(a.userEmail, key), gte(a.submittedAt, since))),
  ]);
  return [...new Set([...sessions, ...attempts].map((r) => r.id))];
}

/**
 * Mulai ujian, atau kembalikan sesi yang masih berjalan. Mode, soal, dan jam mulai terkunci sejak pertama
 * kali dibuat, jadi memuat ulang halaman tidak mengulang waktu dan mode Belajar tidak bisa diganti ke Ujian.
 */
export async function startExamSession(input: {
  userEmail: string;
  pkg: TryoutPackage;
  mode: "EXAM" | "STUDY";
  extendedTime: boolean;
}): Promise<ExamSessionRecord> {
  const { pkg } = input;
  const email = norm(input.userEmail);
  if (await findUserAttemptForPackage(email, pkg.id)) throw new ExamFlowError(ALREADY_DONE, 409);

  const existing = await findExamSession(email, pkg.id);
  if (existing) {
    if (existing.submittedAt) throw new ExamFlowError(ALREADY_DONE, 409);
    return existing;
  }

  const bank = await readBankStore();
  const { questions } = selectQuestionsForSession({
    pkg,
    allQuestions: bank.questions,
    priorAttemptsOnPkg: 0,
    seenQuestionCounts: new Map(),
  });
  if (questions.length === 0) throw new ExamFlowError("Paket ini belum memiliki soal.", 404);

  const minutes =
    input.extendedTime && pkg.examType === "SKD" ? extendedDurationMinutes(pkg.durationMinutes) : pkg.durationMinutes;
  const session: ExamSessionRecord = {
    id: `ses-${crypto.randomBytes(12).toString("hex")}`,
    userEmail: email,
    packageId: pkg.id,
    mode: input.mode,
    questionIds: questions.map((q) => q.id),
    durationSec: minutes * 60,
    startedAt: new Date().toISOString(),
    submittedAt: null,
  };

  if (isDbConfigured()) {
    const rows = await getDb()
      .insert(schema.appExamSessions)
      .values({ ...session, startedAt: new Date(session.startedAt), submittedAt: null })
      .onConflictDoNothing()
      .returning({ id: schema.appExamSessions.id });
    // Dua tab menekan Mulai bersamaan: pakai sesi yang lebih dulu tersimpan
    return rows.length ? session : ((await findExamSession(email, pkg.id)) ?? session);
  }

  const runtime = await readRuntimeStore();
  runtime.examSessions = [...(runtime.examSessions ?? []), session];
  await writeRuntimeStore(runtime);
  return session;
}

type SubmittedAnswers = Record<string, { selected: string | null; timeSpentSec: number }>;

/** Penilaian murni: tiap soal dihitung tepat satu kali walau ID-nya muncul berulang. */
export function gradeAnswers(questions: BankQuestion[], answers: SubmittedAnswers) {
  const scores = { TWK: 0, TIU: 0, TKP: 0, SKB: 0 };
  const graded: AttemptRecord["answers"] = {};
  for (const q of questions) {
    if (graded[q.id]) continue;
    const ans = answers[q.id];
    const selected = ans?.selected ?? null;
    const score = q.options.find((o) => o.key === selected)?.score ?? 0;
    scores[q.category] += score;
    graded[q.id] = { selected, score, timeSpentSec: Math.max(0, Math.round(ans?.timeSpentSec ?? 0)) };
  }
  return { scores, graded };
}

/** Nilai jawaban memakai daftar soal, mode, dan waktu dari sesi server, lalu simpan hasilnya. */
export async function submitExamSession(input: {
  pkg: TryoutPackage;
  userName: string;
  userEmail: string;
  instansiSlug: string | null;
  instansiNama: string | null;
  jalurKebutuhan: JalurKebutuhan;
  answers: SubmittedAnswers;
}) {
  const { pkg } = input;
  const email = norm(input.userEmail);
  const session = await findExamSession(email, pkg.id);
  if (!session) {
    throw new ExamFlowError("Sesi ujian tidak ditemukan. Muat ulang halaman lalu tekan Mulai Ujian.", 409);
  }
  if (session.submittedAt) throw new ExamFlowError(ALREADY_DONE, 409);

  const bank = await readBankStore();
  const qById = new Map(bank.questions.map((q) => [q.id, q]));
  const questions = session.questionIds.map((id) => qById.get(id)).filter((q): q is BankQuestion => Boolean(q));
  const { scores, graded } = gradeAnswers(questions, input.answers);

  const now = new Date();
  const elapsedSec = Math.max(1, Math.round((now.getTime() - new Date(session.startedAt).getTime()) / 1000));
  const onTime = elapsedSec <= session.durationSec + SUBMIT_GRACE_SEC;

  const scoreTotal = scores.TWK + scores.TIU + scores.TKP + scores.SKB;
  const isFullSkd = pkg.examType !== "SKB" && questions.length >= 100;
  const pgEval = evaluateSkdPassingGrade(input.jalurKebutuhan, { twk: scores.TWK, tiu: scores.TIU, tkp: scores.TKP });
  const maxPossible = questions.length * 5;

  const record: AttemptRecord = {
    id: `att-${crypto.randomBytes(8).toString("hex")}`,
    packageId: pkg.id,
    packageSlug: pkg.slug,
    packageTitle: pkg.title,
    examType: pkg.examType,
    userName: input.userName.trim() || "Peserta",
    userEmail: email,
    instansiSlug: input.instansiSlug,
    instansiNama: input.instansiNama,
    jalurKebutuhan: input.jalurKebutuhan,
    mode: session.mode,
    // Hanya attempt berflag ini yang masuk peringkat
    isFirstAttempt: session.mode === "EXAM" && onTime,
    scoreTwk: scores.TWK,
    scoreTiu: scores.TIU,
    scoreTkp: scores.TKP,
    scoreSkb: scores.SKB,
    scoreTotal,
    passedPg: isFullSkd ? pgEval.passed : maxPossible > 0 && scoreTotal >= Math.round(maxPossible * 0.6),
    durationSec: Math.min(elapsedSec, session.durationSec),
    answers: graded,
    submittedAt: now.toISOString(),
  };

  if (isDbConfigured()) {
    const t = schema.appExamSessions;
    await getDb().transaction(async (tx) => {
      const claimed = await tx
        .update(t)
        .set({ submittedAt: now })
        .where(and(eq(t.id, session.id), isNull(t.submittedAt)))
        .returning({ id: t.id });
      if (claimed.length === 0) throw new ExamFlowError(ALREADY_DONE, 409);
      await tx
        .insert(schema.appAttempts)
        .values({ ...record, examType: pkg.examType, scoreSkb: scores.SKB, submittedAt: now });
    });
  } else {
    const runtime = await readRuntimeStore();
    const open = runtime.examSessions?.find((s) => s.id === session.id);
    if (!open || open.submittedAt) throw new ExamFlowError(ALREADY_DONE, 409);
    open.submittedAt = record.submittedAt;
    runtime.attempts.unshift(record);
    const user = runtime.users.find((u) => norm(u.email) === email);
    if (user) user.attemptsCount = (user.attemptsCount ?? 0) + 1;
    await writeRuntimeStore(runtime);
  }

  void sendTryoutResultEmail({
    toEmail: record.userEmail,
    toName: record.userName,
    attemptId: record.id,
    packageTitle: pkg.title,
    examType: pkg.examType,
    scoreTotal: record.scoreTotal,
    scoreTwk: record.scoreTwk,
    scoreTiu: record.scoreTiu,
    scoreTkp: record.scoreTkp,
    scoreSkb: scores.SKB,
    passedPg: record.passedPg,
    durationSec: record.durationSec,
  });

  return {
    attempt: record,
    questions,
    leaderboard: await getPackageLeaderboard(pkg.id),
    pgSummary: pgEval.summary,
    isFullSkd,
    onTime,
  };
}
