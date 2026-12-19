import { getMeta } from "@/lib/data";
import { num } from "@/lib/format";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = "Portal CPNS: Formasi, Jadwal & Simulasi CAT CPNS 2026";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 86400;

export default async function Image() {
  const meta = await getMeta();
  const parts = meta
    ? [
        `${num(meta.rows)} formasi`,
        meta.counts.prodi > 0 ? `${num(meta.counts.prodi)} jurusan` : null,
        `${num(meta.counts.instansi)} instansi`,
      ].filter(Boolean)
    : [];
  return ogImage({
    eyebrow: "Formasi, Jadwal & Simulasi CAT 2026",
    title: "Cari formasi & tembus CAT 2026.",
    subtitle: parts.length ? parts.join(" · ") : undefined,
    stat: meta ? { value: num(meta.totalKuota), label: "kuota CPNS" } : undefined,
  });
}
