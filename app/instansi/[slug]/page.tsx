import type { Metadata } from "next";
import { SELEKSI_LABEL } from "@/lib/site";
import { notFound } from "next/navigation";
import { FormasiList } from "@/components/FormasiList";
import { RankList } from "@/components/RankList";
import { provinsiSlug } from "@/lib/aggregate";
import { InstansiLogo } from "@/components/InstansiLogo";
import { Breadcrumbs, SectionTitle, Stat, StatStrip } from "@/components/ui";
import { getDataset, groupCount, prodiCount, sumKuota } from "@/lib/data";
import { num } from "@/lib/format";
import { getInstansiLink } from "@/lib/instansi-links";
import { prettyJabatan, titleCase } from "@/lib/normalize";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getDataset()).instansi.map((i) => ({ slug: i.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const i = (await getDataset()).instansiBySlug.get(slug);
  if (!i) return { title: "Instansi tidak ditemukan" };
  return {
    title: `Formasi ${i.nama} ${SELEKSI_LABEL}: ${num(i.totalKuota)} kuota, ${num(i.jabatanCount)} jabatan`,
    description: `Rincian formasi ${SELEKSI_LABEL} di ${i.nama}: ${num(i.totalFormasi)} formasi, ${num(i.totalKuota)} kuota, ${num(i.jabatanCount)} jabatan.`,
    alternates: { canonical: `/instansi/${i.slug}` },
  };
}

export default async function InstansiPage({ params }: Props) {
  const { slug } = await params;
  const ds = await getDataset();
  const inst = ds.instansiBySlug.get(slug);
  if (!inst) notFound();
  const list = ds.list.filter((f) => f.instansi.slug === slug);
  const jabatan = groupCount(list, (f) => `${f.jabatan.slug}|${f.jabatan.nama}`);
  const prodi = prodiCount(list).slice(0, 15);
  const pengadaan = groupCount(list, (f) => f.jenisPengadaan);
  const event = groupCount(list, (f) => f.event.nama);
  const provinsi = groupCount(
    list.filter((f) => f.lokasi.provinsi),
    (f) => f.lokasi.provinsi!,
  ).slice(0, 10);
  const lokasiCount = new Set(list.map((f) => f.lokasi.slug)).size;
  const JAB_SHOWN = 12;
  const jabItems = jabatan.map(([k, v]) => {
    const [s, n] = k.split("|");
    return { key: s, href: `/jabatan/${s}`, label: prettyJabatan(n), value: v.kuota, sub: `${num(v.formasi)} formasi` };
  });
  const totalKuota = sumKuota(list);
  const officialLink = getInstansiLink(inst.nama);

  return (
    <div className="container-page pb-16 pt-6">
      <Breadcrumbs items={[{ href: "/instansi", label: "Instansi" }, { label: inst.nama }]} />
      <header className="mt-6 flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-5">
          <InstansiLogo nama={inst.nama} logo={inst.logo} singkatan={inst.singkatan} size={64} />
          <div className="min-w-0">
            <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[34px]">{inst.nama}</h1>
            <p className="mt-1 text-sm text-muted">{event.map(([e]) => e.replace(/^Seleksi\s+(CASN\s+)?/i, "")).join(" · ")}</p>
          </div>
        </div>
        {officialLink && (
          <a
            href={officialLink.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C]"
          >
            <span>{officialLink.label}</span>
            <span aria-hidden>↗</span>
          </a>
        )}
      </header>

      <StatStrip className="mt-8">
        <Stat label="Total kuota" value={<span className="text-[#B91C1C]">{num(totalKuota)}</span>} />
        <Stat label="Formasi" value={num(list.length)} />
        <Stat label="Jabatan" value={num(jabatan.length)} />
        <Stat label="Lokasi" value={num(lokasiCount)} />
      </StatStrip>

      <div className="mt-12 grid grid-cols-1 gap-x-16 gap-y-12 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-12">
          <section>
            <SectionTitle aside={`${num(jabatan.length)} jabatan`}>Kuota per jabatan</SectionTitle>
            <RankList items={jabItems.slice(0, JAB_SHOWN)} max={jabItems[0]?.value} />
            {jabItems.length > JAB_SHOWN && (
              <details className="group">
                <summary className="cursor-pointer list-none py-3 text-sm font-medium text-ink hover:text-[#B91C1C] group-open:hidden">
                  Tampilkan {jabItems.length - JAB_SHOWN} jabatan lainnya
                </summary>
                <RankList items={jabItems.slice(JAB_SHOWN)} max={jabItems[0]?.value} rank={false} />
              </details>
            )}
          </section>
          <section>
            <SectionTitle>Formasi kuota terbanyak</SectionTitle>
            <FormasiList list={list} limit={15} moreHref={`/cari?instansi=${slug}`} />
          </section>
        </div>

        <aside className="min-w-0 space-y-12">
          {pengadaan.length > 1 && (
          <section>
            <SectionTitle>Jenis pengadaan</SectionTitle>
            <RankList
              rank={false}
              max={totalKuota}
              items={pengadaan.map(([p, v]) => ({
                key: p,
                href: `/cari?instansi=${slug}&pengadaan=${encodeURIComponent(p)}`,
                label: p,
                value: v.kuota,
                sub: `${((v.kuota / totalKuota) * 100).toFixed(1).replace(".", ",")}%`,
              }))}
            />
          </section>
          )}
          {prodi.length > 0 && (
            <section>
              <SectionTitle>Prodi terbanyak</SectionTitle>
              <RankList rank={false} items={prodi.slice(0, 10).map((p) => ({ key: p.slug, href: `/jurusan/${p.slug}`, label: titleCase(p.label), value: p.kuota }))} />
            </section>
          )}
          {provinsi.length > 0 && (
            <section>
              <SectionTitle>Provinsi</SectionTitle>
              <RankList
                rank={false}
                items={provinsi.map(([pv, v]) => ({ key: pv, href: `/lokasi/${provinsiSlug(pv)}`, label: pv, value: v.kuota }))}
              />
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
