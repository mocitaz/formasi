import Link from "next/link";
import { num } from "@/lib/format";

export type RankItem = { key: string; href?: string; label: string; value: number; sub?: string };

/**
 * Daftar peringkat bergaya dashboard: label, bar tipis, angka di kanan.
 * inset: baris berpadding untuk dipakai di dalam <Panel> (kartu putih).
 */
export function RankList({ items, max, rank = true, unit, inset = false, start = 0 }: { items: RankItem[]; max?: number; rank?: boolean; unit?: string; inset?: boolean; start?: number }) {
  const top = max ?? Math.max(1, ...items.map((i) => i.value));
  if (inset) {
    return (
      <ol>
        {items.map((it, i) => {
          const n = start + i;
          const body = (
            <>
              {rank && (
                <span
                  className={`inline-flex size-[26px] shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums ${n < 3 ? "bg-maroon-600 text-white" : "bg-[#F5F5F7] text-muted"}`}
                >
                  {n + 1}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-ink transition-colors group-hover:text-maroon-600">{it.label}</span>
                <span aria-hidden className="mt-1.5 block h-1 overflow-hidden rounded-full bg-[#F0F0F3]">
                  <span className={`block h-full rounded-full ${rank && n < 3 ? "bg-maroon-600" : "bg-ink/80"}`} style={{ width: `${Math.max(1.5, (it.value / top) * 100)}%` }} />
                </span>
              </span>
              <span className="shrink-0 text-right leading-tight">
                <span className="block text-[13px] font-semibold tracking-[-0.02em] text-ink tabular-nums">{num(it.value)}</span>
                {(it.sub || unit) && <span className="block text-[11px] text-muted tabular-nums">{it.sub ?? unit}</span>}
              </span>
            </>
          );
          const cls = "group flex h-14 items-center gap-3 px-4 transition-colors hover:bg-[#FAFAFB]";
          return (
            <li key={it.key} className="border-b border-[#F5F5F7] last:border-b-0">
              {it.href ? (
                <Link href={it.href} prefetch={false} className={cls}>
                  {body}
                </Link>
              ) : (
                <div className={cls}>{body}</div>
              )}
            </li>
          );
        })}
      </ol>
    );
  }
  return (
    <ol className="border-t border-line">
      {items.map((it, i) => {
        const body = (
          <>
            {rank && <span className="num text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>}
            <span className="min-w-0">
              <span className="block truncate text-sm text-ink group-hover:text-maroon-700">{it.label}</span>
              <span aria-hidden className="mt-1.5 block h-[3px] w-full overflow-hidden rounded-full bg-slate-100">
                <span className="block h-full rounded-full bg-maroon-700" style={{ width: `${Math.max(1.5, (it.value / top) * 100)}%` }} />
              </span>
            </span>
            <span className="text-right">
              <span className="num block text-sm font-semibold text-ink">{num(it.value)}</span>
              {(it.sub || unit) && <span className="block text-[11px] text-muted">{it.sub ?? unit}</span>}
            </span>
          </>
        );
        const cls = `group grid ${rank ? "grid-cols-[24px_1fr_auto]" : "grid-cols-[1fr_auto]"} items-center gap-x-3 py-2.5`;
        return (
          <li key={it.key} className="border-b border-line">
            {it.href ? (
              <Link href={it.href} className={cls}>
                {body}
              </Link>
            ) : (
              <div className={cls}>{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
