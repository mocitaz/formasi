import { majorHref, selectedMajors, focusPairs, kementan } from "@/lib/seo/formasi";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Gauge,
  GraduationCap,
  Users,
} from "lucide-react";
import { InstansiEdaranTabs, type PadananInfo } from "@/components/InstansiEdaranTabs";
import { InstansiLogo } from "@/components/InstansiLogo";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { Panel } from "@/components/Panel";
import { RankList } from "@/components/RankList";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import padananJson from "@/data/padanan.json";
import pelamarJson from "@/data/pelamar.json";
import { INSTANSI_EDARAN_LIST } from "@/data/timeline-cpns-2026";
import { provinsiSlug } from "@/lib/aggregate";
import { getDataset, groupCount, prodiCount, sumKuota } from "@/lib/data";
import { jenjangLabel, num } from "@/lib/format";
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

const JENJANG_BAR_COLORS: Record<string, string> = {
  SLTA: "#DC2626",
  "D-III": "#2563EB",
  "D-IV": "#0891B2",
  "S-1": "#0D9488",
  "S-2": "#7C3AED",
  PROFESI: "#D97706",
  DOKTER: "#0F172A",
  LAINNYA: "#94A3B8",
};

function fmtRatio(r: number): string {
  return r >= 10 ? `1:${Math.round(r)}` : `1:${r.toFixed(1).replace(".", ",")}`;
}

function competitionTier(ratio: number | null) {
  if (ratio == null || !Number.isFinite(ratio)) {
    return {
      badge: "Menunggu BKN",
      shortLabel: "Menunggu",
      pillCls: "bg-[#0F172A] text-white",
      barCls: "bg-slate-400",
      accentText: "text-ink",
    };
  }
  if (ratio < 15) {
    return {
      badge: "Longgar · Peluang Besar",
      shortLabel: "Longgar",
      pillCls: "bg-[#0D9488] text-white",
      barCls: "bg-[#0D9488]",
      accentText: "text-[#0F766E]",
    };
  }
  if (ratio < 40) {
    return {
      badge: "Persaingan Sedang",
      shortLabel: "Sedang",
      pillCls: "bg-[#2563EB] text-white",
      barCls: "bg-[#2563EB]",
      accentText: "text-[#1D4ED8]",
    };
  }
  if (ratio < 80) {
    return {
      badge: "Persaingan Ketat",
      shortLabel: "Ketat",
      pillCls: "bg-[#D97706] text-white",
      barCls: "bg-[#D97706]",
      accentText: "text-[#B45309]",
    };
  }
  return {
    badge: "Sangat Ketat",
    shortLabel: "Sangat Ketat",
    pillCls: "bg-[#DC2626] text-white",
    barCls: "bg-[#DC2626]",
    accentText: "text-[#DC2626]",
  };
}

