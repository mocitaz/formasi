import { getDataset } from "@/lib/data";
import { num } from "@/lib/format";
import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";

export const alt = "Formasi CASN 2026 per instansi";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const revalidate = 86400;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const i = (await getDataset()).instansiBySlug.get(slug);
  if (!i) return ogImage({ title: "Instansi tidak ditemukan" });
  return ogImage({
    eyebrow: "Formasi CASN 2026",
    title: i.nama,
    subtitle: `${num(i.totalKuota)} kuota · ${num(i.totalFormasi)} formasi · ${num(i.jabatanCount)} jabatan`,
  });
}
