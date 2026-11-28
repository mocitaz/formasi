"use client";

import Link from "next/link";
import { Bookmark, Scale } from "lucide-react";
import { useShortlist } from "@/lib/shortlist";

export function ShortlistNav() {
  const { ready, saved, compare } = useShortlist();
  return (
    <>
      <li>
        <Link href="/tersimpan" className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1.5 hover:bg-surface hover:text-ink">
          <Bookmark aria-hidden className="size-3.5" />
          <span className="hidden md:inline">Tersimpan</span>
          {ready && saved.length > 0 && (
            <span className="num rounded-full bg-[#B91C1C] px-1.5 text-[11px] font-medium leading-4 text-white">{saved.length}</span>
          )}
        </Link>
      </li>
      <li>
        <Link href="/bandingkan" className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1.5 hover:bg-surface hover:text-ink">
          <Scale aria-hidden className="size-3.5" />
          <span className="hidden md:inline">Bandingkan</span>
          {ready && compare.length > 0 && (
            <span className="num rounded-full bg-ink px-1.5 text-[11px] font-medium leading-4 text-white">{compare.length}</span>
          )}
        </Link>
      </li>
    </>
  );
}
