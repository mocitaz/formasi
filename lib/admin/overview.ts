import { count, desc, eq, sql } from "drizzle-orm";
import { CATEGORIES } from "@/components/admin/labels";
import { getOverviewTraffic } from "@/lib/analytics/store";
import { userStats } from "@/lib/auth/admin-users";
import { getMeta } from "@/lib/data";
import { parseActivityFilter, queryActivity } from "@/lib/activity";
import { systemHealth } from "./health";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { readBankStore } from "@/lib/tryout/bank";
import { proposalIndex } from "@/lib/tryout/revisions";
import { getOrderTotals } from "@/lib/tryout/orders";
import { readRuntimeStore } from "@/lib/tryout/runtime";
import { cachedFlagCount } from "./analysis";
import { avatarsFor } from "./avatars";
import { describePackage } from "./package-info";
import { activeQuestions, duplicateCount } from "./similar";

/** Emailnya hanya dipakai mencari foto, tidak ikut dikirim ke browser. */
async function withAvatars<A extends { userEmail: string }, O extends { userEmail: string }>(attempts: A[], orders: O[]) {
  const photos = await avatarsFor([...attempts, ...orders].map((r) => r.userEmail));
  const swap = <R extends { userEmail: string }>({ userEmail, ...row }: R) => ({ ...row, avatarUrl: photos[userEmail.toLowerCase()] ?? null });
  return { attempts: attempts.map(swap), orders: orders.map(swap) };
}

async function activity() {
  if (!isDbConfigured()) {
    const runtime = await readRuntimeStore();
    return withAvatars(
      runtime.attempts.slice(0, 6).map(({ id, userEmail, userName, packageTitle, examType, passedPg, scoreTwk, scoreTiu, scoreTkp, scoreTotal }) =>
        ({ id, userEmail, userName, packageTitle, examType, passedPg, scoreTwk, scoreTiu, scoreTkp, scoreTotal })),
      runtime.orders.slice(0, 6).map(({ id, userEmail, userName, productName, createdAt, amountIdr, status }) =>
        ({ id, userEmail, userName, productName, createdAt, amountIdr, status })),
    );
  }
  const db = getDb();
  const a = schema.appAttempts;
  const o = schema.appOrders;
  const [orders, attempts] = await Promise.all([
    db.select({ id: o.id, userEmail: o.userEmail, userName: o.userName, productName: o.productName, createdAt: o.createdAt, amountIdr: o.amountIdr, status: o.status })
      .from(o).orderBy(desc(o.createdAt)).limit(6),
    db.select({ id: a.id, userEmail: a.userEmail, userName: a.userName, packageTitle: a.packageTitle, examType: a.examType, passedPg: a.passedPg,
      scoreTwk: a.scoreTwk, scoreTiu: a.scoreTiu, scoreTkp: a.scoreTkp, scoreTotal: a.scoreTotal })
      .from(a).orderBy(desc(a.submittedAt)).limit(6),
  ]);
  return withAvatars(attempts, orders.map(o => ({ ...o, createdAt: o.createdAt.toISOString() })));
}

async function reportCounts() {
  if (!isDbConfigured()) {
    const { reports } = await readRuntimeStore();
    const openReports = reports.filter(r => !r.resolved).length;
    return { openReports, completedReports: reports.length - openReports };
  }
  const t = schema.appQuestionReports;
  const [row] = await getDb().select({ total: count(), open: sql<number>`count(*) filter (where not ${t.resolved})::int` }).from(t);
  return { openReports: row.open, completedReports: row.total - row.open };
}

/** Peserta (bukan tim) yang sudah pernah mengumpulkan tryout. */
async function participantsWhoTried(): Promise<number> {
  if (!isDbConfigured()) {
    const runtime = await readRuntimeStore();
    const done = new Set(runtime.attempts.map((a) => a.userEmail.toLowerCase()));
    return runtime.users.filter((u) => u.role === "USER" && done.has(u.email.toLowerCase())).length;
  }
  const u = schema.users;
  const [row] = await getDb().select({
    n: sql<number>`count(*) filter (where exists (select 1 from app_attempts where app_attempts.user_email = lower(${u.email})))::int`,
  }).from(u).where(eq(u.role, "USER"));
  return row.n;
}

async function businessSummary() {
  const [users, totals, recent, metrics] = await Promise.all([userStats(), getOrderTotals(), activity(), getOverviewTraffic()]);
  const { todayUnique, last7dUnique, daily } = metrics;
  const [log, health, tried] = await Promise.all([
    queryActivity(parseActivityFilter(new URLSearchParams())).catch(() => null),
    systemHealth().catch(() => null),
    participantsWhoTried(),
  ]);
  return {
    regularUsers: users.USER, paidUsers: users.paid, totals, ...recent, analytics: { todayUnique, last7dUnique, daily },
    triedUsers: tried,
    today: log?.today ?? { users: 0, guests: 0, started: 0, finished: 0 },
    latest: (log?.entries ?? []).slice(0, 6).map(({ id, at, kind, name, email, guest, detail, path }) => ({
      id, at, kind, who: name || email, guest, detail: detail || path || "", avatarUrl: (email && log?.avatars[email.toLowerCase()]) || null,
    })),
    problems: (health?.checks ?? []).filter((c) => c.status === "warn" || c.status === "error").map((c) => ({ label: c.label, value: c.value })),
  };
}

export async function overview(isAdmin: boolean) {
  await ensureRuntimeSchema();
  const [{ questions, packages, lockedQuestionIds }, proposals, reports, business, meta] = await Promise.all([
    readBankStore(), proposalIndex(), reportCounts(), isAdmin ? businessSummary() : null, isAdmin ? getMeta().catch(() => null) : null,
  ]);
  const byId = new Map(questions.map(q => [q.id, q]));
  const published = packages.filter(p => p.status === "PUBLISHED");
  const categoryStats = CATEGORIES.map(category => {
    const items = questions.filter(q => q.category === category);
    const pub = items.filter(q => q.status === "PUBLISHED").length;
    return { category, total: items.length, pub, draft: items.length - pub, pct: items.length ? Math.round(pub * 100 / items.length) : 0 };
  });
  return {
    business, ...reports, categoryStats, questionCount: questions.length, packageCount: packages.length,
    publishedCount: questions.filter(q => q.status === "PUBLISHED").length,
    draftCount: questions.filter(q => q.status === "DRAFT").length,
    publishedPackages: published.length, brokenPackages: published.filter(p => describePackage(p, byId).problems.length).length,
    reviewCount: questions.filter(q => q.status === "REVIEW").length + proposals.filter(p => p.action === "PENDING" && byId.has(p.targetId)).length,
    returnedCount: questions.filter(q => q.status === "DRAFT" && q.reviewNote).length + proposals.filter(p => p.action === "REJECTED").length,
    flagCount: cachedFlagCount(),
    duplicateCount: duplicateCount(activeQuestions({ questions, packages, lockedQuestionIds })),
    syncFailed: meta && meta.failStreak > 0 ? meta.failStreak : 0,
  };
}

export type OverviewData = Awaited<ReturnType<typeof overview>>;
