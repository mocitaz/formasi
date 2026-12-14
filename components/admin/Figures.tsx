import type { LucideIcon } from "lucide-react";

export type Figure = { label: string; value: string; note?: string; icon?: LucideIcon; trend?: number[]; trendLabel?: string; onClick?: () => void };

/** Kartu angka dengan bentuk yang sama seperti kartu di Beranda dashboard peserta. */
export function Figures({ items }: { items: Figure[] }) {
  return (
    <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
      {items.map(({ icon: Icon, ...it }) => {
        const card = (
          <>
            <span className="flex items-center justify-between gap-2">
              <span className="truncate text-[12px] font-medium text-[#64748B]">{it.label}</span>
              {Icon && (
                <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#F3F5F9] text-[#0F172A]">
                  <Icon aria-hidden className="size-3.5" />
                </span>
              )}
            </span>
            <span className="mt-3 flex items-end justify-between gap-3">
              <span className="min-w-0">
                <span className="block text-[20px] leading-none font-semibold tracking-[-0.03em] text-[#0F172A] tabular-nums sm:text-[22px]">{it.value}</span>
                {it.note && <span className="mt-1.5 block text-[11.5px] text-[#64748B] tabular-nums">{it.note}</span>}
              </span>
              {it.trend && it.trend.some((v) => v > 0) && <Sparkline values={it.trend} label={it.trendLabel ?? ""} />}
            </span>
          </>
        );
        const look = "flex h-full w-full flex-col justify-between rounded-[18px] bg-white px-4 py-4 text-left shadow-[0_2px_10px_rgba(15,23,42,0.03)]";
        return it.onClick ? (
          <button key={it.label} type="button" onClick={it.onClick} className={`${look} transition-all hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(15,23,42,0.06)]`}>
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
      <polygon points={`0,28 ${points} 72,28`} fill="#DC2626" opacity="0.08" />
      <polyline points={points} fill="none" stroke="#DC2626" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
