import { getDataset } from "@/lib/data";
import { gajiRange, num, usiaRange } from "@/lib/format";
import { lokasiLabel } from "@/lib/card";
import { prettyJabatan } from "@/lib/normalize";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = "Detail formasi CASN 2026";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 86400;

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = (await getDataset()).byId.get(id);
  if (!f) return ogImage({ title: "Formasi tidak ditemukan" });
  const gaji = gajiRange(f.gaji.min, f.gaji.max);
  const usia = usiaRange(f.usia.min, f.usia.max);
  const meta = [
    gaji ? `Gaji ${gaji}` : null,
    usia ? `Usia ${usia}` : null,
    f.prodi.length ? `${num(f.prodi.length)} prodi` : null,
    f.butuhStr ? "Butuh STR" : null,
  ].filter((x): x is string => Boolean(x));

  return ogImage({
    eyebrow: f.instansi.nama,
    title: prettyJabatan(f.jabatan.nama),
    subtitle: `${lokasiLabel(f.lokasi.nama, f.instansi.nama)} · ${f.jenisPengadaan} · ${f.jenisFormasi}`,
    stat: { value: num(f.jumlah), label: "kuota" },
    badge: f.instansi.singkatan,
    meta,
  });
}
