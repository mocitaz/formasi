import { getDataset } from "@/lib/data";
import { num } from "@/lib/format";
import { lokasiLabel } from "@/lib/card";
import { prettyJabatan } from "@/lib/normalize";
import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";

export const alt = "Detail formasi CASN 2026";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const revalidate = 86400;

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = (await getDataset()).byId.get(id);
  if (!f) return ogImage({ title: "Formasi tidak ditemukan" });
  return ogImage({
    eyebrow: f.instansi.nama,
    title: prettyJabatan(f.jabatan.nama),
    subtitle: `${num(f.jumlah)} kuota · ${lokasiLabel(f.lokasi.nama, f.instansi.nama)}`,
  });
}
