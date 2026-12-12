import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, FileCheck2, Play, ShieldCheck } from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { SkbHubClient } from "@/components/SkbHubClient";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { SELEKSI_LABEL, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `Panduan SKB CPNS 2026, Checklist Non-CAT & Kalkulator Nilai 40/60`,
  description: `Persiapan SKB CAT & Non-CAT CPNS 2026 per instansi, daftar rumpun jabatan, serta kalkulator integrasi nilai akhir 40% SKD + 60% SKB untuk ${SELEKSI_LABEL}.`,
  keywords: ["SKB CPNS 2026", "kalkulator nilai SKD SKB", "bobot SKD SKB 40 60", "SKB Non-CAT CPNS 2026"],
  alternates: { canonical: "/skb" },
};

export default function SkbPage() {
  const skbJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Kalkulator Integrasi Nilai Akhir CPNS 2026 (40% SKD + 60% SKB)",
    url: `${SITE_URL}/skb`,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    inLanguage: "id-ID",
    offers: { "@type": "Offer", price: "0", priceCurrency: "IDR" },
  };

  return (
    <div className="container-page pb-20 pt-5 sm:pt-6">
      <JsonLd data={skbJsonLd} />
      <PageBanner
        eyebrow={<Breadcrumbs items={[{ label: "Tryout", href: "/tryout" }, { label: "SKB & Kalkulator 40/60" }]} />}
        title={
          <>
            Persiapan SKB CAT &amp; Non-CAT,
            <br className="hidden sm:block" /> kunci 60% nilai akhir.
          </>
        }
        desc="Latih soal SKB lintas rumpun instansi pelamar tertinggi, centang checklist SKB Non-CAT per instansi, dan hitung estimasi nilai integrasi 40% SKD + 60% SKB."
        card={{
          icon: <FileCheck2 aria-hidden className="size-5" />,
          iconClass: "bg-[#DC2626]",
          title: "Bobot SKB 60%",
          tag: "80–100 Soal · 90 Menit",
          tagClass: "text-[#DC2626]",
          foot: [
            <>SKD <strong className="text-ink">40%</strong></>,
            <>SKB <strong className="text-ink">60%</strong></>,
          ],
        }}
        card2={{
          icon: <Calculator aria-hidden className="size-4" />,
          iconClass: "bg-emerald-500",
          title: "Kalkulator 40/60",
          tag: "Integrasi Nilai Akhir",
          tagClass: "text-emerald-700",
        }}
      >
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link
            href="/tryout/skb-2026-rumpun-populer"
            className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#DC2626] px-5 text-[14px] font-semibold text-white hover:bg-[#B91C1C]"
          >
            <Play aria-hidden className="size-4 fill-current" /> Mulai Tryout SKB CAT
          </Link>
          <Link
            href="/tryout"
            className="inline-flex h-11 items-center gap-2 rounded-2xl bg-white px-5 text-[14px] font-medium text-ink shadow-xs ring-1 ring-ink/10 hover:bg-[#F5F5F7]"
          >
            <ShieldCheck aria-hidden className="size-4 text-emerald-600" /> Kembali ke Tryout SKD
          </Link>
        </div>
      </PageBanner>

      <div className="mt-6">
        <SkbHubClient />
      </div>
    </div>
  );
}
