"use client";

import Link from "next/link";
import { Bookmark, Scale } from "lucide-react";
import { useShortlist } from "@/lib/shortlist";

export function ShortlistNav() {
  const { ready, saved, compare } = useShortlist();
  return (
    <>
      <li>
        <Link
          href="/tersimpan"
          aria-label="Formasi tersimpan"
          title="Formasi tersimpan"
          className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-muted transition-colors hover:bg-surface hover:text-ink"
        >
          <Bookmark aria-hidden className="size-4" />
          {ready && saved.length > 0 && (
            <span className="num rounded-full bg-[#B91C1C] px-1.5 text-[11px] font-medium leading-4 text-white">{saved.length}</span>
          )}
        </Link>
      </li>
      <li>
        <Link
          href="/bandingkan"
          aria-label="Bandingkan formasi"
          title="Bandingkan formasi"
          className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-muted transition-colors hover:bg-surface hover:text-ink"
        >
          <Scale aria-hidden className="size-4" />
          {ready && compare.length > 0 && (
            <span className="num rounded-full bg-ink px-1.5 text-[11px] font-medium leading-4 text-white">{compare.length}</span>
          )}
        </Link>
      </li>
    </>
  );
}
