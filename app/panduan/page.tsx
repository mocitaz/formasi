import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, FileText, Play } from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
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

export default function PanduanIndexPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Panduan & Strategi CPNS 2026",
    url: `${SITE_URL}/panduan`,
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
  };

  return (
    <div>
      <JsonLd data={jsonLd} />
      <PageBanner
        fullBleed
        eyebrow={<Breadcrumbs items={[{ label: "Beranda", href: "/" }, { label: "Panduan CPNS 2026" }]} />}
        title="Panduan & Strategi CPNS 2026"
        desc="Rangkuman regulasi, passing grade, rumus SKD–SKB 40:60, dan strategi pengerjaan CAT 110 soal yang ringkas serta langsung bisa dipraktikkan."
        card={{
          icon: <BookOpen aria-hidden className="size-4" />,
          iconClass: "bg-ink",
          title: `${PANDUAN_ARTICLES.length} Panduan Ringkas`,
          tag: "Acuan PermenPANRB 2026",
          tagClass: "text-emerald-700",
        }}
      >
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/tryout"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
          >
            <Play aria-hidden className="size-3.5 fill-current" />
            Mulai Tryout Gratis
          </Link>
          <Link
            href="/informasi"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[12.5px] font-medium text-ink shadow-xs ring-1 ring-ink/10 transition-colors hover:bg-[#F5F5F7]"
          >
            <FileText aria-hidden className="size-3.5 text-muted" />
            23 Edaran Instansi
          </Link>
        </div>
      </PageBanner>

      <div className="container-page pb-24 pt-8">
        <PanduanCatalogClient articles={PANDUAN_ARTICLES} />
      </div>
    </div>
  );
}
