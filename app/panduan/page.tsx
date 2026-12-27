import type { Metadata } from "next";
import { PageBanner } from "@/components/PageBanner";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { PanduanCatalogClient } from "@/components/PanduanCatalogClient";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { PANDUAN_ARTICLES } from "@/data/panduan-cpns";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Panduan & Strategi Lolos CPNS 2026 (SKD & SKB)",
  description:
    "Kumpulan panduan lengkap CPNS 2026: Passing Grade SKD, integrasi SKD–SKB 40:60, syarat TOEFL 23 instansi, strategi CAT 100 menit, dan checklist SSCASN.",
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
    a: "Setiap artikel panduan terhubung langsung ke Simulasi CAT SKD/SKB gratis, sehingga kamu bisa langsung menguji strategi pengerjaan soal dan melihat analisis kelemahan per subtopik.",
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
        compact
        fullBleed
        eyebrow={<Breadcrumbs items={[{ label: "Panduan" }]} />}
        title="Panduan CPNS 2026"
        desc="Ambang batas, syarat, strategi CAT, dan cara menghitung nilai akhir."
      />

      <div className="container-page space-y-14 pt-5 pb-16">
        <PanduanCatalogClient
          articles={PANDUAN_ARTICLES.map(({ slug, title, description, category, readMinutes }) => ({ slug, title, description, category, readMinutes }))}
        />
        <PageFaq plain title="Pertanyaan umum" items={PANDUAN_FAQS} />
      </div>
    </div>
  );
}
