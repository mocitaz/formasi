import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { sql } from "drizzle-orm";
import { getDb, isDbConfigured, schema } from "@/lib/db";

export type DeviceKind = "mobile" | "desktop" | "tablet";

export type DailyTrafficPoint = {
  date: string; // YYYY-MM-DD (WIB)
  label: string; // e.g. "13 Des"
  uniqueVisitors: number;
  pageViews: number;
};

export type TopPageMetric = {
  path: string;
  views: number;
  uniqueVisitors: number;
};

export type ReferrerMetric = {
  source: string;
  views: number;
  uniqueVisitors: number;
};

export type RecentVisitorEvent = {
  visitorTag: string;
  path: string;
  referrer: string;
  device: DeviceKind;
  createdAt: string;
  isActive5m: boolean;
};

export type VisitorAnalyticsSummary = {
  storageMode: "postgres" | "local";
  days: number;
  activeNow5m: number;
  todayUnique: number;
  todayViews: number;
  last7dUnique: number;
  last7dViews: number;
  last30dUnique: number;
  last30dViews: number;
  allTimeUnique: number;
  allTimeViews: number;
  daily: DailyTrafficPoint[];
  topPages: TopPageMetric[];
  topReferrers: ReferrerMetric[];
  devices: {
    mobile: number;
    desktop: number;
    tablet: number;
  };
  recentActivity: RecentVisitorEvent[];
  generatedAt: string;
};

type LocalPageViewRecord = {
  path: string;
  visitorHash: string;
  referrer: string;
  device: DeviceKind;
  createdAt: string;
};

const LOCAL_FILE = path.join(process.cwd(), ".data", "page-views.json");
const MAX_LOCAL_RECORDS = 25_000;
const DEDUP_WINDOW_MS = 10_000;

const BOT_UA_RE =
  /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegrambot|discordbot|headless|lighthouse|pagespeed|curl\/|wget\/|python-requests|go-http-client|uptime|pingdom|ahrefs|semrush|mj12bot|yandex|baidu/i;

const recentHits = new Map<string, number>();
let tableEnsured = false;

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const MONTH_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

function toWibDateKey(ms: number): string {
  const d = new Date(ms + WIB_OFFSET_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatWibShortLabel(dateKey: string): string {
  const [, mm, dd] = dateKey.split("-");
  const mIdx = Math.max(0, Math.min(11, Number(mm) - 1));
  return `${Number(dd)} ${MONTH_ID[mIdx]}`;
}

function buildDateRangeKeys(days: number, nowMs = Date.now()): string[] {
  const keys: string[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    keys.push(toWibDateKey(nowMs - i * 86_400_000));
  }
  return keys;
}

export function isBotUserAgent(ua: string): boolean {
  if (!ua || ua.trim().length < 8) return true;
  return BOT_UA_RE.test(ua);
}

export function detectDevice(
  ua: string,
  hints?: { secChMobile?: string | null; viewportWidth?: number | null; maxTouchPoints?: number | null },
): DeviceKind {
  const lower = ua.toLowerCase();
  const touchPoints = typeof hints?.maxTouchPoints === "number" ? hints.maxTouchPoints : 0;
  const vw = typeof hints?.viewportWidth === "number" && hints.viewportWidth > 0 ? hints.viewportWidth : 0;

  // iPadOS 13+ mengirim UA Macintosh desktop, namun punya multi-touch (> 1)
  if (/macintosh/i.test(lower) && touchPoints > 1) return "tablet";
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(lower)) return "tablet";
  if (hints?.secChMobile === "?1") return "mobile";
  if (/mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(lower)) return "mobile";
  if (touchPoints > 0 && vw > 0) {
    if (vw <= 640) return "mobile";
    if (vw <= 1024) return "tablet";
  }
  return "desktop";
}

export function normalizePathname(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/")) return null;
  const clean = trimmed.split("?")[0]?.split("#")[0] ?? "/";
  if (
    clean.startsWith("/admin") ||
    clean.startsWith("/api") ||
    clean.startsWith("/_next") ||
    clean.startsWith("/images") ||
    clean.includes(".")
  ) {
    return null;
  }
  const normalized = clean.length > 1 ? clean.replace(/\/+$/, "") : "/";
  return normalized.slice(0, 180);
}

function mapKnownSource(raw: string): string | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  if (s === "ig" || s.includes("instagram")) return "Instagram";
  if (s.includes("threads") || s.includes("barcelona")) return "Threads";
  if (s === "wa" || s.includes("whatsapp")) return "WhatsApp";
  if (s === "tt" || s.includes("tiktok")) return "TikTok";
  if (s === "fb" || s.includes("facebook")) return "Facebook";
  if (s === "yt" || s.includes("youtube") || s === "youtu.be") return "YouTube";
  if (s === "tg" || s.includes("telegram") || s === "t.me") return "Telegram";
  if (s === "x" || s === "twitter" || s === "t.co") return "X / Twitter";
  if (s.includes("google")) return "Google";
  if (s.includes("bing")) return "Bing";
  if (s.includes("yahoo")) return "Yahoo";
  if (s.includes("duckduckgo")) return "DuckDuckGo";
  if (s.includes("chatgpt") || s.includes("openai")) return "ChatGPT";
  if (s.includes("perplexity")) return "Perplexity";
  if (s.includes("linkedin")) return "LinkedIn";
  if (s.includes("line")) return "LINE";
  return null;
}

