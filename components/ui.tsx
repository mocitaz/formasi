import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { SITE_URL } from "@/lib/site";

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  const all = items[0]?.href === "/" ? items : [{ href: "/", label: "Beranda" }, ...items];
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

export { SscasnButton } from "./SscasnButton";
