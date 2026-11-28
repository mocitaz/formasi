import { getMeta } from "@/lib/data";
import { num } from "@/lib/format";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = "Formasi: cari formasi CASN 2026 dari jurusanmu";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image() {
  const meta = await getMeta();
  return ogImage({
    eyebrow: "Data SSCASN 2026, diperbarui tiap jam",
    title: "Cari formasi CASN dari jurusanmu.",
    subtitle: meta ? `${num(meta.rows)} formasi · ${num(meta.counts.prodi)} jurusan · ${num(meta.counts.instansi)} instansi` : undefined,
    stat: meta ? { value: num(meta.totalKuota), label: "kursi ASN" } : undefined,
  });
}
