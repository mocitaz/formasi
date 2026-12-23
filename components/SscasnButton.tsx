"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { SSCASN_FORMASI_URL } from "@/lib/site";

type Props = {
  /** Teks persis nama jabatan SSCASN yang otomatis disalin ke clipboard saat diklik. */
  copyText?: string;
  className?: string;
};

export function SscasnButton({ copyText, className = "" }: Props) {
  const [toast, setToast] = useState(false);

  const onClick = () => {
    if (!copyText) return;
    try {
      void navigator.clipboard.writeText(copyText);
      setToast(true);
      setTimeout(() => setToast(false), 3500);
    } catch {
      /* abaikan bila clipboard diblokir */
    }
  };

  return (
    <>
      <a
        href={SSCASN_FORMASI_URL}
        target="_blank"
        rel="noopener"
        onClick={onClick}
        className={`inline-flex h-11 items-center justify-center gap-2 rounded-full bg-maroon-600 px-5 text-sm font-medium text-white transition-colors hover:bg-maroon-700 ${className}`}
      >
        Daftar di SSCASN
        <span aria-hidden>↗</span>
        <span className="sr-only">(situs resmi BKN, tab baru)</span>
      </a>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 animate-fade sm:bottom-6 sm:w-auto"
        >
          <div className="flex items-center gap-2.5 rounded-full border border-white/15 bg-ink/95 px-4 py-2.5 text-[12.5px] font-medium text-white shadow-[0_18px_40px_-14px_rgba(15,23,42,0.65)] backdrop-blur-md">
            <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
              <Check aria-hidden className="size-3" strokeWidth={3} />
            </span>
            <span className="truncate">Nama jabatan tersalin — tinggal tempel di filter SSCASN</span>
          </div>
        </div>
      )}
    </>
  );
}
