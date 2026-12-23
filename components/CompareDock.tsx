"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Scale, X } from "lucide-react";
import { MAX_COMPARE, useShortlist } from "@/lib/shortlist";

/** Dipakai juga oleh Zoey agar maskot naik saat dock tampil dan tidak menutupi tombolnya. */
export function useCompareDockVisible(): boolean {
  const pathname = usePathname();
  const { ready, isLoggedIn, compare } = useShortlist();
  return ready && isLoggedIn && compare.length > 0 && pathname !== "/bandingkan" && !pathname.startsWith("/dashboard");
}

/** Floating dock di bawah layar saat pelamar memilih 1–4 formasi untuk dibandingkan. */
export function CompareDock() {
  const pathname = usePathname();
  const { compare, clearCompare } = useShortlist();
  const visible = useCompareDockVisible();

  if (!visible) return null;

  const isFormasiDetail = pathname.startsWith("/formasi/");
  const canCompare = compare.length >= 2;

  return (
    <div
      role="region"
      aria-label="Daftar bandingkan formasi"
      className={`no-print fixed left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 animate-fade sm:w-auto sm:max-w-none ${
        isFormasiDetail ? "bottom-20 sm:bottom-5" : "bottom-4 sm:bottom-5"
      }`}
    >
      <div className="flex items-center justify-between gap-2.5 rounded-full border border-white/15 bg-ink/95 py-2 pl-4 pr-2 text-white shadow-[0_20px_50px_-16px_rgba(15,23,42,0.7)] backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-white/12 text-white">
            <Scale aria-hidden className="size-3.5" />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13px] font-semibold tabular-nums">
              {compare.length}/{MAX_COMPARE} formasi dipilih
            </p>
            {!canCompare && <p className="text-[11px] text-white/60">Pilih 1 lagi untuk dibandingkan</p>}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Link
            href="/dashboard?tab=bandingkan"
            className={`inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-[12px] font-semibold transition-all duration-150 ${
              canCompare
                ? "bg-maroon-600 text-white hover:bg-maroon-700"
                : "bg-white/15 text-white hover:bg-white/25"
            }`}
          >
            <span>Bandingkan</span>
            <ArrowRight aria-hidden className="size-3.5" />
          </Link>
          <button
            type="button"
            onClick={clearCompare}
            aria-label="Kosongkan daftar bandingkan"
            title="Kosongkan daftar bandingkan"
            className="inline-flex size-8 items-center justify-center rounded-full text-white/65 transition-colors hover:bg-white/12 hover:text-white"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
