"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/**
 * Tombol "Kembali" pintar untuk halaman detail formasi.
 * Jika user datang dari halaman internal (mis. /cari dengan filter aktif), gunakan router.back()
 * agar filter & posisi scroll terjaga; jika dibuka langsung dari luar, arahkan ke /cari.
 */
export function FormasiBackButton() {
  const router = useRouter();

  const handleBack = () => {
    try {
      const ref = document.referrer;
      const sameOrigin = ref ? new URL(ref).origin === window.location.origin : false;
      if (sameOrigin && window.history.length > 1) {
        router.back();
        return;
      }
    } catch {
      /* fallback ke /cari */
    }
    router.push("/cari");
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      className="no-print inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-slate-200/90 bg-white/90 px-2.5 text-[11.5px] font-semibold text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-white hover:text-[#DC2626]"
    >
      <ArrowLeft aria-hidden className="size-3.5" />
      <span>Kembali</span>
    </button>
  );
}
