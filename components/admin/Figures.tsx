import { ArrowUpRight, type LucideIcon } from "lucide-react";

export type Figure = {
  label: string;
  value: string;
  note?: string;
  icon?: LucideIcon;
  trend?: number[];
  trendLabel?: string;
  hero?: boolean;
  tone?: "neutral" | "emerald" | "crimson";
  onClick?: () => void;
};

/** Kartu KPI Bento seragam dengan gaya Dashboard Admin/Editor (Finexy × Invowise). */
export function Figures({ items }: { items: Figure[] }) {
  const cols =
    items.length === 3
      ? "grid-cols-1 sm:grid-cols-3"
      : items.length === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4";

  return (
    <section className={`grid gap-3.5 ${cols}`}>
      {items.map(({ icon: Icon, hero, tone = "neutral", ...it }) => {
        if (hero) {
          const inner = (
            <>
              <div
                aria-hidden
                className="pointer-events-none absolute -top-8 -right-8 size-28 rounded-full bg-white/15 blur-2xl"
              />
              <span className="relative flex items-center justify-between gap-2">
                <span className="truncate text-[12px] font-medium text-white/90">{it.label}</span>
                {Icon && (
                  <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white backdrop-blur-sm">
                    <Icon aria-hidden className="size-3.5" />
                  </span>
                )}
              </span>
              <span className="relative mt-2.5 block text-[21px] leading-tight font-semibold tracking-[-0.025em] tabular-nums sm:text-[22px]">
                {it.value}
              </span>
              <span className="relative mt-2.5 flex items-center justify-between gap-2">
                {it.note ? (
                  <span className="inline-flex items-center rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium text-white tabular-nums">
                    {it.note}
                  </span>
                ) : (
                  <span />
                )}
                {it.onClick && (
                  <ArrowUpRight
                    aria-hidden
                    className="size-3.5 text-white/75 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                )}
              </span>
            </>
          );
          const heroCls =
            "group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[18px] bg-gradient-to-br from-maroon-600 via-maroon-700 to-maroon-700 p-4 text-left text-white shadow-[0_14px_28px_-16px_rgba(166,51,60,0.48)]";
          return it.onClick ? (
            <button key={it.label} type="button" onClick={it.onClick} className={`${heroCls} transition-transform duration-200 hover:-translate-y-0.5`}>
              {inner}
            </button>
          ) : (
            <div key={it.label} className={heroCls}>
              {inner}
            </div>
          );
        }

        const badgeTone =
          tone === "emerald"
            ? "bg-emerald-50 text-emerald-700"
            : tone === "crimson"
              ? "bg-maroon-50 text-maroon-600"
              : "bg-slate-100 text-slate-600";

        const card = (
          <>
            <span className="flex items-center justify-between gap-2">
              <span className="truncate text-[12px] font-medium text-slate-500">{it.label}</span>
              {Icon && (
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface text-slate-900 transition-colors group-hover:bg-slate-900 group-hover:text-white">
                  <Icon aria-hidden className="size-3.5" />
                </span>
              )}
            </span>
            <span className="mt-2.5 flex items-end justify-between gap-3">
              <span className="min-w-0">
                <span className="block truncate text-[21px] leading-tight font-semibold tracking-[-0.025em] text-slate-900 tabular-nums sm:text-[22px]">
                  {it.value}
                </span>
              </span>
              {it.trend && it.trend.some((v) => v > 0) && <Sparkline values={it.trend} label={it.trendLabel ?? ""} />}
            </span>
            {(it.note || it.onClick) && (
              <span className="mt-2.5 flex items-center justify-between gap-2">
                {it.note ? (
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums ${badgeTone}`}>
                    {it.note}
                  </span>
                ) : (
                  <span />
                )}
                {it.onClick && (
                  <ArrowUpRight
                    aria-hidden
                    className="size-3.5 text-slate-400 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-slate-900"
                  />
                )}
              </span>
            )}
          </>
        );
        const look =
          "group flex h-full w-full flex-col justify-between rounded-[18px] border border-black/[0.05] bg-white p-4 text-left shadow-[0_6px_20px_-16px_rgba(15,23,42,0.12)]";
        return it.onClick ? (
          <button
            key={it.label}
            type="button"
            onClick={it.onClick}
            className={`${look} transition-all duration-200 hover:-translate-y-0.5 hover:border-black/[0.1]`}
          >
            {card}
          </button>
        ) : (
          <div key={it.label} className={look}>
            {card}
          </div>
        );
      })}
    </section>
  );
}

function Sparkline({ values, label }: { values: number[]; label: string }) {
  const max = Math.max(...values);
  const points = values.map((v, i) => `${((i / (values.length - 1)) * 72).toFixed(1)},${(26 - (v / max) * 24).toFixed(1)}`).join(" ");
  return (
    <svg viewBox="0 0 72 28" className="h-7 w-[72px] shrink-0 max-sm:hidden" role="img" aria-label={label}>
      <polygon points={`0,28 ${points} 72,28`} fill="#a6333c" opacity="0.08" />
      <polyline points={points} fill="none" stroke="#a6333c" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
