import { createHash, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { and, asc, eq, gt, sql } from "drizzle-orm";
import { hashToken, SESSION_COOKIE } from "@/lib/auth/session";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { VISITOR_COOKIE } from "./browser";

export function browserKey(raw?: string) {
  if (!raw || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(raw)) return null;
  return "v2:" + createHash("sha256").update(raw).digest("hex").slice(0, 32);
}

// Hanya dipanggil saat akun peserta baru benar-benar tersimpan. Login ulang bukan pendaftaran.
export async function recordRegistration(accountId: string) {
  if (!isDbConfigured()) return;
  try {
    await ensureRuntimeSchema();
    const db = getDb();
    const visitorHash = browserKey((await cookies()).get(VISITOR_COOKIE)?.value);
    const p = schema.appPageViews;
    const [first] = visitorHash ? await db.select({ channel: p.referrer }).from(p)
      .where(eq(p.visitorHash, visitorHash)).orderBy(asc(p.createdAt)).limit(1) : [];
    const channel = first?.channel && first.channel !== "Internal" ? first.channel : null;
    await db.insert(schema.appConversionEvents).values({
      id: "registration:" + accountId, kind: "registration_completed", accountId, visitorHash, channel,
    }).onConflictDoNothing();
  } catch {
    console.warn("[analytics] Pencatatan pendaftaran tertunda atau tidak tersedia.");
  }
}

export async function recordInteraction(path: string, visitorHash: string | null, event?: unknown, attemptId?: unknown) {
  if (!isDbConfigured()) return;
  const db = getDb();
  const t = schema.appConversionEvents;
  if (event === "formasi_search" && path === "/cari" && visitorHash) {
    await ensureRuntimeSchema();
    // Satu pencarian per browser per interval agar perubahan filter tidak membanjiri tabel.
    const id = "search:" + visitorHash + ":" + Math.floor(Date.now() / 10000);
    await db.insert(t).values({ id, kind: event, visitorHash }).onConflictDoNothing();
    return;
  }
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return;
  await ensureRuntimeSchema();
  const s = schema.sessions;
  const u = schema.users;
  const [user] = await db.select({ id: u.id }).from(s).innerJoin(u, eq(s.userId, u.id))
    .where(and(eq(s.tokenHash, hashToken(token)), gt(s.expiresAt, new Date()), eq(u.role, "USER"), eq(u.status, "ACTIVE"))).limit(1);
  if (!user) return;
  const accountId = user.id;
  const day = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  const rows: (typeof t.$inferInsert)[] = [{ id: "activity:" + accountId + ":" + day, kind: "activity", accountId }];
  // Checkout juga menampilkan harga; ajakan di hasil tryout langsung menuju ke sana
  if (path === "/paket" || path.startsWith("/checkout/") || (path === "/dashboard" && event === "pricing_viewed")) rows.push({ id: randomUUID(), kind: "pricing_viewed", accountId });
  const report = path.match(/^\/dashboard\/riwayat\/([^/]+)$/)?.[1] ??
    (event === "score_report_viewed" && path.startsWith("/tryout/") ? attemptId : null);
  if (typeof report === "string" && report.length > 0 && report.length <= 100) {
    const a = schema.appAttempts;
    const session = schema.appExamSessions;
    const [owned] = await db.select({ id: a.id }).from(a).innerJoin(session, eq(a.examSessionId, session.id))
      .where(and(eq(a.id, report), eq(session.freeUserId, accountId), sql`${a.submittedAt} <= now()`)).limit(1);
    if (owned) rows.push({ id: "report:" + owned.id, kind: "score_report_viewed", accountId, attemptId: owned.id });
  }
  await db.insert(t).values(rows).onConflictDoNothing();
}
