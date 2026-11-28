import type { Metadata } from "next";
import { SELEKSI_LABEL } from "@/lib/site";
import Link from "next/link";
import { JurusanDirectory, type DirRow } from "@/components/JurusanDirectory";
import { Breadcrumbs, EmptyData, PageHeader, Stat, StatStrip } from "@/components/ui";
import { getDataset } from "@/lib/data";
import { jenjangLabel, num } from "@/lib/format";
import { titleCase } from "@/lib/normalize";
import { wildcardSlug } from "@/lib/wildcard";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const ds = await getDataset();
  return {
    title: `Direktori ${num(ds.prodi.length)} jurusan formasi ${SELEKSI_LABEL}`,
    description: "Semua program studi yang dibuka di formasi CASN 2026, dikelompokkan per jenjang A–Z, lengkap dengan jumlah formasi dan total kuota.",
    alternates: { canonical: "/jurusan" },
  };
}

export default async function JurusanIndex() {
  const ds = await getDataset();
  if (!ds.list.length) return <EmptyData />;
  const rows: DirRow[] = ds.prodi.map((p) => ({
    slug: p.slug,
    label: titleCase(p.label),
    nama: titleCase(p.nama),
    jenjang: p.jenjang,
    formasi: p.totalFormasi,
    kuota: p.totalKuota,
  }));
  const top = [...ds.prodi].sort((a, b) => b.totalKuota - a.totalKuota).slice(0, 20);

  const totalWild = ds.wildcard.reduce((a, w) => a + w.totalKuota, 0);
  const maxTop = top[0]?.totalKuota ?? 1;

  return (
    <div className="container-page pb-16 pt-6">
      <Breadcrumbs items={[{ label: "Jurusan" }]} />
      <PageHeader title="Direktori jurusan" desc="Semua prodi di data SSCASN, sudah dipecah satu per satu dan disatukan ejaannya." />

      <StatStrip className="mt-6">
        <Stat label="Jurusan" value={num(ds.prodi.length)} />
        <Stat label="Jenjang" value={num(new Set(ds.prodi.map((p) => p.jenjang)).size)} />
        <Stat label="Kuota terbuka semua jurusan" value={num(totalWild)} />
      </StatStrip>

      {ds.wildcard.length > 0 && (
        <p className="mt-4 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm">
          <span className="text-muted">Semua jurusan:</span>
          {ds.wildcard.map((w) => (
            <Link key={w.jenjang} href={`/jurusan/${wildcardSlug(w.jenjang)}`} className="font-medium text-[#B91C1C] hover:underline">
              {jenjangLabel(w.jenjang)} <span className="num font-normal text-muted">{num(w.totalKuota)}</span>
            </Link>
          ))}
        </p>
      )}

      <div className="mt-10 grid grid-cols-1 gap-x-16 gap-y-12 lg:grid-cols-[1fr_300px]">
        <JurusanDirectory rows={rows} />
        <aside className="min-w-0">
          <h2 className="text-lg font-semibold tracking-[-0.01em] text-ink">Kuota terbanyak</h2>
          <ol className="mt-3 border-t border-line">
            {top.map((p, i) => (
              <li key={p.slug} className="border-b border-line">
                <Link href={`/jurusan/${p.slug}`} className="group grid grid-cols-[22px_1fr_auto] items-center gap-x-2 py-2.5 text-sm">
                  <span className="num text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-ink group-hover:text-[#B91C1C]">{titleCase(p.label)}</span>
                    <span aria-hidden className="mt-1 block h-[3px] w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                      <span className="block h-full rounded-full bg-[#B91C1C]" style={{ width: `${(p.totalKuota / maxTop) * 100}%` }} />
                    </span>
                  </span>
                  <span className="num text-xs font-semibold text-ink">{num(p.totalKuota)}</span>
                </Link>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </div>
  );
}
