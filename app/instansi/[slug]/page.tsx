import { majorHref, selectedMajors, focusPairs, kementan, casnSearched } from "@/lib/seo/formasi";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { InstansiEdaranTabs, type PadananInfo } from "@/components/InstansiEdaranTabs";
import { InstansiLogo } from "@/components/InstansiLogo";
import { PageBanner } from "@/components/PageBanner";
import { Rows } from "@/components/Rows";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { PELUANG, Peluang, peluangOf } from "@/components/Peluang";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import padananJson from "@/data/padanan.json";
import pelamarJson from "@/data/pelamar.json";
import { INSTANSI_EDARAN_LIST } from "@/data/timeline-cpns-2026";
import { provinsiSlug } from "@/lib/aggregate";
import { getDataset, groupCount, prodiCount, sumKuota } from "@/lib/data";
import { daftarKuota, fmtRasio, jenjangLabel, num } from "@/lib/format";
import { getInstansiLink } from "@/lib/instansi-links";
import { instansiInfo, prettyJabatan, titleCase } from "@/lib/normalize";
import { SEO_LABEL, SITE_URL } from "@/lib/site";
import { predictBknSafeZone } from "@/lib/tryout/predictor";
import type { Jenjang } from "@/lib/types";

// Halaman direktori instansi dibuka publik (ISR 1 jam) agar terindeks Google dan hemat CPU VPS;
// detail formasi (/formasi/[id]) tetap meminta login saat diklik.
export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getDataset()).instansi.map((i) => ({ slug: i.slug }));
}

type Props = { params: Promise<{ slug: string }> };

type PelamarRow = { nama: string; pelamar: number; submit: number };

const PELAMAR_LIST = pelamarJson.instansi as PelamarRow[];
const PELAMAR_BY_SLUG = new Map<string, PelamarRow & { rank: number }>();
PELAMAR_LIST.forEach((item, idx) => {
  const info = instansiInfo(item.nama);
  const entry = { ...item, rank: idx + 1 };
  PELAMAR_BY_SLUG.set(info.slug, entry);
  PELAMAR_BY_SLUG.set(item.nama.trim().toLowerCase(), entry);
});

const PADANAN_BY_SLUG = new Map<string, PadananInfo>(
  (padananJson.items as PadananInfo[]).map((item) => [item.slug, item]),
);

const SECTION = "border-t border-slate-200 pt-8";
const HEADING = "text-[16px] font-semibold tracking-tight text-ink";

