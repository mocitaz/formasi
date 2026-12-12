import { getMeta } from "@/lib/data";
import { num } from "@/lib/format";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = "Portal CPNS: Formasi, Jadwal & Simulasi CAT CPNS 2026";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image() {
  const meta = await getMeta();
  return ogImage({
    eyebrow: "Portal CPNS · Formasi, Jadwal & Simulasi CAT 2026",
    title: "Cari formasi & tembus CAT 2026.",
    subtitle: meta ? `${num(meta.rows)} formasi · ${num(meta.counts.prodi)} jurusan · ${num(meta.counts.instansi)} instansi` : undefined,
    stat: meta ? { value: num(meta.totalKuota), label: "kuota CPNS" } : undefined,
  });
}
