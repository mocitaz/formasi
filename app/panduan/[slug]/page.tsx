import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Sparkles } from "lucide-react";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { getPanduanBySlug, PANDUAN_ARTICLES } from "@/data/panduan-cpns";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export function generateStaticParams() {
  return PANDUAN_ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const art = getPanduanBySlug(slug);
  if (!art) return { title: "Panduan Tidak Ditemukan" };
  return {
    title: art.title,
    description: art.description,
    keywords: art.keywords,
    alternates: { canonical: `/panduan/${art.slug}` },
    openGraph: {
      title: art.title,
      description: art.description,
      type: "article",
      url: `${SITE_URL}/panduan/${art.slug}`,
    },
  };
}

export default async function PanduanDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const art = getPanduanBySlug(slug);
  if (!art) notFound();

  const related = PANDUAN_ARTICLES.filter((a) => a.slug !== art.slug).slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: art.title,
        description: art.description,
        dateModified: art.updatedAt,
        datePublished: art.updatedAt,
        inLanguage: "id-ID",
        author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
        publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
        mainEntityOfPage: `${SITE_URL}/panduan/${art.slug}`,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Panduan", item: `${SITE_URL}/panduan` },
          { "@type": "ListItem", position: 3, name: art.title, item: `${SITE_URL}/panduan/${art.slug}` },
        ],
      },
    ],
  };

  return (
    <div className="container-page pb-24 pt-6">
      <JsonLd data={jsonLd} />

      <div className="mx-auto max-w-3xl">
        <Breadcrumbs
          items={[
            { label: "Beranda", href: "/" },
            { label: "Panduan", href: "/panduan" },
            { label: art.category },
          ]}
        />

        <article className="mt-5 rounded-[26px] border border-slate-200/80 bg-white p-6 shadow-2xs sm:p-9">
          <div className="flex flex-wrap items-center gap-2.5 text-[12px] font-semibold">
            <span className="rounded-full bg-red-50 px-3 py-0.5 text-[#DC2626]">{art.category}</span>
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Clock aria-hidden className="size-3.5" />
              {art.readMinutes} menit baca
            </span>
          </div>

          <h1 className="mt-3.5 text-[24px] font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[30px]">
            {art.title}
          </h1>

          <div className="mt-5 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-4 text-[13.5px] leading-relaxed text-slate-700">
            <strong className="text-ink">Inti Panduan: </strong>
            {art.summary}
          </div>

          <div className="mt-7 space-y-7">
            {art.sections.map((sec) => (
              <section key={sec.heading} className="space-y-3">
                <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-ink">{sec.heading}</h2>
                {sec.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-[14.5px] leading-[1.75] text-slate-600">
                    {p}
                  </p>
                ))}
                {sec.bullets && sec.bullets.length > 0 && (
                  <ul className="space-y-2 pt-1">
                    {sec.bullets.map((b, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-[14px] leading-relaxed text-slate-700">
                        <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {/* CTA langsung ke Tryout / Fitur Portal CPNS */}
          <div className="mt-9 rounded-2xl bg-[#0F172A] p-5 text-white sm:flex sm:items-center sm:justify-between sm:gap-4 sm:p-6">
            <div>
              <p className="text-[11.5px] font-semibold uppercase tracking-wider text-red-300">Siap Praktik Langsung?</p>
              <p className="mt-1 text-[16px] font-semibold">Uji pemahamanmu di Simulasi CAT Portal CPNS</p>
            </div>
            <Link
              href={art.ctaHref}
              className="mt-4 inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C] sm:mt-0"
            >
              <Sparkles aria-hidden className="size-4" />
              {art.ctaLabel}
            </Link>
          </div>
        </article>

        {/* Panduan Terkait */}
        <section className="mt-10">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-ink">Panduan CPNS Lainnya</h2>
            <Link href="/panduan" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#DC2626] hover:underline">
              <ArrowLeft aria-hidden className="size-3.5" /> Semua Panduan
            </Link>
          </div>
          <div className="mt-3.5 grid gap-3 sm:grid-cols-3">
            {related.map((r) => (
              <Link
                key={r.slug}
                href={`/panduan/${r.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 transition-all hover:border-slate-300 hover:shadow-xs"
              >
                <div>
                  <span className="text-[11px] font-semibold text-slate-400">{r.category}</span>
                  <h3 className="mt-1.5 text-[13.5px] font-semibold leading-snug text-ink group-hover:text-[#DC2626]">
                    {r.title}
                  </h3>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-slate-500 group-hover:text-ink">
                  Baca <ArrowRight aria-hidden className="size-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
