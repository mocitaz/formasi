import { SITE_URL } from "@/lib/site";

type Metrics = { clicks: number; impressions: number; ctr: number; position: number };
type ApiRow = Metrics & { keys?: string[] };
export type GscQueryRow = Metrics & { query: string; path?: string };

export function reportPeriod(days: number, now = Date.now()) {
  // GSC uses inclusive Pacific dates. Leave two days for reporting latency.
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Los_Angeles" }).format(now);
  const ago = (n: number) => new Date(Date.parse(today) - n * 86400000).toISOString().slice(0, 10);
  return { startDate: ago(days + 1), endDate: ago(2) };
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
  try {
    const url = new URL(page);
    if (url.origin !== new URL(SITE_URL).origin || !/^\/(jabatan|instansi)\/[a-z0-9-]+$/.test(url.pathname) || url.search || url.hash) return [];
    return [{ query, path: url.pathname, ...metrics(row) }];
  } catch {
    return [];
  }
}

export async function readSearchAnalytics(apiUrl: string, token: string, days: number) {
  const period = reportPeriod(days);
  async function read(dimensions: string[], rowLimit: number, pages = false): Promise<ApiRow[]> {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        ...period, dimensions, rowLimit,
        dimensionFilterGroups: pages ? [{ filters: [
          { dimension: "page", operator: "includingRegex", expression: "/(jabatan|instansi)/" },
        ] }] : undefined,
      }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`GSC API error (${response.status})`);
    const result = await response.json() as { rows?: ApiRow[] };
    return result.rows ?? [];
  }

  const [totals, queries, pairs] = await Promise.all([
    read([], 1), read(["query"], 500), read(["query", "page"], 1000, true),
  ]);
  const rows = queries.map((r) => ({ query: r.keys?.[0] ?? "", ...metrics(r) }));
  const byImpressions = (a: Metrics, b: Metrics) => b.impressions - a.impressions;
  return {
    ...period,
    ...metrics(totals[0]),
    topQueries: rows.slice(0, 20),
    quickWins: pairs.flatMap(opportunity).sort(byImpressions).slice(0, 12),
    majorQueries: rows.filter((r) => r.impressions >= 20 && /\b(jurusan|prodi|lulusan|s[- ]?[12]|d[- ]?(3|4|iii|iv))\b/i.test(r.query))
      .sort(byImpressions).slice(0, 12),
  };
}
