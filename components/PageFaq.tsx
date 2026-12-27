import { JsonLd } from "@/components/ui";

export type FaqItem = {
  q: string;
  a: string;
};

type Props = {
  title?: string;
  subtitle?: string;
  items: FaqItem[];
  /** Nonaktifkan JSON-LD jika halaman sudah mengeluarkan FAQPage schema sendiri. */
  withJsonLd?: boolean;
  /** Rata kiri tanpa kotak, untuk halaman bergaris tipis. */
  plain?: boolean;
};

/**
 * Accordion FAQ bersih & terpusat untuk halaman-halaman utama Portal CPNS
 * (Tryout, Latihan, Formasi, Informasi, Statistik, Paket).
 */
export function PageFaq({
  title = "Pertanyaan umum",
  subtitle,
  items,
  withJsonLd = true,
  plain = false,
}: Props) {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.a,
      },
    })),
  };

  return (
    <section aria-label={title}>
      {withJsonLd && <JsonLd data={faqLd} />}
      <div className={plain ? "max-w-3xl" : "mx-auto max-w-3xl"}>
        <div className={plain ? "" : "text-center"}>
          <h2 className={plain ? "text-[16px] font-semibold tracking-tight text-ink" : "text-[22px] font-semibold tracking-[-0.025em] text-ink sm:text-[26px]"}>
            {title}
          </h2>
          {subtitle && <p className="mt-1.5 text-[13.5px] text-muted">{subtitle}</p>}
        </div>

        <div className={plain ? "mt-2 divide-y divide-slate-100" : "mt-6 divide-y divide-line rounded-2xl border border-line/80 bg-white px-5 sm:px-7"}>
          {items.map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-medium text-ink">
                {f.q}
                <span
                  aria-hidden
                  className="num shrink-0 text-base text-muted transition-transform duration-150 group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
