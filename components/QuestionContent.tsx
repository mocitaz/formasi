"use client";

import { useMemo, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { Maximize2, X } from "lucide-react";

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

function renderBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, idx) =>
    p.startsWith("**") && p.endsWith("**") ? (
      <strong key={idx} className="font-semibold text-ink">
        {p.slice(2, -2)}
      </strong>
    ) : (
      <span key={idx}>{p}</span>
    ),
  );
}

/**
 * Merender teks soal/opsi/pembahasan dengan dukungan rumus KaTeX ($...$ / $$...$$),
 * bold markdown (**...**), dan gambar SVG/WebP resolusi tajam dengan zoom lightbox.
 */
export function QuestionContent({
  text,
  imageUrl,
  className = "",
  compact = false,
}: {
  text: string;
  imageUrl?: string | null;
  className?: string;
  compact?: boolean;
}) {
  const [zoomed, setZoomed] = useState(false);
  const hasText = text.trim().length > 0;

  const rendered = useMemo(() => {
    if (!hasText) return null;
    const lines = text.split("\n");
    return lines.map((line, li) => {
      const segs = tokenizeMath(line);
      return (
        <span key={li} className={li > 0 ? "mt-2 block" : "block"}>
          {segs.map((s, si) => {
            if (s.type === "text") return <span key={si}>{renderBold(s.value)}</span>;
            const html = katex.renderToString(s.value, {
              displayMode: s.type === "math-block",
              throwOnError: false,
              strict: false,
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
          })}
        </span>
      );
    });
  }, [text, hasText]);

  return (
    <div className={className}>
      {hasText && <div className="leading-relaxed">{rendered}</div>}
      {imageUrl && compact && (
        <div className={hasText ? "mt-2" : ""}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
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
