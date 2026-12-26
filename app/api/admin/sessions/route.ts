import { NextResponse } from "next/server";
import { eq, desc, gte, lte, isNull, and } from "drizzle-orm";
import { avatarsFor } from "@/lib/admin/avatars";
import { staffRoute } from "@/lib/auth/admin-api";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { findAttemptById } from "@/lib/tryout/attempts";
import { evaluateSkdPassingGrade, type BankQuestion } from "@/lib/tryout/taxonomy";
import { attemptQuestions, ExamFlowError } from "@/lib/tryout/question-versions";
import { readBankStore } from "@/lib/tryout/bank";
import { mapAttemptRow, readRuntimeStore, type AttemptRecord, type ExamSessionRecord } from "@/lib/tryout/runtime";

export const dynamic = "force-dynamic";

export type AdminLiveSessionItem = {
  id: string;
  userEmail: string;
  userName: string;
  packageId: string;
  packageSlug: string;
  packageTitle: string;
  mode: "EXAM" | "STUDY";
  startedAt: string;
  durationSec: number;
  elapsedSec: number;
  remainingSec: number;
  totalQuestions: number;
  overdue: boolean;
};

export type AdminAttemptRow = {
  id: string;
  userEmail: string;
  userName: string;
  packageId: string;
  packageSlug: string;
  packageTitle: string;
  examType: "SKD" | "SKB" | "DRILL";
  mode: "EXAM" | "STUDY";
  scoreTwk: number;
  scoreTiu: number;
  scoreTkp: number;
  scoreTotal: number;
  passedPg: boolean;
  durationSec: number;
  totalQuestions: number;
  answeredCount: number;
  wrongCount: number;
  unansweredCount: number;
  submittedAt: string;
  instansiNama: string | null;
  tooFast: boolean;
  tabSwitches: number | null;
  ranked: boolean;
  rankExcluded: boolean;
};

export type AdminAttemptWrongItem = {
  number: number;
  questionId: string;
  category: BankQuestion["category"];
  subTopic: string;
  stem: string;
  userKey: string | null;
  userText: string | null;
  userScore: number;
  bestKey: string;
  bestText: string;
  bestScore: number;
  explanation: string;
  status: "WRONG" | "UNANSWERED" | "SUBOPTIMAL_TKP";
};

export type AdminAttemptDetail = {
  attempt: AdminAttemptRow;
  avatarUrl: string | null;
  avgSecPerQuestion: number;
  speedFlag: "FAST_SUSPECT" | "NORMAL" | "SLOW";
  /** Ambang per subtes; hanya untuk jalur Umum, jalur lain memakai ambang gabungan. */
  passing: { rule: string; min: Partial<Record<"TWK" | "TIU" | "TKP", number>> } | null;
  categoryBreakdown: {
    category: string;
    total: number;
    correct: number;
    wrong: number;
    unanswered: number;
    score: number;
  }[];
  wrongItems: AdminAttemptWrongItem[];
};

function summarizeAttempt(a: AttemptRecord, pkgTitleById: Map<string, string>): AdminAttemptRow {
  const entries = Object.entries(a.answers ?? {});
  let answeredCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  for (const [, ans] of entries) {
    const picked = ans?.selected ?? null;
    if (!picked) {
      unansweredCount += 1;
      continue;
    }
    answeredCount += 1;
    // TWK/TIU/SKB bernilai 0 atau 5, TKP 4 dan 5 dianggap baik.
    if (ans.score < 4) wrongCount += 1;
  }

  return {
    id: a.id,
    userEmail: a.userEmail,
    userName: a.userName,
    packageId: a.packageId,
    packageSlug: a.packageSlug,
    packageTitle: a.packageTitle || pkgTitleById.get(a.packageId) || a.packageSlug,
    examType: a.examType ?? "SKD",
    mode: a.mode ?? "EXAM",
    scoreTwk: a.scoreTwk,
    scoreTiu: a.scoreTiu,
    scoreTkp: a.scoreTkp,
    scoreTotal: a.scoreTotal,
    passedPg: a.passedPg,
    durationSec: a.durationSec,
    totalQuestions: entries.length || (a.examType === "SKB" ? 100 : 110),
    answeredCount,
    wrongCount,
    unansweredCount,
    submittedAt: a.submittedAt,
    instansiNama: a.instansiNama ?? null,
    // Di bawah 12 detik per soal yang dijawab
    tooFast: answeredCount >= 10 && a.durationSec / answeredCount < 12,
    tabSwitches: a.tabSwitches ?? null,
    ranked: a.isFirstAttempt,
    rankExcluded: Boolean(a.rankExcluded),
  };
}

