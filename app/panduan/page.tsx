import type { Metadata } from "next";
import Link from "next/link";
import { FileText, Play } from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { PanduanCatalogClient } from "@/components/PanduanCatalogClient";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { PANDUAN_ARTICLES } from "@/data/panduan-cpns";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Panduan & Strategi CPNS 2026 — Passing Grade, SKD, SKB & SSCASN",
  description:
    "Kumpulan panduan lengkap CPNS 2026: Passing Grade SKD, rumus integrasi SKD–SKB 40:60, syarat TOEFL 23 instansi, strategi manajemen waktu CAT 100 menit, dan checklist SSCASN.",
  keywords: [
    "panduan CPNS 2026",
    "passing grade SKD CPNS 2026",
    "cara hitung nilai SKD SKB 40 60",
    "tips lolos CAT BKN 2026",
  ],
  alternates: { canonical: "/panduan" },
};

const PANDUAN_FAQS: FaqItem[] = [
  {
    q: "Apakah panduan di Portal CPNS sudah mengacu pada regulasi CPNS 2026?",
    a: "Ya. Seluruh panduan disusun mengacu pada regulasi terbaru PermenPANRB, surat edaran resmi 23 instansi, serta sistem penilaian CAT BKN (TWK, TIU, TKP, hingga integrasi SKD–SKB 40:60).",
  },
  {
    q: "Panduan mana yang sebaiknya dibaca pertama kali oleh pelamar baru?",
    a: "Mulai dari panduan Passing Grade & Struktur SKD 2026, dilanjutkan panduan Manajemen Waktu CAT 100 Menit, lalu cek panduan Syarat Administrasi & TOEFL agar aman dari TMS saat mendaftar.",
  },
  {
    q: "Bagaimana cara langsung mempraktikkan strategi yang dijelaskan di panduan?",
    a: "Setiap artikel panduan terhubung langsung ke Simulasi CAT SKD/SKB gratis dan Mini-Drill Harian, sehingga Anda bisa langsung menguji strategi pengerjaan soal dan melihat analisis kelemahan per subtopik.",
  },
  {
    q: "Apakah semua artikel panduan bisa dibaca gratis tanpa login?",
    a: "Ya, seluruh panduan di Portal CPNS terbuka gratis dan dapat diakses kapan saja tanpa perlu membuat akun terlebih dahulu.",
  },
];

export default function PanduanIndexPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Panduan & Strategi CPNS 2026",
    url: `${SITE_URL}/panduan`,
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
  };

  return (
    <div className="bg-white">
      <JsonLd data={jsonLd} />

      <PageBanner
        fullBleed
        eyebrow={<Breadcrumbs items={[{ label: "Beranda", href: "/" }, { label: "Panduan CPNS 2026" }]} />}
        title="Panduan & Strategi CPNS 2026."
        desc="Ringkasan regulasi passing grade, rumus SKD–SKB 40:60, syarat TOEFL, dan strategi manajemen waktu CAT 110 soal."
      >
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link
            href="/tryout"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#DC2626] px-4.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
          >
            <Play aria-hidden className="size-3.5 fill-current" />
            Mulai Tryout Gratis
          </Link>
          <Link
            href="/informasi"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-[13px] font-semibold text-ink shadow-xs ring-1 ring-ink/10 transition-colors hover:bg-[#F5F5F7]"
          >
            <FileText aria-hidden className="size-3.5 text-slate-500" />
            23 Edaran Instansi
          </Link>
        </div>
      </PageBanner>

      <div className="container-page space-y-16 pb-24 pt-10">
        <PanduanCatalogClient articles={PANDUAN_ARTICLES} />

        <PageFaq
          title="Pertanyaan seputar panduan CPNS 2026"
          subtitle="Acuan regulasi, urutan belajar yang disarankan, dan akses materi persiapan."
          items={PANDUAN_FAQS}
          withJsonLd
        />
      </div>
    </div>
  );
}
