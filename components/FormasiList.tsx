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
      <div className="border-t border-line">
        {shown.map((f) => (
          <FormasiCard key={f.id} f={toCard(f)} highlight={highlight} wildcardHit={wildcardHit} />
        ))}
      </div>
      {list.length > shown.length && moreHref && (
        <Link href={moreHref} className="mt-4 inline-flex text-sm font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-[#B91C1C]">
          Lihat semua {num(list.length)} formasi dengan filter →
        </Link>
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
        <thead className="text-left text-xs text-muted">
          <tr className="border-b border-line">
            <th scope="col" className="py-2 pr-3 font-normal">
              {head}
            </th>
            <th scope="col" className="py-2 pl-3 text-right font-normal">
              Formasi
            </th>
            <th scope="col" className="py-2 pl-3 text-right font-normal">
              Kuota
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-line">
              <td className="max-w-0 py-2.5 pr-3 text-ink [&_a]:hover:text-[#B91C1C] w-full truncate">{r.label}</td>
              <td className="num py-2.5 pl-3 text-right text-muted">{num(r.formasi)}</td>
              <td className="num py-2.5 pl-3 text-right font-semibold">{num(r.kuota)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
