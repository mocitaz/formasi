import { Suspense } from "react";
import type { Metadata } from "next";
import { Download, FileText } from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { TimelineHubClient, type TimelineInstansiEnriched } from "@/components/TimelineHubClient";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { INSTANSI_EDARAN_LIST, TIMELINE_META, TIMELINE_STAGES } from "@/data/timeline-cpns-2026";
import { getDataset } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Jadwal & Surat Edaran CPNS 2026 (23 Instansi)",
  description:
    "Jadwal resmi 27 tahapan CPNS 2026 (pendaftaran, SKD, SKB hingga NIP), kuota 23 instansi, syarat khusus, dan unduh PDF surat edaran.",
  keywords: [
    "penerimaan CPNS 2026",
    "rekrutmen CPNS 2026",
    "jadwal CPNS 2026",
    "kuota CPNS 2026",
    "timeline CPNS 2026",
    "pendaftaran CPNS 2026",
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
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Jadwal & Surat Edaran CPNS 2026" }],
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
      liveFormasi: match?.totalFormasi ?? null,
    };
  });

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
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "Kapan jadwal pendaftaran seleksi CPNS 2026?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Berdasarkan Surat Kepala BKN Nomor 7758/B-KS.04.01/SD/K/2026, pendaftaran seleksi CPNS 2026 berlangsung pada 27 November s.d. 27 Desember 2026 melalui portal sscasn.bkn.go.id.",
            },
          },
          {
            "@type": "Question",
            name: "Kapan pelaksanaan SKD dan SKB CPNS 2026?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Pelaksanaan SKD CPNS (CAT) dijadwalkan pada 02 s.d. 21 Februari 2027, sedangkan SKB CAT pada 30 Maret s.d. 06 April 2027 dan SKB Non-CAT pada 03 s.d. 12 April 2027.",
            },
          },
          {
            "@type": "Question",
            name: "Instansi apa saja yang surat edaran CPNS 2026-nya tersedia di Portal CPNS?",
            acceptedAnswer: {
              "@type": "Answer",
              text: `Tersedia rangkuman syarat khusus, bobot SKB, dokumen wajib, dan tautan unduh PDF pengumuman untuk seluruh ${INSTANSI_EDARAN_LIST.length} instansi aktif CPNS 2026, termasuk Kemenhut, Kemenkes, Kemenimipas, Kemdiktisaintek, BPS, Kemenag, Mahkamah Agung, Kemenkeu, Kejaksaan, Kemenkum, Kemenham, dan lainnya di ${SITE_URL}/informasi.`,
            },
          },
        ],
      },
    ],
  };

  return (
    <div className="bg-white">
      <JsonLd data={informasiJsonLd} />
      <PageBanner
        fullBleed
        eyebrow={<Breadcrumbs items={[{ label: "Informasi" }]} />}
        title="Informasi & Jadwal CPNS 2026."
        desc="Pantau 27 tahapan resmi BKN dan baca rangkuman surat edaran tiap instansi."
      >
        <div className="mt-4 grid w-full grid-cols-2 gap-2 sm:mt-5 sm:flex sm:w-auto sm:flex-wrap">
          <a
            href={TIMELINE_META.pdfPath}
            download
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#DC2626] px-3.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C] sm:gap-2 sm:px-5 sm:text-[13px]"
          >
            <Download aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">Jadwal BKN</span>
          </a>
          <a
            href="#rangkuman-instansi"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-white px-3.5 text-[12.5px] font-medium text-ink shadow-2xs ring-1 ring-slate-200 transition-colors hover:bg-slate-50 sm:px-4 sm:text-[13px]"
          >
            <FileText aria-hidden className="size-3.5 shrink-0 text-muted" />
            <span className="truncate">{instansiList.length} Instansi</span>
          </a>
        </div>
      </PageBanner>

      <div className="container-page space-y-10 pb-16 pt-6 sm:space-y-16 sm:pb-20 sm:pt-10 lg:pb-24">
        <Suspense fallback={<div className="skeleton h-96 w-full rounded-2xl" />}>
          <TimelineHubClient meta={TIMELINE_META} stages={TIMELINE_STAGES} instansiList={instansiList} />
        </Suspense>

        <PageFaq
          withJsonLd={false}
          title="Pertanyaan seputar Jadwal & Surat Edaran CPNS 2026"
          subtitle="Hal penting mengenai jadwal induk BKN dan dokumen pengumuman instansi."
          items={[
            {
              q: "Kapan jadwal pendaftaran seleksi CPNS 2026 ditutup?",
              a: "Berdasarkan Surat Kepala BKN Nomor 7758/B-KS.04.01/SD/K/2026, pendaftaran seleksi CPNS 2026 berlangsung pada 27 November s.d. 27 Desember 2026 melalui portal resmi sscasn.bkn.go.id.",
            },
            {
              q: "Kapan pelaksanaan SKD CAT dan SKB CPNS 2026?",
              a: "Pelaksanaan SKD CPNS (CAT) dijadwalkan pada 02 s.d. 21 Februari 2027, sedangkan SKB CAT pada 30 Maret s.d. 06 April 2027 dan SKB Non-CAT pada 03 s.d. 12 April 2027.",
            },
            {
              q: "Apakah syarat khusus antar kementerian/lembaga bisa berbeda?",
              a: "Ya. Meski mengikuti jadwal induk BKN, tiap instansi menetapkan syarat khusus masing-masing seperti batas IPK, skor TOEFL/IELTS, tinggi badan, bobot SKB tambahan, dan format surat lamaran. Pilih instansi pada menu di atas untuk membaca rangkuman dan mengunduh PDF resminya.",
            },
            {
              q: "Apakah PDF pengumuman di halaman ini berasal dari instansi resmi?",
              a: "Ya. Seluruh file PDF dan rangkuman diambil langsung dari pengumuman resmi masing-masing kementerian/lembaga. Selalu cek juga situs resmi instansi apabila ada adendum/perubahan terbaru.",
            },
          ] satisfies FaqItem[]}
        />
      </div>
    </div>
  );
}
