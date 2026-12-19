import { getDataset } from "@/lib/data";
import { num } from "@/lib/format";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = "Formasi CASN 2026 per jabatan";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 86400;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const j = (await getDataset()).jabatanBySlug.get(slug);
  if (!j) return ogImage({ title: "Jabatan tidak ditemukan" });
  return ogImage({
    eyebrow: j.instansi.length === 1 ? j.instansi[0] : `${j.instansi.length} instansi`,
    title: j.nama,
    subtitle: `${num(j.totalFormasi)} formasi di ${num(j.lokasiCount)} lokasi`,
    stat: { value: num(j.totalKuota), label: "kuota" },
  });
}
