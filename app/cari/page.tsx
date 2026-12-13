import type { Metadata } from "next";
import { SEO_LABEL } from "@/lib/site";
import { Suspense } from "react";
import { SearchPage } from "@/components/SearchPage";
import { FormasiList } from "@/components/FormasiList";
import { FormasiHubTabs } from "@/components/FormasiHubTabs";
import { Panel } from "@/components/Panel";
import { getDataset, getMeta, dataVersion } from "@/lib/data";
import { jenjangLabel, num } from "@/lib/format";
import { titleCase } from "@/lib/normalize";
import { wildcardSlug } from "@/lib/wildcard";
import Link from "next/link";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: `Cari formasi ${SEO_LABEL}`,
  description: `Cari formasi ${SEO_LABEL} dari jurusan, jabatan, instansi, atau lokasi. Filter jenjang, instansi, provinsi, jenis pengadaan, dan jenis formasi.`,
  alternates: { canonical: "/cari" },
};

export default async function CariPage() {
  const meta = await getMeta();
  return (
    <Suspense fallback={<SearchFallback />}>
      <SearchPage version={dataVersion(meta)} totalRows={meta?.rows ?? 0} />
    </Suspense>
  );
}

/**
 * Isi HTML awal sebelum mesin pencari klien siap. Sengaja berisi data nyata, bukan kerangka abu-abu:
 * inilah yang dibaca mesin pencari dan pengunjung dengan koneksi lambat.
 */
async function SearchFallback() {
  const ds = await getDataset();
  const topProdi = [...ds.prodi].sort((a, b) => b.totalKuota - a.totalKuota).slice(0, 16);
  const groups = [
    { judul: "Semua jurusan", items: ds.wildcard.map((w) => ({ href: `/jurusan/${wildcardSlug(w.jenjang)}`, label: jenjangLabel(w.jenjang) })) },
    { judul: "Jurusan populer", items: topProdi.map((p) => ({ href: `/jurusan/${p.slug}`, label: titleCase(p.label) })) },
    { judul: "Instansi", items: ds.instansi.slice(0, 24).map((i) => ({ href: `/instansi/${i.slug}`, label: i.nama })) },
    {
      judul: "Provinsi",
      items: ds.lokasi.filter((l) => l.tipe === "provinsi").slice(0, 38).map((l) => ({ href: `/lokasi/${l.slug}`, label: l.nama })),
    },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="container-page space-y-6 pb-24 pt-8">
      <header>
        <h1 className="text-[28px] font-semibold tracking-[-0.035em] text-ink sm:text-[38px]">Cari Formasi {SEO_LABEL}</h1>
        <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-muted">
          {num(ds.list.length)} formasi dari {num(ds.instansi.length)} instansi. Cocokkan jurusan, instansi, lokasi, dan syarat langsung dari data
          SSCASN BKN.
        </p>
      </header>
      <FormasiHubTabs active="cari" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_340px]">
        <Panel title="Kuota terbanyak" className="min-w-0">
          <FormasiList inset list={ds.list} limit={20} />
        </Panel>
        <aside className="min-w-0 space-y-5">
          {groups.map((g) => (
            <Panel key={g.judul} title={g.judul}>
              <ul className="flex flex-wrap gap-x-3 gap-y-1.5 p-4">
                {g.items.map((it) => (
                  <li key={it.href}>
                    <Link href={it.href} prefetch={false} className="text-[13px] font-medium text-ink hover:text-[#DC2626]">
                      {it.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </aside>
      </div>
    </div>
  );
}
