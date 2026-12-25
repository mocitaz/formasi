/** Tindakan staf atas satu peserta: rincian akun, buka ulang percobaan, dan moderasi peringkat. */
import crypto from "node:crypto";
import { and, desc, eq, gt, sql } from "drizzle-orm";
import { getManagedUser } from "@/lib/auth/admin-users";
import { loginEvents, type LoginEvent } from "@/lib/auth/login-events";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { listAttemptsForUser } from "@/lib/tryout/attempts";
import { readBankStore } from "@/lib/tryout/bank";
import {
  mapAttemptRow, mapOrderRow, readRuntimeStore, writeRuntimeStore,
  type ArchivedAttempt, type AttemptRecord, type ExamSessionRecord, type ManagedUser, type SandboxOrder,
} from "@/lib/tryout/runtime";

const SESSION_MS = 30 * 86_400_000;

export type ParticipantDetail = {
  user: Omit<ManagedUser, "passwordHash">;
  account: {
    hasPassword: boolean; hasGoogle: boolean; emailVerifiedAt: string | null; activeSessions: number; lastLoginAt: string | null;
    /** Cara daftar bila bisa diketahui dengan pasti. */
    signup: "google" | "email" | "admin" | null;
    logins: LoginEvent[];
  };
  attempts: {
    id: string; packageId: string; packageTitle: string; submittedAt: string; scoreTotal: number; durationSec: number;
    passedPg: boolean; mode: "EXAM" | "STUDY"; ranked: boolean; rankExcluded: boolean; tabSwitches: number | null;
    examType: "SKD" | "SKB" | "DRILL"; twk: number; tiu: number; tkp: number; full: boolean;
  }[];
  openSessions: { packageId: string; packageTitle: string; startedAt: string; expiresAt: string }[];
  orders: { orderCode: string; productTitle: string; amount: number; status: string; createdAt: string }[];
  archive: { id: string; packageTitle: string; scoreTotal: number | null; reason: string; actor: string; archivedAt: string }[];
};

async function userById(id: string): Promise<ManagedUser | null> {
  if (isDbConfigured()) return (await getManagedUser(id)) ?? null;
  return (await readRuntimeStore()).users.find((u) => u.id === id) ?? null;
}

async function accountInfo(id: string, email: string): Promise<ParticipantDetail["account"]> {
  let hasPassword = false;
  let hasGoogle = false;
  let emailVerifiedAt: string | null = null;
  let sessions: string[] = [];
  let byAdmin = false;
  const now = Date.now();
  if (isDbConfigured()) {
    const db = getDb();
    const u = schema.users;
    const s = schema.sessions;
    const l = schema.appAuditLogs;
    const [[row], sessionRows, created] = await Promise.all([
      db.select({ password: sql<boolean>`${u.passwordHash} is not null`, google: sql<boolean>`${u.googleId} is not null`, verified: u.emailVerifiedAt })
        .from(u).where(eq(u.id, id)).limit(1),
      db.select({ createdAt: s.createdAt }).from(s).where(and(eq(s.userId, id), gt(s.expiresAt, new Date()))),
      db.select({ id: l.id }).from(l).where(and(eq(l.action, "CREATE_USER"), eq(l.target, email))).limit(1),
    ]);
    hasPassword = Boolean(row?.password);
    hasGoogle = Boolean(row?.google);
    emailVerifiedAt = row?.verified?.toISOString() ?? null;
    sessions = sessionRows.map((r) => r.createdAt.toISOString());
    byAdmin = created.length > 0;
  } else {
    const runtime = await readRuntimeStore();
    const found = runtime.users.find((x) => x.id === id);
    hasPassword = Boolean(found?.passwordHash);
    hasGoogle = Boolean(found?.googleAvatarUrl);
    sessions = runtime.localSessions.filter((x) => x.userId === id && Date.parse(x.expiresAt) > now)
      .map((x) => new Date(Date.parse(x.expiresAt) - SESSION_MS).toISOString());
    byAdmin = runtime.auditLogs.some((a) => a.action === "CREATE_USER" && a.target.toLowerCase() === email);
  }
  const logins = await loginEvents(id);
  const first = logins.find((e) => e.registered);
  return {
    hasPassword, hasGoogle, emailVerifiedAt, logins, activeSessions: sessions.length,
    lastLoginAt: [...sessions, ...logins.map((e) => e.createdAt)].sort().at(-1) ?? null,
    // Akun lama tidak punya catatan daftar: tebak hanya bila cuma ada satu cara masuk
    signup: byAdmin ? "admin" : (first?.method ?? (hasGoogle && !hasPassword ? "google" : hasPassword && !hasGoogle ? "email" : null)),
  };
}

