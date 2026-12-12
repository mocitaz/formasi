import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Calendar, CheckCircle2, Clock, ListChecks, Sparkles } from "lucide-react";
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

  const related = PANDUAN_ARTICLES.filter((a) => a.slug !== art.slug).slice(0, 4);
  const updatedLabel = new Date(art.updatedAt).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });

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
    <div className="pb-24">
      <JsonLd data={jsonLd} />

      {/* Header Editorial Compact Full-Bleed (Selaras Banner Portal CPNS, Tanpa Warna Gelap) */}
      <section
        className="border-b border-slate-200/80 bg-[#F8FAFC]"
        style={{
          backgroundImage:
            "radial-gradient(45% 95% at 10% 10%, rgba(217, 249, 157, 0.35) 0%, transparent 70%), radial-gradient(45% 95% at 92% 15%, rgba(224, 242, 254, 0.55) 0%, transparent 70%)",
        }}
      >
        <div className="container-page py-7 sm:py-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Breadcrumbs
              items={[
                { label: "Beranda", href: "/" },
                { label: "Panduan", href: "/panduan" },
                { label: art.category },
              ]}
            />
            <Link
              href="/panduan"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-slate-500 transition-colors hover:text-ink"
            >
              <ArrowLeft aria-hidden className="size-3.5" /> Semua Panduan
            </Link>
          </div>

          <div className="mt-4 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-semibold">
              <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[#DC2626] ring-1 ring-red-200/80">
                {art.category}
              </span>
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Clock aria-hidden className="size-3.5 text-slate-400" />
                {art.readMinutes} menit baca
              </span>
              <span className="text-slate-300">·</span>
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Calendar aria-hidden className="size-3.5 text-slate-400" />
                Diperbarui {updatedLabel}
              </span>
            </div>

            <h1 className="mt-2.5 text-[23px] font-semibold leading-[1.22] tracking-[-0.03em] text-ink sm:text-[29px]">
              {art.title}
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-slate-600">{art.description}</p>
          </div>
        </div>
      </section>

      {/* Body 2-Kolom Compact: Artikel Kiri + Sticky Daftar Isi & CTA Kanan */}
      <div className="container-page pt-7">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          {/* Kolom Utama: Isi Panduan */}
          <article className="space-y-5">
            {/* Inti Panduan Callout */}
            <div className="relative overflow-hidden rounded-[20px] border border-slate-200/85 bg-white p-4 pl-5 shadow-2xs sm:p-5 sm:pl-6">
              <div aria-hidden className="absolute inset-y-0 left-0 w-1 bg-[#DC2626]" />
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#DC2626]">Ringkasan Cepat</p>
              <p className="mt-1 text-[13.5px] leading-relaxed text-slate-700">{art.summary}</p>
            </div>

            {/* Konten Bagian Bernomor */}
            <div className="divide-y divide-slate-100 rounded-[22px] border border-slate-200/80 bg-white px-5 py-2 shadow-2xs sm:px-7">
              {art.sections.map((sec, sIdx) => (
                <section key={sec.heading} id={`bagian-${sIdx + 1}`} className="scroll-mt-24 py-5 first:pt-4 last:pb-5">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-[#F5F5F7] font-mono text-[11.5px] font-bold text-slate-600">
                      0{sIdx + 1}
                    </span>
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <h2 className="text-[16.5px] font-semibold leading-snug tracking-[-0.02em] text-ink sm:text-[17.5px]">
                        {sec.heading.replace(/^\d+\.\s*/, "")}
                      </h2>
                      {sec.paragraphs.map((p, idx) => (
                        <p key={idx} className="text-[14px] leading-[1.7] text-slate-600">
                          {p}
                        </p>
                      ))}
                      {sec.bullets && sec.bullets.length > 0 && (
                        <ul className="space-y-2 rounded-xl bg-[#F8FAFC] p-3.5 ring-1 ring-slate-200/70">
                          {sec.bullets.map((b, idx) => (
                            <li key={idx} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-slate-700">
                              <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </section>
              ))}
            </div>

            {/* CTA Terang di Bawah Artikel */}
            <div
              className="relative overflow-hidden rounded-[22px] border border-slate-200/85 bg-white p-5 shadow-2xs sm:flex sm:items-center sm:justify-between sm:gap-4"
              style={{
                backgroundImage:
                  "radial-gradient(45% 95% at 96% 20%, rgba(254, 226, 226, 0.45) 0%, transparent 72%)",
              }}
            >
              <div aria-hidden className="absolute inset-y-0 left-0 w-1 bg-[#DC2626]" />
              <div className="pl-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#DC2626]">Siap Praktik Langsung?</p>
                <p className="mt-0.5 text-[15.5px] font-semibold text-ink">
                  Uji pemahamanmu di Simulasi CAT Portal CPNS
                </p>
                <p className="mt-0.5 text-[12.5px] text-slate-500">
                  1.150+ soal tervalidasi · 110 soal 100 menit · Sertifikat &amp; Pembahasan lengkap.
                </p>
              </div>
              <Link
                href={art.ctaHref}
                className="mt-4 inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C] sm:mt-0"
              >
                <Sparkles aria-hidden className="size-4" />
                {art.ctaLabel}
              </Link>
            </div>
          </article>

          {/* Sidebar Kanan Sticky: Daftar Isi + Aksi Cepat + Panduan Lainnya */}
          <aside className="space-y-4 lg:sticky lg:top-20">
            {/* Daftar Isi */}
            <div className="rounded-[20px] bg-[#F5F5F7] p-4">
              <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider text-slate-500">
                <ListChecks aria-hidden className="size-3.5 text-[#DC2626]" />
                Daftar Isi
              </div>
              <ol className="mt-3 space-y-1.5">
                {art.sections.map((sec, idx) => (
                  <li key={sec.heading}>
                    <a
                      href={`#bagian-${idx + 1}`}
                      className="flex items-start gap-2 rounded-xl bg-white px-3 py-2 text-[12.5px] font-medium leading-snug text-slate-700 ring-1 ring-slate-200/70 transition-colors hover:text-[#DC2626]"
                    >
                      <span className="font-mono text-[11px] font-bold text-slate-400">0{idx + 1}</span>
                      <span>{sec.heading.replace(/^\d+\.\s*/, "")}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </div>

            {/* Panduan Lainnya (Compact) */}
            <div className="rounded-[20px] border border-slate-200/80 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-slate-500">
                  <BookOpen aria-hidden className="size-3.5 text-slate-400" />
                  Panduan Lainnya
                </span>
                <Link href="/panduan" className="text-[11.5px] font-semibold text-[#DC2626] hover:underline">
                  Semua
                </Link>
              </div>
              <ul className="mt-3 divide-y divide-slate-100">
                {related.map((r) => (
                  <li key={r.slug} className="py-2.5 first:pt-0 last:pb-0">
                    <Link href={`/panduan/${r.slug}`} className="group block">
                      <span className="text-[10.5px] font-semibold text-slate-400">{r.category}</span>
                      <p className="mt-0.5 text-[13px] font-semibold leading-snug text-ink transition-colors group-hover:text-[#DC2626]">
                        {r.title}
                      </p>
                      <span className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-medium text-slate-500 group-hover:text-ink">
                        Baca ({r.readMinutes} mnt) <ArrowRight aria-hidden className="size-3" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
