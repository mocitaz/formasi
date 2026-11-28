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
      <div className="grid grid-cols-1 gap-3">
        {shown.map((f) => (
          <FormasiCard key={f.id} f={toCard(f)} highlight={highlight} wildcardHit={wildcardHit} />
        ))}
      </div>
      {list.length > shown.length && moreHref && (
        <Link href={moreHref} className="mt-4 inline-flex text-sm font-medium text-primary hover:underline">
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
    <div className="overflow-x-auto rounded-lg border border-line">
      <table className="w-full text-sm">
        <thead className="bg-surface text-left text-xs text-muted">
          <tr>
            <th scope="col" className="px-4 py-2 font-medium">
              {head}
            </th>
            <th scope="col" className="px-4 py-2 text-right font-medium">
              Formasi
            </th>
            <th scope="col" className="px-4 py-2 text-right font-medium">
              Kuota
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <tr key={r.key}>
              <td className="px-4 py-2 text-ink">{r.label}</td>
              <td className="num px-4 py-2 text-right">{num(r.formasi)}</td>
              <td className="num px-4 py-2 text-right font-medium">{num(r.kuota)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
