import { majorHref, selectedMajors, focusPairs } from "@/lib/seo/formasi";
import type { Metadata } from "next";
import { SEO_LABEL, SITE_URL } from "@/lib/site";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BreakdownTable, FormasiList } from "@/components/FormasiList";
import { Breadcrumbs, JsonLd, SectionTitle, Stat, StatStrip } from "@/components/ui";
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
  const ds = await getDataset();
  const j = ds.jabatanBySlug.get(slug);
  if (!j) return { title: "Jabatan tidak ditemukan" };
  const focus = focusPairs.find((pair) => pair.job === slug);
  const agency = focus && ds.instansiBySlug.get(focus.agency);
  const featured = agency && j.instansi.includes(agency.nama) ? agency : null;
  const title = `Formasi ${j.nama} ${SEO_LABEL}`;
  const scope = featured
    ? `Cek formasi ${j.nama} di ${featured.nama}${featured.singkatan ? ` (${featured.singkatan})` : ""}.`
    : `Cek jurusan dan penempatan ${j.nama}.`;
  const description = `${scope} Bandingkan ${num(j.totalKuota)} kuota nasional di ${num(j.lokasiCount)} lokasi berdasarkan data SSCASN BKN.`;
  return {
    title,
    description,
    alternates: { canonical: `/jabatan/${j.slug}` },
    openGraph: { title, description, url: `/jabatan/${j.slug}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function JabatanPage({ params }: Props) {
  const { slug } = await params;
  const ds = await getDataset();
  const j = ds.jabatanBySlug.get(slug);
  if (!j) notFound();
  const list = ds.list.filter((f) => f.jabatan.slug === slug);
  const focus = focusPairs.find((pair) => pair.job === slug);
  const matches = focus ? list.filter((f) => f.instansi.slug === focus.agency) : [];
  const agency = matches[0]?.instansi;
  const majors = selectedMajors();
  const prodi = prodiCount(list);
  const terbuka = [...new Set(list.flatMap((f) => f.terbukaSemuaJurusan))];
  const lokasi = groupCount(list, (f) => `${f.lokasi.tipe === "unit" ? "" : f.lokasi.slug}|${f.lokasi.nama}`);
  const instansi = groupCount(list, (f) => `${f.instansi.slug}|${f.instansi.nama}`);

  const jabatanJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Jabatan", item: `${SITE_URL}/jabatan` },
      { "@type": "ListItem", position: 3, name: j.nama, item: `${SITE_URL}/jabatan/${j.slug}` },
    ],
  };

  return (
    <div className="container-page py-6">
      <JsonLd data={jabatanJsonLd} />
      <Breadcrumbs items={[{ href: "/jabatan", label: "Jabatan" }, { label: j.nama }]} />
      <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em]">Formasi {j.nama} {SEO_LABEL}</h1>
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

      {agency && (
        <section className="mt-6 rounded-xl border border-line bg-surface p-5 text-sm">
          <h2 className="text-lg font-semibold">
            {j.nama} di <Link className="text-primary" href={`/instansi/${agency.slug}`}>{agency.nama}</Link>
            {agency.singkatan && ` (${agency.singkatan})`}
          </h2>
          <p className="my-2">
            Dari {num(j.totalKuota)} kuota nasional, {num(sumKuota(matches))} kuota tersedia di
            {" "}{agency.singkatan || agency.nama} dalam {num(matches.length)} formasi.
          </p>
          <Link className="text-primary underline" href={`/cari?jabatan=${slug}&instansi=${agency.slug}`}>
            Periksa syarat pendidikan dan lokasi tiap formasi
          </Link>
        </section>
      )}

      <nav aria-label="Persiapan seleksi" className="mt-6 flex flex-wrap gap-4 text-sm text-primary underline">
        <Link href="/panduan/tips-lulus-seleksi-administrasi-sscasn">Seleksi administrasi</Link>
        <Link href="/panduan/persiapan-skb-cpns-dan-bobot-tambahan">Persiapan SKB</Link>
        <Link href="/tryout">Latihan SKD</Link>
        <Link href="/informasi">Jadwal dan pengumuman</Link>
      </nav>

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
                    <Link href={majorHref(p.slug, majors)} className="inline-block rounded-md border border-line bg-surface px-2 py-0.5 text-xs text-ink hover:border-ink/30">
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
