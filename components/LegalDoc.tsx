import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { PlainHeader } from "@/components/PlainHeader";

export type LegalSection = { id: string; title: string; paragraphs: string[]; bullets?: string[] };

type Props = {
  crumb: string;
  title: string;
  desc: string;
  note: string;
  sections: LegalSection[];
  links: { href: string; label: string }[];
};

/** Kerangka dokumen legal: isi pasal di kiri, daftar isi di kanan (dilipat di HP). */
export function LegalDoc({ crumb, title, desc, note, sections, links }: Props) {
  const daftar = (
    <ol className="mt-3 space-y-1 lg:space-y-2.5">
      {sections.map((s, i) => (
        <li key={s.id}>
          <a href={`#${s.id}`} className="flex gap-2.5 leading-snug text-slate-500 transition-colors hover:text-maroon-700 max-lg:py-2">
            <span className="w-4 shrink-0 tabular-nums">{i + 1}.</span>
            {s.title}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <div className="bg-white">
      <div className="container-page pt-6 pb-16 sm:pt-10">
        <PlainHeader crumb={crumb} title={title} desc={desc} note={note} />

        <div className="mt-8 grid items-start gap-x-16 gap-y-8 border-t border-slate-200 pt-6 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_280px] lg:pt-10">
          <details className="group border-b border-slate-200 pb-6 text-[13.5px] lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-ink [&::-webkit-details-marker]:hidden">
              Daftar isi
              <ChevronDown aria-hidden className="size-4 text-slate-400 transition-transform group-open:rotate-180" />
            </summary>
            {daftar}
          </details>

          <article className="max-w-3xl space-y-10">
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} className="scroll-mt-24 border-t border-slate-100 pt-10 first:border-t-0 first:pt-0">
                <h2 className="text-[17px] leading-snug font-semibold tracking-tight text-ink">{i + 1}. {s.title}</h2>
                <div className="mt-3 space-y-4 text-[14.5px] leading-[1.8] text-slate-600">
                  {s.paragraphs.map((p) => <p key={p}>{p}</p>)}
                  {s.bullets && (
                    <ul className="list-disc space-y-2 pl-5 marker:text-slate-300">
                      {s.bullets.map((b) => <li key={b} className="pl-1">{b}</li>)}
                    </ul>
                  )}
                </div>
              </section>
            ))}
          </article>

          <aside className="space-y-10 text-[13px] max-lg:border-t max-lg:border-slate-200 max-lg:pt-8 lg:sticky lg:top-24">
            <nav aria-label="Daftar isi" className="max-lg:hidden">
              <h2 className="font-semibold text-ink">Daftar isi</h2>
              {daftar}
            </nav>
            <section>
              <h2 className="font-semibold text-ink">Lihat juga</h2>
              <ul className="mt-3 space-y-2.5">
                {links.map((l) => (
                  <li key={l.href}><Link href={l.href} className="block leading-snug text-slate-500 transition-colors hover:text-maroon-700">{l.label}</Link></li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
