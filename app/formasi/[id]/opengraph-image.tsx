import { getDataset } from "@/lib/data";
import { num } from "@/lib/format";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = "Detail formasi CASN 2026";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = (await getDataset()).byId.get(id);
  if (!f) return ogImage({ title: "Formasi tidak ditemukan" });
  return ogImage({
    eyebrow: f.instansi.nama,
    title: f.jabatan.nama,
    subtitle: `${f.lokasi.nama} · ${f.jenisPengadaan} · ${f.jenisFormasi}`,
    stat: { value: num(f.jumlah), label: "kuota" },
    badge: f.instansi.singkatan,
  });
}
