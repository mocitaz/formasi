import type { Metadata } from "next";
import { SELEKSI_LABEL } from "@/lib/site";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BreakdownTable, FormasiList } from "@/components/FormasiList";
import { Breadcrumbs, SectionTitle, Stat, StatStrip } from "@/components/ui";
import { formasiForLokasi, getDataset, groupCount, sumKuota } from "@/lib/data";
import { num } from "@/lib/format";
import { provinsiSlug } from "@/lib/aggregate";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getDataset()).lokasi.filter((l) => l.tipe !== "unit").map((l) => ({ slug: l.slug }));
}

type Props = { params: Promise<{ slug: string }> };

const judul = (l: { nama: string; tipe: string }) => (l.tipe === "provinsi" && !/^prov/i.test(l.nama) ? `Provinsi ${l.nama}` : l.nama);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const ds = await getDataset();
  const l = ds.lokasiBySlug.get(slug);
  if (!l) return { title: "Lokasi tidak ditemukan" };
  return {
    title: `Formasi ${SELEKSI_LABEL} di ${judul(l)}: ${num(l.totalFormasi)} formasi, ${num(l.totalKuota)} kuota`,
    description: `Daftar formasi ${SELEKSI_LABEL} dengan lokasi ${judul(l)}. Data SSCASN BKN diperbarui tiap jam.`,
    alternates: { canonical: `/lokasi/${l.slug}` },
  };
}

export default async function LokasiPage({ params }: Props) {
  const { slug } = await params;
  const ds = await getDataset();
  const l = ds.lokasiBySlug.get(slug);
  if (!l) notFound();
  const list = formasiForLokasi(ds, slug);
  const isProv = l.tipe === "provinsi";
  const sub = isProv ? groupCount(list, (f) => `${f.lokasi.tipe === "unit" ? "" : f.lokasi.slug}|${f.lokasi.nama}`).filter(([k]) => !k.startsWith(`${slug}|`)) : [];
  const jabatan = groupCount(list, (f) => `${f.jabatan.slug}|${f.jabatan.nama}`).slice(0, 12);

  return (
    <div className="container-page py-6">
      <Breadcrumbs
        items={[
          { label: "Lokasi" },
          ...(l.provinsi && !isProv ? [{ href: `/lokasi/${provinsiSlug(l.provinsi)}`, label: l.provinsi }] : []),
          { label: judul(l) },
        ]}
      />
      <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em]">Formasi di {judul(l)}</h1>
      {l.tipe === "regional" && <p className="mt-1 text-sm text-muted">Formasi regional: penempatan di salah satu provinsi wilayah ini.</p>}
      {isProv && <p className="mt-1 text-sm text-muted">Termasuk formasi kab/kota di provinsi ini dan formasi regional yang mencakupnya.</p>}

      <StatStrip className="mt-6">
        <Stat label="Total kuota" value={num(sumKuota(list))} />
        <Stat label="Formasi" value={num(list.length)} />
        <Stat label="Instansi" value={num(new Set(list.map((f) => f.instansi.slug)).size)} />
      </StatStrip>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[2fr_1fr]">
        <section>
          <SectionTitle>Daftar formasi</SectionTitle>
          <FormasiList list={list} limit={40} moreHref={`/cari?lokasi=${slug}`} />
        </section>
        <aside className="space-y-8">
          {sub.length > 0 && (
            <section>
              <SectionTitle>Rincian lokasi</SectionTitle>
              <BreakdownTable
                head="Lokasi"
                rows={sub.map(([k, v]) => {
                  const [s, n] = k.split("|");
                  return { key: k, label: s ? <Link href={`/lokasi/${s}`} className="hover:text-primary">{n}</Link> : n, ...v };
                })}
              />
            </section>
          )}
          <section>
            <SectionTitle>Jabatan</SectionTitle>
            <BreakdownTable
              head="Jabatan"
              rows={jabatan.map(([k, v]) => {
                const [s, n] = k.split("|");
                return { key: s, label: <Link href={`/jabatan/${s}`} className="hover:text-primary">{n}</Link>, ...v };
              })}
            />
          </section>
        </aside>
      </div>
    </div>
  );
}
