import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  Clock,
  FileText,
  ListChecks,
  Play,
} from "lucide-react";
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
    <div className="bg-white pb-24">
      <JsonLd data={jsonLd} />

      {/* Clean Sky-Tinted Editorial Header (Selaras Sistem Desain Portal CPNS) */}
      <section className="border-b border-[#E5EBF5] bg-gradient-to-b from-[#EFF5FD] via-[#F7FAFE] to-white">
        <div className="container-page py-8 sm:py-10">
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
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-500 transition-colors hover:text-ink"
            >
              <ArrowLeft aria-hidden className="size-3.5" /> Semua Panduan
            </Link>
          </div>

          <div className="mt-5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5 text-[12px] font-semibold">
              <span className="uppercase tracking-[0.08em] text-[#DC2626]">{art.category}</span>
              <span className="text-slate-300">·</span>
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

            <h1 className="mt-3 text-[26px] font-bold leading-[1.2] tracking-[-0.03em] text-ink sm:text-[34px]">
              {art.title}
            </h1>
            <p className="mt-3 text-[14.5px] leading-relaxed text-slate-600">{art.description}</p>
          </div>
        </div>
      </section>

      {/* Body 2-Kolom Presisi: Artikel Kiri + Sticky Daftar Isi & Widget Kanan */}
      <div className="container-page pt-8">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_310px]">
          {/* Kolom Utama: Isi Panduan */}
          <article className="space-y-6">
            {/* Ringkasan Cepat */}
            <div className="rounded-[22px] border border-[#DDE7F6] bg-[#F4F8FE] p-5 sm:p-6">
              <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-slate-600">Ringkasan Inti</p>
              <p className="mt-2 text-[14px] leading-[1.7] text-ink/90">{art.summary}</p>
            </div>

            {/* Konten Bagian Bernomor */}
            <div className="divide-y divide-[#EDF1F7] rounded-[22px] border border-[#E5E9F0] bg-white px-6 py-2 sm:px-8">
              {art.sections.map((sec, sIdx) => (
                <section key={sec.heading} id={`bagian-${sIdx + 1}`} className="scroll-mt-24 py-6 first:pt-5 last:pb-6">
                  <div className="flex items-start gap-4">
                    <span className="mt-0.5 shrink-0 font-mono text-[12px] font-bold tracking-wider text-slate-400">
                      {String(sIdx + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1 space-y-3">
                      <h2 className="text-[17.5px] font-bold leading-snug tracking-[-0.02em] text-ink sm:text-[18.5px]">
                        {sec.heading.replace(/^\d+\.\s*/, "")}
                      </h2>
                      {sec.paragraphs.map((p, idx) => (
                        <p key={idx} className="text-[14.5px] leading-[1.78] text-slate-600">
                          {p}
                        </p>
                      ))}
                      {sec.bullets && sec.bullets.length > 0 && (
                        <ul className="space-y-2.5 rounded-2xl border border-[#EDF1F7] bg-[#F8FAFC] p-4">
                          {sec.bullets.map((b, idx) => (
                            <li key={idx} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-slate-700">
                              <Check aria-hidden className="mt-1 size-3.5 shrink-0 text-ink" />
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

            {/* Bottom CTA Card Selaras */}
            <div className="flex flex-col items-start justify-between gap-4 rounded-[22px] border border-[#CFE0F5] bg-gradient-to-r from-[#F2F7FE] to-white p-6 sm:flex-row sm:items-center">
              <div>
                <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#DC2626]">
                  Praktikkan Sekarang
                </p>
                <p className="mt-1 text-[16.5px] font-bold tracking-[-0.02em] text-ink">
                  Uji pemahamanmu di Simulasi CAT Portal CPNS
                </p>
                <p className="mt-0.5 text-[13px] text-slate-500">
                  110 soal 100 menit standar BKN · Pembahasan TKP 5→1 · Sertifikat hasil simulasi.
                </p>
              </div>
              <Link
                href={art.ctaHref}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-[#DC2626] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
              >
                <Play aria-hidden className="size-3.5 fill-current" />
                {art.ctaLabel}
              </Link>
            </div>
          </article>

          {/* Sidebar Kanan Sticky: Daftar Isi + Widget Cepat + Panduan Lainnya */}
          <aside className="space-y-4 lg:sticky lg:top-24">
            {/* Daftar Isi */}
            <div className="rounded-[20px] border border-[#E5E9F0] bg-[#F8FAFC] p-5">
              <div className="flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.12em] text-slate-500">
                <ListChecks aria-hidden className="size-3.5 text-ink" />
                Daftar Isi
              </div>
              <ol className="mt-3.5 space-y-1">
                {art.sections.map((sec, idx) => (
                  <li key={sec.heading}>
                    <a
                      href={`#bagian-${idx + 1}`}
                      className="flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-[12.5px] font-medium leading-snug text-slate-700 transition-colors hover:bg-white hover:text-ink"
                    >
                      <span className="font-mono text-[11px] font-bold text-slate-400">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span>{sec.heading.replace(/^\d+\.\s*/, "")}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </div>

            {/* Widget Persiapan Cepat */}
            <div className="rounded-[20px] border border-[#E5E9F0] bg-white p-5">
              <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-slate-500">Alat Persiapan</p>
              <div className="mt-3 space-y-2">
                <div className="flex gap-4 text-sm text-primary underline">
                  <Link href="/jabatan">Daftar jabatan</Link>
                  <Link href="/instansi">Daftar instansi</Link>
                </div>
                <Link
                  href="/tryout"
                  className="flex items-center justify-between rounded-xl border border-[#EDF1F7] bg-[#F8FAFC] px-3.5 py-2.5 text-[12.5px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-white"
                >
                  <span className="inline-flex items-center gap-2">
                    <Play aria-hidden className="size-3.5 text-[#DC2626]" />
                    Simulasi Tryout CAT
                  </span>
                  <ArrowRight aria-hidden className="size-3.5 text-slate-400" />
                </Link>
                <Link
                  href="/informasi"
                  className="flex items-center justify-between rounded-xl border border-[#EDF1F7] bg-[#F8FAFC] px-3.5 py-2.5 text-[12.5px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-white"
                >
                  <span className="inline-flex items-center gap-2">
                    <FileText aria-hidden className="size-3.5 text-slate-500" />
                    23 Edaran &amp; Jadwal BKN
                  </span>
                  <ArrowRight aria-hidden className="size-3.5 text-slate-400" />
                </Link>
                <Link
                  href="/statistik"
                  className="flex items-center justify-between rounded-xl border border-[#EDF1F7] bg-[#F8FAFC] px-3.5 py-2.5 text-[12.5px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-white"
                >
                  <span className="inline-flex items-center gap-2">
                    <BarChart3 aria-hidden className="size-3.5 text-slate-500" />
                    Statistik Pelamar BKN
                  </span>
                  <ArrowRight aria-hidden className="size-3.5 text-slate-400" />
                </Link>
              </div>
            </div>

            {/* Panduan Lainnya */}
            <div className="rounded-[20px] border border-[#E5E9F0] bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.12em] text-slate-500">
                  <BookOpen aria-hidden className="size-3.5 text-slate-400" />
                  Panduan Lainnya
                </span>
                <Link href="/panduan" className="text-[12px] font-semibold text-ink hover:text-[#DC2626]">
                  Semua
                </Link>
              </div>
              <ul className="mt-3.5 divide-y divide-[#F1F5F9]">
                {related.map((r) => (
                  <li key={r.slug} className="py-3 first:pt-0 last:pb-0">
                    <Link href={`/panduan/${r.slug}`} className="group block">
                      <span className="text-[11px] font-semibold text-slate-400">{r.category}</span>
                      <p className="mt-0.5 text-[13px] font-semibold leading-snug text-ink transition-colors group-hover:text-[#DC2626]">
                        {r.title}
                      </p>
                      <span className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-medium text-slate-500 group-hover:text-ink">
                        {r.readMinutes} mnt baca <ArrowRight aria-hidden className="size-3" />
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
