import { logActivity } from "@/lib/activity";
import { getPackageLeaderboard } from "./leaderboard";
import crypto from "node:crypto";
import { and, count, desc, eq, gte, isNull, sql } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema, type DbOrTx } from "@/lib/db";
import { ExamFlowError, pinLegacySession, prepareQuestions, saveQuestionsLocal, saveQuestionsPg, sessionQuestions } from "./question-versions";
import { draftState, DraftConflict, localExamWrite } from "./draft-store";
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
  evaluateSkdPassingGrade,
  extendedDurationMinutes,
  type BankQuestion,
  type JalurKebutuhan,
  type TryoutPackage,
} from "./taxonomy";

/** Toleransi jaringan setelah waktu habis. Lewat dari ini skor tetap disimpan, tetapi tidak masuk peringkat. */
export const SUBMIT_GRACE_SEC = 120;

export { ExamFlowError } from "./question-versions";

const ALREADY_DONE = "Kamu sudah menyelesaikan tryout ini. Setiap paket tryout hanya dapat dikerjakan 1 kali.";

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


async function wasReopened(email: string, packageId: string): Promise<boolean> {
  if (!isDbConfigured()) {
    return Boolean((await readRuntimeStore()).attemptArchive?.some((a) => a.userEmail === email && a.packageId === packageId));
  }
  const t = schema.appAttemptArchive;
  const rows = await getDb().select({ id: t.id }).from(t).where(and(eq(t.userEmail, email), eq(t.packageId, packageId))).limit(1);
  return rows.length > 0;
}

/* ------------------------------ Sesi ujian ------------------------------ */

function mapSession(s: typeof schema.appExamSessions.$inferSelect): ExamSessionRecord {
  return {
    id: s.id,
    userEmail: s.userEmail,
    packageId: s.packageId,
    mode: s.mode === "STUDY" ? "STUDY" : "EXAM",
    questionIds: s.questionIds,
    draft: s.draft,
    draftRevision: s.draftRevision,
    questionSetId: s.questionSetId,
    durationSec: s.durationSec,
    startedAt: s.startedAt.toISOString(),
    submittedAt: s.submittedAt ? s.submittedAt.toISOString() : null,
  };
}

