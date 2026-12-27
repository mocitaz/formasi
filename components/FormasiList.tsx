import Link from "next/link";
import { ChevronRight } from "lucide-react";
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
  /** Kartu putih berisi baris inset, untuk dipakai di dalam <Panel>. */
  inset?: boolean;
};

export function FormasiList({ list, limit = 40, moreHref, highlight, wildcardHit, inset }: Props) {
  const sorted = [...list].sort((a, b) => b.jumlah - a.jumlah);
  const shown = sorted.slice(0, limit);
  if (inset) {
    return (
      <>
        {shown.map((f) => (
          <FormasiCard key={f.id} inset f={toCard(f)} highlight={highlight} wildcardHit={wildcardHit} />
        ))}
        {list.length > shown.length && moreHref && (
          <Link
            href={moreHref}
            prefetch={false}
            className="group flex h-12 items-center justify-center gap-1.5 border-t border-[#F0F0F3] text-[13px] font-medium text-maroon-600 transition-colors hover:bg-[#FAFAFB]"
          >
            Lihat semua {num(list.length)} formasi
            <ChevronRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </>
    );
  }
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
            prefetch={false}
            className="inline-flex h-10 items-center rounded-full border border-line/80 bg-white px-5 text-xs font-medium text-ink transition-colors hover:border-ink/40"
          >
            Lihat semua {num(list.length)} formasi dengan filter →
          </Link>
        </div>
      )}
    </div>
  );
}
