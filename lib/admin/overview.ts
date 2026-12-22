import { count, desc, sql } from "drizzle-orm";
import { CATEGORIES } from "@/components/admin/labels";
import { getOverviewTraffic } from "@/lib/analytics/store";
import { userStats } from "@/lib/auth/admin-users";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { readBankStore } from "@/lib/tryout/bank";
import { proposalIndex } from "@/lib/tryout/revisions";
import { getOrderTotals } from "@/lib/tryout/orders";
import { readRuntimeStore } from "@/lib/tryout/runtime";
import { cachedFlagCount } from "./analysis";
import { describePackage } from "./package-info";

async function activity() {
  if (!isDbConfigured()) {
    const runtime = await readRuntimeStore();
    return {
      orders: runtime.orders.slice(0, 6).map(({ id, userName, productName, createdAt, amountIdr, status }) =>
        ({ id, userName, productName, createdAt, amountIdr, status })),
      attempts: runtime.attempts.slice(0, 6).map(({ id, userName, packageTitle, examType, passedPg, scoreTwk, scoreTiu, scoreTkp, scoreTotal }) =>
        ({ id, userName, packageTitle, examType, passedPg, scoreTwk, scoreTiu, scoreTkp, scoreTotal })),
    };
  }
  const db = getDb();
  const a = schema.appAttempts;
  const o = schema.appOrders;
  const [orders, attempts] = await Promise.all([
    db.select({ id: o.id, userName: o.userName, productName: o.productName, createdAt: o.createdAt, amountIdr: o.amountIdr, status: o.status })
      .from(o).orderBy(desc(o.createdAt)).limit(6),
    db.select({ id: a.id, userName: a.userName, packageTitle: a.packageTitle, examType: a.examType, passedPg: a.passedPg,
      scoreTwk: a.scoreTwk, scoreTiu: a.scoreTiu, scoreTkp: a.scoreTkp, scoreTotal: a.scoreTotal })
      .from(a).orderBy(desc(a.submittedAt)).limit(6),
  ]);
  return { attempts, orders: orders.map(o => ({ ...o, createdAt: o.createdAt.toISOString() })) };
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

async function businessSummary() {
  const [users, totals, recent, metrics] = await Promise.all([userStats(), getOrderTotals(), activity(), getOverviewTraffic()]);
  const { todayUnique, last7dUnique, daily } = metrics;
  return { regularUsers: users.USER, paidUsers: users.paid, totals, ...recent, analytics: { todayUnique, last7dUnique, daily } };
}

export async function overview(isAdmin: boolean) {
  await ensureRuntimeSchema();
  const [{ questions, packages }, proposals, reports, business] = await Promise.all([
    readBankStore(), proposalIndex(), reportCounts(), isAdmin ? businessSummary() : null,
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
  };
}

export type OverviewData = Awaited<ReturnType<typeof overview>>;
