import { and, desc, eq, gte, ilike, lt, or, sql, type SQL } from "drizzle-orm";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { readRuntimeStore, type AdminAuditLog } from "@/lib/tryout/runtime";

export const AUDIT_PAGE_SIZE = 50;
/** Batas satu kali ekspor; persempit tanggal bila perlu lebih. */
export const AUDIT_EXPORT_LIMIT = 10_000;

export type AuditFilter = { q: string; action: string; from: string; to: string };

const day = (value: string, addDays = 0) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00+07:00`);
  return Number.isNaN(date.getTime()) ? null : new Date(date.getTime() + addDays * 86_400_000);
};

export function parseAuditFilter(params: URLSearchParams): AuditFilter {
  return {
    q: (params.get("q") ?? "").trim().slice(0, 100),
    action: (params.get("action") ?? "").slice(0, 40),
    from: params.get("from") ?? "",
    to: params.get("to") ?? "",
  };
}

const SUMMARY_DAYS = 30;
/** Tindakan yang menyentuh uang, akses, atau akun. */
const SENSITIVE = ["UPDATE_ORDER", "REFUND_NOTE", "UPDATE_PRODUCT", "DELETE_USER", "RESET_PASSWORD", "REOPEN_ATTEMPT", "RANK_EXCLUDE", "EXPORT_USERS", "EXPORT_ORDERS"];

export type AuditSummary = { days: number; today: number; week: number; sensitive: number; actions: [string, number][]; actors: [string, number][] };

export async function auditSummary(now = Date.now()): Promise<AuditSummary> {
  const since = new Date(now - SUMMARY_DAYS * 86_400_000);
  let rows: { actor: string; action: string; at: number }[];
  if (isDbConfigured()) {
    const t = schema.appAuditLogs;
    const found = await getDb().select({ actor: t.actor, action: t.action, at: t.createdAt }).from(t).where(gte(t.createdAt, since)).orderBy(desc(t.createdAt)).limit(5000);
    rows = found.map((r) => ({ ...r, at: r.at.getTime() }));
  } else {
    rows = (await readRuntimeStore({ only: ["auditLogs"] })).auditLogs
      .map((l) => ({ actor: l.actor, action: l.action, at: Date.parse(l.createdAt) })).filter((r) => r.at >= since.getTime());
  }
  const wibDay = (ms: number) => Math.floor((ms + 7 * 3_600_000) / 86_400_000);
  const tally = (key: "actor" | "action") => [...rows.reduce((m, r) => m.set(r[key], (m.get(r[key]) ?? 0) + 1), new Map<string, number>())]
    .sort((a, b) => b[1] - a[1]).slice(0, 6);
  return {
    days: SUMMARY_DAYS,
    today: rows.filter((r) => wibDay(r.at) === wibDay(now)).length,
    week: rows.filter((r) => r.at >= now - 7 * 86_400_000).length,
    sensitive: rows.filter((r) => SENSITIVE.includes(r.action)).length,
    actions: tally("action"), actors: tally("actor"),
  };
}

/** Riwayat tindakan terbaru dulu, disaring menurut tanggal WIB, jenis, dan teks. */
export async function queryAudit(filter: AuditFilter, limit: number, offset = 0): Promise<{ logs: AdminAuditLog[]; total: number }> {
  const from = day(filter.from);
  const until = day(filter.to, 1);

  if (!isDbConfigured()) {
    const q = filter.q.toLowerCase();
    const all = (await readRuntimeStore({ only: ["auditLogs"] })).auditLogs.filter((l) => {
      const at = new Date(l.createdAt).getTime();
      return (!filter.action || l.action === filter.action) &&
        (!from || at >= from.getTime()) && (!until || at < until.getTime()) &&
        (!q || [l.actor, l.target, l.detail].some((v) => v.toLowerCase().includes(q)));
    });
    return { logs: all.slice(offset, offset + limit), total: all.length };
  }

  const t = schema.appAuditLogs;
  const like = `%${filter.q.replace(/[\\%_]/g, "\\$&")}%`;
  const where: SQL | undefined = and(
    filter.action ? eq(t.action, filter.action) : undefined,
    from ? gte(t.createdAt, from) : undefined,
    until ? lt(t.createdAt, until) : undefined,
    filter.q ? or(ilike(t.actor, like), ilike(t.target, like), ilike(t.detail, like)) : undefined,
  );
  const db = getDb();
  const [rows, [count]] = await Promise.all([
    db.select().from(t).where(where).orderBy(desc(t.createdAt), desc(t.id)).limit(limit).offset(offset),
    db.select({ n: sql<number>`count(*)::int` }).from(t).where(where),
  ]);
  return { logs: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })), total: count?.n ?? 0 };
}
