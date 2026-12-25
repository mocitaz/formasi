"use client";

import { useMemo, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { Maximize2, X } from "lucide-react";
import { splitBlocks, withoutTables, type QuestionTable } from "@/lib/tryout/table";

type Segment =
  | { type: "text"; value: string }
  | { type: "math-inline"; value: string }
  | { type: "math-block"; value: string };

function tokenizeMath(input: string): Segment[] {
  const out: Segment[] = [];
  const regex = /(\$\$[\s\S]+?\$\$|\$(?!\s)([^$\n]+?)(?<!\s)\$)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(input)) !== null) {
    if (m.index > last) out.push({ type: "text", value: input.slice(last, m.index) });
    const raw = m[0];
    if (raw.startsWith("$$")) {
      out.push({ type: "math-block", value: raw.slice(2, -2).trim() });
    } else {
      out.push({ type: "math-inline", value: raw.slice(1, -1).trim() });
    }
    last = m.index + raw.length;
  }
  if (last < input.length) out.push({ type: "text", value: input.slice(last) });
  return out;
}

/**
 * Teks ujian ditaruh di atribut lalu digambar lewat CSS (::before). Isi pseudo-elemen tidak bisa diblok atau
 * disalin, termasuk saat extension "allow copy" memaksa user-select. Pembaca layar tetap membacanya.
 */
function plain(value: string, locked: boolean) {
  return locked ? <span className="locked-text" data-t={value} /> : value;
}

function renderBold(text: string, locked: boolean): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, idx) =>
    p.startsWith("**") && p.endsWith("**") ? (
      <strong key={idx} className="font-semibold text-ink">
        {plain(p.slice(2, -2), locked)}
      </strong>
    ) : (
      <span key={idx}>{plain(p, locked)}</span>
    ),
  );
}

function renderInline(line: string, locked: boolean): React.ReactNode[] {
  return tokenizeMath(line).map((s, si) => {
    if (s.type === "text") return <span key={si}>{renderBold(s.value, locked)}</span>;
    const html = katex.renderToString(s.value, {
      displayMode: s.type === "math-block",
      throwOnError: false,
      strict: false,
      // MathML membawa sumber TeX sebagai teks; saat dikunci cukup tampilan HTML-nya
      output: locked ? "html" : "htmlAndMathml",
    });
    return s.type === "math-block" ? (
      <span
        key={si}
        className="my-2.5 block overflow-x-auto rounded-xl bg-[#FAFAFB] px-3 py-2 text-center"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    ) : (
      <span key={si} className="mx-0.5 inline-block align-middle" dangerouslySetInnerHTML={{ __html: html }} />
    );
  });
}

const ALIGN = { left: "text-left", center: "text-center", right: "text-right tabular-nums" } as const;

