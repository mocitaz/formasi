import { PANDUAN_ARTICLES } from "@/data/panduan-cpns";
import type { Dataset } from "./data";
import { SITE_URL } from "./site";
import type { TryoutPackage } from "./tryout/taxonomy";
import type { Formasi } from "./types";
import { wildcardSlug } from "./wildcard";

/** Nama berkas sitemap per jenis halaman. Dipisah supaya laporan indeks di Search Console terbaca per jenis. */
export const SITEMAP_NAMES = ["halaman", "tryout", "instansi", "jurusan", "jabatan", "lokasi", "formasi"] as const;
export type SitemapName = (typeof SITEMAP_NAMES)[number];

export type SitemapEntry = { path: string; lastmod?: string };

const STATIC_PATHS = [
  "/", "/informasi", "/tryout", "/latihan", "/skb", "/cari", "/statistik", "/rekomendasi", "/paket",
  "/instansi", "/jurusan", "/jabatan", "/panduan", "/sanggah", "/faq", "/tentang",
];

/** Tanggal perubahan terbaru per kunci. Halaman agregat hanya "berubah" saat salah satu formasinya berubah. */
function latestBy(list: Formasi[], keys: (f: Formasi) => Iterable<string>): Map<string, string> {
  const out = new Map<string, string>();
  for (const f of list) {
    for (const k of keys(f)) {
      const prev = out.get(k);
      if (!prev || f.lastChanged > prev) out.set(k, f.lastChanged);
    }
  }
  return out;
}

export function buildSitemap(name: SitemapName, ds: Dataset, packages: TryoutPackage[]): SitemapEntry[] {
  switch (name) {
    // Tanpa lastmod: kita tidak melacak kapan isinya berubah, dan tanggal karangan membuat Google mengabaikan semuanya
    case "halaman":
      return [...STATIC_PATHS, ...PANDUAN_ARTICLES.map((a) => `/panduan/${a.slug}`)].map((path) => ({ path }));
    case "tryout":
      return packages.filter((p) => p.status === "PUBLISHED").map((p) => ({ path: `/tryout/${p.slug}` }));
    case "instansi": {
      const last = latestBy(ds.list, (f) => [f.instansi.slug]);
      return ds.instansi.map((i) => ({ path: `/instansi/${i.slug}`, lastmod: last.get(i.slug) }));
    }
    case "jurusan": {
      const last = latestBy(ds.list, (f) => [...f.prodi.map((p) => p.slug), ...f.terbukaSemuaJurusan.map(wildcardSlug)]);
      return [...ds.wildcard.map((w) => wildcardSlug(w.jenjang)), ...ds.prodi.map((p) => p.slug)].map((slug) => ({
        path: `/jurusan/${slug}`,
        lastmod: last.get(slug),
      }));
    }
    case "jabatan": {
      const last = latestBy(ds.list, (f) => [f.jabatan.slug]);
      return ds.jabatan.map((j) => ({ path: `/jabatan/${j.slug}`, lastmod: last.get(j.slug) }));
    }
    case "lokasi": {
      const last = latestBy(ds.list, (f) => [f.lokasi.slug]);
      return ds.lokasi.filter((l) => l.tipe !== "unit").map((l) => ({ path: `/lokasi/${l.slug}`, lastmod: last.get(l.slug) }));
    }
    case "formasi":
      return ds.list.map((f) => ({ path: `/formasi/${f.id}`, lastmod: f.lastChanged }));
  }
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const row = (tag: string, loc: string, lastmod?: string) =>
  `<${tag}><loc>${esc(`${SITE_URL}${loc}`)}</loc>${lastmod ? `<lastmod>${new Date(lastmod).toISOString()}</lastmod>` : ""}</${tag}>`;

const HEAD = '<?xml version="1.0" encoding="UTF-8"?>\n';
const NS = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';

export function sitemapXml(entries: SitemapEntry[]): string {
  return `${HEAD}<urlset ${NS}>\n${entries.map((e) => row("url", e.path, e.lastmod)).join("\n")}\n</urlset>\n`;
}

export function sitemapIndexXml(): string {
  return `${HEAD}<sitemapindex ${NS}>\n${SITEMAP_NAMES.map((n) => row("sitemap", `/sitemaps/${n}.xml`)).join("\n")}\n</sitemapindex>\n`;
}

export const SITEMAP_HEADERS = {
  "Content-Type": "application/xml; charset=utf-8",
  "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
};
