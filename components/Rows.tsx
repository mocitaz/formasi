import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { num } from "@/lib/format";

export type RowItem = { key: string; href?: string; label: string; value: number; sub?: string };

/** Daftar nama dan angka bergaris tipis. */
export function Rows({ items }: { items: RowItem[] }) {
  return (
    <ul className="mt-2 divide-y divide-slate-100">
      {items.map((x) => {
        const isi = (
          <>
            <span className={`min-w-0 flex-1 truncate ${x.href ? "group-hover:text-maroon-700" : ""}`}>{x.label}</span>
            {x.sub && <span className="shrink-0 text-[12.5px] text-slate-500 tabular-nums">{x.sub}</span>}
            <span className="min-w-14 shrink-0 text-right font-semibold tabular-nums">{num(x.value)}</span>
          </>
        );
        const cls = "group flex min-h-11 items-center gap-4 py-2 text-[13.5px]";
        return <li key={x.key}>{x.href ? <Link href={x.href} prefetch={false} className={cls}>{isi}</Link> : <span className={cls}>{isi}</span>}</li>;
      })}
    </ul>
  );
}

/** Rows yang hanya menampilkan beberapa baris teratas; sisanya dilipat tetapi tetap ada di HTML. */
export function RowsLipat({ items, shown, satuan }: { items: RowItem[]; shown: number; satuan: string }) {
  return (
    <>
      <Rows items={items.slice(0, shown)} />
      {items.length > shown && (
        <details className="group/more">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[13px] font-semibold text-maroon-700 group-open/more:hidden [&::-webkit-details-marker]:hidden">
            Tampilkan {num(items.length - shown)} {satuan} lainnya
            <ChevronDown aria-hidden className="size-4" />
          </summary>
          <div className="border-t border-slate-100 [&>ul]:mt-0"><Rows items={items.slice(shown)} /></div>
        </details>
      )}
    </>
  );
}
