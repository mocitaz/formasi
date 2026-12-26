import { and, count, desc, eq, gt, ilike, inArray, isNull, or, sql } from "drizzle-orm";
import { ensureRuntimeSchema, ensureUserStatusColumn, getDb, isDbConfigured, schema } from "@/lib/db";
import { TIER_RANK, tierDurationDays } from "@/lib/tryout/access";
import { readRuntimeStore, type ManagedUser } from "@/lib/tryout/runtime";
import { pageInfo, PAGE_SIZE, searchPattern } from "@/lib/admin/page";

const u = schema.users;
const e = schema.userEntitlements;
const tiers = ["FREE", "ECERAN", "SKD_INTENSIF", "ALL_ACCESS"] as const;

// Satu baris per pemilik meski beberapa masa aktif tumpang tindih.
function activeRights(id?: string) {
  return getDb().select({
    owner: e.userId,
    rank: sql<number>`max(case ${e.tier} when 'ALL_ACCESS' then 3 when 'SKD_INTENSIF' then 2 else 1 end)`.as("tier_rank"),
  }).from(e).where(and(gt(e.expiresAt, new Date()), id ? eq(e.userId, id) : undefined)).groupBy(e.userId).as("rights");
}

export async function userStats() {
  if (!isDbConfigured()) {
    const { users } = await readRuntimeStore();
    return {
      USER: users.filter(x => x.role === "USER").length,
      ADMIN: users.filter(x => x.role === "ADMIN").length,
      EDITOR: users.filter(x => x.role === "EDITOR").length,
      paid: users.filter(x => x.role === "USER" && x.activeTier !== "FREE").length,
      suspended: users.filter(x => x.status === "SUSPENDED").length,
    };
  }
  await ensureUserStatusColumn();
  const rights = activeRights();
  const [result] = await getDb().select({
    USER: sql<number>`count(*) filter (where ${u.role}='USER')::int`,
    ADMIN: sql<number>`count(*) filter (where ${u.role}='ADMIN')::int`,
    EDITOR: sql<number>`count(*) filter (where ${u.role}='EDITOR')::int`,
    paid: sql<number>`count(*) filter (where ${u.role}='USER' and ${rights.owner} is not null)::int`,
    suspended: sql<number>`count(*) filter (where ${u.status}='SUSPENDED')::int`,
  }).from(u).leftJoin(rights, eq(rights.owner, u.id));
  return result;
}

const SESSION_MS = 30 * 86_400_000;
export const USER_EXPORT_LIMIT = 10_000;
const latest = (...values: (string | null | undefined)[]) => values.filter((v): v is string => Boolean(v)).sort().at(-1) ?? null;

