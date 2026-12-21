import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { sql } from "drizzle-orm";
import { getDataset } from "@/lib/data";
import { getDb, isDbConfigured } from "@/lib/db";
import { SITE_URL } from "@/lib/site";
import { buildSitemap, SITEMAP_NAMES, type SitemapName } from "@/lib/sitemap";
import { readBankStore } from "@/lib/tryout/bank";
import { buildSeoAdvisor, type SeoAdvisorReport } from "./advisor";

export type SeoSitemapItem = {
  name: SitemapName;
  label: string;
  url: string;
  count: number;
};

export type SeoPageAudit = {
  path: string;
  status: number;
  title: string;
  titleLen: number;
  description: string;
  descLen: number;
  canonical: string | null;
  hasOgImage: boolean;
  hasJsonLd: boolean;
  score: number;
  issues: string[];
};

export type SeoOrganicDaily = {
  date: string;
  label: string;
  searchUnique: number;
  aiUnique: number;
};

export type SeoOrganicLanding = {
  path: string;
  views: number;
  uniqueVisitors: number;
};

export type SeoOrganicSource = {
  source: string;
  kind: "search" | "ai";
  uniqueVisitors: number;
  views: number;
};

export type GscQueryRow = {
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};

export type GscSummary =
  | { configured: false; siteUrl: string }
  | {
      configured: true;
      siteUrl: string;
      days: number;
      clicks: number;
      impressions: number;
      ctr: number;
      position: number;
      topQueries: GscQueryRow[];
      quickWins: GscQueryRow[];
      error?: string;
    };

export type SeoMonitorSummary = {
  siteUrl: string;
  days: number;
  healthScore: number;
  totalIndexableUrls: number;
  robotsOk: boolean;
  sitemapOk: boolean;
  sitemaps: SeoSitemapItem[];
  audits: SeoPageAudit[];
  organic: {
    totalSearchUnique: number;
    totalAiUnique: number;
    daily: SeoOrganicDaily[];
    sources: SeoOrganicSource[];
    topLandingPages: SeoOrganicLanding[];
  };
  gsc: GscSummary;
  advisor: SeoAdvisorReport;
  generatedAt: string;
};

const SEARCH_SOURCES = new Set(["Google", "Bing", "Yahoo", "DuckDuckGo"]);
const AI_SOURCES = new Set(["ChatGPT", "Perplexity"]);
const ALL_ORGANIC_SOURCES = [...SEARCH_SOURCES, ...AI_SOURCES];

const SITEMAP_LABELS: Record<SitemapName, string> = {
  halaman: "Halaman Utama & Panduan",
  tryout: "Paket Tryout CAT",
  instansi: "Direktori Instansi",
  jabatan: "Direktori Jabatan",
  lokasi: "Direktori Lokasi",
};

const KEY_AUDIT_PATHS = ["/", "/tryout", "/cari", "/informasi", "/statistik", "/panduan", "/instansi"];
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const MONTH_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const LOCAL_PV_FILE = path.join(process.cwd(), ".data", "page-views.json");

let auditCache: { at: number; origin: string; robotsOk: boolean; sitemapOk: boolean; audits: SeoPageAudit[] } | null = null;
let gscCache: { at: number; days: number; data: GscSummary } | null = null;

