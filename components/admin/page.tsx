import type { LucideIcon } from "lucide-react";

/** Potongan halaman admin yang seragam: judul, kartu, dan angka utama. */
export const card = "rounded-2xl border border-slate-200/70 bg-white shadow-[0_6px_16px_-12px_rgba(15,23,42,0.14)]";

const TONE = {
  blue: "bg-blue-50 text-blue-700", red: "bg-maroon-50 text-maroon-600", green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700", violet: "bg-violet-50 text-violet-700",
} as const;
export type DotTone = keyof typeof TONE;

export const Dot = ({ icon: Icon, tone }: { icon: LucideIcon; tone: DotTone }) => (
  <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full ${TONE[tone]}`}><Icon size={14} /></span>
);

export function PageHeader({ title, desc, children }: { title: string; desc: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div>
        <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-slate-900">{title}</h1>
        <p className="mt-1 text-[13px] text-slate-500" suppressHydrationWarning>{desc}</p>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

/** Tanpa `onClick`, kartunya hanya angka. */
export type Stat = { label: string; value: string; note: string; icon: LucideIcon; tone: DotTone; active?: boolean; onClick?: () => void };

export function StatCards({ items }: { items: Stat[] }) {
  return (
    <section aria-label="Angka utama" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {items.map((k) => {
        const body = (
          <>
            <span className="flex items-center gap-2 text-[13px] text-slate-500"><Dot icon={k.icon} tone={k.tone} /><span className="truncate">{k.label}</span></span>
            <span className="mt-3.5 block text-[24px] leading-none font-semibold tracking-[-0.02em] text-slate-900 tabular-nums">{k.value}</span>
            <span className="mt-2.5 block truncate text-[12px] text-slate-400">{k.note}</span>
          </>
        );
        const box = `${card} min-w-0 p-4 text-left sm:p-5`;
        return k.onClick
          ? <button key={k.label} type="button" aria-pressed={k.active} onClick={k.onClick} className={`${box} transition-colors hover:border-slate-300 aria-pressed:border-slate-900`}>{body}</button>
          : <div key={k.label} className={box}>{body}</div>;
      })}
    </section>
  );
}

const TEXT = { green: "text-emerald-700", amber: "text-amber-700", red: "text-maroon-600", slate: "text-slate-500" } as const;
export type StatusTone = keyof typeof TEXT;

/** Status sebagai titik dan teks, tanpa kotak berwarna. */
export const StatusText = ({ tone, children }: { tone: StatusTone; children: React.ReactNode }) => (
  <span className={`whitespace-nowrap ${TEXT[tone]}`}><span aria-hidden className="mr-1.5 inline-block size-1.5 rounded-full bg-current align-middle" />{children}</span>
);

/** Angka kecil di sebelah nama tab. */
export const TabLabel = ({ children, n }: { children: React.ReactNode; n: string }) => <>{children} <span className="opacity-60">{n}</span></>;

/** Peringkat singkat: nama di kiri, angka di kanan. */
export const CountList = ({ rows, className = "" }: { rows: { key: string; label: React.ReactNode; value: string; note?: string }[]; className?: string }) => (
  <ul className={`divide-y divide-slate-100 text-[12.5px] ${className}`}>
    {rows.map((r) => (
      <li key={r.key} className="flex items-baseline justify-between gap-4 py-2.5">
        <span className="min-w-0 truncate text-slate-700">{r.label}</span>
        <span className="shrink-0 text-slate-400 tabular-nums">{r.note && `${r.note} · `}<b className="font-semibold text-slate-900">{r.value}</b></span>
      </li>
    ))}
  </ul>
);
