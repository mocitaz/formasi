import type { Metadata } from "next";
import { SELEKSI_LABEL } from "@/lib/site";
import { notFound } from "next/navigation";
import { FormasiList } from "@/components/FormasiList";
import { RankList } from "@/components/RankList";
import { provinsiSlug } from "@/lib/aggregate";
import { InstansiLogo } from "@/components/InstansiLogo";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, MapPin, Search, Users } from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { headBtn } from "@/components/PageHead";
import { Panel } from "@/components/Panel";
import { Breadcrumbs } from "@/components/ui";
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
  const provinsiAllList = groupCount(
    list.filter((f) => f.lokasi.provinsi),
    (f) => f.lokasi.provinsi!,
  );
  const provinsiAll = provinsiAllList.length;
  const provinsi = provinsiAllList.slice(0, 10);
  const lokasiCount = new Set(list.map((f) => f.lokasi.slug)).size;
  const JAB_SHOWN = 12;
  const jabItems = jabatan.map(([k, v]) => {
    const [s, n] = k.split("|");
    return { key: s, href: `/jabatan/${s}`, label: prettyJabatan(n), value: v.kuota, sub: `${num(v.formasi)} formasi` };
  });
  const totalKuota = sumKuota(list);
  const officialLink = getInstansiLink(inst.nama);
  const eventLabel = event.map(([e]) => e.replace(/^Seleksi\s+/i, "")).join(" · ");
  const share = ((totalKuota / Math.max(1, sumKuota(ds.list))) * 100).toFixed(1).replace(".", ",");

  return (
    <div className="container-page pb-20 pt-5 sm:pt-6">
      <PageBanner
        eyebrow={<Breadcrumbs items={[{ href: "/instansi", label: "Instansi" }, { label: inst.singkatan || inst.nama }]} />}
        title={inst.nama}
        desc={`${eventLabel}. ${num(list.length)} formasi di ${num(lokasiCount)} lokasi, ${share}% dari seluruh kuota nasional.`}
        card={{
          icon: <Users aria-hidden className="size-5" />,
          iconClass: "bg-emerald-500",
          title: (
            <>
              <span className="tabular-nums">{num(totalKuota)}</span> kuota terbuka
            </>
          ),
          tag: `${num(list.length)} formasi`,
          tagClass: "text-emerald-700",
          foot: [
            <>
              <span className="font-semibold text-ink tabular-nums">{num(jabatan.length)}</span> jabatan
            </>,
            <>
              <span className="font-semibold text-ink tabular-nums">{num(lokasiCount)}</span> lokasi
            </>,
          ],
        }}
        card2={{ icon: <MapPin aria-hidden className="size-4" />, iconClass: "bg-ink", title: `${num(provinsiAll)} provinsi`, tag: "Sebaran penempatan", tagClass: "text-[#DC2626]" }}
        mobileStats={
          <>
            <span className="font-semibold text-ink tabular-nums">{num(totalKuota)}</span> kuota ·{" "}
            <span className="font-semibold text-ink tabular-nums">{num(jabatan.length)}</span> jabatan ·{" "}
            <span className="font-semibold text-ink tabular-nums">{num(lokasiCount)}</span> lokasi
          </>
        }
      >
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-white shadow-[0_10px_24px_-12px_rgba(15,23,42,0.35)] ring-1 ring-white">
            <InstansiLogo nama={inst.nama} logo={inst.logo} singkatan={inst.singkatan} size={34} />
          </span>
          <Link href={`/cari?instansi=${slug}`} className={headBtn("dark")}>
            <Search aria-hidden className="size-4" />
            Cari formasi
          </Link>
          {officialLink && (
            <a href={officialLink.url} target="_blank" rel="noopener noreferrer" className={`${headBtn()} bg-white/80 backdrop-blur`}>
              {officialLink.label}
              <ArrowUpRight aria-hidden className="size-4" />
            </a>
          )}
        </div>
      </PageBanner>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-4">
          <Panel title="Kuota per jabatan" aside={`${num(jabatan.length)} jabatan`}>
            <RankList inset items={jabItems.slice(0, JAB_SHOWN)} max={jabItems[0]?.value} />
            {jabItems.length > JAB_SHOWN && (
              <details className="group/more">
                <summary className="flex h-12 cursor-pointer list-none items-center justify-center gap-1.5 border-t border-[#F0F0F3] text-[13px] font-medium text-ink transition-colors hover:bg-[#FAFAFB] group-open/more:hidden">
                  Tampilkan {jabItems.length - JAB_SHOWN} jabatan lainnya
                  <ChevronDown aria-hidden className="size-4" />
                </summary>
                <div className="border-t border-[#F0F0F3]">
                  <RankList inset items={jabItems.slice(JAB_SHOWN)} max={jabItems[0]?.value} start={JAB_SHOWN} />
                </div>
              </details>
            )}
          </Panel>

          <Panel title="Formasi kuota terbanyak" aside={`${num(list.length)} formasi`}>
            <FormasiList inset list={list} limit={10} moreHref={`/cari?instansi=${slug}`} />
          </Panel>
        </div>

        <aside className="min-w-0 space-y-4">
          {pengadaan.length > 1 && (
            <Panel title="Jenis pengadaan">
              <RankList
                inset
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
            </Panel>
          )}
          {prodi.length > 0 && (
            <Panel title="Prodi terbanyak" aside="Top 10">
              <RankList inset rank={false} items={prodi.slice(0, 10).map((p) => ({ key: p.slug, href: `/jurusan/${p.slug}`, label: titleCase(p.label), value: p.kuota }))} />
            </Panel>
          )}
          {provinsi.length > 0 && (
            <Panel title="Provinsi" aside={`Top ${provinsi.length}`}>
              <RankList inset rank={false} items={provinsi.map(([pv, v]) => ({ key: pv, href: `/lokasi/${provinsiSlug(pv)}`, label: pv, value: v.kuota }))} />
            </Panel>
          )}
        </aside>
      </div>
    </div>
  );
}
