"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bookmark, Scale } from "lucide-react";
import { MAX_COMPARE, tundaAksi, useShortlist } from "@/lib/shortlist";

export function FormasiActions({ id, variant = "card" }: { id: string; variant?: "card" | "detail" | "row" }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isLoggedIn, isSaved, isCompared, toggleSaved, toggleCompare } = useShortlist();
  const [fullMsg, setFullMsg] = useState(false);
  const saved = isSaved(id);
  const compared = isCompared(id);

  // Aksi diingat supaya langsung dijalankan setelah masuk, tanpa perlu ditekan lagi
  const redirectToLogin = (aksi: "simpan" | "banding") => {
    tundaAksi(aksi, id);
    const nextUrl =
      typeof window !== "undefined" ? `${window.location.pathname}${window.location.search}` : pathname || "/cari";
    router.push(`/masuk?next=${encodeURIComponent(nextUrl)}`);
  };

  const onCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = toggleCompare(id);
    if (res === "auth_required") {
      redirectToLogin("banding");
      return;
    }
    if (res === "full") {
      setFullMsg(true);
      setTimeout(() => setFullMsg(false), 2000);
    }
  };

  const onSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = toggleSaved(id);
    if (res === "auth_required") {
      redirectToLogin("simpan");
    }
  };

  if (variant === "detail") {
    const saveLabel = !isLoggedIn ? "Masuk untuk menyimpan formasi" : saved ? "Hapus dari tersimpan" : "Simpan formasi";
    const compareLabel = !isLoggedIn
      ? "Masuk untuk membandingkan formasi"
      : fullMsg
        ? `Maksimal ${MAX_COMPARE} formasi`
        : compared
          ? "Hapus dari perbandingan"
          : "Bandingkan formasi";

    return (
      <div className="relative flex items-center gap-1.5">
        <button
          type="button"
          onClick={onSave}
          aria-pressed={saved}
          aria-label={saveLabel}
          title={saveLabel}
          className={`inline-flex size-9 items-center justify-center rounded-full border transition-colors ${
            saved
              ? "border-maroon-600/30 bg-maroon-600/10 text-maroon-600"
              : "border-white/90 bg-white/85 text-ink shadow-[0_2px_8px_-4px_rgba(15,23,42,0.16)] hover:border-ink/20 hover:bg-white"
          }`}
        >
          <Bookmark aria-hidden className={`size-4 ${saved ? "fill-current" : ""}`} />
        </button>
        <button
          type="button"
          onClick={onCompare}
          aria-pressed={compared}
          aria-label={compareLabel}
          title={compareLabel}
          className={`inline-flex size-9 items-center justify-center rounded-full border transition-colors ${
            compared
              ? "border-ink bg-ink text-white"
              : "border-white/90 bg-white/85 text-ink shadow-[0_2px_8px_-4px_rgba(15,23,42,0.16)] hover:border-ink/20 hover:bg-white"
          }`}
        >
          <Scale aria-hidden className="size-4" />
        </button>
        {fullMsg && (
          <span
            role="status"
            className="absolute bottom-11 left-0 z-20 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1 text-[11px] font-medium text-white shadow-md sm:bottom-auto sm:left-auto sm:right-0 sm:top-11"
          >
            Maks. {MAX_COMPARE} formasi
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="relative z-10 flex shrink-0 items-center justify-end gap-1.5">
      <button
        type="button"
        onClick={onSave}
        aria-pressed={saved}
        aria-label={!isLoggedIn ? "Masuk untuk menyimpan formasi" : saved ? "Hapus dari tersimpan" : "Simpan formasi"}
        title={!isLoggedIn ? "Masuk untuk menyimpan formasi" : saved ? "Hapus dari tersimpan" : "Simpan formasi"}
        className={`inline-flex size-8 items-center justify-center rounded-lg border transition-colors ${
          saved ? "border-maroon-700/40 bg-maroon-700/5 text-maroon-700" : "border-line text-muted hover:border-ink/30 hover:text-ink"
        }`}
      >
        <Bookmark aria-hidden className={`size-3.5 ${saved ? "fill-current" : ""}`} />
      </button>
      <button
        type="button"
        onClick={onCompare}
        aria-pressed={compared}
        aria-label={!isLoggedIn ? "Masuk untuk membandingkan formasi" : compared ? "Hapus dari perbandingan" : "Bandingkan formasi"}
        title={
          !isLoggedIn
            ? "Masuk untuk membandingkan formasi"
            : fullMsg
              ? `Maksimal ${MAX_COMPARE} formasi untuk dibandingkan`
              : compared
                ? "Hapus dari perbandingan"
                : "Bandingkan formasi"
        }
        className={`size-8 items-center justify-center rounded-lg border transition-colors ${variant === "row" ? "hidden sm:inline-flex" : "inline-flex"} ${
          compared ? "border-ink bg-ink text-white" : "border-line text-muted hover:border-ink/30 hover:text-ink"
        }`}
      >
        <Scale aria-hidden className="size-3.5" />
      </button>
      {fullMsg && (
        <span
          role="status"
          className="absolute bottom-full right-0 z-20 mb-1.5 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1 text-[11px] font-medium text-white shadow-md"
        >
          Maks. {MAX_COMPARE} formasi
        </span>
      )}
    </div>
  );
}
