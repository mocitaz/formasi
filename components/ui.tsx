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

/** Satu angka dalam strip statistik (tanpa kotak). Bungkus dengan <StatStrip>. */
export function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="flex min-w-0 flex-col-reverse md:flex-1 md:border-l md:border-line md:px-6 md:first:border-l-0 md:first:pl-0">
      {sub && <dd className="mt-0.5 truncate text-xs text-muted">{sub}</dd>}
      <dd className="num text-2xl font-semibold leading-tight text-ink">{value}</dd>
      <dt className="mb-1 text-xs text-muted">{label}</dt>
    </div>
  );
}

export function StatStrip({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <dl className={`grid grid-cols-2 gap-y-5 border-y border-line py-5 md:flex md:gap-y-0 ${className}`}>{children}</dl>;
}

export function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4">
      <h2 className="text-lg font-semibold tracking-[-0.01em] text-ink">{children}</h2>
      {aside && <div className="text-sm text-muted">{aside}</div>}
    </div>
  );
}

export function PageHeader({ title, desc, children }: { title: React.ReactNode; desc?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="mt-5">
      <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[34px]">{title}</h1>
      {desc && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{desc}</p>}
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
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#B91C1C] px-5 text-sm font-semibold text-white hover:bg-[#991B1B] ${className}`}
    >
      Daftar di SSCASN
      <span aria-hidden>↗</span>
      <span className="sr-only">(situs resmi BKN, tab baru)</span>
    </a>
  );
}
