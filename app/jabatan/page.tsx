import type { Metadata } from "next";
import { JabatanDirectory, type JabatanDirItem } from "@/components/JabatanDirectory";
import { PlainHeader } from "@/components/PlainHeader";
import { getDataset, sumKuota } from "@/lib/data";
import { num } from "@/lib/format";
import { SEO_LABEL } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: `Daftar Jabatan ${SEO_LABEL}`,
  description: `Direktori lengkap jabatan ${SEO_LABEL}: kuota, instansi pembuka, sebaran lokasi, dan kisaran gaji.`,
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

  return (
    <div className="bg-white">
      <div className="container-page pt-6 pb-16 sm:pt-10">
        <PlainHeader
          crumb="Jabatan"
          title="Jabatan CPNS 2026"
          desc={`${num(items.length)} jabatan dengan total ${num(sumKuota(ds.list))} kuota di ${num(ds.instansi.length)} instansi.`}
        />
        <JabatanDirectory items={items} instansiList={ds.instansi.map((i) => i.nama)} />
      </div>
    </div>
  );
}