/** Dashboard only needs timing and package IDs, never draft contents. */
export async function unfinishedPackages(email: string) {
  const key = norm(email);
  if (!isDbConfigured()) {
    const { examSessions = [] } = await readRuntimeStore();
    return examSessions.filter(s => s.userEmail === key && !s.submittedAt)
      .map(s => ({ packageId: s.packageId, expiresAt: Date.parse(s.startedAt) + s.durationSec * 1000 }));
  }
  await ensureRuntimeSchema();
  const t = schema.appExamSessions;
  const rows = await getDb().select({ packageId: t.packageId, startedAt: t.startedAt, duration: t.durationSec })
    .from(t).where(and(eq(t.userEmail, key), isNull(t.submittedAt)));
  return rows.map(s => ({ packageId: s.packageId, expiresAt: s.startedAt.getTime() + s.duration * 1000 }));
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
export async function listStartedPackages(email: string, since: Date, tx?: DbOrTx): Promise<string[]> {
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
  if (!tx) await ensureRuntimeSchema();
  const db = tx ?? getDb();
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
type StartInput = {
  userId?: string;
  userEmail: string;
  pkg: TryoutPackage;
  mode: "EXAM" | "STUDY";
  extendedTime: boolean;
  /** Hitung ulang kuota tepat sebelum sesi baru disimpan. Dipanggil di bawah kunci per peserta. */
  checkQuota?: (opts: { db?: DbOrTx; packages: TryoutPackage[] }) => Promise<boolean>;
};

const logExam = (kind: "exam_start" | "exam_submit", who: { userId?: string; userEmail: string; userName?: string }, detail: string) =>
  logActivity({ kind, userId: who.userId, email: who.userEmail, name: who.userName, detail });

export const QUOTA_DENIED = "Paket ini belum termasuk dalam langgananmu.";

export async function startExamSession(input: StartInput): Promise<ExamSessionRecord> {
  return isDbConfigured() ? startSession(input) : localExamWrite(() => startSession(input));
}

async function startSession(input: StartInput): Promise<ExamSessionRecord> {
  const { pkg } = input;
  const email = norm(input.userEmail);
  if (await findUserAttemptForPackage(email, pkg.id)) throw new ExamFlowError(ALREADY_DONE, 409);

  const existing = await findExamSession(email, pkg.id);
  if (existing) {
    if (existing.submittedAt) throw new ExamFlowError(ALREADY_DONE, 409);
    return existing.questionSetId ? existing : pinLegacySession(existing, (await readBankStore()).questions);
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
  const prepared = prepareQuestions(questions);
  const session: ExamSessionRecord = {
    questionSetId: prepared.set.id,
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
    const created = await getDb().transaction(async tx => {
      if (input.checkQuota) {
        // Permintaan paralel untuk paket berbeda harus bergiliran agar melihat sesi yang baru dibuat.
        // Di dalam kunci hanya memakai `tx`, supaya tidak menunggu koneksi lain dari pool.
        await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('exam-quota'), hashtext(${email}))`);
        if (!(await input.checkQuota({ db: tx, packages: bank.packages }))) throw new ExamFlowError(QUOTA_DENIED, 403);
      }
      await saveQuestionsPg(tx, prepared);
      return tx.insert(schema.appExamSessions)
        .values({ ...session, startedAt: new Date(session.startedAt), submittedAt: null,
          freeUserId: pkg.isFree ? input.userId : null })
        .onConflictDoNothing()
        .returning({ id: schema.appExamSessions.id });
    });
    if (created.length) {
      await logExam("exam_start", input, pkg.title);
      return session;
    }
    // Dua tab bersamaan harus menerima urutan dan versi milik sesi yang menang.
    const winner = await findExamSession(email, pkg.id);
    if (!winner || winner.submittedAt) throw new ExamFlowError(ALREADY_DONE, 409);
    return pinLegacySession(winner, bank.questions);
  }

  // Mode berkas sudah bergiliran lewat localExamWrite
  if (input.checkQuota && !(await input.checkQuota({ packages: bank.packages }))) throw new ExamFlowError(QUOTA_DENIED, 403);
  const runtime = await readRuntimeStore();
  saveQuestionsLocal(runtime, prepared);
  runtime.examSessions = [...(runtime.examSessions ?? []), session];
  await writeRuntimeStore(runtime);
  await logExam("exam_start", input, pkg.title);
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
type SubmitInput = {
  sessionId?: string;
  revision?: number;
  pkg: TryoutPackage;
  userName: string;
  userEmail: string;
  instansiSlug: string | null;
  instansiNama: string | null;
  jalurKebutuhan: JalurKebutuhan;
  answers: SubmittedAnswers;
  tabSwitches?: number;
};

export async function submitExamSession(input: SubmitInput) {
  return isDbConfigured() ? submit(input) : localExamWrite(() => submit(input));
}

async function submit(input: SubmitInput) {
  const { pkg } = input;
  const email = norm(input.userEmail);
  let session = await findExamSession(email, pkg.id);
  if (!session) {
    throw new ExamFlowError("Sesi ujian tidak ditemukan. Muat ulang halaman lalu tekan Mulai Ujian.", 409);
  }
  if (input.sessionId && input.sessionId !== session.id) throw new ExamFlowError("Sesi sudah berubah.", 409);
  const replay = async (current: ExamSessionRecord) => {
    const saved = await findUserAttemptForPackage(email, pkg.id);
    if (!saved || saved.examSessionId !== current.id) throw new ExamFlowError(ALREADY_DONE, 409);
    const questions = await sessionQuestions(current);
    const pg = evaluateSkdPassingGrade(saved.jalurKebutuhan, { twk: saved.scoreTwk, tiu: saved.scoreTiu, tkp: saved.scoreTkp });
    const elapsed = Math.round((Date.parse(saved.submittedAt) - Date.parse(current.startedAt)) / 1000);
    return {
      replayed: true, attempt: saved, questions, ...await getPackageLeaderboard(saved),
      pgSummary: pg.summary, isFullSkd: saved.examType !== "SKB" && questions.length >= 100,
      onTime: elapsed <= current.durationSec + SUBMIT_GRACE_SEC,
    };
  };
  if (session.submittedAt) return replay(session);
  const revision = session.draftRevision ?? 0;
  if ((input.revision ?? 0) !== revision) throw new DraftConflict(draftState(session));

  if (!session.questionSetId) session = await pinLegacySession(session, (await readBankStore()).questions);
  const questions = await sessionQuestions(session);
  // Pertahankan pilihan checkpoint yang tidak ikut terkirim pada permintaan akhir.
  const answers: SubmittedAnswers = { ...session.draft?.answers };
  for (const [id, answer] of Object.entries(input.answers)) {
    if (answer.selected || !answers[id]?.selected) answers[id] = answer;
  }
  const { scores, graded } = gradeAnswers(questions, answers);

  const now = new Date();
  const elapsedSec = Math.max(1, Math.round((now.getTime() - new Date(session.startedAt).getTime()) / 1000));
  const onTime = elapsedSec <= session.durationSec + SUBMIT_GRACE_SEC;

  const scoreTotal = scores.TWK + scores.TIU + scores.TKP + scores.SKB;
  const isFullSkd = pkg.examType !== "SKB" && questions.length >= 100;
  const pgEval = evaluateSkdPassingGrade(input.jalurKebutuhan, { twk: scores.TWK, tiu: scores.TIU, tkp: scores.TKP });
  const maxPossible = questions.length * 5;

  // Percobaan yang pernah dibuka ulang tidak masuk peringkat: soalnya sudah pernah dilihat
  const reopened = await wasReopened(email, pkg.id);

  const record: AttemptRecord = {
    examSessionId: session.id,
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
    isFirstAttempt: session.mode === "EXAM" && onTime && !reopened,
    tabSwitches: session.mode === "EXAM" ? (input.tabSwitches ?? null) : null,
    rankExcluded: false,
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
    const inserted = await getDb().transaction(async (tx) => {
      const claimed = await tx
        .update(t)
        .set({ submittedAt: now, draft: null })
        .where(and(eq(t.id, session.id), isNull(t.submittedAt), eq(t.draftRevision, revision)))
        .returning({ id: t.id });
      if (claimed.length === 0) return false;
      await tx
        .insert(schema.appAttempts)
        .values({ ...record, examType: pkg.examType, scoreSkb: scores.SKB, submittedAt: now });
      return true;
    });
    if (!inserted) {
      const current = await findExamSession(email, pkg.id);
      if (!current || current.id !== session.id) throw new ExamFlowError("Sesi sudah berubah.", 409);
      if (current.submittedAt) return replay(current);
      throw new DraftConflict(draftState(current));
    }
  } else {
    const runtime = await readRuntimeStore();
    const open = runtime.examSessions?.find((s) => s.id === session.id);
    if (!open || open.submittedAt) throw new ExamFlowError(ALREADY_DONE, 409);
    open.submittedAt = record.submittedAt;
    open.draft = null;
    runtime.attempts.unshift(record);
    const user = runtime.users.find((u) => norm(u.email) === email);
    if (user) user.attemptsCount = (user.attemptsCount ?? 0) + 1;
    await writeRuntimeStore(runtime);
  }

  await logExam("exam_submit", input, `${pkg.title} · skor ${record.scoreTotal}`);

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
    replayed: false,
    attempt: record,
    questions,
    ...await getPackageLeaderboard(record),
    pgSummary: pgEval.summary,
    isFullSkd,
    onTime,
  };
}
