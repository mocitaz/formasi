import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Sparkles } from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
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
        eyebrow={<Breadcrumbs items={[{ label: "Beranda", href: "/" }, { label: "Panduan CPNS 2026" }]} />}
        title="Panduan & Strategi CPNS 2026"
        desc="Rangkuman regulasi, passing grade, rumus SKD–SKB 40:60, dan strategi pengerjaan CAT 110 soal yang ringkas dan langsung bisa dipraktikkan."
        card={{
          icon: <BookOpen aria-hidden className="size-4" />,
          iconClass: "bg-ink",
          title: `${PANDUAN_ARTICLES.length} Panduan Inti`,
          tag: "Acuan PermenPANRB 2026",
          tagClass: "text-emerald-700",
        }}
      >
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/tryout"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
          >
            <Sparkles aria-hidden className="size-3.5" />
            Mulai Tryout Gratis
          </Link>
          <Link
            href="/informasi"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[12.5px] font-medium text-ink shadow-xs ring-1 ring-ink/10 transition-colors hover:bg-[#F5F5F7]"
          >
            Jadwal &amp; 23 Edaran Instansi
          </Link>
        </div>
      </PageBanner>

      <div className="container-page pb-24 pt-8">
        <div className="grid gap-4 md:grid-cols-2">
          {PANDUAN_ARTICLES.map((art) => (
            <Link
              key={art.slug}
              href={`/panduan/${art.slug}`}
              className="group flex flex-col justify-between rounded-[22px] border border-slate-200/80 bg-white p-5 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md sm:p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11.5px] font-semibold">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{art.category}</span>
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <Clock aria-hidden className="size-3.5" />
                    {art.readMinutes} menit baca
                  </span>
                </div>
                <h2 className="mt-3 text-[17px] font-semibold leading-snug tracking-[-0.02em] text-ink transition-colors group-hover:text-[#DC2626]">
                  {art.title}
                </h2>
                <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{art.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-[12.5px] font-semibold text-ink">
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <BookOpen aria-hidden className="size-3.5" />
                  Baca panduan
                </span>
                <ArrowRight aria-hidden className="size-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#DC2626]" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
