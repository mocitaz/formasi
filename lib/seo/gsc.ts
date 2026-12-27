import { SITE_URL } from "@/lib/site";
import type { PageTrend } from "./opportunities";

type Metrics = { clicks: number; impressions: number; ctr: number; position: number };
type ApiRow = Metrics & { keys?: string[] };
export type GscQueryRow = Metrics & { query: string; path?: string };

export function reportPeriod(days: number, now = Date.now()) {
  // GSC uses inclusive Pacific dates. Leave two days for reporting latency.
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Los_Angeles" }).format(now);
  const ago = (n: number) => new Date(Date.parse(today) - n * 86400000).toISOString().slice(0, 10);
  return { startDate: ago(days + 1), endDate: ago(2) };
}

function sitePath(page?: string): string | null {
  try {
    const url = new URL(page ?? "");
    return url.origin === new URL(SITE_URL).origin && !url.search && !url.hash ? url.pathname : null;
  } catch {
    return null;
  }
}

function metrics(row?: ApiRow): Metrics {
  return {
    clicks: row?.clicks ?? 0,
    impressions: row?.impressions ?? 0,
    ctr: Math.round((row?.ctr ?? 0) * 1000) / 10,
    position: Math.round((row?.position ?? 0) * 10) / 10,
  };
}

function opportunity(row: ApiRow): GscQueryRow[] {
  const [query, page] = row.keys ?? [];
  if (!query || !page || row.impressions < 20 || row.ctr >= 0.03 || row.position < 1 || row.position > 15) return [];
  const path = sitePath(page);
  return path && /^\/(jabatan|instansi)\/[a-z0-9-]+$/.test(path) ? [{ query, path, ...metrics(row) }] : [];
}

export async function readSearchAnalytics(apiUrl: string, token: string, days: number) {
  const period = reportPeriod(days);
  const previous = reportPeriod(days, Date.now() - days * 86400000);
  async function read(dimensions: string[], rowLimit: number, range = period): Promise<ApiRow[]> {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        ...range, dimensions, rowLimit,
      }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`GSC API error (${response.status})`);
    const result = await response.json() as { rows?: ApiRow[] };
    return result.rows ?? [];
  }

  // Diurutkan Google menurut klik, jadi batasnya besar supaya kueri tanpa klik tetap terbaca
  const [totals, queries, pairs, pages, before] = await Promise.all([
    read([], 1), read(["query"], 500), read(["query", "page"], 5000), read(["page"], 1000), read(["page"], 1000, previous),
  ]);
  const prevByPath = new Map(before.map((row) => [sitePath(row.keys?.[0]), metrics(row)]));
  const pageTrends: PageTrend[] = pages.flatMap((row) => {
    const path = sitePath(row.keys?.[0]);
    if (!path) return [];
    const prev = prevByPath.get(path);
    prevByPath.delete(path);
    return [{ path, ...metrics(row), prevClicks: prev?.clicks ?? 0, prevPosition: prev?.position ?? null }];
  });
  // Halaman yang hilang sama sekali dari Google juga termasuk penurunan
  for (const [path, prev] of prevByPath) {
    if (path) pageTrends.push({ path, clicks: 0, impressions: 0, ctr: 0, position: 0, prevClicks: prev.clicks, prevPosition: prev.position });
  }
  const rows = queries.map((r) => ({ query: r.keys?.[0] ?? "", ...metrics(r) }));
  const byImpressions = (a: Metrics, b: Metrics) => b.impressions - a.impressions;
  return {
    ...period,
    ...metrics(totals[0]),
    pairs: pairs.flatMap((row) => {
      const path = sitePath(row.keys?.[1]);
      return path && row.keys?.[0] && row.impressions >= 5 ? [{ query: row.keys[0], path, ...metrics(row) }] : [];
    }),
    pageTrends,
    topQueries: rows.slice(0, 20),
    quickWins: pairs.flatMap(opportunity).sort(byImpressions).slice(0, 12),
    majorQueries: rows.filter((r) => r.impressions >= 20 && /\b(jurusan|prodi|lulusan|s[- ]?[12]|d[- ]?(3|4|iii|iv))\b/i.test(r.query))
      .sort(byImpressions).slice(0, 12),
  };
}