async function selectUsers(params: URLSearchParams, id?: string, limit = PAGE_SIZE) {
  const role = params.get("role") || "ALL";
  const tier = params.get("tier") || "ALL";
  const term = params.get("search")?.trim() ?? "";
  const requested = Number(params.get("page"));
  const neverTried = params.get("tryout") === "never";
  if (!isDbConfigured()) {
    const runtime = await readRuntimeStore();
    const taken = new Set(runtime.attempts.map(a => a.userEmail.toLowerCase()));
    const rows = runtime.users.filter(x =>
      (!neverTried || !taken.has(x.email.toLowerCase())) &&
      (!id || x.id === id) && (role === "ALL" || x.role === role) &&
      (tier === "ALL" || (tier === "PAID" ? x.activeTier !== "FREE" : tier === x.activeTier)) &&
      [x.name, x.email, x.targetInstansiNama].some(v => v?.toLowerCase().includes(term.toLowerCase())));
    const info = pageInfo(rows.length, requested);
    const users = rows.slice(info.offset, info.offset + limit).map(x => {
      const email = x.email.toLowerCase();
      const safe: ManagedUser = {
        ...x,
        lastActiveAt: latest(
          ...runtime.attempts.filter(a => a.userEmail.toLowerCase() === email).map(a => a.submittedAt),
          ...runtime.localSessions.filter(s => s.userId === x.id).map(s => new Date(Date.parse(s.expiresAt) - SESSION_MS).toISOString()),
        ),
        paidOrders: runtime.orders.filter(o => o.userEmail.toLowerCase() === email && o.status === "PAID").length,
        hasPassword: Boolean(x.passwordHash),
        hasGoogle: Boolean(x.googleAvatarUrl),
      };
      delete safe.passwordHash;
      return safe;
    });
    return { users, ...info };
  }
  await ensureUserStatusColumn();
  const db = getDb();
  const rights = activeRights(id);
  const rank = sql<number>`case when ${u.role} in ('ADMIN','EDITOR') then 3 else coalesce(${rights.rank},0) end`;
  const like = searchPattern(term);
  const where = and(id ? eq(u.id, id) : undefined,
    role === "ALL" ? undefined : sql`${u.role}::text = ${role}`,
    tier === "ALL" ? undefined : tier === "PAID" ? gt(rank, 0) : eq(rank, tiers.findIndex(t => t === tier)),
    neverTried ? sql`not exists (select 1 from app_attempts where app_attempts.user_email = lower(${u.email}))` : undefined,
    term ? or(ilike(u.name, like), ilike(u.email, like), ilike(u.targetInstansiNama, like)) : undefined);
  const [{ total }] = id ? [{ total: 1 }] : await db.select({ total: count() }).from(u)
    .leftJoin(rights, eq(rights.owner, u.id)).where(where);
  const info = pageInfo(total, requested);
  const rows = await db.select({
    id: u.id, name: u.name, email: u.email, avatarUrl: u.avatarUrl, role: u.role, status: u.status,
    jalurKebutuhan: u.jalurKebutuhan, jenjang: u.jenjang, prodiSlug: u.prodiSlug, prodiLabel: u.prodiLabel,
    targetInstansiSlug: u.targetInstansiSlug, targetInstansiNama: u.targetInstansiNama, rank, createdAt: u.createdAt,
    // Hanya ya/tidak; hash dan ID Google tidak pernah dikirim
    hasPassword: sql<boolean>`${u.passwordHash} is not null`, hasGoogle: sql<boolean>`${u.googleId} is not null`,
  }).from(u).leftJoin(rights, eq(rights.owner, u.id)).where(where)
    .orderBy(desc(u.createdAt), desc(u.id)).limit(limit).offset(info.offset);
  const a = schema.appAttempts;
  const attempts = rows.length ? await db.select({ email: a.userEmail, n: count(), last: sql<string>`max(${a.submittedAt})` }).from(a)
    .where(inArray(a.userEmail, rows.map(r => r.email.toLowerCase()))).groupBy(a.userEmail) : [];
  const counts = new Map(attempts.map(a => [a.email, a]));
  const o = schema.appOrders;
  const paid = rows.length ? await db.select({ email: o.userEmail, n: count() }).from(o)
    .where(and(eq(o.status, "PAID"), inArray(o.userEmail, rows.map(r => r.email.toLowerCase())))).groupBy(o.userEmail) : [];
  const orderCounts = new Map(paid.map(r => [r.email, r.n]));
  const s = schema.sessions;
  const logins = rows.length ? await db.select({ id: s.userId, last: sql<string>`max(${s.createdAt})` }).from(s)
    .where(inArray(s.userId, rows.map(r => r.id))).groupBy(s.userId) : [];
  const lastLogin = new Map(logins.map(r => [r.id, new Date(r.last).toISOString()]));
  const users: ManagedUser[] = rows.map(({ rank, ...x }) => ({
    ...x, createdAt: x.createdAt.toISOString(), status: x.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
    activeTier: tiers[rank], attemptsCount: counts.get(x.email.toLowerCase())?.n ?? 0,
    lastActiveAt: latest(lastLogin.get(x.id), counts.get(x.email.toLowerCase())?.last && new Date(counts.get(x.email.toLowerCase())!.last).toISOString()),
    paidOrders: orderCounts.get(x.email.toLowerCase()) ?? 0,
  }));
  return { users, ...info };
}

export async function userPage(params: URLSearchParams) {
  const [page, stats] = await Promise.all([selectUsers(params), userStats()]);
  return { ...page, stats };
}

const INSIGHT_DAYS = 14;
const wibDay = (d: Date) => new Date(d.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);

