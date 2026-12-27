import type { PeluangKey } from "@/lib/search-engine";

/** Tingkat persaingan dari rasio pelamar BKN. Hijau hanya untuk yang longgar. */
export const PELUANG: Record<PeluangKey, { label: string; dot: string; text: string }> = {
  longgar: { label: "Longgar", dot: "bg-emerald-600", text: "text-emerald-700" },
  sedang: { label: "Sedang", dot: "bg-slate-400", text: "text-slate-700" },
  ketat: { label: "Ketat", dot: "bg-amber-500", text: "text-amber-700" },
  "sangat-ketat": { label: "Sangat ketat", dot: "bg-maroon-600", text: "text-maroon-700" },
};

export function peluangOf(rasio: number | null | undefined): PeluangKey | null {
  if (rasio == null || !Number.isFinite(rasio)) return null;
  return rasio < 15 ? "longgar" : rasio < 40 ? "sedang" : rasio < 80 ? "ketat" : "sangat-ketat";
}

/** Titik berwarna dan teks, tanpa kotak. */
export function Peluang({ tier, className = "", children }: { tier: PeluangKey; className?: string; children?: React.ReactNode }) {
  const p = PELUANG[tier];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap font-semibold ${p.text} ${className}`}>
      <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${p.dot}`} />
      {children ?? p.label}
    </span>
  );
}
