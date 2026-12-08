import type { MetadataRoute } from "next";
import { getDataset, getMeta } from "@/lib/data";
import { SITE_URL } from "@/lib/site";
import { wildcardSlug } from "@/lib/wildcard";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [ds, meta] = await Promise.all([getDataset(), getMeta()]);
  const lastModified = meta?.syncedAt ? new Date(meta.syncedAt) : new Date();
  const u = (path: string, priority: number, changeFrequency: "hourly" | "daily" = "daily") => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  });
  return [
    u("/", 1, "hourly"),
    u("/rekomendasi", 0.9, "hourly"),
    u("/cari", 0.9, "hourly"),
    u("/jurusan", 0.9),
    u("/instansi", 0.8),
    u("/jabatan", 0.8),
    u("/pelamar", 0.9, "hourly"),
    u("/statistik", 0.8),
    u("/terbaru", 0.6, "hourly"),
    u("/api", 0.5),
    u("/tentang", 0.3),
    ...ds.wildcard.map((w) => u(`/jurusan/${wildcardSlug(w.jenjang)}`, 0.8)),
    ...ds.prodi.map((p) => u(`/jurusan/${p.slug}`, 0.8)),
    ...ds.jabatan.map((j) => u(`/jabatan/${j.slug}`, 0.7)),
    ...ds.instansi.map((i) => u(`/instansi/${i.slug}`, 0.7)),
    ...ds.lokasi.filter((l) => l.tipe !== "unit").map((l) => u(`/lokasi/${l.slug}`, 0.6)),
    ...ds.list.map((f) => ({ ...u(`/formasi/${f.id}`, 0.5), lastModified: new Date(f.lastChanged) })),
  ];
}