/** Pendaftar per hari, cara masuk, dan sebaran paket. Hanya peserta, tanpa tim. */
export async function userInsights() {
  const days = Array.from({ length: INSIGHT_DAYS }, (_, i) => wibDay(new Date(Date.now() - (INSIGHT_DAYS - 1 - i) * 86_400_000)));
  const signups = new Map<string, number>();
  const methods = { google: 0, email: 0, both: 0, none: 0 };
  const tierCounts: Record<ManagedUser["activeTier"], number> = { FREE: 0, ECERAN: 0, SKD_INTENSIF: 0, ALL_ACCESS: 0 };
  let neverTried = 0;

  if (isDbConfigured()) {
    await ensureUserStatusColumn();
    const db = getDb();
    const rights = activeRights();
    const day = sql<string>`to_char(${u.createdAt} AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD')`;
    const rank = sql<number>`coalesce(${rights.rank}, 0)::int`;
    const [perDay, [totals], perTier] = await Promise.all([
      db.select({ day, n: sql<number>`count(*)::int` }).from(u)
        .where(and(eq(u.role, "USER"), gt(u.createdAt, new Date(Date.now() - (INSIGHT_DAYS + 1) * 86_400_000)))).groupBy(sql`1`),
      db.select({
        google: sql<number>`count(*) filter (where ${u.googleId} is not null and ${u.passwordHash} is null)::int`,
        email: sql<number>`count(*) filter (where ${u.googleId} is null and ${u.passwordHash} is not null)::int`,
        both: sql<number>`count(*) filter (where ${u.googleId} is not null and ${u.passwordHash} is not null)::int`,
        none: sql<number>`count(*) filter (where ${u.googleId} is null and ${u.passwordHash} is null)::int`,
        never: sql<number>`count(*) filter (where not exists (select 1 from app_attempts where app_attempts.user_email = lower(${u.email})))::int`,
      }).from(u).where(eq(u.role, "USER")),
      db.select({ rank, n: sql<number>`count(*)::int` }).from(u).leftJoin(rights, eq(rights.owner, u.id)).where(eq(u.role, "USER")).groupBy(sql`1`),
    ]);
    for (const r of perDay) signups.set(r.day, r.n);
    Object.assign(methods, { google: totals.google, email: totals.email, both: totals.both, none: totals.none });
    neverTried = totals.never;
    for (const r of perTier) tierCounts[tiers[r.rank]] = r.n;
  } else {
    const runtime = await readRuntimeStore();
    const taken = new Set(runtime.attempts.map((a) => a.userEmail.toLowerCase()));
    for (const x of runtime.users) {
      if (x.role !== "USER") continue;
      const day = wibDay(new Date(x.createdAt));
      signups.set(day, (signups.get(day) ?? 0) + 1);
      const google = Boolean(x.googleAvatarUrl);
      methods[google && x.passwordHash ? "both" : google ? "google" : x.passwordHash ? "email" : "none"] += 1;
      tierCounts[x.activeTier] += 1;
      if (!taken.has(x.email.toLowerCase())) neverTried += 1;
    }
  }
  return { signups: days.map((date) => ({ date, n: signups.get(date) ?? 0 })), methods, tiers: tierCounts, neverTried };
}

export async function exportUsers(params: URLSearchParams) {
  const clean = new URLSearchParams(params);
  clean.delete("page");
  return (await selectUsers(clean, undefined, USER_EXPORT_LIMIT)).users;
}

export async function getManagedUser(id: string) {
  return (await selectUsers(new URLSearchParams(), id)).users[0];
}

/** Akses dari pesanan lunas hanya boleh dicabut lewat pembatalan pesanan. */
export class PaidAccessError extends Error {}

/** Atur akses manual. Akses yang dibeli, yaitu yang tertaut ke pesanan, tidak pernah dihapus dari sini. */
export async function setPgUserTier(userId: string, tier: ManagedUser["activeTier"]): Promise<void> {
  await ensureRuntimeSchema();
  const days = tier === "FREE" ? 0 : await tierDurationDays(tier);
  // Satu transaksi, supaya kegagalan di tengah jalan tidak menghapus akses yang sudah dibeli
  await getDb().transaction(async (tx) => {
    // Penguncian yang sama dengan aktivasi pesanan, supaya pembayaran yang masuk bersamaan tidak terlewat
    const [owner] = await tx.select({ email: u.email }).from(u).where(eq(u.id, userId)).for("update");
    if (!owner) return;
    const active = await tx.select({ tier: e.tier, appOrderId: e.appOrderId }).from(e)
      .where(and(eq(e.userId, userId), gt(e.expiresAt, new Date())));
    const manual = active.filter((r) => !r.appOrderId);
    if (manual.length) {
      // Pembelian lama belum menautkan aksesnya ke pesanan. Jangan menebak: minta admin memeriksa dulu.
      const o = schema.appOrders;
      const unlinked = await tx.select({ tier: o.tier }).from(o).leftJoin(e, eq(e.appOrderId, o.id))
        .where(and(eq(o.userEmail, owner.email.toLowerCase()), eq(o.status, "PAID"), isNull(e.id)));
      if (unlinked.some((x) => manual.some((m) => m.tier === x.tier))) {
        throw new PaidAccessError("Akses aktif akun ini mungkin berasal dari pesanan lama yang belum tertaut. Periksa pesanannya dulu.");
      }
    }
    const paidRank = Math.max(0, ...active.filter((r) => r.appOrderId).map((r) => TIER_RANK[r.tier]));
    if (paidRank > TIER_RANK[tier]) {
      throw new PaidAccessError("Akun ini punya akses dari pesanan lunas yang lebih tinggi. Batalkan pesanannya di menu Pesanan bila aksesnya memang harus dicabut.");
    }
    await tx.delete(e).where(and(eq(e.userId, userId), isNull(e.appOrderId)));
    if (tier === "FREE" || paidRank === TIER_RANK[tier]) return;
    await tx.insert(schema.userEntitlements).values({ userId, tier, expiresAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000) });
  });
}