export function normalizeReferrer(
  raw: string | null | undefined,
  ownHost?: string,
  search?: string | null,
  ua?: string | null,
): string {
  // 1. Cek parameter UTM / click ID terlebih dahulu (paling akurat untuk link bio IG, WA, TikTok, Ads)
  if (search) {
    try {
      const sp = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
      const utm = sp.get("utm_source") || sp.get("ref") || sp.get("src");
      if (utm) {
        const mapped = mapKnownSource(utm);
        if (mapped) return mapped;
        return utm.trim().slice(0, 40);
      }
      if (sp.has("igshid")) return "Instagram";
      if (sp.has("fbclid")) return "Facebook";
      if (sp.has("gclid") || sp.has("gbraid") || sp.has("wbraid")) return "Google";
      if (sp.has("ttclid")) return "TikTok";
    } catch {
      /* abaikan query tidak valid */
    }
  }

  // 2. Cek document.referrer
  if (raw) {
    try {
      const u = new URL(raw);
      const host = u.hostname.replace(/^www\./i, "").toLowerCase();
      if (host) {
        if (ownHost && host === ownHost.replace(/^www\./i, "").toLowerCase()) return "Internal";
        if (host === "portalcpns.com" || host === "localhost" || host === "127.0.0.1") return "Internal";
        const mapped = mapKnownSource(host);
        if (mapped) return mapped;
        return host.slice(0, 60);
      }
    } catch {
      /* lanjut ke fallback UA */
    }
  }

  // 3. Fallback In-App Browser UA (IG, Threads, FB, TikTok, LINE sering mengosongkan document.referrer)
  if (ua) {
    if (/Instagram/i.test(ua)) return "Instagram";
    if (/Barcelona/i.test(ua)) return "Threads";
    if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "Facebook";
    if (/BytedanceWebview|musical_ly|TikTok/i.test(ua)) return "TikTok";
    if (/Line\//i.test(ua)) return "LINE";
  }

  return "Direct";
}

export function computeVisitorHash(ip: string, ua: string, nowMs = Date.now()): string {
  const dayKey = toWibDateKey(nowMs);
  const salt = process.env.SESSION_SECRET || "portalcpns-analytics-v1";
  return crypto
    .createHash("sha256")
    .update(`${salt}|${dayKey}|${ip}|${ua.slice(0, 160)}`)
    .digest("hex")
    .slice(0, 24);
}

async function ensurePgTable(): Promise<void> {
  if (tableEnsured || !isDbConfigured()) return;
  const db = getDb();
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS app_page_views (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      path text NOT NULL,
      visitor_hash text NOT NULL,
      referrer text NOT NULL DEFAULT 'Direct',
      device text NOT NULL DEFAULT 'desktop',
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS app_pv_created_idx ON app_page_views (created_at);`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS app_pv_path_idx ON app_page_views (path);`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS app_pv_visitor_idx ON app_page_views (created_at, visitor_hash);`);
  tableEnsured = true;
}

async function readLocalRecords(): Promise<LocalPageViewRecord[]> {
  try {
    const raw = await fs.readFile(LOCAL_FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as LocalPageViewRecord[]) : [];
  } catch {
    return [];
  }
}

async function appendLocalRecord(rec: LocalPageViewRecord): Promise<void> {
  const existing = await readLocalRecords();
  existing.push(rec);
  const trimmed = existing.length > MAX_LOCAL_RECORDS ? existing.slice(-MAX_LOCAL_RECORDS) : existing;
  await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
  await fs.writeFile(LOCAL_FILE, JSON.stringify(trimmed), "utf8");
}

export async function recordPageView(input: {
  path: string;
  visitorHash: string;
  referrer: string;
  device: DeviceKind;
}): Promise<boolean> {
  const now = Date.now();
  const dedupKey = `${input.visitorHash}|${input.path}`;
  const prev = recentHits.get(dedupKey);
  if (prev && now - prev < DEDUP_WINDOW_MS) {
    return false;
  }
  recentHits.set(dedupKey, now);
  if (recentHits.size > 5000) {
    const cutoff = now - DEDUP_WINDOW_MS;
    for (const [k, ts] of recentHits) {
      if (ts < cutoff) recentHits.delete(k);
    }
  }

  if (isDbConfigured()) {
    await ensurePgTable();
    const db = getDb();
    await db.insert(schema.appPageViews).values({
      path: input.path,
      visitorHash: input.visitorHash,
      referrer: input.referrer,
      device: input.device,
    });
    return true;
  }

  await appendLocalRecord({
    path: input.path,
    visitorHash: input.visitorHash,
    referrer: input.referrer,
    device: input.device,
    createdAt: new Date(now).toISOString(),
  });
  return true;
}

export async function getVisitorAnalyticsSummary(rawDays = 14): Promise<VisitorAnalyticsSummary> {
  const days = Math.max(7, Math.min(30, Math.round(rawDays)));
  const nowMs = Date.now();
  const dateKeys = buildDateRangeKeys(days, nowMs);
  const todayKey = toWibDateKey(nowMs);
  const sevenDaysAgoIso = new Date(nowMs - 7 * 86_400_000).toISOString();
  const thirtyDaysAgoIso = new Date(nowMs - 30 * 86_400_000).toISOString();
  const fiveMinsAgoIso = new Date(nowMs - 5 * 60_000).toISOString();
  const rangeStartIso = new Date(nowMs - days * 86_400_000).toISOString();

  if (isDbConfigured()) {
    await ensurePgTable();
    const db = getDb();

    const [summaryRes, activeRes, dailyRes, pagesRes, refRes, devRes, recentRes] = await Promise.all([
      db.execute<{
        all_views: string;
        all_unique: string;
        d30_views: string;
        d30_unique: string;
        d7_views: string;
        d7_unique: string;
        today_views: string;
        today_unique: string;
      }>(sql`
        SELECT
          COUNT(*)::text AS all_views,
          COUNT(DISTINCT visitor_hash)::text AS all_unique,
          COUNT(*) FILTER (WHERE created_at >= ${thirtyDaysAgoIso}::timestamptz)::text AS d30_views,
          COUNT(DISTINCT visitor_hash) FILTER (WHERE created_at >= ${thirtyDaysAgoIso}::timestamptz)::text AS d30_unique,
          COUNT(*) FILTER (WHERE created_at >= ${sevenDaysAgoIso}::timestamptz)::text AS d7_views,
          COUNT(DISTINCT visitor_hash) FILTER (WHERE created_at >= ${sevenDaysAgoIso}::timestamptz)::text AS d7_unique,
          COUNT(*) FILTER (WHERE to_char(created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') = ${todayKey})::text AS today_views,
          COUNT(DISTINCT visitor_hash) FILTER (WHERE to_char(created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') = ${todayKey})::text AS today_unique
        FROM app_page_views
      `),
      db.execute<{ active_5m: string }>(sql`
        SELECT COUNT(DISTINCT visitor_hash)::text AS active_5m
        FROM app_page_views
        WHERE created_at >= ${fiveMinsAgoIso}::timestamptz
      `),
      db.execute<{ day_key: string; views: string; uniq: string }>(sql`
        SELECT
          to_char(created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS day_key,
          COUNT(*)::text AS views,
          COUNT(DISTINCT visitor_hash)::text AS uniq
        FROM app_page_views
        WHERE created_at >= ${rangeStartIso}::timestamptz
        GROUP BY 1
        ORDER BY 1 ASC
      `),
      db.execute<{ path: string; views: string; uniq: string }>(sql`
        SELECT
          path,
          COUNT(*)::text AS views,
          COUNT(DISTINCT visitor_hash)::text AS uniq
        FROM app_page_views
        WHERE created_at >= ${rangeStartIso}::timestamptz
        GROUP BY path
        ORDER BY COUNT(*) DESC
        LIMIT 10
      `),
      db.execute<{ source: string; views: string; uniq: string }>(sql`
        SELECT
          referrer AS source,
          COUNT(*)::text AS views,
          COUNT(DISTINCT visitor_hash)::text AS uniq
        FROM app_page_views
        WHERE created_at >= ${rangeStartIso}::timestamptz
          AND referrer <> 'Internal'
        GROUP BY referrer
        ORDER BY COUNT(*) DESC
        LIMIT 6
      `),
      db.execute<{ device: string; uniq: string }>(sql`
        SELECT
          device,
          COUNT(DISTINCT visitor_hash)::text AS uniq
        FROM app_page_views
        WHERE created_at >= ${rangeStartIso}::timestamptz
        GROUP BY device
      `),
      db.execute<{
        path: string;
        visitor_hash: string;
        referrer: string;
        device: string;
        created_at: string | Date;
      }>(sql`
        SELECT path, visitor_hash, referrer, device, created_at
        FROM app_page_views
        ORDER BY created_at DESC
        LIMIT 50
      `),
    ]);

    const s = summaryRes[0];
    const dailyMap = new Map(
      dailyRes.map((r) => [r.day_key, { views: Number(r.views || 0), uniq: Number(r.uniq || 0) }]),
    );
    const devices = { mobile: 0, desktop: 0, tablet: 0 };
    for (const row of devRes) {
      if (row.device === "mobile") devices.mobile = Number(row.uniq || 0);
      else if (row.device === "tablet") devices.tablet = Number(row.uniq || 0);
      else devices.desktop += Number(row.uniq || 0);
    }

    return {
      storageMode: "postgres",
      days,
      activeNow5m: Number(activeRes[0]?.active_5m || 0),
      todayUnique: Number(s?.today_unique || 0),
      todayViews: Number(s?.today_views || 0),
      last7dUnique: Number(s?.d7_unique || 0),
      last7dViews: Number(s?.d7_views || 0),
      last30dUnique: Number(s?.d30_unique || 0),
      last30dViews: Number(s?.d30_views || 0),
      allTimeUnique: Number(s?.all_unique || 0),
      allTimeViews: Number(s?.all_views || 0),
      daily: dateKeys.map((dk) => ({
        date: dk,
        label: formatWibShortLabel(dk),
        uniqueVisitors: dailyMap.get(dk)?.uniq ?? 0,
        pageViews: dailyMap.get(dk)?.views ?? 0,
      })),
      topPages: pagesRes.map((r) => ({
        path: r.path,
        views: Number(r.views || 0),
        uniqueVisitors: Number(r.uniq || 0),
      })),
      topReferrers: refRes.map((r) => ({
        source: r.source,
        views: Number(r.views || 0),
        uniqueVisitors: Number(r.uniq || 0),
      })),
      devices,
      recentActivity: recentRes.map((r) => {
        const iso = r.created_at instanceof Date ? r.created_at.toISOString() : new Date(r.created_at).toISOString();
        const ts = new Date(iso).getTime();
        const dev: DeviceKind = r.device === "mobile" ? "mobile" : r.device === "tablet" ? "tablet" : "desktop";
        return {
          visitorTag: String(r.visitor_hash || "0000").slice(0, 4).toLowerCase(),
          path: r.path,
          referrer: r.referrer || "Direct",
          device: dev,
          createdAt: iso,
          isActive5m: Number.isFinite(ts) && ts >= nowMs - 5 * 60_000,
        };
      }),
      generatedAt: new Date(nowMs).toISOString(),
    };
  }

  // Fallback lokal (.data/page-views.json)
  const records = await readLocalRecords();
  const fiveMinsMs = nowMs - 5 * 60_000;
  const sevenDaysMs = nowMs - 7 * 86_400_000;
  const thirtyDaysMs = nowMs - 30 * 86_400_000;
  const rangeStartMs = nowMs - days * 86_400_000;

  const allUniq = new Set<string>();
  const d30Uniq = new Set<string>();
  const d7Uniq = new Set<string>();
  const todayUniq = new Set<string>();
  const active5m = new Set<string>();

  let d30Views = 0;
  let d7Views = 0;
  let todayViews = 0;

  const dailyBuckets = new Map<string, { views: number; uniq: Set<string> }>();
  const pageBuckets = new Map<string, { views: number; uniq: Set<string> }>();
  const refBuckets = new Map<string, { views: number; uniq: Set<string> }>();
  const deviceSets = { mobile: new Set<string>(), desktop: new Set<string>(), tablet: new Set<string>() };

  for (const r of records) {
    const ts = new Date(r.createdAt).getTime();
    if (!Number.isFinite(ts)) continue;
    allUniq.add(r.visitorHash);
    const dk = toWibDateKey(ts);

    if (ts >= fiveMinsMs) active5m.add(r.visitorHash);
    if (ts >= thirtyDaysMs) {
      d30Views += 1;
      d30Uniq.add(r.visitorHash);
    }
    if (ts >= sevenDaysMs) {
      d7Views += 1;
      d7Uniq.add(r.visitorHash);
    }
    if (dk === todayKey) {
      todayViews += 1;
      todayUniq.add(r.visitorHash);
    }

    if (ts >= rangeStartMs) {
      const dbkt = dailyBuckets.get(dk) ?? { views: 0, uniq: new Set<string>() };
      dbkt.views += 1;
      dbkt.uniq.add(r.visitorHash);
      dailyBuckets.set(dk, dbkt);

      const pbkt = pageBuckets.get(r.path) ?? { views: 0, uniq: new Set<string>() };
      pbkt.views += 1;
      pbkt.uniq.add(r.visitorHash);
      pageBuckets.set(r.path, pbkt);

      if (r.referrer !== "Internal") {
        const rbkt = refBuckets.get(r.referrer) ?? { views: 0, uniq: new Set<string>() };
        rbkt.views += 1;
        rbkt.uniq.add(r.visitorHash);
        refBuckets.set(r.referrer, rbkt);
      }

      if (r.device === "mobile") deviceSets.mobile.add(r.visitorHash);
      else if (r.device === "tablet") deviceSets.tablet.add(r.visitorHash);
      else deviceSets.desktop.add(r.visitorHash);
    }
  }

  return {
    storageMode: "local",
    days,
    activeNow5m: active5m.size,
    todayUnique: todayUniq.size,
    todayViews,
    last7dUnique: d7Uniq.size,
    last7dViews: d7Views,
    last30dUnique: d30Uniq.size,
    last30dViews: d30Views,
    allTimeUnique: allUniq.size,
    allTimeViews: records.length,
    daily: dateKeys.map((dk) => ({
      date: dk,
      label: formatWibShortLabel(dk),
      uniqueVisitors: dailyBuckets.get(dk)?.uniq.size ?? 0,
      pageViews: dailyBuckets.get(dk)?.views ?? 0,
    })),
    topPages: [...pageBuckets.entries()]
      .map(([p, v]) => ({ path: p, views: v.views, uniqueVisitors: v.uniq.size }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10),
    topReferrers: [...refBuckets.entries()]
      .map(([source, v]) => ({ source, views: v.views, uniqueVisitors: v.uniq.size }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 6),
    devices: {
      mobile: deviceSets.mobile.size,
      desktop: deviceSets.desktop.size,
      tablet: deviceSets.tablet.size,
    },
    recentActivity: records
      .slice(-50)
      .reverse()
      .map((r) => {
        const ts = new Date(r.createdAt).getTime();
        return {
          visitorTag: String(r.visitorHash || "0000").slice(0, 4).toLowerCase(),
          path: r.path,
          referrer: r.referrer || "Direct",
          device: r.device,
          createdAt: r.createdAt,
          isActive5m: Number.isFinite(ts) && ts >= fiveMinsMs,
        };
      }),
    generatedAt: new Date(nowMs).toISOString(),
  };
}
