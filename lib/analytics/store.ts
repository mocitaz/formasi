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

export type HourlyTrafficPoint = {
  hourKey: string; // YYYY-MM-DD HH (WIB)
  label: string; // e.g. "14:00"
  uniqueVisitors: number;
  pageViews: number;
};

export type TopPageMetric = {
  path: string;
  views: number;
  uniqueVisitors: number;
};

export type TopPageGroupMetric = {
  group: string;
  label: string;
  samplePath: string;
  views: number;
  uniqueVisitors: number;
};

export type FunnelStepMetric = {
  key: "visit" | "explore" | "engage" | "convert";
  label: string;
  desc: string;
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
  yesterdayUnique: number;
  yesterdayViews: number;
  last7dUnique: number;
  last7dViews: number;
  prev7dUnique: number;
  prev7dViews: number;
  last30dUnique: number;
  last30dViews: number;
  rangeUnique: number;
  rangeViews: number;
  allTimeUnique: number;
  allTimeViews: number;
  daily: DailyTrafficPoint[];
  hourly: HourlyTrafficPoint[];
  topPages: TopPageMetric[];
  topPageGroups: TopPageGroupMetric[];
  funnel: FunnelStepMetric[];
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
const summaryCache = new Map<number, { expiresAt: number; data: VisitorAnalyticsSummary }>();
const SUMMARY_CACHE_TTL_MS = 10_000;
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

function wibDayStartMs(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1) - WIB_OFFSET_MS;
}