function toWibDateKey(ms: number): string {
  const d = new Date(ms + WIB_OFFSET_MS);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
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

function decodeHtml(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export async function auditSinglePath(origin: string, rawPath: string): Promise<SeoPageAudit> {
  const cleanPath = rawPath.startsWith("/") ? rawPath.split("#")[0] : `/${rawPath}`;
  const url = `${origin.replace(/\/+$/, "")}${cleanPath}`;
  try {
    const res = await fetch(url, {
      cache: "no-store",
      headers: { "user-agent": "PortalCPNS-SEO-Auditor/1.0" },
      signal: AbortSignal.timeout(15_000),
    });
    const html = res.ok ? await res.text() : "";
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? decodeHtml(titleMatch[1]) : "";

    const descMatch =
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ??
      html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
    const description = descMatch ? decodeHtml(descMatch[1]) : "";

    const canonMatch =
      html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i) ??
      html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i);
    const canonical = canonMatch ? canonMatch[1].trim() : null;

    const hasOgImage = /<meta[^>]+property=["']og:image["'][^>]+content=["'][^"']+["']/i.test(html);
    const hasJsonLd = /<script[^>]+type=["']application\/ld\+json["'][^>]*>/i.test(html);

    const issues: string[] = [];
    let score = 100;
    if (res.status !== 200) {
      issues.push(`Status HTTP ${res.status}`);
      score -= 45;
    }
    if (!title) {
      issues.push("Tag <title> kosong");
      score -= 25;
    } else if (title.length < 25) {
      issues.push("Title terlalu pendek (< 25 karakter)");
      score -= 8;
    } else if (title.length > 68) {
      issues.push("Title kepanjangan (> 68 karakter, rawan terpotong di Google)");
      score -= 6;
    }
    if (!description) {
      issues.push("Meta description kosong");
      score -= 20;
    } else if (description.length < 70) {
      issues.push("Meta description terlalu pendek (< 70 karakter)");
      score -= 6;
    } else if (description.length > 165) {
      issues.push("Meta description kepanjangan (> 165 karakter)");
      score -= 5;
    }
    if (!canonical) {
      issues.push("Belum ada rel=canonical");
      score -= 10;
    }
    if (!hasOgImage) {
      issues.push("Belum ada og:image");
      score -= 8;
    }

    return {
      path: cleanPath,
      status: res.status,
      title,
      titleLen: title.length,
      description,
      descLen: description.length,
      canonical,
      hasOgImage,
      hasJsonLd,
      score: Math.max(0, score),
      issues,
    };
  } catch {
    return {
      path: cleanPath,
      status: 0,
      title: "",
      titleLen: 0,
      description: "",
      descLen: 0,
      canonical: null,
      hasOgImage: false,
      hasJsonLd: false,
      score: 0,
      issues: ["Gagal mengambil halaman (timeout/network)"],
    };
  }
}

async function runTechnicalAudits(origin: string, forceRefresh: boolean) {
  if (!forceRefresh && auditCache && auditCache.origin === origin && Date.now() - auditCache.at < 5 * 60_000) {
    return auditCache;
  }

  const checkOk = async (p: string) => {
    try {
      const r = await fetch(`${origin.replace(/\/+$/, "")}${p}`, {
        method: "GET",
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
      return r.ok;
    } catch {
      return false;
    }
  };

  const [robotsOk, sitemapOk] = await Promise.all([checkOk("/robots.txt"), checkOk("/sitemap.xml")]);
  // Audit dalam 2 batch kecil (4 halaman) agar tidak membebani cold-compile dev server
  const firstBatch = await Promise.all(KEY_AUDIT_PATHS.slice(0, 4).map((p) => auditSinglePath(origin, p)));
  const secondBatch = await Promise.all(KEY_AUDIT_PATHS.slice(4).map((p) => auditSinglePath(origin, p)));
  const audits = [...firstBatch, ...secondBatch];

  const result = { at: Date.now(), origin, robotsOk, sitemapOk, audits };
  if (robotsOk && sitemapOk && audits.every((a) => a.status > 0)) {
    auditCache = result;
  }
  return result;
}

async function getOrganicTraffic(days: number) {
  const nowMs = Date.now();
  const dateKeys = buildDateRangeKeys(days, nowMs);
  const rangeStartIso = new Date(nowMs - days * 86_400_000).toISOString();

  if (isDbConfigured()) {
    const db = getDb();
    try {
      const [dailyRes, srcRes, pageRes] = await Promise.all([
        db.execute<{ day_key: string; referrer: string; uniq: string }>(sql`
          SELECT
            to_char(created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS day_key,
            referrer,
            COUNT(DISTINCT visitor_hash)::text AS uniq
          FROM app_page_views
          WHERE created_at >= ${rangeStartIso}::timestamptz
            AND referrer IN ('Google', 'Bing', 'Yahoo', 'DuckDuckGo', 'ChatGPT', 'Perplexity')
          GROUP BY 1, 2
          ORDER BY 1 ASC
        `),
        db.execute<{ source: string; views: string; uniq: string }>(sql`
          SELECT
            referrer AS source,
            COUNT(*)::text AS views,
            COUNT(DISTINCT visitor_hash)::text AS uniq
          FROM app_page_views
          WHERE created_at >= ${rangeStartIso}::timestamptz
            AND referrer IN ('Google', 'Bing', 'Yahoo', 'DuckDuckGo', 'ChatGPT', 'Perplexity')
          GROUP BY referrer
          ORDER BY COUNT(DISTINCT visitor_hash) DESC
        `),
        db.execute<{ path: string; views: string; uniq: string }>(sql`
          SELECT
            path,
            COUNT(*)::text AS views,
            COUNT(DISTINCT visitor_hash)::text AS uniq
          FROM app_page_views
          WHERE created_at >= ${rangeStartIso}::timestamptz
            AND referrer IN ('Google', 'Bing', 'Yahoo', 'DuckDuckGo', 'ChatGPT', 'Perplexity')
          GROUP BY path
          ORDER BY COUNT(DISTINCT visitor_hash) DESC, COUNT(*) DESC
          LIMIT 10
        `),
      ]);

      const dailyMap = new Map<string, { search: number; ai: number }>();
      for (const r of dailyRes) {
        const cur = dailyMap.get(r.day_key) ?? { search: 0, ai: 0 };
        const n = Number(r.uniq || 0);
        if (AI_SOURCES.has(r.referrer)) cur.ai += n;
        else cur.search += n;
        dailyMap.set(r.day_key, cur);
      }

      const sources: SeoOrganicSource[] = srcRes.map((r) => ({
        source: r.source,
        kind: AI_SOURCES.has(r.source) ? "ai" : "search",
        uniqueVisitors: Number(r.uniq || 0),
        views: Number(r.views || 0),
      }));

      return {
        totalSearchUnique: sources.filter((s) => s.kind === "search").reduce((a, b) => a + b.uniqueVisitors, 0),
        totalAiUnique: sources.filter((s) => s.kind === "ai").reduce((a, b) => a + b.uniqueVisitors, 0),
        daily: dateKeys.map((dk) => ({
          date: dk,
          label: formatWibShortLabel(dk),
          searchUnique: dailyMap.get(dk)?.search ?? 0,
          aiUnique: dailyMap.get(dk)?.ai ?? 0,
        })),
        sources,
        topLandingPages: pageRes.map((p) => ({
          path: p.path,
          views: Number(p.views || 0),
          uniqueVisitors: Number(p.uniq || 0),
        })),
      };
    } catch {
      /* fallback ke kosong jika tabel belum ada */
    }
  }

  // Fallback lokal (.data/page-views.json)
  let records: { path: string; visitorHash: string; referrer: string; createdAt: string }[] = [];
  try {
    const raw = await fs.readFile(LOCAL_PV_FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) records = parsed as typeof records;
  } catch {
    records = [];
  }

  const rangeStartMs = nowMs - days * 86_400_000;
  const dailySets = new Map<string, { search: Set<string>; ai: Set<string> }>();
  const srcBuckets = new Map<string, { views: number; uniq: Set<string> }>();
  const pageBuckets = new Map<string, { views: number; uniq: Set<string> }>();

  for (const r of records) {
    if (!ALL_ORGANIC_SOURCES.includes(r.referrer)) continue;
    const ts = new Date(r.createdAt).getTime();
    if (!Number.isFinite(ts) || ts < rangeStartMs) continue;
    const dk = toWibDateKey(ts);

    const ds = dailySets.get(dk) ?? { search: new Set(), ai: new Set() };
    if (AI_SOURCES.has(r.referrer)) ds.ai.add(r.visitorHash);
    else ds.search.add(r.visitorHash);
    dailySets.set(dk, ds);

    const sb = srcBuckets.get(r.referrer) ?? { views: 0, uniq: new Set() };
    sb.views += 1;
    sb.uniq.add(r.visitorHash);
    srcBuckets.set(r.referrer, sb);

    const pb = pageBuckets.get(r.path) ?? { views: 0, uniq: new Set() };
    pb.views += 1;
    pb.uniq.add(r.visitorHash);
    pageBuckets.set(r.path, pb);
  }

  const sources: SeoOrganicSource[] = [...srcBuckets.entries()]
    .map(([source, v]) => ({
      source,
      kind: (AI_SOURCES.has(source) ? "ai" : "search") as "search" | "ai",
      uniqueVisitors: v.uniq.size,
      views: v.views,
    }))
    .sort((a, b) => b.uniqueVisitors - a.uniqueVisitors);

  const topLandingPages: SeoOrganicLanding[] = [...pageBuckets.entries()]
    .map(([p, v]) => ({ path: p, views: v.views, uniqueVisitors: v.uniq.size }))
    .sort((a, b) => b.uniqueVisitors - a.uniqueVisitors || b.views - a.views)
    .slice(0, 10);

  return {
    totalSearchUnique: sources.filter((s) => s.kind === "search").reduce((a, b) => a + b.uniqueVisitors, 0),
    totalAiUnique: sources.filter((s) => s.kind === "ai").reduce((a, b) => a + b.uniqueVisitors, 0),
    daily: dateKeys.map((dk) => ({
      date: dk,
      label: formatWibShortLabel(dk),
      searchUnique: dailySets.get(dk)?.search.size ?? 0,
      aiUnique: dailySets.get(dk)?.ai.size ?? 0,
    })),
    sources,
    topLandingPages,
  };
}

/** Tarik data Google Search Console API (opsional, aktif otomatis bila GSC_SERVICE_ACCOUNT_JSON diset). */
async function fetchGscSummary(days: number, forceRefresh: boolean): Promise<GscSummary> {
  const siteUrl = process.env.GSC_SITE_URL?.trim() || `${SITE_URL}/`;
  const rawCred = process.env.GSC_SERVICE_ACCOUNT_JSON?.trim();
  if (!rawCred) return { configured: false, siteUrl };

  if (!forceRefresh && gscCache && gscCache.days === days && Date.now() - gscCache.at < 6 * 3600_000) {
    return gscCache.data;
  }

  try {
    const jsonText = rawCred.startsWith("{") ? rawCred : Buffer.from(rawCred, "base64").toString("utf8");
    const cred = JSON.parse(jsonText) as { client_email: string; private_key: string };
    if (!cred.client_email || !cred.private_key) throw new Error("Kredensial service account tidak lengkap.");

    const nowSec = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
    const claim = Buffer.from(
      JSON.stringify({
        iss: cred.client_email,
        scope: "https://www.googleapis.com/auth/webmasters.readonly",
        aud: "https://oauth2.googleapis.com/token",
        exp: nowSec + 3600,
        iat: nowSec,
      }),
    ).toString("base64url");
    const signer = crypto.createSign("RSA-SHA256");
    signer.update(`${header}.${claim}`);
    const sig = signer.sign(cred.private_key, "base64url");
    const assertion = `${header}.${claim}.${sig}`;

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }),
      signal: AbortSignal.timeout(8000),
    });
    const tokenJson = (await tokenRes.json()) as { access_token?: string; error_description?: string };
    if (!tokenRes.ok || !tokenJson.access_token) {
      throw new Error(tokenJson.error_description || "Gagal autentikasi OAuth Google.");
    }

    const endDate = toWibDateKey(Date.now() - 2 * 86_400_000);
    const startDate = toWibDateKey(Date.now() - (days + 2) * 86_400_000);
    const apiUrl = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;

    const queryRes = await fetch(apiUrl, {
      method: "POST",
      headers: {
        authorization: `Bearer ${tokenJson.access_token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        startDate,
        endDate,
        dimensions: ["query"],
        rowLimit: 50,
      }),
      signal: AbortSignal.timeout(10000),
    });
    const queryJson = (await queryRes.json()) as {
      rows?: { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }[];
      error?: { message?: string };
    };
    if (!queryRes.ok) {
      throw new Error(queryJson.error?.message || `GSC API error (${queryRes.status})`);
    }

    const rows: GscQueryRow[] = (queryJson.rows ?? []).map((r) => ({
      query: r.keys[0] ?? "",
      clicks: Math.round(r.clicks),
      impressions: Math.round(r.impressions),
      ctr: Math.round(r.ctr * 1000) / 10,
      position: Math.round(r.position * 10) / 10,
    }));

    const clicks = rows.reduce((s, r) => s + r.clicks, 0);
    const impressions = rows.reduce((s, r) => s + r.impressions, 0);
    const ctr = impressions > 0 ? Math.round((clicks / impressions) * 1000) / 10 : 0;
    const position = rows.length > 0 ? Math.round((rows.reduce((s, r) => s + r.position, 0) / rows.length) * 10) / 10 : 0;

    const quickWins = rows
      .filter((r) => r.position >= 4 && r.position <= 15 && r.impressions >= 20)
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 12);

    const data: GscSummary = {
      configured: true,
      siteUrl,
      days,
      clicks,
      impressions,
      ctr,
      position,
      topQueries: rows.slice(0, 20),
      quickWins,
    };
    gscCache = { at: Date.now(), days, data };
    return data;
  } catch (err) {
    return {
      configured: true,
      siteUrl,
      days,
      clicks: 0,
      impressions: 0,
      ctr: 0,
      position: 0,
      topQueries: [],
      quickWins: [],
      error: err instanceof Error ? err.message : "Gagal memuat data Google Search Console.",
    };
  }
}

export async function getSeoMonitorSummary({
  days = 14,
  origin,
  forceRefresh = false,
}: {
  days?: number;
  origin: string;
  forceRefresh?: boolean;
}): Promise<SeoMonitorSummary> {
  const safeDays = Math.max(7, Math.min(30, Math.round(days)));

  const [ds, store, tech, organic, gsc] = await Promise.all([
    getDataset(),
    readBankStore(),
    runTechnicalAudits(origin, forceRefresh),
    getOrganicTraffic(safeDays),
    fetchGscSummary(safeDays, forceRefresh),
  ]);

  const sitemaps: SeoSitemapItem[] = SITEMAP_NAMES.map((name) => {
    const entries = buildSitemap(name, ds, store.packages);
    return {
      name,
      label: SITEMAP_LABELS[name],
      url: `/sitemaps/${name}.xml`,
      count: entries.length,
    };
  });

  const totalIndexableUrls = sitemaps.reduce((s, x) => s + x.count, 0);
  const avgAudit = tech.audits.length > 0 ? tech.audits.reduce((s, a) => s + a.score, 0) / tech.audits.length : 0;
  const infraBonus = (tech.robotsOk ? 5 : 0) + (tech.sitemapOk ? 5 : 0);
  const healthScore = Math.min(100, Math.round(avgAudit * 0.9 + infraBonus));

  const baseSummary: Omit<SeoMonitorSummary, "advisor"> = {
    siteUrl: SITE_URL,
    days: safeDays,
    healthScore,
    totalIndexableUrls,
    robotsOk: tech.robotsOk,
    sitemapOk: tech.sitemapOk,
    sitemaps,
    audits: tech.audits,
    organic,
    gsc,
    generatedAt: new Date().toISOString(),
  };

  return {
    ...baseSummary,
    advisor: buildSeoAdvisor(baseSummary),
  };
}
