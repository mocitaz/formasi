import { TriangleAlert } from "lucide-react";

export type HeroStat = { label: string; value: string; note: string; onClick?: () => void; active?: boolean; warn?: boolean };

/** Tiap foto punya bingkai sendiri supaya orangnya sama besar walau bentuk berkasnya berbeda. */
const ART = {
  "korpri-duo": "h-[96%] w-[46%] object-contain object-bottom",
  "korpri-duo-laptop": "h-[96%] w-[46%] object-contain object-bottom",
  "korpri-ngobrol": "h-[96%] w-[46%] object-contain object-bottom",
  "peserta-cpns": "h-[96%] w-[46%] object-contain object-bottom",
  "cpns-duo-banner": "h-[96%] w-[50%] object-contain object-bottom",
  "cpns-trio-cutout": "h-[96%] w-[46%] object-contain object-bottom",
  "cpns-auth-group": "h-full w-[44%] object-cover object-[50%_18%]",
} as const;
export type HeroArt = keyof typeof ART;

/** Kepala halaman: sorotan dengan orang yang cukup besar, dan empat angka di sampingnya, sama tinggi. */
export function PageHero({ eyebrow, title, detail, art, actions, stats }: {
  eyebrow: string;
  title: string;
  detail: string;
  art: HeroArt;
  actions?: React.ReactNode;
  stats: HeroStat[];
}) {
  return (
    <div className="grid items-stretch gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="relative flex items-center sm:min-h-[264px] overflow-hidden rounded-[20px] bg-maroon-800 p-5 text-white sm:p-7">
        <div aria-hidden className="absolute inset-y-0 right-0 w-[52%] bg-maroon-600 [clip-path:polygon(24%_0,100%_0,100%_100%,0_100%)]" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/hero/${art}.webp`} alt="" className={`pointer-events-none absolute right-0 bottom-0 hidden sm:block ${ART[art]}`} />
        <div className="relative sm:w-[54%]">
          <p className="text-[12.5px] font-medium text-maroon-100">{eyebrow}</p>
          <h1 className="mt-1.5 text-[clamp(20px,2.4vw,27px)] leading-[1.15] font-bold tracking-[-0.035em] text-balance">{title}</h1>
          <p className="mt-2 text-[13px] leading-5 text-maroon-50">{detail}</p>
          {actions && <div className="mt-4 flex flex-wrap gap-2">{actions}</div>}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[20px] bg-slate-100 shadow-[0_3px_18px_#401a2008]">
        {stats.map((s) => (
          <button key={s.label} type="button" onClick={s.onClick} disabled={!s.onClick} aria-pressed={s.active}
            className="flex min-w-0 flex-col justify-center bg-white px-5 py-4 text-left transition-colors enabled:hover:bg-slate-50 aria-pressed:bg-maroon-50">
            <span className="flex items-center gap-1.5 text-[12px] text-slate-500">
              {s.label} {s.warn && <TriangleAlert aria-hidden size={13} className="text-amber-600" />}
            </span>
            <span className="mt-1.5 block text-[26px] leading-none font-semibold tracking-[-0.03em] text-slate-900 tabular-nums">{s.value}</span>
            <span className="mt-1.5 block text-[11.5px] leading-4 text-slate-500">{s.note}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export const heroPrimary = "inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-semibold text-maroon-700 shadow-lg shadow-black/10 hover:bg-maroon-50 disabled:opacity-60";
export const heroSecondary = "inline-flex min-h-10 items-center gap-2 rounded-full border border-white/50 px-4 text-[13px] font-semibold text-white hover:bg-white/10 disabled:opacity-60";

/** Pilihan rentang di dalam banner. */
export function HeroRange<T extends string>({ value, options, disabled, onChange }: { value: T; options: readonly { value: T; label: string }[]; disabled?: boolean; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label="Rentang waktu" className="inline-flex min-h-10 items-center rounded-full bg-black/20 p-1">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} disabled={disabled} onClick={() => onChange(o.value)}
          className="min-h-8 rounded-full px-3 text-[12.5px] font-semibold text-maroon-50 aria-pressed:bg-white aria-pressed:text-maroon-700 disabled:opacity-60">
          {o.label}
        </button>
      ))}
    </div>
  );
}

export type BarRow = { key: string; label: React.ReactNode; value: string; size: number; note?: string };

/** Daftar dengan batang, dipakai semua peringkat singkat di panel. */
export function BarList({ rows, className = "" }: { rows: BarRow[]; className?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.size));
  return (
    <ul className={`space-y-3.5 px-5 py-4 ${className}`}>
      {rows.map((r) => (
        <li key={r.key}>
          <span className="flex items-baseline justify-between gap-3 text-[12.5px]">
            <span className="min-w-0 truncate font-medium text-slate-900">{r.label}</span>
            <span className="shrink-0 text-slate-500 tabular-nums">{r.note && `${r.note} · `}<b className="font-semibold text-slate-900">{r.value}</b></span>
          </span>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-slate-100">
            <span className="block h-full rounded-full bg-maroon-600" style={{ width: `${(r.size / max) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
