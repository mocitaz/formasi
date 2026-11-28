import type { Metadata } from "next";
import Link from "next/link";
import { JurusanDirectory, type DirRow } from "@/components/JurusanDirectory";
import { Breadcrumbs, EmptyData, SectionTitle } from "@/components/ui";
import { getDataset } from "@/lib/data";
import { jenjangLabel, num } from "@/lib/format";
import { titleCase } from "@/lib/normalize";
import { wildcardSlug } from "@/lib/wildcard";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const ds = await getDataset();
  return {
    title: `Direktori ${num(ds.prodi.length)} jurusan formasi CPNS & PPPK 2026`,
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

  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ label: "Jurusan" }]} />
      <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em]">Direktori jurusan</h1>
      <p className="mt-1 text-sm text-muted">
        <span className="num text-ink">{num(ds.prodi.length)}</span> prodi kanonik dari data SSCASN, sudah dipecah satu per satu dan disatukan
        ejaannya.
      </p>

      {ds.wildcard.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2">
          {ds.wildcard.map((w) => (
            <li key={w.jenjang}>
              <Link
                href={`/jurusan/${wildcardSlug(w.jenjang)}`}
                className="inline-flex items-center gap-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-1.5 text-sm text-primary hover:border-primary"
              >
                Semua Jurusan {jenjangLabel(w.jenjang)}
                <span className="num text-xs">
                  {num(w.totalFormasi)} formasi · {num(w.totalKuota)} kuota
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_300px]">
        <JurusanDirectory rows={rows} />
        <aside>
          <SectionTitle>Kuota terbanyak</SectionTitle>
          <ol className="divide-y divide-line rounded-lg border border-line text-sm">
            {top.map((p, i) => (
              <li key={p.slug} className="flex items-baseline gap-3 px-3 py-2">
                <span className="num w-5 text-xs text-muted">{i + 1}</span>
                <Link href={`/jurusan/${p.slug}`} className="min-w-0 flex-1 truncate text-ink hover:text-primary">
                  {titleCase(p.label)}
                </Link>
                <span className="num text-xs">{num(p.totalKuota)}</span>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </div>
  );
}
