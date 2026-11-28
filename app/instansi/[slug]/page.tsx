import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BreakdownTable, FormasiList } from "@/components/FormasiList";
import { InstansiLogo } from "@/components/InstansiLogo";
import { Breadcrumbs, SectionTitle, Stat } from "@/components/ui";
import { getDataset, groupCount, prodiCount, sumKuota } from "@/lib/data";
import { num } from "@/lib/format";
import { titleCase } from "@/lib/normalize";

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
    title: `Formasi ${i.nama} CASN 2026: ${num(i.totalKuota)} kuota, ${num(i.jabatanCount)} jabatan`,
    description: `Rincian formasi CPNS & PPPK 2026 di ${i.nama}: ${num(i.totalFormasi)} formasi, ${num(i.totalKuota)} kuota, ${num(i.jabatanCount)} jabatan.`,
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

  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ label: "Instansi" }, { label: inst.nama }]} />
      <header className="mt-5 flex items-center gap-4">
        <InstansiLogo nama={inst.nama} logo={inst.logo} singkatan={inst.singkatan} size={64} />
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em]">{inst.nama}</h1>
          <p className="mt-0.5 text-sm text-muted">{event.map(([e]) => e).join(" · ")}</p>
        </div>
      </header>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Total kuota" value={num(sumKuota(list))} />
        <Stat label="Formasi" value={num(list.length)} />
        <Stat label="Jabatan" value={num(jabatan.length)} />
        <Stat label="Jenis pengadaan" value={num(pengadaan.length)} sub={pengadaan.map(([p, v]) => `${p} ${num(v.kuota)}`).join(" · ")} />
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-10">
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
          <section>
            <SectionTitle>Formasi kuota terbanyak</SectionTitle>
            <FormasiList list={list} limit={20} moreHref={`/cari?instansi=${slug}`} />
          </section>
        </div>
        {prodi.length > 0 && (
          <aside>
            <SectionTitle>Prodi terbanyak</SectionTitle>
            <BreakdownTable
              head="Prodi"
              rows={prodi.map((p) => ({
                key: p.slug,
                label: <Link href={`/jurusan/${p.slug}`} className="hover:text-primary">{titleCase(p.label)}</Link>,
                formasi: p.formasi,
                kuota: p.kuota,
              }))}
            />
          </aside>
        )}
      </div>
    </div>
  );
}
