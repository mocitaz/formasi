import { getDataset } from "@/lib/data";
import { num } from "@/lib/format";
import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";

export const alt = "Formasi CASN 2026 per lokasi";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const revalidate = 86400;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const l = (await getDataset()).lokasiBySlug.get(slug);
  if (!l) return ogImage({ title: "Lokasi tidak ditemukan" });
  return ogImage({
    eyebrow: "Formasi CASN 2026 di",
    title: l.tipe === "provinsi" && !/^prov/i.test(l.nama) ? `Provinsi ${l.nama}` : l.nama,
    subtitle: `${num(l.totalKuota)} kuota · ${num(l.totalFormasi)} formasi`,
  });
}