/** Tabel soal. Di layar sempit tabelnya yang bergeser, bukan halamannya, dan kolom pertama tetap terlihat. */
function SoalTable({ table, locked }: { table: QuestionTable; locked: boolean }) {
  const { caption, head, align, rows } = table;
  const pinned = head.length > 3;
  const cell = (c: number) => `px-3 py-2 sm:px-4 sm:py-2.5 ${ALIGN[align[c]]} ${c === 0 && pinned ? "sticky left-0 border-r border-slate-200" : ""}`;
  return (
    <figure className={`my-4 ${head.length < 3 ? "max-w-[440px]" : "max-w-[660px]"}`}>
      {caption && <figcaption className="mb-2 text-[0.92em] font-semibold text-ink">{renderInline(caption, locked)}</figcaption>}
      <div
        tabIndex={0}
        role="region"
        aria-label={caption ? `Tabel ${caption}` : "Tabel soal"}
        className="overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 bg-white focus-visible:outline-2 focus-visible:outline-maroon-600"
      >
        <table className="w-full border-separate border-spacing-0 text-[0.92em] leading-snug text-ink">
          <thead>
            <tr>
              {head.map((h, c) => (
                <th key={c} scope="col" className={`${cell(c)} border-b border-slate-200 bg-slate-100 align-bottom font-semibold`}>
                  {renderInline(h, locked)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>
                {row.map((v, c) => {
                  const Tag = c === 0 ? "th" : "td";
                  return (
                    <Tag
                      key={c}
                      scope={c === 0 ? "row" : undefined}
                      className={`${cell(c)} min-w-20 bg-white align-top ${c === 0 ? "font-medium" : "font-normal"} ${r > 0 ? "border-t border-slate-100" : ""}`}
                    >
                      {renderInline(v, locked)}
                    </Tag>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

/**
 * Merender teks soal/opsi/pembahasan dengan dukungan rumus KaTeX ($...$ / $$...$$),
 * bold markdown (**...**), tabel markdown (| a | b |), dan gambar SVG/WebP resolusi tajam dengan zoom lightbox.
 */
export function QuestionContent({
  text,
  imageUrl,
  className = "",
  compact = false,
  locked = false,
  brief = false,
}: {
  text: string;
  imageUrl?: string | null;
  className?: string;
  compact?: boolean;
  /** Ruang ujian: teks tidak bisa disalin. */
  locked?: boolean;
  /** Potongan di daftar: tabel tidak ditampilkan. */
  brief?: boolean;
}) {
  const [zoomed, setZoomed] = useState(false);
  const hasText = text.trim().length > 0;

  const rendered = useMemo(() => {
    if (!hasText) return null;
    return splitBlocks(brief ? withoutTables(text) : text).map((b, li) =>
      b.type === "table" ? (
        <SoalTable key={li} table={b.table} locked={locked} />
      ) : (
        <span key={li} className={li > 0 ? "mt-2 block" : "block"}>
          {renderInline(b.value, locked)}
        </span>
      ),
    );
  }, [text, hasText, locked, brief]);

  return (
    <div className={className}>
      {hasText && <div className={locked ? "leading-relaxed select-none" : "leading-relaxed"}>{rendered}</div>}
      {imageUrl && compact && (
        <div className={hasText ? "mt-2" : ""}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            draggable={!locked}
            src={imageUrl}
            alt="Gambar opsi jawaban"
            className="mx-auto max-h-[116px] w-full rounded-lg bg-white object-contain"
          />
        </div>
      )}
      {imageUrl && !compact && (
        <div className={hasText ? "mt-4" : ""}>
          <button
            type="button"
            onClick={() => setZoomed(true)}
            className="group relative block w-full max-w-[660px] overflow-hidden rounded-2xl border border-slate-200/85 bg-[#FAFAFB] p-3 text-left transition-all hover:border-slate-300 hover:bg-white hover:shadow-sm sm:p-4"
            aria-label="Perbesar gambar soal"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              draggable={!locked}
              src={imageUrl}
              alt="Ilustrasi soal"
              className="mx-auto max-h-[320px] w-full rounded-xl object-contain"
            />
            <span className="mt-2.5 flex items-center justify-end gap-1.5 text-[11.5px] font-medium text-slate-500 transition-colors group-hover:text-ink">
              <Maximize2 aria-hidden className="size-3.5" />
              <span>Klik untuk perbesar gambar</span>
            </span>
          </button>
        </div>
      )}

      {zoomed && imageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau gambar soal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/75 p-4 backdrop-blur-xs"
          onClick={() => setZoomed(false)}
        >
          <div
            className="relative max-h-[90vh] w-[min(92vw,960px)] overflow-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomed(false)}
              aria-label="Tutup pratinjau"
              className="absolute right-3 top-3 inline-flex size-9 items-center justify-center rounded-full bg-[#F5F5F7] text-ink transition-colors hover:bg-[#E5E5EA]"
            >
              <X className="size-4" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt="Ilustrasi soal diperbesar" className="mx-auto max-h-[80vh] w-full object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
