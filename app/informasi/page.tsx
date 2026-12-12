import { Suspense } from "react";
import type { Metadata } from "next";
import { CalendarClock, Download, FileText } from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { TimelineHubClient, type TimelineInstansiEnriched } from "@/components/TimelineHubClient";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { INSTANSI_EDARAN_LIST, TIMELINE_META, TIMELINE_STAGES } from "@/data/timeline-cpns-2026";
import { getDataset } from "@/lib/data";
import { SELEKSI_LABEL, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Jadwal CPNS 2026 & Surat Edaran 23 Instansi (PDF) — ${SELEKSI_LABEL}`,
  description:
    "Jadwal lengkap 27 tahapan seleksi CPNS 2026 (pendaftaran, SKD, SKB, hingga NIP), hitung mundur tanggal penting, rangkuman syarat khusus, bobot SKB, dan download PDF surat edaran 23 instansi.",
  keywords: [
    "jadwal CPNS 2026",
    "timeline CPNS 2026",
    "pendaftaran CPNS 2026",
    "jadwal SKD CPNS 2026",
    "jadwal SKB CPNS 2026",
    "surat edaran CPNS 2026",
    "PDF pengumuman CPNS 2026",
  ],
  alternates: { canonical: "/informasi" },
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
              text: "Berdasarkan Surat Kepala BKN Nomor 7758/B-KS.04.01/SD/K/2026, pendaftaran seleksi CPNS 2026 berlangsung pada 27 November s.d. 21 Desember 2026 melalui portal sscasn.bkn.go.id.",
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
        hidePortrait
        eyebrow={<Breadcrumbs items={[{ label: "Informasi" }]} />}
        title="Informasi & Jadwal CPNS 2026."
        desc="Pantau 27 tahapan resmi BKN secara kronologis dan baca rangkuman syarat surat edaran tiap instansi."
        card={{
          icon: <CalendarClock aria-hidden className="size-5" />,
          iconClass: "bg-[#DC2626]",
          title: `${TIMELINE_STAGES.length} Tahapan Resmi BKN`,
          tag: `Surat BKN ${TIMELINE_META.nomorSurat}`,
          tagClass: "text-[#DC2626]",
          foot: [
            <>25 Nov 2026 – 22 Mei 2027</>,
            <>{instansiList.length} PDF Edaran</>,
          ],
        }}
        mobileStats={`${TIMELINE_STAGES.length} tahapan BKN · ${instansiList.length} surat edaran instansi siap unduh`}
      >
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={TIMELINE_META.pdfPath}
            download
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
          >
            <Download aria-hidden className="size-3.5" />
            Unduh Jadwal BKN
          </a>
          <a
            href="#rangkuman-instansi"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[12.5px] font-medium text-ink shadow-xs ring-1 ring-ink/10 transition-colors hover:bg-[#F5F5F7]"
          >
            <FileText aria-hidden className="size-3.5 text-muted" />
            Rangkuman {instansiList.length} Instansi
          </a>
        </div>
      </PageBanner>

      <div className="container-page pb-24 pt-8">
        <Suspense fallback={<div className="skeleton h-96 w-full rounded-2xl" />}>
          <TimelineHubClient meta={TIMELINE_META} stages={TIMELINE_STAGES} instansiList={instansiList} />
        </Suspense>
      </div>
    </div>
  );
}
