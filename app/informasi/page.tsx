import { Suspense } from "react";
import type { Metadata } from "next";
import { PageBanner } from "@/components/PageBanner";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { TimelineHubClient, type TimelineInstansiEnriched } from "@/components/TimelineHubClient";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { INSTANSI_EDARAN_LIST, TIMELINE_META, TIMELINE_STAGES } from "@/data/timeline-cpns-2026";
import { getDataset } from "@/lib/data";
import { jadwalTahap } from "@/lib/jadwal";
import { OG_HOME } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Jadwal & Surat Edaran CPNS 2026 (23 Instansi)",
  description:
    "Jadwal CPNS 2026 setelah pendaftaran ditutup: hasil administrasi, masa sanggah, SKD, SKB, hingga NIP. Lengkap dengan surat edaran 23 instansi.",
  keywords: [
    "penerimaan CPNS 2026",
    "rekrutmen CPNS 2026",
    "jadwal CPNS 2026",
    "kuota CPNS 2026",
    "timeline CPNS 2026",
    "pengumuman hasil administrasi CPNS 2026",
    "jadwal SKD CPNS 2026",
    "jadwal SKB CPNS 2026",
    "surat edaran CPNS 2026",
    "PDF pengumuman CPNS 2026",
  ],
  alternates: { canonical: "/informasi" },
  openGraph: {
    title: "Jadwal & Surat Edaran CPNS 2026 (23 Instansi)",
    description:
      "Jadwal resmi 27 tahapan CPNS 2026, syarat khusus, bobot SKB, dan unduh PDF surat edaran 23 instansi.",
    url: "/informasi",
    images: [{ url: OG_HOME, width: 1200, height: 630, alt: "Jadwal & Surat Edaran CPNS 2026" }],
  },
};

export default async function InformasiPage() {
  const ds = await getDataset();
  const bySlug = new Map(ds.instansi.map((i) => [i.slug, i]));

  const instansiList: TimelineInstansiEnriched[] = INSTANSI_EDARAN_LIST.map((item) => {
    const match = bySlug.get(item.slug);
    return {
      ...item,
      logo: match?.logo ?? null,
      liveKuota: match?.totalKuota ?? null,
    };
  }).sort((a, b) => (b.totalKuota ?? b.liveKuota ?? 0) - (a.totalKuota ?? a.liveKuota ?? 0));

  const informasiJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemList",
        name: "Jadwal 27 Tahapan Seleksi CPNS 2026",
        description: `Jadwal induk seleksi CPNS TA 2026 berdasarkan Surat Kepala BKN ${TIMELINE_META.nomorSurat}.`,
        numberOfItems: TIMELINE_STAGES.length,
        itemListElement: TIMELINE_STAGES.map((s) => ({
          "@type": "ListItem",
          position: s.no,
          name: `${s.kegiatan} (${s.jadwalText})`,
        })),
      },
    ],
  };

  // Halaman ini dirender tiap kunjungan, jadi jawabannya selalu mengikuti tahap yang sedang berjalan
  const now = Date.now();
  const at = (date: string, time: string) => new Date(`${date}T${time}+07:00`).getTime();
  const berjalan = TIMELINE_STAGES.filter((s) => at(s.startDate, "00:00:00") <= now && now <= at(s.endDate, "23:59:59"));
  const berikutnya = TIMELINE_STAGES.find((s) => at(s.startDate, "00:00:00") > now);
  const tahapan = (s: (typeof TIMELINE_STAGES)[number]) => `${s.kegiatan} (${s.jadwalText})`;
  const faq: FaqItem[] = [
    {
      q: "Apakah pendaftaran CPNS 2026 masih dibuka?",
      a: [
        `Tidak. Pendaftaran berlangsung ${jadwalTahap(2)} dan sudah ditutup.`,
        berjalan.length > 0 && `Tahap yang sedang berjalan: ${berjalan.map(tahapan).join(" dan ")}.`,
        berikutnya && `Berikutnya: ${tahapan(berikutnya)}.`,
      ].filter(Boolean).join(" "),
    },
    {
      q: "Kapan hasil seleksi administrasi CPNS 2026 diumumkan?",
      a: `Hasilnya diumumkan ${jadwalTahap(4)}. Kalau dinyatakan TMS, masa sanggahnya ${jadwalTahap(5)}, dan pengumuman setelah sanggah ${jadwalTahap(7)}.`,
    },
    {
      q: "Kapan pelaksanaan SKD CAT dan SKB CPNS 2026?",
      a: "Pelaksanaan SKD CPNS (CAT) dijadwalkan pada 02 s.d. 21 Februari 2027, sedangkan SKB CAT pada 30 Maret s.d. 06 April 2027 dan SKB Non-CAT pada 03 s.d. 12 April 2027.",
    },
    {
      q: "Apakah tahapan dan bobot SKB tiap instansi bisa berbeda?",
      a: "Ya. Meski mengikuti jadwal induk BKN, tiap instansi menetapkan syarat khusus dan SKB tambahannya sendiri, misalnya wawancara, psikotes, atau kesamaptaan. Pilih instansimu di tab Surat edaran untuk membaca rangkuman dan mengunduh PDF resminya.",
    },
    {
      q: "Apakah PDF pengumuman di halaman ini berasal dari instansi resmi?",
      a: "Ya. Seluruh file PDF dan rangkuman diambil langsung dari pengumuman resmi masing-masing kementerian/lembaga. Selalu cek juga situs resmi instansi apabila ada adendum/perubahan terbaru.",
    },
  ];

  return (
    <div className="bg-white">
      <JsonLd data={informasiJsonLd} />
      <PageBanner
        compact
        fullBleed
        photo="korpriTrio"
        eyebrow={<Breadcrumbs items={[{ label: "Informasi" }]} />}
        title="Jadwal dan surat edaran CPNS 2026"
        desc={`${TIMELINE_STAGES.length} tahapan resmi BKN dan rangkuman pengumuman ${instansiList.length} instansi.`}
      />

      <div className="container-page space-y-14 pt-4 pb-16">
        <Suspense fallback={<div className="skeleton h-96 w-full rounded-2xl" />}>
          <TimelineHubClient meta={TIMELINE_META} stages={TIMELINE_STAGES} instansiList={instansiList} serverNow={Date.now()} />
        </Suspense>

        <PageFaq
          plain
          title="Pertanyaan umum"
          items={faq}
        />
      </div>
    </div>
  );
}
