import type { MetadataRoute } from "next";
import { PANDUAN_ARTICLES } from "@/data/panduan-cpns";
import { getDataset, getMeta } from "@/lib/data";
import { SITE_URL } from "@/lib/site";
import { wildcardSlug } from "@/lib/wildcard";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [ds, meta] = await Promise.all([getDataset(), getMeta()]);
  const lastModified = meta?.syncedAt ? new Date(meta.syncedAt) : new Date();
  const u = (path: string, priority: number, changeFrequency: "hourly" | "daily" | "weekly" = "daily") => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  });
  return [
    u("/", 1, "hourly"),
    u("/informasi", 0.95, "daily"),
    u("/tryout", 0.95, "daily"),
    u("/latihan", 0.9, "daily"),
    u("/skb", 0.9, "daily"),
    u("/cari", 0.9, "hourly"),
    u("/statistik", 0.9, "hourly"),
    u("/rekomendasi", 0.85, "hourly"),
    u("/paket", 0.85, "daily"),
    u("/instansi", 0.85, "daily"),
    u("/jurusan", 0.85, "daily"),
    u("/jabatan", 0.8, "daily"),
    u("/panduan", 0.85, "weekly"),
    ...PANDUAN_ARTICLES.map((a) => u(`/panduan/${a.slug}`, 0.8, "weekly")),
    u("/faq", 0.75, "weekly"),
    u("/tentang", 0.3, "weekly"),
    ...ds.instansi.map((i) => u(`/instansi/${i.slug}`, 0.85, "daily")),
    ...ds.wildcard.map((w) => u(`/jurusan/${wildcardSlug(w.jenjang)}`, 0.85, "daily")),
    ...ds.prodi.map((p) => u(`/jurusan/${p.slug}`, 0.8, "daily")),
    ...ds.jabatan.map((j) => u(`/jabatan/${j.slug}`, 0.75, "daily")),
    ...ds.lokasi.filter((l) => l.tipe !== "unit").map((l) => u(`/lokasi/${l.slug}`, 0.65, "daily")),
    ...ds.list.map((f) => ({ ...u(`/formasi/${f.id}`, 0.55, "daily"), lastModified: new Date(f.lastChanged) })),
  ];
}
