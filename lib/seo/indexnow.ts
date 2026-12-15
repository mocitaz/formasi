import { PANDUAN_ARTICLES } from "@/data/panduan-cpns";
import { SITE_URL } from "@/lib/site";

export const DEFAULT_INDEXNOW_KEY = "portalcpns2026indexnowkey9a4f8c1e";

export function getIndexNowConfig() {
  const key = process.env.INDEXNOW_KEY?.trim() || DEFAULT_INDEXNOW_KEY;
  const host = new URL(SITE_URL).host;
  const keyLocation = `${SITE_URL}/${key}.txt`;
  return { key, host, keyLocation };
}

export function getDefaultIndexNowPaths(): string[] {
  return [
    "/",
    "/tryout",
    "/latihan",
    "/cari",
    "/informasi",
    "/statistik",
    "/paket",
    "/instansi",
    "/jurusan",
    "/jabatan",
    "/panduan",
    ...PANDUAN_ARTICLES.map((a) => `/panduan/${a.slug}`),
  ];
}

export async function pingIndexNow(rawPaths?: string[]): Promise<{
  ok: boolean;
  status: number;
  submittedCount: number;
  urls: string[];
  message: string;
}> {
  const { key, host, keyLocation } = getIndexNowConfig();
  const paths = (rawPaths && rawPaths.length > 0 ? rawPaths : getDefaultIndexNowPaths())
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 100);

  const urls = paths.map((p) =>
    p.startsWith("http://") || p.startsWith("https://") ? p : `${SITE_URL}${p.startsWith("/") ? p : `/${p}`}`,
  );

  if (urls.length === 0) {
    return { ok: false, status: 400, submittedCount: 0, urls: [], message: "Tidak ada URL untuk dikirim." };
  }

  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host,
        key,
        keyLocation,
        urlList: urls,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    // IndexNow mengembalikan 200 (OK) atau 202 (Accepted)
    const ok = res.status === 200 || res.status === 202;
    return {
      ok,
      status: res.status,
      submittedCount: ok ? urls.length : 0,
      urls,
      message: ok
        ? `${urls.length} URL berhasil dikirim ke IndexNow (Bing, Yandex & ChatGPT Search).`
        : `IndexNow mengembalikan status ${res.status}. Pastikan file ${keyLocation} sudah live di production.`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      submittedCount: 0,
      urls,
      message: err instanceof Error ? err.message : "Gagal menghubungi api.indexnow.org.",
    };
  }
}