export async function participantDetail(id: string): Promise<ParticipantDetail | null> {
  const found = await userById(id);
  if (!found) return null;
  const user = { ...found };
  delete user.passwordHash;
  const email = user.email.toLowerCase();
  if (isDbConfigured()) await ensureRuntimeSchema();

  const [attempts, bank] = await Promise.all([listAttemptsForUser(email), readBankStore()]);
  const title = new Map(bank.packages.map((p) => [p.id, p.title]));
  let sessions: ExamSessionRecord[];
  let orders: SandboxOrder[];
  let archive: ArchivedAttempt[];

  if (isDbConfigured()) {
    const db = getDb();
    const s = schema.appExamSessions;
    const o = schema.appOrders;
    const a = schema.appAttemptArchive;
    const [sessionRows, orderRows, archiveRows] = await Promise.all([
      db.select({ packageId: s.packageId, startedAt: s.startedAt, durationSec: s.durationSec, submittedAt: s.submittedAt })
        .from(s).where(eq(s.userEmail, email)),
      db.select().from(o).where(eq(o.userEmail, email)).orderBy(desc(o.createdAt)).limit(50),
      db.select().from(a).where(eq(a.userEmail, email)).orderBy(desc(a.archivedAt)),
    ]);
    sessions = sessionRows.map((r) => ({
      id: "", userEmail: email, packageId: r.packageId, mode: "EXAM", questionIds: [], durationSec: r.durationSec,
      startedAt: r.startedAt.toISOString(), submittedAt: r.submittedAt?.toISOString() ?? null,
    }));
    orders = orderRows.map(mapOrderRow);
    archive = archiveRows.map((r) => ({ ...r, archivedAt: r.archivedAt.toISOString() }));
  } else {
    const runtime = await readRuntimeStore();
    sessions = (runtime.examSessions ?? []).filter((s) => s.userEmail === email);
    orders = runtime.orders.filter((o) => o.userEmail.toLowerCase() === email);
    archive = (runtime.attemptArchive ?? []).filter((a) => a.userEmail === email);
  }

  const account = await accountInfo(user.id, email);

  return {
    user,
    account,
    attempts: attempts.map((a) => ({
      id: a.id, packageId: a.packageId, packageTitle: a.packageTitle, submittedAt: a.submittedAt, scoreTotal: a.scoreTotal,
      durationSec: a.durationSec, passedPg: a.passedPg, mode: a.mode, ranked: a.isFirstAttempt,
      rankExcluded: Boolean(a.rankExcluded), tabSwitches: a.tabSwitches ?? null,
      examType: a.examType ?? "SKD", twk: a.scoreTwk, tiu: a.scoreTiu, tkp: a.scoreTkp, full: Object.keys(a.answers ?? {}).length >= 100,
    })),
    openSessions: sessions.filter((s) => !s.submittedAt).map((s) => ({
      packageId: s.packageId,
      packageTitle: title.get(s.packageId) ?? s.packageId,
      startedAt: s.startedAt,
      expiresAt: new Date(Date.parse(s.startedAt) + s.durationSec * 1000).toISOString(),
    })),
    orders: orders.map((o) => ({
      orderCode: o.orderCode, productTitle: o.productName, amount: o.amountIdr, status: o.status, createdAt: o.createdAt,
    })),
    archive: archive
      .sort((a, b) => b.archivedAt.localeCompare(a.archivedAt))
      .map((a) => ({
        id: a.id, packageTitle: a.packageTitle, scoreTotal: a.attempt?.scoreTotal ?? null,
        reason: a.reason, actor: a.actor, archivedAt: a.archivedAt,
      })),
  };
}

/**
 * Pindahkan hasil dan sesi peserta untuk satu paket ke arsip, supaya paket bisa dikerjakan lagi.
 * Tidak ada yang dibuang: keduanya disimpan utuh di arsip.
 */
