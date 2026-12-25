/**
 * Jejak aktivitas peserta dan tamu. Disimpan 30 hari, tanpa alamat IP.
 * Tamu dikenali dari kode pendek turunan cookie statistik yang sudah ada.
 */
import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { and, count, desc, eq, gte, ilike, inArray, isNotNull, isNull, lt, lte, ne, or, sql, type SQL } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { searchPattern } from "@/lib/admin/page";
import { VISITOR_COOKIE } from "@/lib/analytics/browser";
import { readRuntimeStore } from "@/lib/tryout/runtime";
import { ACTIVITY, type ActivityEntry, type ActivityKind } from "./activity-types";

export const ACTIVITY_DAYS = 30;
export const ACTIVITY_PAGE_SIZE = 50;
const LOCAL_MAX = 5000;
const TOP = 6;
const localFile = () => process.env.ACTIVITY_FILE || path.join(process.cwd(), ".data", "activity.json");
let queue: Promise<unknown> = Promise.resolve();
let prunedAt = 0;

const cutoff = () => new Date(Date.now() - ACTIVITY_DAYS * 86_400_000);
export const guestCode = (visitor: string) => crypto.createHash("sha256").update("guest:" + visitor).digest("hex").slice(0, 6).toUpperCase();

/** Kode browser dari cookie permintaan ini; null di luar permintaan web. */
async function currentGuest(): Promise<string | null> {
  try {
    const { cookies } = await import("next/headers");
    const raw = (await cookies()).get(VISITOR_COOKIE)?.value;
    return raw ? guestCode(raw) : null;
  } catch {
    return null;
  }
}

async function readLocal(): Promise<ActivityEntry[]> {
  try {
    const parsed: unknown = JSON.parse(await fs.readFile(localFile(), "utf8"));
    return Array.isArray(parsed) ? (parsed as ActivityEntry[]) : [];
  } catch {
    return [];
  }
}

export type ActivityInput = {
  kind: ActivityKind; detail?: string; path?: string | null;
  userId?: string | null; email?: string | null; name?: string | null;
};

/** Tidak pernah melempar: pencatatan tidak boleh menggagalkan hal yang dicatat. */
export async function logActivity(input: ActivityInput): Promise<void> {
  try {
    const entry: ActivityEntry = {
      id: `act-${crypto.randomBytes(9).toString("hex")}`, at: new Date().toISOString(), kind: input.kind,
      userId: input.userId ?? null, email: input.email?.toLowerCase() ?? null, name: input.name ?? null,
      guest: await currentGuest(), detail: (input.detail ?? "").slice(0, 200), path: input.path?.slice(0, 200) ?? null,
    };
    if (isDbConfigured()) {
      await ensureRuntimeSchema();
      const t = schema.appActivity;
      await getDb().insert(t).values({ ...entry, at: new Date(entry.at) });
      // Buang yang lewat masa simpan, paling sering sejam sekali
      if (Date.now() - prunedAt > 3_600_000) {
        prunedAt = Date.now();
        await getDb().delete(t).where(lt(t.at, cutoff()));
      }
      return;
    }
    queue = queue.then(async () => {
      const since = cutoff().toISOString();
      const list = [entry, ...(await readLocal()).filter((e) => e.at >= since)].slice(0, LOCAL_MAX);
      await fs.mkdir(path.dirname(localFile()), { recursive: true });
      await fs.writeFile(localFile(), JSON.stringify(list), { mode: 0o600 });
    }).catch(() => {});
    await queue;
  } catch (e) {
    console.error("[activity] gagal mencatat:", e);
  }
}

/** `kind` kosong berarti semua kejadian penting (tanpa kunjungan halaman biasa). */
export type ActivityFilter = { kind: ActivityKind | "" | "all"; who: "" | "guest" | "user"; q: string; from: string; to: string };

export function parseActivityFilter(p: URLSearchParams): ActivityFilter {
  const kind = p.get("kind") ?? "";
  const who = p.get("who") ?? "";
  const date = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
  return {
    kind: kind === "all" || kind in ACTIVITY ? (kind as ActivityFilter["kind"]) : "",
    who: who === "guest" || who === "user" ? who : "",
    q: (p.get("q") ?? "").trim().slice(0, 80), from: date(p.get("from")), to: date(p.get("to")),
  };
}

