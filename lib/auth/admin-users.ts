import { and, count, desc, eq, gt, ilike, inArray, or, sql } from "drizzle-orm";
import { ensureRuntimeSchema, ensureUserStatusColumn, getDb, isDbConfigured, schema } from "@/lib/db";
import { tierDurationDays } from "@/lib/tryout/access";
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

async function selectUsers(params: URLSearchParams, id?: string) {
  const role = params.get("role") || "ALL";
  const tier = params.get("tier") || "ALL";
  const term = params.get("search")?.trim() ?? "";
  const requested = Number(params.get("page"));
  if (!isDbConfigured()) {
    const rows = (await readRuntimeStore()).users.filter(x =>
      (!id || x.id === id) && (role === "ALL" || x.role === role) &&
      (tier === "ALL" || (tier === "PAID" ? x.activeTier !== "FREE" : tier === x.activeTier)) &&
      [x.name, x.email, x.targetInstansiNama].some(v => v?.toLowerCase().includes(term.toLowerCase())));
    const info = pageInfo(rows.length, requested);
    const users = rows.slice(info.offset, info.offset + PAGE_SIZE).map(x => {
      const safe = { ...x };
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
    term ? or(ilike(u.name, like), ilike(u.email, like), ilike(u.targetInstansiNama, like)) : undefined);
  const [{ total }] = id ? [{ total: 1 }] : await db.select({ total: count() }).from(u)
    .leftJoin(rights, eq(rights.owner, u.id)).where(where);
  const info = pageInfo(total, requested);
  const rows = await db.select({
    id: u.id, name: u.name, email: u.email, avatarUrl: u.avatarUrl, role: u.role, status: u.status,
    jalurKebutuhan: u.jalurKebutuhan, jenjang: u.jenjang, prodiSlug: u.prodiSlug, prodiLabel: u.prodiLabel,
    targetInstansiSlug: u.targetInstansiSlug, targetInstansiNama: u.targetInstansiNama, rank, createdAt: u.createdAt,
  }).from(u).leftJoin(rights, eq(rights.owner, u.id)).where(where)
    .orderBy(desc(u.createdAt), desc(u.id)).limit(PAGE_SIZE).offset(info.offset);
  const a = schema.appAttempts;
  const attempts = rows.length ? await db.select({ email: a.userEmail, n: count() }).from(a)
    .where(inArray(a.userEmail, rows.map(r => r.email.toLowerCase()))).groupBy(a.userEmail) : [];
  const counts = new Map(attempts.map(a => [a.email, a.n]));
  const users: ManagedUser[] = rows.map(({ rank, ...x }) => ({
    ...x, createdAt: x.createdAt.toISOString(), status: x.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
    activeTier: tiers[rank], attemptsCount: counts.get(x.email.toLowerCase()) ?? 0,
  }));
  return { users, ...info };
}

export async function userPage(params: URLSearchParams) {
  const [page, stats] = await Promise.all([selectUsers(params), userStats()]);
  return { ...page, stats };
}

export async function getManagedUser(id: string) {
  return (await selectUsers(new URLSearchParams(), id)).users[0];
}

export async function setPgUserTier(userId: string, tier: ManagedUser["activeTier"]): Promise<void> {
  await ensureRuntimeSchema();
  const days = tier === "FREE" ? 0 : await tierDurationDays(tier);
  // Satu transaksi, supaya kegagalan di tengah jalan tidak menghapus akses yang sudah dibeli
  await getDb().transaction(async (tx) => {
    await tx.delete(schema.userEntitlements).where(eq(schema.userEntitlements.userId, userId));
    if (tier === "FREE") return;
    await tx.insert(schema.userEntitlements).values({ userId, tier, expiresAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000) });
  });
}
