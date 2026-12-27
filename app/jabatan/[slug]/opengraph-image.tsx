import { getDataset } from "@/lib/data";
import { num } from "@/lib/format";
import { prettyJabatan } from "@/lib/normalize";
import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";

export const alt = "Formasi CASN 2026 per jabatan";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const revalidate = 86400;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const j = (await getDataset()).jabatanBySlug.get(slug);
  if (!j) return ogImage({ title: "Jabatan tidak ditemukan" });
  return ogImage({
    eyebrow: j.instansi.length === 1 ? j.instansi[0] : `${j.instansi.length} instansi`,
    title: prettyJabatan(j.nama),
    subtitle: `${num(j.totalKuota)} kuota · ${num(j.totalFormasi)} formasi di ${num(j.lokasiCount)} lokasi`,
  });
}