export async function queryActivity(f: ActivityFilter, page = 1) {
  const since = f.from ? new Date(`${f.from}T00:00:00+07:00`) : cutoff();
  const start = since > cutoff() ? since : cutoff();
  const end = f.to ? new Date(`${f.to}T23:59:59.999+07:00`) : null;
  const today = new Date(`${new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10)}T00:00:00+07:00`);
  const offset = (Math.max(1, page) - 1) * ACTIVITY_PAGE_SIZE;

  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    const t = schema.appActivity;
    const like = searchPattern(f.q);
    const where: SQL | undefined = and(
      gte(t.at, start), end ? lte(t.at, end) : undefined,
      f.kind === "all" ? undefined : f.kind ? eq(t.kind, f.kind) : ne(t.kind, "page"),
      f.who === "guest" ? isNull(t.email) : f.who === "user" ? ne(t.email, "") : undefined,
      f.q ? or(ilike(t.name, like), ilike(t.email, like), ilike(t.guest, like), ilike(t.detail, like), ilike(t.path, like)) : undefined,
    );
    const todayOnly = gte(t.at, today);
    const hour = sql<number>`extract(hour from ${t.at} at time zone 'Asia/Jakarta')::int`;
    const n = sql<number>`count(*)::int`;
    const [rows, [{ total }], hours, top, [people]] = await Promise.all([
      getDb().select().from(t).where(where).orderBy(desc(t.at), desc(t.id)).limit(ACTIVITY_PAGE_SIZE).offset(offset),
      getDb().select({ total: count() }).from(t).where(where),
      // Diringkas di database, karena setiap kunjungan halaman tercatat dan jumlahnya bisa besar
      getDb().select({ hour, n }).from(t).where(todayOnly).groupBy(sql`1`),
      getDb().select({ path: t.path, n }).from(t).where(and(todayOnly, isNotNull(t.path))).groupBy(t.path).orderBy(desc(n), t.path).limit(TOP),
      getDb().select({
        users: sql<number>`count(distinct ${t.email})::int`,
        guests: sql<number>`(count(distinct ${t.guest}) filter (where ${t.email} is null))::int`,
        started: sql<number>`(count(*) filter (where ${t.kind} = 'exam_start'))::int`,
        finished: sql<number>`(count(*) filter (where ${t.kind} = 'exam_submit'))::int`,
      }).from(t).where(todayOnly),
    ]);
    const entries = rows.map((r) => ({ ...r, kind: r.kind as ActivityKind, at: r.at.toISOString() }));
    const hourly = Array.from({ length: 24 }, (_, h) => hours.find((r) => r.hour === h)?.n ?? 0);
    const u = schema.users;
    const emails = [...new Set(entries.flatMap((e) => e.email ?? []))];
    const photos = emails.length
      ? await getDb().select({ email: u.email, avatarUrl: u.avatarUrl }).from(u).where(and(inArray(u.email, emails), isNotNull(u.avatarUrl)))
      : [];
    return {
      entries, total, avatars: avatarMap(photos),
      today: { hourly, top: top.map((r) => ({ path: r.path!, n: r.n, label: r.path! })), ...people },
    };
  }

  const all = await readLocal();
  const s = f.q.toLowerCase();
  const list = all.filter((e) => {
    const at = Date.parse(e.at);
    return at >= start.getTime() && (!end || at <= end.getTime()) &&
      (f.kind === "all" || (f.kind ? e.kind === f.kind : e.kind !== "page")) &&
      (!f.who || (f.who === "guest") === !e.email) &&
      (!s || [e.name, e.email, e.guest, e.detail, e.path].some((v) => v?.toLowerCase().includes(s)));
  });
  const entries = list.slice(offset, offset + ACTIVITY_PAGE_SIZE);
  const shown = new Set(entries.map((e) => e.email));
  return {
    entries, total: list.length,
    avatars: avatarMap((await readRuntimeStore()).users.filter((x) => shown.has(x.email.toLowerCase()))),
    today: summarize(all.filter((e) => Date.parse(e.at) >= today.getTime())),
  };
}

/** Satu foto per orang, supaya tidak berulang di setiap baris. */
const avatarMap = (users: { email: string; avatarUrl?: string | null }[]): Record<string, string> =>
  Object.fromEntries(users.flatMap((x) => (x.avatarUrl ? [[x.email.toLowerCase(), x.avatarUrl]] : [])));

function summarize(rows: { kind: string; email: string | null; guest: string | null; at: string; path: string | null }[]) {
  const hourly = Array.from({ length: 24 }, () => 0);
  const opened = new Map<string, number>();
  for (const r of rows) {
    hourly[new Date(Date.parse(r.at) + 7 * 3_600_000).getUTCHours()] += 1;
    if (r.path) opened.set(r.path, (opened.get(r.path) ?? 0) + 1);
  }
  return {
    hourly,
    top: [...opened].sort((a, b) => b[1] - a[1]).slice(0, TOP).map(([path, n]) => ({ path, n, label: path })),
    users: new Set(rows.filter((r) => r.email).map((r) => r.email)).size,
    guests: new Set(rows.filter((r) => !r.email && r.guest).map((r) => r.guest)).size,
    started: rows.filter((r) => r.kind === "exam_start").length,
    finished: rows.filter((r) => r.kind === "exam_submit").length,
  };
}
