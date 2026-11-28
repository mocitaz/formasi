import Link from "next/link";
import { num } from "@/lib/format";

export type RankItem = { key: string; href?: string; label: string; value: number; sub?: string };

/** Daftar peringkat bergaya dashboard: label, bar merah tipis, angka di kanan. */
export function RankList({ items, max, rank = true, unit }: { items: RankItem[]; max?: number; rank?: boolean; unit?: string }) {
  const top = max ?? Math.max(1, ...items.map((i) => i.value));
  return (
    <ol className="border-t border-line">
      {items.map((it, i) => {
        const body = (
          <>
            {rank && <span className="num text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>}
            <span className="min-w-0">
              <span className="block truncate text-sm text-ink group-hover:text-[#B91C1C]">{it.label}</span>
              <span aria-hidden className="mt-1.5 block h-[3px] w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                <span className="block h-full rounded-full bg-[#B91C1C]" style={{ width: `${Math.max(1.5, (it.value / top) * 100)}%` }} />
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
