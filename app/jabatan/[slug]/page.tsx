import type { Metadata } from "next";
import { SELEKSI_LABEL } from "@/lib/site";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BreakdownTable, FormasiList } from "@/components/FormasiList";
import { Breadcrumbs, SectionTitle, Stat, StatStrip } from "@/components/ui";
import { getDataset, groupCount, prodiCount, sumKuota } from "@/lib/data";
import { num } from "@/lib/format";
import { titleCase } from "@/lib/normalize";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getDataset()).jabatan.slice(0, 50).map((j) => ({ slug: j.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const j = (await getDataset()).jabatanBySlug.get(slug);
  if (!j) return { title: "Jabatan tidak ditemukan" };
  return {
    title: `Formasi ${j.nama} ${SELEKSI_LABEL}: ${num(j.totalFormasi)} formasi, ${num(j.totalKuota)} kuota`,
    description: `Semua formasi ${j.nama} di ${j.instansi.join(", ")}: total ${num(j.totalKuota)} kuota di ${num(j.lokasiCount)} lokasi. Data SSCASN BKN.`,
    alternates: { canonical: `/jabatan/${j.slug}` },
  };
}

export default async function JabatanPage({ params }: Props) {
  const { slug } = await params;
  const ds = await getDataset();
  const j = ds.jabatanBySlug.get(slug);
  if (!j) notFound();
  const list = ds.list.filter((f) => f.jabatan.slug === slug);
  const prodi = prodiCount(list);
  const terbuka = [...new Set(list.flatMap((f) => f.terbukaSemuaJurusan))];
  const lokasi = groupCount(list, (f) => `${f.lokasi.tipe === "unit" ? "" : f.lokasi.slug}|${f.lokasi.nama}`);
  const instansi = groupCount(list, (f) => `${f.instansi.slug}|${f.instansi.nama}`);

  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ href: "/jabatan", label: "Jabatan" }, { label: j.nama }]} />
      <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em]">{j.nama}</h1>
      <p className="mt-1 text-sm text-muted">
        Kode <span className="num">{j.kode.join(", ")}</span>
        {j.mapel && <> · Mapel {j.mapel}</>}
      </p>

      <StatStrip className="mt-6">
        <Stat label="Total kuota" value={num(sumKuota(list))} />
        <Stat label="Formasi" value={num(list.length)} />
        <Stat label="Lokasi" value={num(j.lokasiCount)} />
        <Stat label="Prodi diterima" value={num(prodi.length)} sub={terbuka.length ? `+ semua jurusan ${terbuka.join(", ")}` : undefined} />
      </StatStrip>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[2fr_1fr]">
        <section>
          <SectionTitle>Daftar formasi</SectionTitle>
          <FormasiList list={list} limit={40} moreHref={`/cari?jabatan=${slug}`} />
        </section>
        <aside className="space-y-8">
          {instansi.length > 1 && (
            <section>
              <SectionTitle>Per instansi</SectionTitle>
              <BreakdownTable
                head="Instansi"
                rows={instansi.map(([k, v]) => {
                  const [s, n] = k.split("|");
                  return { key: s, label: <Link href={`/instansi/${s}`} className="hover:text-primary">{n}</Link>, ...v };
                })}
              />
            </section>
          )}
          <section>
            <SectionTitle>Sebaran lokasi</SectionTitle>
            <BreakdownTable
              head="Lokasi"
              rows={lokasi.slice(0, 30).map(([k, v]) => {
                const [s, n] = k.split("|");
                return { key: k, label: s ? <Link href={`/lokasi/${s}`} className="hover:text-primary">{n}</Link> : n, ...v };
              })}
            />
            {lokasi.length > 30 && <p className="mt-2 text-xs text-muted">+{lokasi.length - 30} lokasi lain</p>}
          </section>
          {prodi.length > 0 && (
            <section>
              <SectionTitle>Prodi yang diterima</SectionTitle>
              <ul className="flex flex-wrap gap-1.5">
                {prodi.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/jurusan/${p.slug}`} className="inline-block rounded-md border border-line bg-surface px-2 py-0.5 text-xs text-ink hover:border-ink/30">
                      {titleCase(p.label)}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
