import Link from "next/link";
import { FormasiCard } from "./FormasiCard";
import { toCard } from "@/lib/card";
import type { Formasi } from "@/lib/types";
import { num } from "@/lib/format";

type Props = {
  list: Formasi[];
  limit?: number;
  moreHref?: string;
  highlight?: string[];
  wildcardHit?: boolean;
};

export function FormasiList({ list, limit = 40, moreHref, highlight, wildcardHit }: Props) {
  const sorted = [...list].sort((a, b) => b.jumlah - a.jumlah);
  const shown = sorted.slice(0, limit);
  return (
    <div>
      <div className="rounded-3xl border border-line/80 bg-white px-5 py-1 sm:px-6">
        {shown.map((f) => (
          <FormasiCard key={f.id} f={toCard(f)} highlight={highlight} wildcardHit={wildcardHit} />
        ))}
      </div>
      {list.length > shown.length && moreHref && (
        <div className="mt-5">
          <Link
            href={moreHref}
            className="inline-flex h-10 items-center rounded-full border border-line/80 bg-white px-5 text-xs font-medium text-ink transition-colors hover:border-ink/40"
          >
            Lihat semua {num(list.length)} formasi dengan filter →
          </Link>
        </div>
      )}
    </div>
  );
}

export function BreakdownTable({
  rows,
  head,
}: {
  rows: { key: string; label: React.ReactNode; formasi: number; kuota: number }[];
  head: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-[11px] font-medium uppercase tracking-[0.06em] text-muted">
          <tr className="border-b border-line/80">
            <th scope="col" className="pb-2.5 pr-3 font-medium">
              {head}
            </th>
            <th scope="col" className="pb-2.5 pl-3 text-right font-medium">
              Formasi
            </th>
            <th scope="col" className="pb-2.5 pl-3 text-right font-medium">
              Kuota
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/60">
          {rows.map((r) => (
            <tr key={r.key} className="transition-colors hover:bg-white/60">
              <td className="w-full max-w-0 truncate py-2.5 pr-3 text-ink [&_a]:transition-colors [&_a]:hover:text-[#B91C1C]">{r.label}</td>
              <td className="num py-2.5 pl-3 text-right text-xs text-muted">{num(r.formasi)}</td>
              <td className="num py-2.5 pl-3 text-right font-semibold text-ink">{num(r.kuota)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