export async function reopenPackage(input: { email: string; packageId: string; reason: string; actor: string }): Promise<ArchivedAttempt | null> {
  const email = input.email.toLowerCase();
  const { packageId, reason, actor } = input;
  const title = (await readBankStore()).packages.find((p) => p.id === packageId)?.title ?? packageId;
  const base = { id: `arc-${crypto.randomBytes(8).toString("hex")}`, userEmail: email, packageId, reason, actor };
  const make = (attempt: AttemptRecord | null, session: ExamSessionRecord | null): ArchivedAttempt => ({
    ...base, packageTitle: attempt?.packageTitle ?? title, attempt, session, archivedAt: new Date().toISOString(),
  });

  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    return getDb().transaction(async (tx) => {
      const a = schema.appAttempts;
      const s = schema.appExamSessions;
      const attemptRows = await tx.select().from(a).where(and(eq(a.userEmail, email), eq(a.packageId, packageId))).for("update");
      const [sessionRow] = await tx.select().from(s).where(and(eq(s.userEmail, email), eq(s.packageId, packageId))).for("update");
      if (!attemptRows.length && !sessionRow) return null;
      const session: ExamSessionRecord | null = sessionRow
        ? {
            id: sessionRow.id, userEmail: email, packageId, mode: sessionRow.mode === "STUDY" ? "STUDY" : "EXAM",
            questionIds: sessionRow.questionIds, draft: sessionRow.draft, draftRevision: sessionRow.draftRevision,
            questionSetId: sessionRow.questionSetId, durationSec: sessionRow.durationSec,
            startedAt: sessionRow.startedAt.toISOString(), submittedAt: sessionRow.submittedAt?.toISOString() ?? null,
          }
        : null;
      const attempts = attemptRows.map(mapAttemptRow);
      const entry = make(attempts[0] ?? null, session);
      const rows = [entry, ...attempts.slice(1).map((extra) => ({ ...make(extra, null), id: `arc-${crypto.randomBytes(8).toString("hex")}` }))];
      await tx.insert(schema.appAttemptArchive).values(rows.map((r) => ({ ...r, archivedAt: new Date(r.archivedAt) })));
      // Hasil menunjuk ke sesi, jadi hasil dipindah lebih dulu
      await tx.delete(a).where(and(eq(a.userEmail, email), eq(a.packageId, packageId)));
      await tx.delete(s).where(and(eq(s.userEmail, email), eq(s.packageId, packageId)));
      return entry;
    });
  }

  const runtime = await readRuntimeStore();
  const mine = (x: { userEmail: string; packageId: string }) => x.userEmail.toLowerCase() === email && x.packageId === packageId;
  const attempts = runtime.attempts.filter(mine);
  const session = runtime.examSessions?.find(mine) ?? null;
  if (!attempts.length && !session) return null;
  const entry = make(attempts[0] ?? null, session);
  runtime.attemptArchive = [
    entry,
    ...attempts.slice(1).map((extra) => ({ ...make(extra, null), id: `arc-${crypto.randomBytes(8).toString("hex")}` })),
    ...(runtime.attemptArchive ?? []),
  ];
  runtime.attempts = runtime.attempts.filter((x) => !mine(x));
  runtime.examSessions = runtime.examSessions?.filter((x) => !mine(x));
  const user = runtime.users.find((u) => u.email.toLowerCase() === email);
  if (user) user.attemptsCount = Math.max(0, (user.attemptsCount ?? 0) - attempts.length);
  await writeRuntimeStore(runtime);
  return entry;
}

/**
 * Keluarkan satu hasil dari peringkat, atau kembalikan. Hanya hasil yang memang ikut peringkat yang bisa
 * dikeluarkan, jadi mengembalikannya aman.
 */
export async function setRankExcluded(attemptId: string, excluded: boolean): Promise<AttemptRecord | null> {
  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    const t = schema.appAttempts;
    const rows = await getDb().update(t)
      .set({ rankExcluded: excluded, isFirstAttempt: !excluded })
      .where(and(eq(t.id, attemptId), excluded ? eq(t.isFirstAttempt, true) : eq(t.rankExcluded, true)))
      .returning();
    return rows[0] ? mapAttemptRow(rows[0]) : null;
  }
  const runtime = await readRuntimeStore();
  const found = runtime.attempts.find((a) => a.id === attemptId);
  if (!found || !(excluded ? found.isFirstAttempt : found.rankExcluded)) return null;
  found.rankExcluded = excluded;
  found.isFirstAttempt = !excluded;
  await writeRuntimeStore(runtime);
  return found;
}
