import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Briefcase, ChevronDown, FileText, MapPin, Search, Users } from "lucide-react";
import { FormasiAuthModal } from "@/components/FormasiAuthModal";
import { FormasiList } from "@/components/FormasiList";
import { InstansiLogo } from "@/components/InstansiLogo";
import { PageBanner } from "@/components/PageBanner";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { Panel } from "@/components/Panel";
import { RankList } from "@/components/RankList";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { INSTANSI_EDARAN_LIST } from "@/data/timeline-cpns-2026";
import { provinsiSlug } from "@/lib/aggregate";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataset, groupCount, prodiCount, sumKuota } from "@/lib/data";
import { num } from "@/lib/format";
import { getInstansiLink } from "@/lib/instansi-links";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { SITE_URL } from "@/lib/site";

// Halaman detail instansi wajib login (popup modal) → render per-request.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const i = (await getDataset()).instansiBySlug.get(slug);
  if (!i) return { title: "Instansi tidak ditemukan" };
  const edaran = INSTANSI_EDARAN_LIST.find((e) => e.slug === i.slug);
  const instName = i.singkatan || i.nama;
  const rawTitle = `Formasi CPNS 2026 ${instName} (${num(i.totalKuota)} Kuota)`;
  const title = rawTitle.length > 48 ? `${rawTitle.slice(0, 45).trimEnd()}…` : rawTitle;
  const rawDesc = `Rincian ${num(i.totalFormasi)} formasi (${num(i.totalKuota)} kuota) CPNS 2026 di ${i.nama}: ${num(i.jabatanCount)} jabatan, syarat khusus, ${
    edaran ? "bobot SKB & PDF surat edaran resmi." : "dan data resmi SSCASN BKN."
  }`;
  const description = rawDesc.length > 158 ? `${rawDesc.slice(0, 155).trimEnd()}…` : rawDesc;
  return {
    title,
    description,
    // Halaman detail instansi memerlukan login (modal auth), sehingga hindari soft-404/thin-content di Googlebot.
    robots: { index: false, follow: true },
    alternates: { canonical: `/instansi/${i.slug}` },
    openGraph: { title, description, url: `/instansi/${i.slug}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function InstansiPage({ params }: Props) {
  const [{ slug }, user] = await Promise.all([params, getCurrentUser()]);
  const ds = await getDataset();
  const inst = ds.instansiBySlug.get(slug);
  if (!inst) notFound();

  if (!user) {
    return (
      <div className="relative min-h-[75vh]">
        <div className="container-page py-8 sm:py-10 select-none pointer-events-none" aria-hidden="true">
          <div className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="flex items-start gap-4">
              <InstansiLogo nama={inst.nama} logo={inst.logo} singkatan={inst.singkatan} size={52} />
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-semibold text-slate-500">Instansi CPNS 2026</p>
                <h1 className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-ink sm:text-[26px]">{inst.nama}</h1>
                <p className="mt-1.5 text-[13px] text-slate-500">
                  {num(inst.totalFormasi)} formasi · {num(inst.jabatanCount)} jabatan
                </p>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 blur-[5px] sm:grid-cols-4">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-[11px] text-slate-400">Total Kuota</p>
                <p className="mt-1 text-[18px] font-bold text-ink">{num(inst.totalKuota)} kursi</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-[11px] text-slate-400">Formasi</p>
                <p className="mt-1 text-[18px] font-bold text-ink">{num(inst.totalFormasi)} formasi</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-[11px] text-slate-400">Jabatan</p>
                <p className="mt-1 text-[16px] font-bold text-ink">{num(inst.jabatanCount)} jabatan</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-[11px] text-slate-400">Status Data</p>
                <p className="mt-1 text-[16px] font-bold text-ink">SSCASN BKN</p>
              </div>
            </div>
            <div className="mt-6 space-y-3 blur-[6px] opacity-65">
              <div className="h-24 rounded-2xl bg-slate-100" />
              <div className="h-32 rounded-2xl bg-slate-100" />
            </div>
          </div>
        </div>
        <FormasiAuthModal
          nextPath={`/instansi/${inst.slug}`}
          backHref="/instansi"
          heading="Buka Detail Instansi"
          jabatan={inst.nama}
          instansi={`${num(inst.totalFormasi)} formasi · ${num(inst.jabatanCount)} jabatan`}
          instansiLogo={inst.logo}
          instansiSingkatan={inst.singkatan}
          kuota={inst.totalKuota}
        />
      </div>
    );
  }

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
  const hasEdaran = INSTANSI_EDARAN_LIST.some((e) => e.slug === slug);
  const eventLabel = event.map(([e]) => e.replace(/^Seleksi\s+/i, "")).join(" · ");
  const share = ((totalKuota / Math.max(1, sumKuota(ds.list))) * 100).toFixed(1).replace(".", ",");

  const edaran = INSTANSI_EDARAN_LIST.find((e) => e.slug === inst.slug);
  const instansiJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "GovernmentOrganization",
        name: inst.nama,
        alternateName: inst.singkatan || undefined,
        url: edaran?.situsResmi ?? getInstansiLink(inst.nama)?.url ?? `${SITE_URL}/instansi/${inst.slug}`,
      },
      ...(edaran
        ? [
            {
              "@type": "FAQPage",
              mainEntity: [
                {
                  "@type": "Question",
                  name: `Berapa kuota formasi CPNS 2026 di ${inst.nama}?`,
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: `${inst.nama} membuka ${num(inst.totalKuota)} kuota pada ${num(inst.totalFormasi)} formasi (${num(inst.jabatanCount)} jabatan) berdasarkan pengumuman No. ${edaran.nomorPengumuman}.`,
                  },
                },
                {
                  "@type": "Question",
                  name: `Apa syarat khusus CPNS 2026 ${inst.singkatan || inst.nama}?`,
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: edaran.persyaratanKhusus.slice(0, 3).join(" "),
                  },
                },
                {
                  "@type": "Question",
                  name: `Bagaimana tahapan dan bobot SKB CPNS 2026 ${inst.singkatan || inst.nama}?`,
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: edaran.tahapanDanBobot.join(" "),
                  },
                },
              ],
            },
          ]
        : []),
    ],
  };

  return (
    <div className="bg-white">
      <JsonLd data={instansiJsonLd} />
      <PageBanner
        fullBleed
        eyebrow={<Breadcrumbs items={[{ href: "/instansi", label: "Instansi" }, { label: inst.singkatan || inst.nama }]} />}
        title={inst.nama}
        desc={`${eventLabel} · ${num(list.length)} formasi di ${num(lokasiCount)} lokasi (${share}% dari kuota nasional).`}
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
        mobileStats={
          <>
            <span className="font-semibold text-ink tabular-nums">{num(totalKuota)}</span> kuota ·{" "}
            <span className="font-semibold text-ink tabular-nums">{num(jabatan.length)}</span> jabatan ·{" "}
            <span className="font-semibold text-ink tabular-nums">{num(lokasiCount)}</span> lokasi
          </>
        }
      >
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="inline-flex size-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white shadow-2xs">
            <InstansiLogo nama={inst.nama} logo={inst.logo} singkatan={inst.singkatan} size={26} />
          </span>
          <Link
            href={`/cari?instansi=${slug}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#DC2626] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
          >
            <Search aria-hidden className="size-3.5" />
            Cari Formasi
          </Link>
          {hasEdaran && (
            <Link
              href={`/informasi?instansi=${slug}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-medium text-ink shadow-2xs ring-1 ring-slate-200 transition-colors hover:bg-slate-50"
            >
              <FileText aria-hidden className="size-3.5 text-[#DC2626]" />
              Surat Edaran &amp; PDF
            </Link>
          )}
          {officialLink && (
            <a
              href={officialLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-medium text-ink shadow-2xs ring-1 ring-slate-200 transition-colors hover:bg-slate-50"
            >
              {officialLink.label}
              <ArrowUpRight aria-hidden className="size-3.5 text-muted" />
            </a>
          )}
        </div>
      </PageBanner>

      <div className="container-page space-y-6 pb-24 pt-7">
        {/* 4-KPI Summary Strip */}
        <section className="rounded-[24px] bg-[#F5F5F7] p-3.5 sm:p-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: "Total Kuota", value: num(totalKuota), sub: `${share}% kuota nasional`, accent: true, icon: Users },
              { label: "Jumlah Formasi", value: num(list.length), sub: "Rincian SSCASN aktif", icon: FileText },
              { label: "Jabatan Dibuka", value: num(jabatan.length), sub: "Posisi fungsional & pelaksana", icon: Briefcase },
              { label: "Sebaran Lokasi", value: num(lokasiCount), sub: provinsiAll > 0 ? `${num(provinsiAll)} provinsi` : "Unit kerja nasional", icon: MapPin },
            ].map((k) => {
              const Icon = k.icon;
              return (
                <div key={k.label} className="rounded-2xl border border-[#EDEDF0] bg-white p-4">
                  <div className="flex items-center justify-between text-[12px] text-muted">
                    <span>{k.label}</span>
                    <Icon aria-hidden className="size-3.5 text-muted/80" />
                  </div>
                  <p className={`mt-2 text-[22px] font-semibold leading-none tracking-[-0.03em] tabular-nums ${k.accent ? "text-[#DC2626]" : "text-ink"}`}>
                    {k.value}
                  </p>
                  <p className="mt-1.5 text-[11.5px] text-muted">{k.sub}</p>
                </div>
              );
            })}
          </div>
        </section>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_340px]">
          <div className="min-w-0 space-y-5">
            <Panel title="Kuota per jabatan" aside={`${num(jabatan.length)} jabatan`}>
              <RankList inset items={jabItems.slice(0, JAB_SHOWN)} max={jabItems[0]?.value} />
              {jabItems.length > JAB_SHOWN && (
                <details className="group/more">
                  <summary className="flex h-12 cursor-pointer list-none items-center justify-center gap-1.5 border-t border-[#F0F0F3] text-[13px] font-medium text-ink transition-colors hover:bg-[#FAFAFB] group-open/more:hidden">
                    Tampilkan {Math.min(48, jabItems.length - JAB_SHOWN)} jabatan lainnya
                    <ChevronDown aria-hidden className="size-4" />
                  </summary>
                  <div className="border-t border-[#F0F0F3]">
                    <RankList inset items={jabItems.slice(JAB_SHOWN, JAB_SHOWN + 48)} max={jabItems[0]?.value} start={JAB_SHOWN} />
                    {jabItems.length > JAB_SHOWN + 48 && (
                      <Link
                        href={`/cari?instansi=${slug}`}
                        prefetch={false}
                        className="flex h-12 items-center justify-center border-t border-[#F0F0F3] text-[13px] font-medium text-[#DC2626] hover:bg-[#FAFAFB]"
                      >
                        Lihat semua {num(jabItems.length)} jabatan di halaman Cari →
                      </Link>
                    )}
                  </div>
                </details>
              )}
            </Panel>

            <Panel title="Formasi kuota terbanyak" aside={`${num(list.length)} formasi`}>
              <FormasiList inset list={list} limit={10} moreHref={`/cari?instansi=${slug}`} />
            </Panel>
          </div>

          <aside className="min-w-0 space-y-5">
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
                <RankList
                  inset
                  rank={false}
                  items={prodi.slice(0, 10).map((p) => ({
                    key: p.slug,
                    href: `/jurusan/${p.slug}`,
                    label: titleCase(p.label),
                    value: p.kuota,
                  }))}
                />
              </Panel>
            )}
            {provinsi.length > 0 && (
              <Panel title="Sebaran provinsi" aside={`Top ${provinsi.length}`}>
                <RankList
                  inset
                  rank={false}
                  items={provinsi.map(([pv, v]) => ({
                    key: pv,
                    href: `/lokasi/${provinsiSlug(pv)}`,
                    label: pv,
                    value: v.kuota,
                  }))}
                />
              </Panel>
            )}
          </aside>
        </div>

        <div className="pt-6">
          <PageFaq
            title={`Pertanyaan seputar CPNS ${inst.singkatan || inst.nama}`}
            items={[
              {
                q: `Berapa total kuota CPNS 2026 di ${inst.nama}?`,
                a: `${inst.nama} membuka total ${num(totalKuota)} kuota yang tersebar pada ${num(list.length)} formasi (${num(jabatan.length)} jabatan) di ${num(lokasiCount)} lokasi penempatan.`,
              },
              {
                q: `Di mana saya bisa mengunduh surat edaran resmi ${inst.singkatan || inst.nama}?`,
                a: `Rangkuman syarat khusus dan tautan PDF pengumuman resmi ${inst.nama} tersedia di menu Informasi serta di portal resmi pengadaan instansi.`,
              },
              {
                q: "Bagaimana cara cek apakah jurusan saya bisa melamar di instansi ini?",
                a: `Klik tombol Cari Formasi di atas untuk memfilter formasi ${inst.singkatan || inst.nama} berdasarkan jenjang pendidikan, program studi 1-to-1, dan lokasi penempatan.`,
              },
            ] satisfies FaqItem[]}
          />
        </div>
      </div>
    </div>
  );
}
