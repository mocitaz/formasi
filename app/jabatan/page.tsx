import type { Metadata } from "next";
import { JabatanDirectory, type JabatanDirItem } from "@/components/JabatanDirectory";
import { Breadcrumbs, Stat, StatStrip } from "@/components/ui";
import { getDataset, sumKuota } from "@/lib/data";
import { num } from "@/lib/format";
import { SELEKSI_LABEL } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: `Daftar Jabatan ${SELEKSI_LABEL}`,
  description: `Direktori lengkap jabatan ${SELEKSI_LABEL}: kuota, instansi pembuka, sebaran lokasi, dan kisaran gaji.`,
  alternates: { canonical: "/jabatan" },
};

export default async function JabatanDirectoryPage() {
  const ds = await getDataset();
  const gajiByJabatan = new Map<string, { min: number | null; max: number | null }>();
  for (const f of ds.list) {
    const cur = gajiByJabatan.get(f.jabatan.slug) ?? { min: null, max: null };
    if (f.gaji.min !== null && f.gaji.min > 0) cur.min = cur.min === null ? f.gaji.min : Math.min(cur.min, f.gaji.min);
    const hi = f.gaji.max ?? f.gaji.min;
    if (hi !== null && hi > 0) cur.max = cur.max === null ? hi : Math.max(cur.max, hi);
    gajiByJabatan.set(f.jabatan.slug, cur);
  }

  const items: JabatanDirItem[] = ds.jabatan.map((j) => {
    const g = gajiByJabatan.get(j.slug);
    return {
      slug: j.slug,
      nama: j.nama,
      kode: j.kode,
      instansi: j.instansi,
      totalFormasi: j.totalFormasi,
      totalKuota: j.totalKuota,
      lokasiCount: j.lokasiCount,
      gajiMin: g?.min ?? null,
      gajiMax: g?.max ?? null,
    };
  });

  const instansiList = ds.instansi.map((i) => i.nama);

  return (
    <div className="container-page pb-16 pt-6">
      <Breadcrumbs items={[{ label: "Jabatan" }]} />
      <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em] text-ink sm:text-[32px]">Direktori jabatan</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Semua {num(items.length)} jabatan yang dibuka pada {SELEKSI_LABEL}. Klik jabatan untuk melihat daftar prodi diterima dan lokasi penempatan.
      </p>

      <StatStrip className="mt-6">
        <Stat label="Jabatan" value={num(items.length)} />
        <Stat label="Total kuota" value={<span className="text-[#B91C1C]">{num(sumKuota(ds.list))}</span>} />
        <Stat label="Total formasi" value={num(ds.list.length)} />
        <Stat label="Instansi" value={num(ds.instansi.length)} />
      </StatStrip>

      <JabatanDirectory items={items} instansiList={instansiList} />
    </div>
  );
}
