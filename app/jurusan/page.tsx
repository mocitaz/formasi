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
    <div className="container-page pb-16 pt-8">
      <Breadcrumbs items={[{ label: "Jurusan" }]} />
      <PageHeader
        title="Direktori jurusan"
        desc="Setiap program studi dipisah 1-to-1 persis sesuai teks resmi SSCASN BKN agar aman saat seleksi administrasi."
      />

      <StatStrip className="mt-7 lg:grid-cols-3">
        <Stat label="Jurusan" value={num(ds.prodi.length)} />
        <Stat label="Jenjang" value={num(new Set(ds.prodi.map((p) => p.jenjang)).size)} />
        <Stat label="Kuota terbuka semua jurusan" value={num(totalWild)} />
      </StatStrip>

      {ds.wildcard.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-muted">Terbuka semua jurusan:</span>
          {ds.wildcard.map((w) => (
            <Link
              key={w.jenjang}
              href={`/jurusan/${wildcardSlug(w.jenjang)}`}
              className="rounded-full border border-line bg-surface px-3 py-1 font-medium text-ink transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C]"
            >
              {jenjangLabel(w.jenjang)} <span className="num ml-1 text-muted">{num(w.totalKuota)}</span>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 rounded-3xl border border-line/80 bg-white p-6 sm:p-8">
          <JurusanDirectory rows={rows} />
        </div>
        <aside className="min-w-0">
          <div className="rounded-3xl border border-line/80 bg-surface/50 p-6 lg:sticky lg:top-20">
            <h2 className="text-base font-semibold tracking-[-0.015em] text-ink">Kuota terbanyak</h2>
            <ol className="mt-4 divide-y divide-line/70">
              {top.map((p, i) => (
                <li key={p.slug}>
                  <Link href={`/jurusan/${p.slug}`} className="group grid grid-cols-[22px_1fr_auto] items-center gap-x-2.5 py-2.5 text-sm">
                    <span className="num text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-ink transition-colors group-hover:text-[#B91C1C]">{titleCase(p.label)}</span>
                      <span aria-hidden className="mt-1 block h-[3px] w-full overflow-hidden rounded-full bg-white">
                        <span className="block h-full rounded-full bg-ink transition-colors group-hover:bg-[#B91C1C]" style={{ width: `${(p.totalKuota / maxTop) * 100}%` }} />
                      </span>
                    </span>
                    <span className="num text-xs font-semibold text-ink">{num(p.totalKuota)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
