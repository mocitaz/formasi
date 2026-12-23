"use client";

import Link from "next/link";
import { Bookmark, Scale } from "lucide-react";
import { useShortlist } from "@/lib/shortlist";

export function ShortlistNav() {
  const { ready, isLoggedIn, saved, compare } = useShortlist();
  const savedHref = isLoggedIn ? "/dashboard?tab=tersimpan" : "/masuk?next=%2Fdashboard%3Ftab%3Dtersimpan";
  const compareHref = isLoggedIn ? "/dashboard?tab=bandingkan" : "/masuk?next=%2Fdashboard%3Ftab%3Dbandingkan";

  return (
    <>
      <li>
        <Link
          href={savedHref}
          aria-label={isLoggedIn ? "Formasi tersimpan" : "Masuk untuk lihat formasi tersimpan"}
          title={isLoggedIn ? "Formasi tersimpan" : "Masuk untuk lihat formasi tersimpan"}
          className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-muted transition-colors hover:bg-surface hover:text-ink"
        >
          <Bookmark aria-hidden className="size-4" />
          {ready && isLoggedIn && saved.length > 0 && (
            <span className="num rounded-full bg-maroon-700 px-1.5 text-[11px] font-medium leading-4 text-white">
              {saved.length}
            </span>
          )}
        </Link>
      </li>
      <li>
        <Link
          href={compareHref}
          aria-label={isLoggedIn ? "Bandingkan formasi" : "Masuk untuk membandingkan formasi"}
          title={isLoggedIn ? "Bandingkan formasi" : "Masuk untuk membandingkan formasi"}
          className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-muted transition-colors hover:bg-surface hover:text-ink"
        >
          <Scale aria-hidden className="size-4" />
          {ready && isLoggedIn && compare.length > 0 && (
            <span className="num rounded-full bg-ink px-1.5 text-[11px] font-medium leading-4 text-white">
              {compare.length}
            </span>
          )}
        </Link>
      </li>
    </>
  );
}