/** Skala logaritmik agar 1:5, 1:25, 1:80, 1:250 terlihat proporsional di gauge. */
function ratioGaugePct(ratio: number, maxRatio: number): number {
  const safeMax = Math.max(100, maxRatio);
  const v = Math.log10(Math.max(1, ratio) + 1) / Math.log10(safeMax + 1);
  return Math.min(96, Math.max(4, Math.round(v * 100)));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const i = (await getDataset()).instansiBySlug.get(slug);
  if (!i) return { title: "Instansi tidak ditemukan" };
  const edaran = INSTANSI_EDARAN_LIST.find((e) => e.slug === i.slug);
  const instName = i.singkatan || i.nama;
  const title = slug === kementan
    ? `CASN Kementerian Pertanian (Kementan) – Formasi ${SEO_LABEL}`
    : `Formasi ${SEO_LABEL} ${instName} (${num(i.totalKuota)} Kuota)`;
  const description = `Cek ${num(i.totalKuota)} kuota untuk ${num(i.jabatanCount)} jabatan di ${i.nama}. Lihat jurusan, lokasi penempatan${edaran ? ", surat edaran resmi," : ""} dan rincian formasi SSCASN BKN.`;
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
  const submitRatio = pelamar && totalKuota > 0 ? pelamar.submit / totalKuota : null;
  const submitPct = pelamar && pelamar.pelamar > 0 ? Math.min(100, (pelamar.submit / pelamar.pelamar) * 100) : null;
  const belumSubmit = pelamar ? Math.max(0, pelamar.pelamar - pelamar.submit) : null;
  const tier = competitionTier(rawRatio);

  // Hitung median & max rasio nasional untuk horizontal gauge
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
  const maxGaugeRatio = Math.max(100, toughestInst.ratio);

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
      color: JENJANG_BAR_COLORS[jenjang] ?? "#64748B",
    }))
    .sort((a, b) => b.kuota - a.kuota);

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

      {/* 1. COMPACT LIGHT EDITORIAL BANNER (MINIMAL, SIMETRIS, TANPA RIBET) */}
      <div className="container-page pt-2.5 sm:pt-3">
        <section className="rounded-[20px] border border-[#DCE7F5] bg-gradient-to-r from-[#F8FBFF] via-[#F2F7FE] to-[#EAF2FC] px-4 py-4 sm:rounded-[22px] sm:px-7 sm:py-6">
          <Breadcrumbs items={[{ href: "/instansi", label: "Instansi" }, { label: shortName }]} />

          <div className="mt-3 flex flex-col gap-4 sm:mt-3.5 sm:gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
            {/* Kiri: Logo + Nama Instansi + Info Ringkas */}
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-2xs sm:size-15">
                <InstansiLogo nama={inst.nama} logo={inst.logo} singkatan={inst.singkatan} size={38} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold sm:text-[10.5px] ${tier.pillCls}`}>
                    {tier.badge}
                  </span>
                  {pelamar && (
                    <span className="inline-flex items-center rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200/80 tabular-nums sm:px-2.5 sm:text-[10.5px]">
                      Rank #{pelamar.rank}
                    </span>
                  )}
                  {padanan?.status === "resmi" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80 sm:text-[10.5px]">
                      <CheckCircle2 aria-hidden className="size-3" />
                      Padanan Resmi
                    </span>
                  )}
                </div>

                <h1 className="mt-1.5 text-[18px] font-bold leading-tight tracking-[-0.025em] text-ink sm:text-[26px]">
                  {slug === kementan && "Formasi CASN "}{inst.nama}
                </h1>
                {featured && (
                  <Link className="text-sm text-primary underline" href={featured.href}>
                    {featured.label} di {shortName} · {num(featured.value)} kuota
                  </Link>
                )}
                {slug === kementan && ds.prodiBySlug.has("s1-pertanian") && (
                  <Link className="text-sm text-primary underline" href={majorHref("s1-pertanian", majors)}>
                    Cari formasi untuk lulusan S-1 Pertanian di semua instansi
                  </Link>
                )}

                <p className="mt-1 text-[11.5px] text-slate-500 tabular-nums">
                  {num(list.length)} formasi · {num(jabatan.length)} jabatan · {num(lokasiCount)} lokasi
                </p>
              </div>
            </div>

            {/* Kanan: 3 Angka Inti dalam 1 Kartu Putih Bersih & Simetris */}
            <div className="grid shrink-0 grid-cols-3 divide-x divide-slate-100 rounded-2xl border border-slate-200/85 bg-white py-2.5 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)] sm:py-3.5 lg:min-w-[390px]">
              <div className="px-2 text-center sm:px-4">
                <p className="text-[9.5px] font-medium text-slate-500 sm:text-[10.5px]">Rasio Pelamar</p>
                <p className={`mt-1 text-[16px] font-extrabold leading-none tabular-nums sm:text-[21px] ${tier.accentText}`}>
                  {rawRatio != null ? fmtRatio(rawRatio) : "—"}
                </p>
              </div>
              <div className="px-2 text-center sm:px-4">
                <p className="text-[9.5px] font-medium text-slate-500 sm:text-[10.5px]">Skor Aman</p>
                <p className="mt-1 text-[16px] font-extrabold leading-none text-ink tabular-nums sm:text-[21px]">
                  {safeZone.safeScoreMin}–{safeZone.safeScoreMax}
                </p>
              </div>
              <div className="px-2 text-center sm:px-4">
                <p className="text-[9.5px] font-medium text-slate-500 sm:text-[10.5px]">Submit Final</p>
                <p className="mt-1 text-[16px] font-extrabold leading-none text-ink tabular-nums sm:text-[21px]">
                  {submitPct != null ? `${submitPct.toFixed(0)}%` : "—"}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="container-page space-y-4 pb-20 pt-4 sm:space-y-6 sm:pt-5">
        {/* 2. DASHBOARD STATISTIK PERSAINGAN & PELUANG BKN (RAPI, SIMETRIS, DATA-FIRST) */}
        <section aria-label={`Statistik Persaingan ${shortName}`} className="space-y-3.5 sm:space-y-4">
          {/* 4 Kartu Metrik Simetris */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
            <div className="flex flex-col justify-between rounded-[16px] border border-slate-200/85 bg-white p-3 sm:rounded-[18px] sm:p-4">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 sm:text-[11.5px]">
                <span>Total Pelamar</span>
                <Users aria-hidden className="size-3.5 text-slate-400" />
              </div>
              <p className="mt-1.5 text-[18px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums sm:mt-2 sm:text-[22px]">
                {pelamar ? num(pelamar.pelamar) : "—"}
              </p>
              <p className="mt-1.5 truncate text-[10.5px] text-slate-500 tabular-nums sm:text-[11px]">
                {pelamar ? `Rank #${pelamar.rank} / ${PELAMAR_LIST.length}` : "Menunggu BKN"}
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-[16px] border border-slate-200/85 bg-white p-3 sm:rounded-[18px] sm:p-4">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 sm:text-[11.5px]">
                <span>Submit Final</span>
                <CheckCircle2 aria-hidden className="size-3.5 text-emerald-600" />
              </div>
              <p className="mt-1.5 text-[18px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums sm:mt-2 sm:text-[22px]">
                {pelamar ? num(pelamar.submit) : "—"}
              </p>
              <p className="mt-1.5 truncate text-[10.5px] text-slate-500 tabular-nums sm:text-[11px]">
                {submitPct != null && belumSubmit != null
                  ? `${submitPct.toFixed(1).replace(".", ",")}% · -${num(belumSubmit)}`
                  : "Menunggu BKN"}
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-[16px] border border-slate-200/85 bg-white p-3 sm:rounded-[18px] sm:p-4">
              <div className="flex items-center justify-between gap-1 text-[11px] font-medium text-slate-500 sm:text-[11.5px]">
                <span className="truncate">Rasio Efektif</span>
                <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9.5px] font-bold sm:px-2 sm:text-[10px] ${tier.pillCls}`}>
                  {tier.shortLabel}
                </span>
              </div>
              <p className={`mt-1.5 text-[18px] font-extrabold leading-none tracking-[-0.03em] tabular-nums sm:mt-2 sm:text-[22px] ${tier.accentText}`}>
                {submitRatio != null ? fmtRatio(submitRatio) : "—"}
              </p>
              <p className="mt-1.5 truncate text-[10.5px] text-slate-500 tabular-nums sm:text-[11px]">
                {rawRatio != null ? `Total ${fmtRatio(rawRatio)}` : "Submit ÷ Kuota"}
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-[16px] border border-slate-200/85 bg-white p-3 sm:rounded-[18px] sm:p-4">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 sm:text-[11.5px]">
                <span>Kuota Nasional</span>
                <Briefcase aria-hidden className="size-3.5 text-slate-400" />
              </div>
              <p className="mt-1.5 text-[18px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums sm:mt-2 sm:text-[22px]">
                {num(totalKuota)}
              </p>
              <p className="mt-1.5 truncate text-[10.5px] text-slate-500 tabular-nums sm:text-[11px]">
                {share}% · {provinsiAll > 0 ? `${num(provinsiAll)} prov` : `${num(lokasiCount)} unit`}
              </p>
            </div>
          </div>

          {/* 2-Kolom Visual Analytics: Spectrum + Benchmark Chart & Donut Chart Komposisi Jenjang */}
          <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
            {/* Kiri: Posisi Keketatan vs Nasional */}
            <div className="flex flex-col justify-between rounded-[22px] border border-slate-200/85 bg-white p-5 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.14)] sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex size-8 items-center justify-center rounded-xl bg-[#F4F6FA] text-[#DC2626]">
                    <Gauge aria-hidden className="size-4" />
                  </span>
                  <div>
                    <h2 className="text-[14.5px] font-semibold leading-tight tracking-[-0.02em] text-ink">
                      Posisi Keketatan vs Nasional
                    </h2>
                    <p className="text-[11px] text-slate-500">Skala rasio pelamar per 1 kursi (BKN)</p>
                  </div>
                </div>
                <Link href="/statistik" className="text-[12px] font-semibold text-[#DC2626] hover:underline">
                  Semua 23 →
                </Link>
              </div>

              {rawRatio != null ? (
                <div className="mt-5 flex flex-1 flex-col justify-between gap-5">
                  {/* 4-Zone Segmented Spectrum + Floating Callout Pin */}
                  <div className="relative pt-9">
                    {/* Floating Pin Instansi */}
                    <div
                      className="absolute top-0 z-10 -translate-x-1/2"
                      style={{ left: `${ratioGaugePct(rawRatio, maxGaugeRatio)}%` }}
                    >
                      <div className="whitespace-nowrap rounded-lg bg-[#0F172A] px-2.5 py-1 font-mono text-[10.5px] font-bold text-white shadow-md tabular-nums">
                        {shortName} · {fmtRatio(rawRatio)}
                      </div>
                      <div className="mx-auto h-0 w-0 border-x-[5px] border-t-[5px] border-x-transparent border-t-[#0F172A]" />
                    </div>

                    {/* 4 Segmen Warna Solid Selaras Badge */}
                    <div className="relative grid h-3 w-full grid-cols-4 gap-1">
                      <span className="rounded-l-full bg-[#0D9488]" />
                      <span className="bg-[#2563EB]" />
                      <span className="bg-[#D97706]" />
                      <span className="rounded-r-full bg-[#DC2626]" />

                      {/* Garis Referensi Median Nasional */}
                      <span
                        aria-hidden
                        className="pointer-events-none absolute -top-1 -bottom-1 w-[2px] -translate-x-1/2 rounded-full bg-[#0F172A]/45"
                        style={{ left: `${ratioGaugePct(medianRatio, maxGaugeRatio)}%` }}
                        title={`Median Nasional: ${fmtRatio(medianRatio)}`}
                      />
                    </div>

                    {/* Axis Labels */}
                    <div className="mt-2 grid grid-cols-4 gap-1 text-center font-mono text-[10px] font-medium text-slate-500">
                      <span>&lt;1:15</span>
                      <span>1:15–40</span>
                      <span>1:40–80</span>
                      <span>1:80+</span>
                    </div>
                  </div>

                  {/* Horizontal Benchmark Comparison Bars */}
                  <div className="space-y-2.5 border-t border-slate-100 pt-4">
                    {[
                      {
                        label: shortName,
                        value: rawRatio,
                        barCls: tier.barCls,
                        valCls: tier.accentText,
                        highlight: true,
                      },
                      {
                        label: "Median 23 Instansi",
                        value: medianRatio,
                        barCls: "bg-slate-400",
                        valCls: "text-ink",
                        highlight: false,
                      },
                      {
                        label: `Terketat (${toughestInst.nama})`,
                        value: toughestInst.ratio,
                        barCls: "bg-[#DC2626]/80",
                        valCls: "text-[#DC2626]",
                        highlight: false,
                      },
                    ].map((row) => (
                      <div key={row.label} className="grid grid-cols-[120px_1fr_52px] items-center gap-3 sm:grid-cols-[140px_1fr_56px]">
                        <span
                          className={`truncate text-[12px] ${
                            row.highlight ? "font-semibold text-ink" : "font-medium text-slate-500"
                          }`}
                        >
                          {row.label}
                        </span>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${row.barCls}`}
                            style={{ width: `${Math.max(8, ratioGaugePct(row.value, maxGaugeRatio))}%` }}
                          />
                        </div>
                        <span className={`text-right font-mono text-[12.5px] font-bold tabular-nums ${row.valCls}`}>
                          {fmtRatio(row.value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-[13px] text-muted">Menunggu rilis data pelamar BKN.</p>
              )}
            </div>

            {/* Kanan: SVG Donut Chart + Ranked Legend Komposisi Jenjang */}
            <div className="flex flex-col justify-between rounded-[22px] border border-slate-200/85 bg-white p-5 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.14)] sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex size-8 items-center justify-center rounded-xl bg-[#F4F6FA] text-[#0F172A]">
                    <GraduationCap aria-hidden className="size-4" />
                  </span>
                  <div>
                    <h2 className="text-[14.5px] font-semibold leading-tight tracking-[-0.02em] text-ink">
                      Komposisi Jenjang
                    </h2>
                    <p className="text-[11px] text-slate-500">Klik jenjang untuk filter formasi</p>
                  </div>
                </div>
                <Link href={`/cari?instansi=${slug}`} className="text-[12px] font-semibold text-[#DC2626] hover:underline">
                  Filter →
                </Link>
              </div>

              <div className="mt-5 flex flex-1 flex-col items-center gap-5 sm:flex-row sm:items-center">
                {/* SVG Donut Chart */}
                {(() => {
                  const R = 52;
                  const C = 2 * Math.PI * R;
                  let offset = 0;
                  return (
                    <div className="relative size-[136px] shrink-0">
                      <svg viewBox="0 0 136 136" className="size-full -rotate-90" aria-hidden="true">
                        <circle cx="68" cy="68" r={R} fill="none" stroke="#F1F5F9" strokeWidth="16" />
                        {jenjangBreakdown.map((j) => {
                          const segLen = Math.max(0, (j.pct / 100) * C);
                          const dashGap = jenjangBreakdown.length > 1 ? 2.5 : 0;
                          const dash = Math.max(0, segLen - dashGap);
                          const currentOffset = offset;
                          offset += segLen;
                          return (
                            <circle
                              key={j.jenjang}
                              cx="68"
                              cy="68"
                              r={R}
                              fill="none"
                              stroke={j.color}
                              strokeWidth="16"
                              strokeDasharray={`${dash} ${C - dash}`}
                              strokeDashoffset={-currentOffset}
                              strokeLinecap="butt"
                            />
                          );
                        })}
                      </svg>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="font-mono text-[17px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums">
                          {num(totalKuota)}
                        </span>
                        <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.06em] text-slate-400">
                          kuota
                        </span>
                      </div>
                    </div>
                  );
                })()}

                {/* Ranked Interactive Legend Rows */}
                <div className="w-full min-w-0 flex-1 space-y-1.5">
                  {jenjangBreakdown.slice(0, 6).map((j) => (
                    <Link
                      key={j.jenjang}
                      href={`/cari?instansi=${slug}&jenjang=${encodeURIComponent(j.jenjang)}`}
                      prefetch={false}
                      className="group grid grid-cols-[10px_76px_1fr_auto] items-center gap-2.5 rounded-xl px-2.5 py-1.5 transition-colors hover:bg-[#F8FAFC]"
                    >
                      <span aria-hidden className="size-2.5 rounded-full" style={{ backgroundColor: j.color }} />
                      <span className="truncate text-[12.5px] font-semibold text-ink group-hover:text-[#DC2626]">
                        {j.label}
                      </span>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${Math.max(4, j.pct)}%`, backgroundColor: j.color }}
                        />
                      </div>
                      <span className="shrink-0 font-mono text-[12px] tabular-nums">
                        <strong className="font-bold text-ink">{num(j.kuota)}</strong>
                        <span className="ml-1.5 text-[11px] text-slate-400">
                          {j.pct.toFixed(1).replace(".", ",")}%
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. RINGKASAN SURAT EDARAN, SYARAT KRITIS, BOBOT SKB & PADANAN (INLINE 3 TAB) */}
        {edaran && (
          <InstansiEdaranTabs
            edaran={edaran}
            padanan={padanan}
            instansiNama={inst.nama}
            instansiLogo={inst.logo}
            instansiSingkatan={shortName}
            officialUrl={officialLink?.url}
            officialLabel={officialLink?.label}
          />
        )}

        {/* RINCIAN JABATAN & SEBARAN (TANPA PANEL FORMASI KUOTA TERBANYAK) */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_340px]">
          <div className="min-w-0">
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
                    href: majorHref(p.slug, majors),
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

        <div className="pt-2">
          <PageFaq
            title={`Pertanyaan seputar CPNS ${shortName}`}
            items={[
              {
                q: `Berapa total kuota dan pelamar CPNS 2026 di ${inst.nama}?`,
                a: `${inst.nama} membuka total ${num(totalKuota)} kuota pada ${num(list.length)} formasi (${num(jabatan.length)} jabatan) di ${num(lokasiCount)} lokasi.${
                  pelamar
                    ? ` Berdasarkan statistik BKN (${pelamarJson.updatedLabel}), tercatat ${num(pelamar.pelamar)} pelamar dengan ${num(pelamar.submit)} sudah submit final (rasio ${rawRatio != null ? fmtRatio(rawRatio) : "—"}).`
                    : ""
                }`,
              },
              {
                q: `Di mana saya bisa mengunduh surat edaran resmi dan cek padanan ${shortName}?`,
                a: edaran?.hasPdf
                  ? `PDF pengumuman resmi No. ${edaran.nomorPengumuman} dapat diunduh langsung dari tab Dokumen Wajib & PDF di atas, atau melalui portal resmi ${edaran.situsResmi}.`
                  : `Rangkuman syarat khusus dan tautan pengumuman resmi ${inst.nama} tersedia di menu Informasi serta di portal resmi pengadaan instansi.`,
              },
              {
                q: "Bagaimana cara cek apakah jurusan saya bisa melamar di instansi ini?",
                a: `Klik salah satu jenjang pada Komposisi Jenjang di atas atau buka halaman Cari Formasi yang sudah terfilter otomatis untuk ${shortName}, lalu cocokkan nama prodi 1-to-1 sesuai ijazah.`,
              },
            ] satisfies FaqItem[]}
          />
        </div>
      </div>
    </div>
  );
}
