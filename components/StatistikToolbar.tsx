import { Search, X } from "lucide-react";
import { SortDropdown } from "./Dropdown";

/** Urutan peringkat yang sama untuk tabel persaingan dan grafik tren. */
export const RANK_MODES = [
  { value: "peluang", label: "Peluang tertinggi" },
  { value: "ketat", label: "Paling ketat" },
  { value: "pelamar", label: "Pelamar terbanyak" },
  { value: "submit", label: "Submit terbanyak" },
  { value: "submitRate", label: "Persentase submit" },
] as const;
export type RankMode = (typeof RANK_MODES)[number]["value"];

export function StatistikToolbar({ q, onQ, mode, onMode, note }: { q: string; onQ: (v: string) => void; mode: RankMode; onMode: (v: RankMode) => void; note: string }) {
  return (
    <div className="relative z-20 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <label className="flex h-11 min-w-0 items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4 focus-within:border-slate-400 md:w-[320px]">
        <Search aria-hidden className="size-4 shrink-0 text-slate-400" />
        <span className="sr-only">Cari instansi</span>
        <input value={q} onChange={(e) => onQ(e.target.value)} placeholder="Cari instansi"
          className="min-w-0 flex-1 bg-transparent text-[13.5px] placeholder:text-slate-400 focus:outline-none" />
        {q && (
          <button type="button" onClick={() => onQ("")} aria-label="Hapus pencarian" className="text-slate-400 hover:text-ink">
            <X aria-hidden className="size-4" />
          </button>
        )}
      </label>
      <div className="flex min-w-0 items-center justify-between gap-3 md:gap-5">
        <p className="min-w-0 text-[12.5px] text-slate-500">{note}</p>
        <SortDropdown value={mode} options={RANK_MODES} onChange={onMode} />
      </div>
    </div>
  );
}