function Bar({ pct, strong = false }: { pct: number; strong?: boolean }) {
  return (
    <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-slate-100">
      <span className={`block h-full rounded-full ${strong ? "bg-maroon-600" : "bg-slate-400"}`} style={{ width: `${Math.min(100, Math.max(1, pct))}%` }} />
    </span>
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const i = (await getDataset()).instansiBySlug.get(slug);
  if (!i) return { title: "Instansi tidak ditemukan" };
  const edaran = INSTANSI_EDARAN_LIST.find((e) => e.slug === i.slug);
  const instName = i.singkatan || i.nama;
  const title = slug === kementan
    ? `CASN Kementerian Pertanian 2026: ${num(i.totalKuota)} Kuota CPNS`
    : casnSearched.includes(slug)
      ? `Formasi CASN ${instName} 2026: ${num(i.totalKuota)} Kuota CPNS`
      : `Formasi ${SEO_LABEL} ${instName} (${num(i.totalKuota)} Kuota)`;
  const pelamar = PELAMAR_BY_SLUG.get(i.slug);
  const nama = i.singkatan && i.nama.length <= 45 ? `${i.nama} (${i.singkatan})` : instName;
  const description = `Formasi CASN ${nama}: ${num(i.totalKuota)} kuota, ${num(i.jabatanCount)} jabatan${pelamar && i.totalKuota ? `, rasio pelamar ${fmtRasio(pelamar.pelamar / i.totalKuota)}` : ""}. Cek jurusan, lokasi${edaran ? ", dan surat edaran" : ", dan syaratnya"}.`;
  return {
    title,
    description,
    alternates: { canonical: `/instansi/${i.slug}` },
    openGraph: { title, description, url: `/instansi/${i.slug}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function InstansiPage({ params }: Props) {
  const { slug } = await params;
  const ds = await getDataset();
  const inst = ds.instansiBySlug.get(slug);
  if (!inst) notFound();

  const list = ds.list.filter((f) => f.instansi.slug === slug);
  const jabatan = groupCount(list, (f) => `${f.jabatan.slug}|${f.jabatan.nama}`);
  const majors = selectedMajors();
  const prodi = prodiCount(list).slice(0, 15);
  const pengadaan = groupCount(list, (f) => f.jenisPengadaan);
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

  const focus = focusPairs.find((pair) => pair.agency === slug);
  const featured = focus && jabItems.find((item) => item.key === focus.job);
  const totalKuota = sumKuota(list);
  const nasionalKuota = Math.max(1, sumKuota(ds.list));
  const share = ((totalKuota / nasionalKuota) * 100).toFixed(1).replace(".", ",");
  const officialLink = getInstansiLink(inst.nama);
  const edaran = INSTANSI_EDARAN_LIST.find((e) => e.slug === inst.slug) ?? null;
  const padanan = PADANAN_BY_SLUG.get(inst.slug) ?? null;
  const shortName = inst.singkatan || inst.nama;

  // Statistik Pelamar BKN & Rasio Keketatan Nasional
  const pelamar = PELAMAR_BY_SLUG.get(inst.slug) ?? PELAMAR_BY_SLUG.get(inst.nama.trim().toLowerCase()) ?? null;
  const rawRatio = pelamar && totalKuota > 0 ? pelamar.pelamar / totalKuota : null;
  const submitPct = pelamar && pelamar.pelamar > 0 ? Math.min(100, (pelamar.submit / pelamar.pelamar) * 100) : null;
  const tier = peluangOf(rawRatio);

  // Hitung median & max rasio nasional untuk pembanding
  const nationalRatios: { slug: string; nama: string; ratio: number }[] = [];
  for (const row of PELAMAR_LIST) {
    const info = instansiInfo(row.nama);
    const agg = ds.instansiBySlug.get(info.slug);
    if (agg && agg.totalKuota > 0) {
      nationalRatios.push({ slug: agg.slug, nama: agg.singkatan || agg.nama, ratio: row.pelamar / agg.totalKuota });
    }
  }
  nationalRatios.sort((a, b) => a.ratio - b.ratio);
  const medianRatio =
    nationalRatios.length > 0 ? nationalRatios[Math.floor(nationalRatios.length / 2)].ratio : 25;
  const toughestInst = nationalRatios.at(-1) ?? { slug: "", nama: "Terketat", ratio: 120 };

  // Estimasi Target Skor Aman SKD (Top 3× Kuota)
  const safeZone = predictBknSafeZone({
    scoreTotal: 400,
    maxPossibleScore: 550,
    passedPg: true,
    instansiNama: inst.nama,
    kuotaInstansi: totalKuota,
  });

  // Komposisi Jenjang Pendidikan dari formasi instansi
  const jenjangMap = new Map<Jenjang, { kuota: number; formasi: number }>();
  for (const f of list) {
    const jSet = new Set<Jenjang>(f.terbukaSemuaJurusan);
    for (const p of f.prodi) jSet.add(p.jenjang);
    const primaryJenjang: Jenjang = jSet.size > 0 ? [...jSet][0] : "LAINNYA";
    const cur = jenjangMap.get(primaryJenjang) ?? { kuota: 0, formasi: 0 };
    cur.kuota += f.jumlah;
    cur.formasi += 1;
    jenjangMap.set(primaryJenjang, cur);
  }
  const jenjangBreakdown = [...jenjangMap.entries()]
    .map(([jenjang, v]) => ({
      jenjang,
      label: jenjangLabel(jenjang),
      kuota: v.kuota,
      formasi: v.formasi,
      pct: Math.round((v.kuota / Math.max(1, totalKuota)) * 1000) / 10,
    }))
    .sort((a, b) => b.kuota - a.kuota);

  const cari = `/cari?instansi=${slug}`;
  const facts: [string, React.ReactNode][] = [
    ["Persaingan", tier ? <Peluang tier={tier}>{PELUANG[tier].label}, {fmtRasio(rawRatio!)}</Peluang> : "Menunggu BKN"],
    ...(pelamar
      ? ([
          ["Pelamar", num(pelamar.pelamar)],
          ["Sudah submit", `${num(pelamar.submit)}${submitPct != null ? ` (${submitPct.toFixed(0)}%)` : ""}`],
          ["Peringkat peminat", `${pelamar.rank} dari ${PELAMAR_LIST.length}`],
        ] as [string, React.ReactNode][])
      : []),
    ["Skor SKD aman", `${safeZone.safeScoreMin}–${safeZone.safeScoreMax}`],
    ["Porsi kuota nasional", `${share}%`],
    ["Lokasi", provinsiAll > 0 ? `${num(lokasiCount)} di ${num(provinsiAll)} provinsi` : `${num(lokasiCount)} unit`],
  ];
  const pembanding = rawRatio != null
    ? [
        { label: shortName, value: rawRatio, own: true },
        { label: `Median ${nationalRatios.length} instansi`, value: medianRatio, own: false },
        ...(toughestInst.slug !== slug ? [{ label: `Terketat, ${toughestInst.nama}`, value: toughestInst.ratio, own: false }] : []),
      ]
    : [];
  const maxRasio = Math.max(1, ...pembanding.map((x) => x.value));

  const instansiJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "GovernmentOrganization",
        name: inst.nama,
        alternateName: inst.singkatan || undefined,
        url: edaran?.situsResmi ?? officialLink?.url ?? `${SITE_URL}/instansi/${inst.slug}`,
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
                  name: `Apa syarat khusus CPNS 2026 ${shortName}?`,
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: edaran.persyaratanKhusus.slice(0, 3).join(" "),
                  },
                },
                {
                  "@type": "Question",
                  name: `Bagaimana tahapan dan bobot SKB CPNS 2026 ${shortName}?`,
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
        compact
        photo="korpriNgobrol"
        eyebrow={<Breadcrumbs items={[{ href: "/instansi", label: "Instansi" }, { label: shortName }]} />}
        logo={<InstansiLogo nama={inst.nama} logo={inst.logo} singkatan={inst.singkatan} size={40} />}
        title={<>{casnSearched.includes(slug) && "Formasi CASN "}{inst.nama}</>}
        desc={`${num(list.length)} formasi untuk ${num(jabatan.length)} jabatan`}
      >
        {(featured || (slug === kementan && ds.prodiBySlug.has("s1-pertanian"))) && (
          <div className="mt-3 flex flex-col gap-1 text-[13px] font-medium text-maroon-700">
            {featured && (
              <Link className="hover:underline" href={featured.href}>
                {featured.label} di {shortName}, {num(featured.value)} kuota
              </Link>
            )}
            {slug === kementan && ds.prodiBySlug.has("s1-pertanian") && (
              <Link className="hover:underline" href={majorHref("s1-pertanian", majors)}>
                Cari formasi untuk lulusan S-1 Pertanian di semua instansi
              </Link>
            )}
          </div>
        )}
      </PageBanner>

      <div className="container-page mt-8 grid grid-cols-1 items-start gap-10 pb-16 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-16">
        <aside aria-label={`Ringkasan ${shortName}`} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:sticky lg:top-20 lg:order-last">
          <p className="text-[12.5px] text-slate-500">Kuota</p>
          <p className="mt-1 text-[28px] leading-none font-semibold tracking-tight tabular-nums">{num(totalKuota)}</p>
          <dl className="mt-5 divide-y divide-slate-100 border-t border-slate-100 text-[13px]">
            {facts.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-5 py-2.5">
                <dt className="shrink-0 text-slate-500">{label}</dt>
                <dd className="min-w-0 text-right font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 space-y-2 text-sm font-medium">
            <Link href="/tryout" className="flex h-11 items-center justify-center rounded-full bg-maroon-600 text-white hover:bg-maroon-700">Latihan SKD</Link>
            <Link href={cari} className="flex h-11 items-center justify-center rounded-full border border-slate-300 hover:bg-slate-50">Lihat formasi</Link>
            {edaran?.hasPdf && edaran.pdfPath && (
              <a href={edaran.pdfPath} target="_blank" rel="noopener noreferrer" className="flex min-h-9 items-center justify-center text-[13px] text-maroon-700 hover:underline">
                Unduh surat edaran
              </a>
            )}
          </div>
        </aside>

        <div className="min-w-0 space-y-8">
          <section>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className={HEADING}>Persaingan</h2>
              <Link href="/statistik" className="shrink-0 text-[13px] font-semibold text-maroon-700 hover:underline">Semua instansi</Link>
            </div>
            {pembanding.length > 0 ? (
              <>
                <p className="mt-1 text-[12.5px] text-slate-500">Pelamar per kursi, data BKN {pelamarJson.updatedLabel}</p>
                <ul className="mt-4 space-y-4">
                  {pembanding.map((x) => (
                    <li key={x.label}>
                      <div className={`flex justify-between gap-3 text-[13.5px] ${x.own ? "font-semibold" : "text-slate-600"}`}>
                        <span className="truncate">{x.label}</span>
                        <span className="tabular-nums">{fmtRasio(x.value)}</span>
                      </div>
                      <Bar pct={(x.value / maxRasio) * 100} strong={x.own} />
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-2 text-[13.5px] text-slate-600">BKN belum merilis data pelamar instansi ini.</p>
            )}
          </section>

          <section className={SECTION}>
            <h2 className={HEADING}>Jenjang pendidikan</h2>
            <ul className="mt-3 space-y-1">
              {jenjangBreakdown.slice(0, 6).map((j) => (
                <li key={j.jenjang}>
                  <Link href={`${cari}&jenjang=${encodeURIComponent(j.jenjang)}`} prefetch={false} className="group block py-1.5">
                    <span className="flex justify-between gap-3 text-[13.5px]">
                      <span className="font-medium group-hover:text-maroon-700">{j.label}</span>
                      <span className="text-slate-500 tabular-nums">
                        <strong className="font-semibold text-ink">{num(j.kuota)}</strong> ({j.pct.toFixed(1).replace(".", ",")}%)
                      </span>
                    </span>
                    <Bar pct={j.pct} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {edaran && (
            <section className={SECTION}>
              <h2 className={HEADING}>Surat edaran {shortName} 2026</h2>
              <InstansiEdaranTabs edaran={edaran} padanan={padanan} instansiSingkatan={shortName}
                officialUrl={officialLink?.url} officialLabel={officialLink?.label} />
            </section>
          )}

          <section className={SECTION}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className={HEADING}>Kuota per jabatan</h2>
              <p className="shrink-0 text-[12.5px] text-slate-500 tabular-nums">{num(jabatan.length)} jabatan</p>
            </div>
            <Rows items={jabItems.slice(0, JAB_SHOWN)} />
            {jabItems.length > JAB_SHOWN && (
              <details className="group/more">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[13px] font-semibold text-maroon-700 group-open/more:hidden [&::-webkit-details-marker]:hidden">
                  Tampilkan {Math.min(48, jabItems.length - JAB_SHOWN)} jabatan lainnya
                  <ChevronDown aria-hidden className="size-4" />
                </summary>
                <div className="border-t border-slate-100 [&>ul]:mt-0">
                  <Rows items={jabItems.slice(JAB_SHOWN, JAB_SHOWN + 48)} />
                </div>
                {jabItems.length > JAB_SHOWN + 48 && (
                  <Link href={cari} prefetch={false} className="flex min-h-11 items-center text-[13px] font-semibold text-maroon-700 hover:underline">
                    Lihat semua {num(jabItems.length)} jabatan
                  </Link>
                )}
              </details>
            )}
          </section>

          {(prodi.length > 0 || provinsi.length > 0 || pengadaan.length > 1) && (
            <div className={`${SECTION} grid grid-cols-1 gap-x-12 gap-y-8 sm:grid-cols-2`}>
              {prodi.length > 0 && (
                <section className="min-w-0">
                  <h2 className={HEADING}>Prodi terbanyak</h2>
                  <Rows items={prodi.slice(0, 10).map((p) => ({ key: p.slug, href: `${cari}&jurusan=${encodeURIComponent(p.slug)}`, label: titleCase(p.label), value: p.kuota }))} />
                </section>
              )}
              {provinsi.length > 0 && (
                <section className="min-w-0">
                  <h2 className={HEADING}>Provinsi terbanyak</h2>
                  <Rows items={provinsi.map(([pv, v]) => ({ key: pv, href: `${cari}&lokasi=${provinsiSlug(pv)}`, label: pv, value: v.kuota }))} />
                </section>
              )}
              {pengadaan.length > 1 && (
                <section className="min-w-0">
                  <h2 className={HEADING}>Jenis pengadaan</h2>
                  <Rows items={pengadaan.map(([p, v]) => ({ key: p, href: `${cari}&pengadaan=${encodeURIComponent(p)}`, label: p, value: v.kuota, sub: `${((v.kuota / totalKuota) * 100).toFixed(1).replace(".", ",")}%` }))} />
                </section>
              )}
            </div>
          )}

          <div className={SECTION}>
          <PageFaq
            plain
            title="Pertanyaan umum"
            items={[
              {
                q: `Berapa total kuota dan pelamar CPNS 2026 di ${inst.nama}?`,
                a: `${inst.nama} membuka total ${num(totalKuota)} kuota pada ${num(list.length)} formasi (${num(jabatan.length)} jabatan) di ${num(lokasiCount)} lokasi.${
                  pelamar
                    ? ` Berdasarkan statistik BKN (${pelamarJson.updatedLabel}), tercatat ${num(pelamar.pelamar)} pelamar dengan ${num(pelamar.submit)} sudah submit final (rasio ${rawRatio != null ? fmtRasio(rawRatio) : "—"}).`
                    : ""
                }`,
              },
              ...(jabItems.length > 1 ? [{
                q: `Jabatan apa yang paling banyak dibuka di ${shortName}?`,
                a: `Kuota terbanyak di ${inst.nama} adalah ${daftarKuota(jabItems.slice(0, 3))}.`,
              }] : []),
              {
                q: `Di mana saya bisa mengunduh surat edaran resmi dan cek padanan ${shortName}?`,
                a: edaran?.hasPdf
                  ? `PDF pengumuman resmi No. ${edaran.nomorPengumuman} dapat diunduh lewat tombol Unduh surat edaran di halaman ini, atau melalui portal resmi ${edaran.situsResmi}.`
                  : `Rangkuman syarat khusus dan tautan pengumuman resmi ${inst.nama} tersedia di menu Informasi serta di portal resmi pengadaan instansi.`,
              },
              {
                q: "Bagaimana cara cek apakah jurusan saya bisa melamar di instansi ini?",
                a: `Klik salah satu jenjang pada bagian Jenjang pendidikan di atas atau buka halaman Cari Formasi yang sudah terfilter otomatis untuk ${shortName}, lalu cocokkan nama prodi 1-to-1 sesuai ijazah.`,
              },
            ] satisfies FaqItem[]}
          />
          </div>
        </div>
      </div>
    </div>
  );
}
