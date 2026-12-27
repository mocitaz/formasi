import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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
    month: "long",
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
    <div className="bg-white">
      <JsonLd data={jsonLd} />

      <div className="container-page pt-6 pb-16 sm:pt-10">
        <header className="max-w-3xl">
          <div className="text-[12px] text-slate-500">
            <Breadcrumbs items={[{ label: "Panduan", href: "/panduan" }, { label: art.category }]} />
          </div>
          <h1 className="mt-5 text-[24px] leading-tight font-semibold tracking-tight text-ink sm:text-[32px]">{art.title}</h1>
          <p className="mt-3 text-[14.5px] leading-relaxed text-slate-600">{art.description}</p>
          <p className="mt-4 text-[12.5px] text-slate-500">{art.readMinutes} menit baca, diperbarui {updatedLabel}</p>
        </header>

        <div className="mt-10 grid items-start gap-x-16 gap-y-12 border-t border-slate-200 pt-10 lg:grid-cols-[minmax(0,1fr)_280px]">
          <article className="max-w-3xl space-y-10">
            <section>
              <h2 className="text-[17px] font-semibold tracking-tight text-ink">Ringkasan</h2>
              <p className="mt-3 text-[15px] leading-[1.8] text-ink">{art.summary}</p>
            </section>

            {art.sections.map((sec, i) => (
              <section key={sec.heading} id={`bagian-${i + 1}`} className="scroll-mt-24 border-t border-slate-100 pt-10">
                <h2 className="text-[17px] leading-snug font-semibold tracking-tight text-ink">{judul(sec.heading)}</h2>
                <div className="mt-3 space-y-4 text-[15px] leading-[1.8] text-slate-600">
                  {sec.paragraphs.map((p) => <p key={p}>{p}</p>)}
                  {!!sec.bullets?.length && (
                    <ul className="list-disc space-y-2 pl-5 marker:text-slate-300">
                      {sec.bullets.map((b) => <li key={b} className="pl-1">{b}</li>)}
                    </ul>
                  )}
                </div>
              </section>
            ))}

            <div className="flex flex-col items-start gap-4 border-t border-slate-200 pt-8 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[15px] font-semibold tracking-tight text-ink">Langkah berikutnya</p>
              <Link href={art.ctaHref}
                className="inline-flex h-11 shrink-0 items-center rounded-full bg-maroon-600 px-6 text-sm font-medium text-white transition-colors hover:bg-maroon-700">
                {art.ctaLabel}
              </Link>
            </div>
          </article>

          <aside className="space-y-10 text-[13px] lg:sticky lg:top-24">
            <nav aria-label="Daftar isi" className="max-lg:hidden">
              <h2 className="font-semibold text-ink">Daftar isi</h2>
              <ol className="mt-3 space-y-2.5">
                {art.sections.map((sec, i) => (
                  <li key={sec.heading}>
                    <a href={`#bagian-${i + 1}`} className="block leading-snug text-slate-500 transition-colors hover:text-maroon-700">{judul(sec.heading)}</a>
                  </li>
                ))}
              </ol>
            </nav>
            <Tautan title="Panduan lainnya" items={related.map((r) => ({ href: `/panduan/${r.slug}`, label: r.title }))} />
            <Tautan title="Lihat juga" items={[
              { href: "/informasi", label: "Jadwal dan edaran instansi" },
              { href: "/statistik", label: "Statistik pelamar" },
              { href: "/instansi", label: "Daftar instansi" },
              { href: "/jabatan", label: "Daftar jabatan" },
            ]} />
          </aside>
        </div>
      </div>
    </div>
  );
}

/** Judul bagian di data diawali nomor; di halaman tidak ditampilkan. */
const judul = (heading: string) => heading.replace(/^\d+\.\s*/, "");

function Tautan({ title, items }: { title: string; items: { href: string; label: string }[] }) {
  return (
    <section>
      <h2 className="font-semibold text-ink">{title}</h2>
      <ul className="mt-3 space-y-2.5">
        {items.map((t) => (
          <li key={t.href}><Link href={t.href} className="block leading-snug text-slate-500 transition-colors hover:text-maroon-700">{t.label}</Link></li>
        ))}
      </ul>
    </section>
  );
}
