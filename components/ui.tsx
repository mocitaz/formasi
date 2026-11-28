import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { SITE_URL } from "@/lib/site";

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  const all = [{ href: "/", label: "Beranda" }, ...items];
  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.label,
      ...(it.href ? { item: `${SITE_URL}${it.href}` } : {}),
    })),
  };
  return (
    <nav aria-label="Breadcrumb" className="text-xs text-muted">
      <ol className="flex flex-wrap items-center gap-1">
        {all.map((it, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronRight aria-hidden className="size-3" />}
            {it.href && i < all.length - 1 ? (
              <Link href={it.href} className="hover:text-ink">
                {it.label}
              </Link>
            ) : (
              <span aria-current={i === all.length - 1 ? "page" : undefined} className="text-ink">
                {it.label}
              </span>
            )}
          </li>
        ))}
      </ol>
      <JsonLd data={ld} />
    </nav>
  );
}

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

/** Satu angka dalam kartu statistik modern. Bungkus dengan <StatStrip>. */
export function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="flex min-w-0 flex-col-reverse rounded-2xl border border-line/80 bg-surface/60 p-4 sm:p-5">
      {sub && <dd className="mt-1 truncate text-xs text-muted">{sub}</dd>}
      <dd className="num text-2xl font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[28px]">{value}</dd>
      <dt className="mb-1.5 text-xs font-medium text-muted">{label}</dt>
    </div>
  );
}

export function StatStrip({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <dl className={`grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 ${className}`}>{children}</dl>;
}

export function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
      <h2 className="text-lg font-semibold tracking-[-0.015em] text-ink">{children}</h2>
      {aside && <div className="text-xs text-muted">{aside}</div>}
    </div>
  );
}

export function PageHeader({ title, desc, children }: { title: React.ReactNode; desc?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="mt-5">
      <h1 className="text-[30px] font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[40px]">{title}</h1>
      {desc && <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">{desc}</p>}
      {children}
    </header>
  );
}

export function EmptyData() {
  return (
    <div className="container-page py-16">
      <div className="mx-auto max-w-lg text-center">
        <h1 className="text-xl font-semibold">Data belum tersedia</h1>
        <p className="mt-2 text-sm text-muted">
          Sinkronisasi pertama belum berjalan. Jalankan <code className="num rounded bg-surface px-1">pnpm sync</code> atau workflow
          GitHub Actions &ldquo;Sync formasi&rdquo;.
        </p>
      </div>
    </div>
  );
}

export function SscasnButton({ className = "" }: { className?: string }) {
  return (
    <a
      href="https://sscasn.bkn.go.id/"
      target="_blank"
      rel="noopener"
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-medium text-white transition-colors hover:bg-[#B91C1C] ${className}`}
    >
      Daftar di SSCASN
      <span aria-hidden>↗</span>
      <span className="sr-only">(situs resmi BKN, tab baru)</span>
    </a>
  );
}
