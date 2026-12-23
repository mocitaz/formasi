"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { goBack } from "@/lib/nav-back";

/** Tombol "Kembali" di detail formasi: ke halaman sebelumnya, atau ke pencarian terakhir beserta filternya. */
export function FormasiBackButton() {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => goBack(router)}
      className="no-print inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-slate-200/90 bg-white/90 px-2.5 text-[11.5px] font-semibold text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-white hover:text-maroon-600"
    >
      <ArrowLeft aria-hidden className="size-3.5" />
      <span>Kembali</span>
    </button>
  );
}