function toWibHourKey(ms: number): string {
  const d = new Date(ms + WIB_OFFSET_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const hh = String(d.getUTCHours()).padStart(2, "0");
  return `${y}-${m}-${day} ${hh}`;
}

function buildHourlyRangeKeys(hours = 24, nowMs = Date.now()): { keys: string[]; startMs: number } {
  const currentHourStartMs = Math.floor(nowMs / 3_600_000) * 3_600_000;
  const startMs = currentHourStartMs - (hours - 1) * 3_600_000;
  const keys: string[] = [];
  for (let i = 0; i < hours; i += 1) {
    keys.push(toWibHourKey(startMs + i * 3_600_000));
  }
  return { keys, startMs };
}

function formatWibHourLabel(hourKey: string): string {
  const hh = hourKey.split(" ")[1] ?? "00";
  return `${hh}:00`;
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

const PAGE_GROUP_META: Record<string, { label: string; samplePath: string }> = {
  beranda: { label: "Beranda", samplePath: "/" },
  cari: { label: "Pencarian Formasi", samplePath: "/cari" },
  detail_formasi: { label: "Detail Formasi & Persaingan", samplePath: "/cari" },
  instansi: { label: "Halaman Instansi", samplePath: "/instansi" },
  direktori: { label: "Direktori Jurusan / Jabatan / Lokasi", samplePath: "/jurusan" },
  statistik: { label: "Statistik Pelamar BKN", samplePath: "/statistik" },
  padanan: { label: "Padanan Kualifikasi Pendidikan", samplePath: "/padanan" },
  tryout: { label: "Tryout CAT & Latihan Soal", samplePath: "/tryout" },
  paket: { label: "Halaman Paket & Checkout", samplePath: "/paket" },
  akun: { label: "Akun, Masuk & Dashboard", samplePath: "/dashboard" },
  informasi: { label: "Panduan, Jadwal & FAQ", samplePath: "/informasi" },
  lainnya: { label: "Halaman Lainnya", samplePath: "/" },
};

export function classifyPageGroup(rawPath: string): string {
  const p = rawPath.split("?")[0] || "/";
  if (p === "/") return "beranda";
  if (p.startsWith("/cari") || p.startsWith("/bandingkan") || p.startsWith("/rekomendasi")) return "cari";
  if (p.startsWith("/formasi/")) return "detail_formasi";
  if (p.startsWith("/instansi")) return "instansi";
  if (p.startsWith("/jurusan") || p.startsWith("/jabatan") || p.startsWith("/lokasi")) return "direktori";
  if (p.startsWith("/statistik")) return "statistik";
  if (p.startsWith("/padanan")) return "padanan";
  if (p.startsWith("/tryout") || p.startsWith("/latihan")) return "tryout";
  if (p.startsWith("/paket") || p.startsWith("/checkout")) return "paket";
  if (p.startsWith("/dashboard") || p.startsWith("/masuk") || p.startsWith("/daftar")) return "akun";
  if (p.startsWith("/informasi") || p.startsWith("/timeline") || p.startsWith("/panduan") || p.startsWith("/sanggah") || p.startsWith("/faq"))
    return "informasi";
  return "lainnya";
}

function isExplorePath(p: string): boolean {
  return (
    p.startsWith("/cari") ||
    p.startsWith("/formasi/") ||
    p.startsWith("/instansi") ||
    p.startsWith("/jurusan") ||
    p.startsWith("/jabatan") ||
    p.startsWith("/lokasi") ||
    p.startsWith("/bandingkan") ||
    p.startsWith("/rekomendasi") ||
    p.startsWith("/statistik") ||
    p.startsWith("/padanan")
  );
}

function isEngagePath(p: string): boolean {
  return (
    p.startsWith("/tryout") ||
    p.startsWith("/latihan") ||
    p.startsWith("/daftar") ||
    p.startsWith("/masuk") ||
    p.startsWith("/dashboard")
  );
}

function isConvertPath(p: string): boolean {
  return p.startsWith("/paket") || p.startsWith("/checkout");
}

function buildFunnel(visit: number, explore: number, engage: number, convert: number): FunnelStepMetric[] {
  return [
    {
      key: "visit",
      label: "Pengunjung",
      desc: "Total pengunjung unik",
      uniqueVisitors: visit,
    },
    {
      key: "explore",
      label: "Eksplorasi Formasi",
      desc: "Cari, detail formasi, instansi, statistik, padanan",
      uniqueVisitors: explore,
    },
    {
      key: "engage",
      label: "Tryout & Akun",
      desc: "Buka tryout, latihan, daftar/masuk, dashboard",
      uniqueVisitors: engage,
    },
    {
      key: "convert",
      label: "Minat Paket",
      desc: "Membuka halaman paket atau checkout",
      uniqueVisitors: convert,
    },
  ];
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

export async function getVisitorAnalyticsSummary(
  rawDays = 14,
  options?: { forceRefresh?: boolean },
): Promise<VisitorAnalyticsSummary> {
  const days = Math.max(7, Math.min(30, Math.round(rawDays)));
  const nowMs = Date.now();

  if (!options?.forceRefresh) {
    const cached = summaryCache.get(days);
    if (cached && cached.expiresAt > nowMs) {
      return cached.data;
    }
  }

  const dateKeys = buildDateRangeKeys(days, nowMs);
  const todayKey = toWibDateKey(nowMs);
  const yesterdayKey = toWibDateKey(nowMs - 86_400_000);

  const todayStartMs = wibDayStartMs(todayKey);
  const yesterdayStartMs = wibDayStartMs(yesterdayKey);
  const sevenDaysStartMs = wibDayStartMs(toWibDateKey(nowMs - 6 * 86_400_000));
  const prev7dStartMs = wibDayStartMs(toWibDateKey(nowMs - 13 * 86_400_000));
  const thirtyDaysStartMs = wibDayStartMs(toWibDateKey(nowMs - 29 * 86_400_000));
  const rangeStartMs = wibDayStartMs(dateKeys[0]);
  const fiveMinsMs = nowMs - 5 * 60_000;
  const { keys: hourKeys, startMs: hourlyStartMs } = buildHourlyRangeKeys(24, nowMs);

  const todayStartIso = new Date(todayStartMs).toISOString();
  const yesterdayStartIso = new Date(yesterdayStartMs).toISOString();
  const sevenDaysStartIso = new Date(sevenDaysStartMs).toISOString();
  const prev7dStartIso = new Date(prev7dStartMs).toISOString();
  const thirtyDaysStartIso = new Date(thirtyDaysStartMs).toISOString();
  const rangeStartIso = new Date(rangeStartMs).toISOString();
  const fiveMinsAgoIso = new Date(fiveMinsMs).toISOString();
  const hourlyStartIso = new Date(hourlyStartMs).toISOString();

  if (isDbConfigured()) {
    await ensurePgTable();
    const db = getDb();

    const [
      summaryRes,
      activeRes,
      dailyRes,
      hourlyRes,
      pagesRes,
      groupsRes,
      funnelRes,
      refRes,
      devRes,
      recentRes,
    ] = await Promise.all([
      db.execute<{
        d30_views: string;
        d30_unique: string;
        d7_views: string;
        d7_unique: string;
        prev7_views: string;
        prev7_unique: string;
        today_views: string;
        today_unique: string;
        yest_views: string;
        yest_unique: string;
        range_views: string;
        range_unique: string;
      }>(sql`
        SELECT
          COUNT(*)::text AS d30_views,
          COUNT(DISTINCT visitor_hash)::text AS d30_unique,
          COUNT(*) FILTER (WHERE created_at >= ${sevenDaysStartIso}::timestamptz)::text AS d7_views,
          COUNT(DISTINCT visitor_hash) FILTER (WHERE created_at >= ${sevenDaysStartIso}::timestamptz)::text AS d7_unique,
          COUNT(*) FILTER (WHERE created_at >= ${prev7dStartIso}::timestamptz AND created_at < ${sevenDaysStartIso}::timestamptz)::text AS prev7_views,
          COUNT(DISTINCT visitor_hash) FILTER (WHERE created_at >= ${prev7dStartIso}::timestamptz AND created_at < ${sevenDaysStartIso}::timestamptz)::text AS prev7_unique,
          COUNT(*) FILTER (WHERE created_at >= ${todayStartIso}::timestamptz)::text AS today_views,
          COUNT(DISTINCT visitor_hash) FILTER (WHERE created_at >= ${todayStartIso}::timestamptz)::text AS today_unique,
          COUNT(*) FILTER (WHERE created_at >= ${yesterdayStartIso}::timestamptz AND created_at < ${todayStartIso}::timestamptz)::text AS yest_views,
          COUNT(DISTINCT visitor_hash) FILTER (WHERE created_at >= ${yesterdayStartIso}::timestamptz AND created_at < ${todayStartIso}::timestamptz)::text AS yest_unique,
          COUNT(*) FILTER (WHERE created_at >= ${rangeStartIso}::timestamptz)::text AS range_views,
          COUNT(DISTINCT visitor_hash) FILTER (WHERE created_at >= ${rangeStartIso}::timestamptz)::text AS range_unique
        FROM app_page_views
        WHERE created_at >= ${thirtyDaysStartIso}::timestamptz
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
      db.execute<{ hour_key: string; views: string; uniq: string }>(sql`
        SELECT
          to_char(created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD HH24') AS hour_key,
          COUNT(*)::text AS views,
          COUNT(DISTINCT visitor_hash)::text AS uniq
        FROM app_page_views
        WHERE created_at >= ${hourlyStartIso}::timestamptz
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
        LIMIT 15
      `),
      db.execute<{ grp: string; views: string; uniq: string }>(sql`
        SELECT
          CASE
            WHEN path = '/' THEN 'beranda'
            WHEN path LIKE '/cari%' OR path LIKE '/bandingkan%' OR path LIKE '/rekomendasi%' THEN 'cari'
            WHEN path LIKE '/formasi/%' THEN 'detail_formasi'
            WHEN path LIKE '/instansi%' THEN 'instansi'
            WHEN path LIKE '/jurusan%' OR path LIKE '/jabatan%' OR path LIKE '/lokasi%' THEN 'direktori'
            WHEN path LIKE '/statistik%' THEN 'statistik'
            WHEN path LIKE '/padanan%' THEN 'padanan'
            WHEN path LIKE '/tryout%' OR path LIKE '/latihan%' THEN 'tryout'
            WHEN path LIKE '/paket%' OR path LIKE '/checkout%' THEN 'paket'
            WHEN path LIKE '/dashboard%' OR path LIKE '/masuk%' OR path LIKE '/daftar%' THEN 'akun'
            WHEN path LIKE '/informasi%' OR path LIKE '/timeline%' OR path LIKE '/panduan%' OR path LIKE '/sanggah%' OR path LIKE '/faq%' THEN 'informasi'
            ELSE 'lainnya'
          END AS grp,
          COUNT(*)::text AS views,
          COUNT(DISTINCT visitor_hash)::text AS uniq
        FROM app_page_views
        WHERE created_at >= ${rangeStartIso}::timestamptz
        GROUP BY 1
        ORDER BY COUNT(*) DESC
      `),
      db.execute<{ visit: string; explore: string; engage: string; convert: string }>(sql`
        SELECT
          COUNT(DISTINCT visitor_hash)::text AS visit,
          COUNT(DISTINCT visitor_hash) FILTER (
            WHERE path LIKE '/cari%' OR path LIKE '/formasi/%' OR path LIKE '/instansi%'
               OR path LIKE '/jurusan%' OR path LIKE '/jabatan%' OR path LIKE '/lokasi%'
               OR path LIKE '/bandingkan%' OR path LIKE '/rekomendasi%'
               OR path LIKE '/statistik%' OR path LIKE '/padanan%'
          )::text AS explore,
          COUNT(DISTINCT visitor_hash) FILTER (
            WHERE path LIKE '/tryout%' OR path LIKE '/latihan%'
               OR path LIKE '/daftar%' OR path LIKE '/masuk%' OR path LIKE '/dashboard%'
          )::text AS engage,
          COUNT(DISTINCT visitor_hash) FILTER (
            WHERE path LIKE '/paket%' OR path LIKE '/checkout%'
          )::text AS convert
        FROM app_page_views
        WHERE created_at >= ${rangeStartIso}::timestamptz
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
        ORDER BY COUNT(DISTINCT visitor_hash) DESC, COUNT(*) DESC
        LIMIT 8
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
    const f = funnelRes[0];
    const dailyMap = new Map(
      dailyRes.map((r) => [r.day_key, { views: Number(r.views || 0), uniq: Number(r.uniq || 0) }]),
    );
    const hourlyMap = new Map(
      hourlyRes.map((r) => [r.hour_key, { views: Number(r.views || 0), uniq: Number(r.uniq || 0) }]),
    );
    const devices = { mobile: 0, desktop: 0, tablet: 0 };
    for (const row of devRes) {
      if (row.device === "mobile") devices.mobile = Number(row.uniq || 0);
      else if (row.device === "tablet") devices.tablet = Number(row.uniq || 0);
      else devices.desktop += Number(row.uniq || 0);
    }

    const result: VisitorAnalyticsSummary = {
      storageMode: "postgres",
      days,
      activeNow5m: Number(activeRes[0]?.active_5m || 0),
      todayUnique: Number(s?.today_unique || 0),
      todayViews: Number(s?.today_views || 0),
      yesterdayUnique: Number(s?.yest_unique || 0),
      yesterdayViews: Number(s?.yest_views || 0),
      last7dUnique: Number(s?.d7_unique || 0),
      last7dViews: Number(s?.d7_views || 0),
      prev7dUnique: Number(s?.prev7_unique || 0),
      prev7dViews: Number(s?.prev7_views || 0),
      last30dUnique: Number(s?.d30_unique || 0),
      last30dViews: Number(s?.d30_views || 0),
      rangeUnique: Number(s?.range_unique || 0),
      rangeViews: Number(s?.range_views || 0),
      allTimeUnique: Number(s?.d30_unique || 0),
      allTimeViews: Number(s?.d30_views || 0),
      daily: dateKeys.map((dk) => ({
        date: dk,
        label: formatWibShortLabel(dk),
        uniqueVisitors: dailyMap.get(dk)?.uniq ?? 0,
        pageViews: dailyMap.get(dk)?.views ?? 0,
      })),
      hourly: hourKeys.map((hk) => ({
        hourKey: hk,
        label: formatWibHourLabel(hk),
        uniqueVisitors: hourlyMap.get(hk)?.uniq ?? 0,
        pageViews: hourlyMap.get(hk)?.views ?? 0,
      })),
      topPages: pagesRes.map((r) => ({
        path: r.path,
        views: Number(r.views || 0),
        uniqueVisitors: Number(r.uniq || 0),
      })),
      topPageGroups: groupsRes.map((r) => {
        const meta = PAGE_GROUP_META[r.grp] ?? PAGE_GROUP_META.lainnya;
        return {
          group: r.grp,
          label: meta.label,
          samplePath: meta.samplePath,
          views: Number(r.views || 0),
          uniqueVisitors: Number(r.uniq || 0),
        };
      }),
      funnel: buildFunnel(
        Number(f?.visit || 0),
        Number(f?.explore || 0),
        Number(f?.engage || 0),
        Number(f?.convert || 0),
      ),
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
          isActive5m: Number.isFinite(ts) && ts >= fiveMinsMs,
        };
      }),
      generatedAt: new Date(nowMs).toISOString(),
    };

    summaryCache.set(days, { expiresAt: nowMs + SUMMARY_CACHE_TTL_MS, data: result });
    return result;
  }

  // Fallback lokal (.data/page-views.json)
  const records = await readLocalRecords();

  const allUniq = new Set<string>();
  const d30Uniq = new Set<string>();
  const d7Uniq = new Set<string>();
  const prev7Uniq = new Set<string>();
  const todayUniq = new Set<string>();
  const yestUniq = new Set<string>();
  const rangeUniq = new Set<string>();
  const active5m = new Set<string>();

  const funnelExplore = new Set<string>();
  const funnelEngage = new Set<string>();
  const funnelConvert = new Set<string>();

  let d30Views = 0;
  let d7Views = 0;
  let prev7Views = 0;
  let todayViews = 0;
  let yestViews = 0;
  let rangeViews = 0;

  const dailyBuckets = new Map<string, { views: number; uniq: Set<string> }>();
  const hourlyBuckets = new Map<string, { views: number; uniq: Set<string> }>();
  const pageBuckets = new Map<string, { views: number; uniq: Set<string> }>();
  const groupBuckets = new Map<string, { views: number; uniq: Set<string> }>();
  const refBuckets = new Map<string, { views: number; uniq: Set<string> }>();
  const deviceSets = { mobile: new Set<string>(), desktop: new Set<string>(), tablet: new Set<string>() };

  for (const r of records) {
    const ts = new Date(r.createdAt).getTime();
    if (!Number.isFinite(ts)) continue;
    allUniq.add(r.visitorHash);
    const dk = toWibDateKey(ts);

    if (ts >= fiveMinsMs) active5m.add(r.visitorHash);
    if (ts >= thirtyDaysStartMs) {
      d30Views += 1;
      d30Uniq.add(r.visitorHash);
    }
    if (ts >= sevenDaysStartMs) {
      d7Views += 1;
      d7Uniq.add(r.visitorHash);
    } else if (ts >= prev7dStartMs) {
      prev7Views += 1;
      prev7Uniq.add(r.visitorHash);
    }
    if (ts >= todayStartMs) {
      todayViews += 1;
      todayUniq.add(r.visitorHash);
    } else if (ts >= yesterdayStartMs) {
      yestViews += 1;
      yestUniq.add(r.visitorHash);
    }

    if (ts >= hourlyStartMs) {
      const hk = toWibHourKey(ts);
      const hbkt = hourlyBuckets.get(hk) ?? { views: 0, uniq: new Set<string>() };
      hbkt.views += 1;
      hbkt.uniq.add(r.visitorHash);
      hourlyBuckets.set(hk, hbkt);
    }

    if (ts >= rangeStartMs) {
      rangeViews += 1;
      rangeUniq.add(r.visitorHash);

      const dbkt = dailyBuckets.get(dk) ?? { views: 0, uniq: new Set<string>() };
      dbkt.views += 1;
      dbkt.uniq.add(r.visitorHash);
      dailyBuckets.set(dk, dbkt);

      const pbkt = pageBuckets.get(r.path) ?? { views: 0, uniq: new Set<string>() };
      pbkt.views += 1;
      pbkt.uniq.add(r.visitorHash);
      pageBuckets.set(r.path, pbkt);

      const grp = classifyPageGroup(r.path);
      const gbkt = groupBuckets.get(grp) ?? { views: 0, uniq: new Set<string>() };
      gbkt.views += 1;
      gbkt.uniq.add(r.visitorHash);
      groupBuckets.set(grp, gbkt);

      if (isExplorePath(r.path)) funnelExplore.add(r.visitorHash);
      if (isEngagePath(r.path)) funnelEngage.add(r.visitorHash);
      if (isConvertPath(r.path)) funnelConvert.add(r.visitorHash);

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

  const result: VisitorAnalyticsSummary = {
    storageMode: "local",
    days,
    activeNow5m: active5m.size,
    todayUnique: todayUniq.size,
    todayViews,
    yesterdayUnique: yestUniq.size,
    yesterdayViews: yestViews,
    last7dUnique: d7Uniq.size,
    last7dViews: d7Views,
    prev7dUnique: prev7Uniq.size,
    prev7dViews: prev7Views,
    last30dUnique: d30Uniq.size,
    last30dViews: d30Views,
    rangeUnique: rangeUniq.size,
    rangeViews,
    allTimeUnique: allUniq.size,
    allTimeViews: records.length,
    daily: dateKeys.map((dk) => ({
      date: dk,
      label: formatWibShortLabel(dk),
      uniqueVisitors: dailyBuckets.get(dk)?.uniq.size ?? 0,
      pageViews: dailyBuckets.get(dk)?.views ?? 0,
    })),
    hourly: hourKeys.map((hk) => ({
      hourKey: hk,
      label: formatWibHourLabel(hk),
      uniqueVisitors: hourlyBuckets.get(hk)?.uniq.size ?? 0,
      pageViews: hourlyBuckets.get(hk)?.views ?? 0,
    })),
    topPages: [...pageBuckets.entries()]
      .map(([p, v]) => ({ path: p, views: v.views, uniqueVisitors: v.uniq.size }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 15),
    topPageGroups: [...groupBuckets.entries()]
      .map(([grp, v]) => {
        const meta = PAGE_GROUP_META[grp] ?? PAGE_GROUP_META.lainnya;
        return {
          group: grp,
          label: meta.label,
          samplePath: meta.samplePath,
          views: v.views,
          uniqueVisitors: v.uniq.size,
        };
      })
      .sort((a, b) => b.views - a.views),
    funnel: buildFunnel(rangeUniq.size, funnelExplore.size, funnelEngage.size, funnelConvert.size),
    topReferrers: [...refBuckets.entries()]
      .map(([source, v]) => ({ source, views: v.views, uniqueVisitors: v.uniq.size }))
      .sort((a, b) => b.uniqueVisitors - a.uniqueVisitors || b.views - a.views)
      .slice(0, 8),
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

  summaryCache.set(days, { expiresAt: nowMs + SUMMARY_CACHE_TTL_MS, data: result });
  return result;
}