export const GET = staffRoute("ADMIN", async ({ req }) => {
  const sp = new URL(req.url).searchParams;
  const attemptId = sp.get("attemptId");

  const bank = await readBankStore();
  const pkgById = new Map(bank.packages.map((p) => [p.id, p]));
  const pkgTitleById = new Map(bank.packages.map((p) => [p.id, p.title]));

  // Detail / Show single attempt
  if (attemptId) {
    const found = await findAttemptById(attemptId);
    if (!found) {
      return NextResponse.json({ error: "Data pengerjaan tidak ditemukan." }, { status: 404 });
    }
    const questions = await attemptQuestions(found, bank.questions).catch(error => {
      if (error instanceof ExamFlowError) return null;
      throw error;
    });
    if (!questions) return NextResponse.json({ error: "Arsip soal tidak lengkap. Skor asli tetap tersimpan." }, { status: 409 });
    const row = summarizeAttempt(found, pkgTitleById);
    const catMap = new Map<string, { total: number; correct: number; wrong: number; unanswered: number; score: number }>();
    const wrongItems: AdminAttemptWrongItem[] = [];

    questions.forEach((q, idx) => {
      const ans = found.answers[q.id];
      const picked = ans?.selected ?? null;
      const bucket = catMap.get(q.category) ?? { total: 0, correct: 0, wrong: 0, unanswered: 0, score: 0 };
      bucket.total += 1;

      const bestOpt = [...q.options].sort((a, b) => b.score - a.score)[0];
      const userOpt = picked ? q.options.find((o) => o.key === picked) : undefined;
      const userScore = ans?.score ?? 0;
      bucket.score += userScore;

      if (!picked) {
        bucket.unanswered += 1;
        wrongItems.push({
          number: idx + 1,
          questionId: q.id,
          category: q.category,
          subTopic: q.subTopic,
          stem: q.stem,
          userKey: null,
          userText: null,
          userScore: 0,
          bestKey: bestOpt?.key ?? "A",
          bestText: bestOpt?.text ?? "",
          bestScore: bestOpt?.score ?? 5,
          explanation: q.explanation,
          status: "UNANSWERED",
        });
      } else if (q.category === "TKP") {
        if (userScore >= 4) {
          bucket.correct += 1;
        } else {
          bucket.wrong += 1;
          wrongItems.push({
            number: idx + 1,
            questionId: q.id,
            category: q.category,
            subTopic: q.subTopic,
            stem: q.stem,
            userKey: picked,
            userText: userOpt?.text ?? "",
            userScore,
            bestKey: bestOpt?.key ?? "A",
            bestText: bestOpt?.text ?? "",
            bestScore: bestOpt?.score ?? 5,
            explanation: q.explanation,
            status: "SUBOPTIMAL_TKP",
          });
        }
      } else if (userScore >= (bestOpt?.score ?? 5)) {
        bucket.correct += 1;
      } else {
        bucket.wrong += 1;
        wrongItems.push({
          number: idx + 1,
          questionId: q.id,
          category: q.category,
          subTopic: q.subTopic,
          stem: q.stem,
          userKey: picked,
          userText: userOpt?.text ?? "",
          userScore,
          bestKey: bestOpt?.key ?? "A",
          bestText: bestOpt?.text ?? "",
          bestScore: bestOpt?.score ?? 5,
          explanation: q.explanation,
          status: "WRONG",
        });
      }
      catMap.set(q.category, bucket);
    });

    const avgSecPerQuestion = row.totalQuestions > 0 ? Math.round((row.durationSec / row.totalQuestions) * 10) / 10 : 0;
    const speedFlag: AdminAttemptDetail["speedFlag"] =
      avgSecPerQuestion > 0 && avgSecPerQuestion < 12 ? "FAST_SUSPECT" : avgSecPerQuestion > 60 ? "SLOW" : "NORMAL";

    const detail: AdminAttemptDetail = {
      attempt: row,
      avatarUrl: (await avatarsFor([row.userEmail]))[row.userEmail.toLowerCase()] ?? null,
      avgSecPerQuestion,
      speedFlag,
      passing: found.examType !== "SKB" && questions.length >= 100
        ? {
            rule: evaluateSkdPassingGrade(found.jalurKebutuhan, { twk: found.scoreTwk, tiu: found.scoreTiu, tkp: found.scoreTkp }).summary,
            min: found.jalurKebutuhan === "UMUM" ? { TWK: 65, TIU: 80, TKP: 166 } : {},
          }
        : null,
      categoryBreakdown: [...catMap.entries()].map(([category, v]) => ({ category, ...v })),
      wrongItems,
    };
    return NextResponse.json({ detail });
  }

  // List Live Sessions + Latest Finished Attempts
  const day = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const from = day(sp.get("from"));
  const to = day(sp.get("to"));
  // Tanggal dalam WIB, batas akhir ikut dihitung
  const since = from ? new Date(`${from}T00:00:00+07:00`) : null;
  const until = to ? new Date(`${to}T23:59:59.999+07:00`) : null;
  const inRange = (iso: string) => (!since || Date.parse(iso) >= since.getTime()) && (!until || Date.parse(iso) <= until.getTime());
  const nowMs = Date.now();
  const fourHoursAgo = new Date(nowMs - 4 * 3600_000);
  let rawLive: ExamSessionRecord[] = [];
  let rawAttempts: AttemptRecord[] = [];
  const nameByEmail = new Map<string, string>();

  if (isDbConfigured()) {
    const db = getDb();
    const sessions = schema.appExamSessions;
    const [liveRows, attRows] = await Promise.all([
      db
        .select({
          id: sessions.id, userEmail: sessions.userEmail, name: schema.users.name, packageId: sessions.packageId, mode: sessions.mode,
          questionIds: sessions.questionIds, durationSec: sessions.durationSec, startedAt: sessions.startedAt,
        })
        .from(sessions)
        .leftJoin(schema.users, eq(schema.users.email, sessions.userEmail))
        .where(and(isNull(schema.appExamSessions.submittedAt), gte(schema.appExamSessions.startedAt, fourHoursAgo)))
        .orderBy(desc(schema.appExamSessions.startedAt))
        .limit(80),
      db.select().from(schema.appAttempts)
        .where(and(since ? gte(schema.appAttempts.submittedAt, since) : undefined, until ? lte(schema.appAttempts.submittedAt, until) : undefined))
        .orderBy(desc(schema.appAttempts.submittedAt)).limit(since || until ? 1000 : 200),
    ]);
    for (const s of liveRows) if (s.name) nameByEmail.set(s.userEmail.toLowerCase(), s.name);
    rawLive = liveRows.map((s) => ({
      id: s.id,
      userEmail: s.userEmail,
      packageId: s.packageId,
      mode: s.mode as "EXAM" | "STUDY",
      questionIds: s.questionIds ?? [],
      durationSec: s.durationSec,
      startedAt: s.startedAt.toISOString(),
      submittedAt: null,
    }));
    rawAttempts = attRows.map(mapAttemptRow);
  } else {
    const runtime = await readRuntimeStore();
    for (const u of runtime.users) nameByEmail.set(u.email.toLowerCase(), u.name);
    rawLive = (runtime.examSessions ?? []).filter(
      (s) => !s.submittedAt && new Date(s.startedAt).getTime() >= fourHoursAgo.getTime(),
    );
    rawAttempts = runtime.attempts.filter((a) => inRange(a.submittedAt)).slice(0, since || until ? 1000 : 200);
  }

  const liveSessions: AdminLiveSessionItem[] = rawLive.map((s) => {
    const elapsedSec = Math.max(0, Math.floor((nowMs - new Date(s.startedAt).getTime()) / 1000));
    const remainingSec = Math.max(0, s.durationSec - elapsedSec);
    const pkg = pkgById.get(s.packageId);
    return {
      id: s.id,
      userEmail: s.userEmail,
      userName: nameByEmail.get(s.userEmail.toLowerCase()) ?? s.userEmail.split("@")[0],
      packageId: s.packageId,
      packageSlug: pkg?.slug ?? s.packageId,
      packageTitle: pkg?.title ?? s.packageId,
      mode: s.mode,
      startedAt: s.startedAt,
      durationSec: s.durationSec,
      elapsedSec,
      remainingSec,
      totalQuestions: s.questionIds.length,
      overdue: elapsedSec > s.durationSec,
    };
  });

  const attempts = rawAttempts.map((a) => summarizeAttempt(a, pkgTitleById));
  const skdAttempts = attempts.filter((a) => a.examType !== "SKB");
  const passedCount = skdAttempts.filter((a) => a.passedPg).length;
  const passRatePct = skdAttempts.length > 0 ? Math.round((passedCount / skdAttempts.length) * 100) : 0;
  const avgScore =
    skdAttempts.length > 0 ? Math.round(skdAttempts.reduce((s, a) => s + a.scoreTotal, 0) / skdAttempts.length) : 0;
  const avgDurationSec =
    attempts.length > 0 ? Math.round(attempts.reduce((s, a) => s + a.durationSec, 0) / attempts.length) : 0;

  return NextResponse.json({
    summary: {
      liveCount: liveSessions.length,
      totalAttempts: attempts.length,
      passedCount,
      passRatePct,
      avgScore,
      avgDurationSec,
    },
    packages: bank.packages.map((p) => ({ id: p.id, title: p.title, slug: p.slug })),
    liveSessions,
    avatars: await avatarsFor([...liveSessions, ...attempts].map((s) => s.userEmail)),
    attempts,
  });
});
