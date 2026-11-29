"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

type Props = {
  title?: string;
  /** Path pendek opsional, mis. "/f/8a7b6c5d" agar tautan bagikan lebih ringkas. */
  shortPath?: string;
  compact?: boolean;
  className?: string;
};

/** Salin tautan ringkas halaman (pakai Web Share di HP bila tersedia) dengan hover interaktif. */
export function CopyLinkButton({ title, shortPath, compact = false, className = "" }: Props) {
  const [done, setDone] = useState(false);

  const onClick = async () => {
    const url = shortPath ? `${window.location.origin}${shortPath}` : window.location.href;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch {
      /* dibatalkan pengguna */
    }
  };

  return (
    <span className={`group relative inline-flex ${className}`}>
      <button
        type="button"
        onClick={onClick}
        className={`relative inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-all duration-200 ease-out active:scale-[0.97] ${
          done
            ? "border-emerald-600 bg-emerald-600 text-white shadow-[0_10px_22px_-10px_rgba(5,150,105,0.65)]"
            : "border-ink/12 bg-white/90 text-ink shadow-[0_2px_8px_-4px_rgba(15,23,42,0.18)] backdrop-blur-sm hover:-translate-y-0.5 hover:border-ink hover:bg-ink hover:text-white hover:shadow-[0_12px_24px_-10px_rgba(15,23,42,0.55)]"
        }`}
      >
        {done ? (
          <Check aria-hidden className="size-3.5 shrink-0" />
        ) : (
          <Share2 aria-hidden className="size-3.5 shrink-0 transition-transform duration-200 group-hover:-rotate-12 group-hover:scale-110" />
        )}
        <span>{done ? "Tersalin!" : "Bagikan"}</span>
      </button>

      {!compact && shortPath && (
        <span
          role="tooltip"
          className="pointer-events-none absolute -top-10 left-1/2 z-20 hidden -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1 font-mono text-[11px] font-medium text-white opacity-0 shadow-lg transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 sm:block"
        >
          {done ? "Tautan ringkas tersalin" : shortPath}
          <span aria-hidden className="absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rotate-45 bg-ink" />
        </span>
      )}
    </span>
  );
}
