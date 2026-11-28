"use client";

import { useState } from "react";
import { Bookmark, Scale } from "lucide-react";
import { MAX_COMPARE, useShortlist } from "@/lib/shortlist";

export function FormasiActions({ id, variant = "card" }: { id: string; variant?: "card" | "detail" }) {
  const { isSaved, isCompared, toggleSaved, toggleCompare } = useShortlist();
  const [fullMsg, setFullMsg] = useState(false);
  const saved = isSaved(id);
  const compared = isCompared(id);

  const onCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = toggleCompare(id);
    if (res === "full") {
      setFullMsg(true);
      setTimeout(() => setFullMsg(false), 2000);
    }
  };

  const onSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleSaved(id);
  };

  if (variant === "detail") {
    return (
      <div className="relative flex items-center gap-2">
        <button
          type="button"
          onClick={onSave}
          aria-pressed={saved}
          className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors ${
            saved ? "border-[#B91C1C] bg-[#B91C1C]/5 text-[#B91C1C]" : "border-line text-ink hover:border-ink/40"
          }`}
        >
          <Bookmark aria-hidden className={`size-4 ${saved ? "fill-current" : ""}`} />
          <span>{saved ? "Tersimpan" : "Simpan"}</span>
        </button>
        <button
          type="button"
          onClick={onCompare}
          aria-pressed={compared}
          className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors ${
            compared ? "border-ink bg-ink text-white" : "border-line text-ink hover:border-ink/40"
          }`}
        >
          <Scale aria-hidden className="size-4" />
          <span>{fullMsg ? `Maks. ${MAX_COMPARE}` : compared ? "Dibandingkan" : "Bandingkan"}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="relative z-10 mt-2 flex items-center justify-end gap-1.5">
      <button
        type="button"
        onClick={onSave}
        aria-pressed={saved}
        aria-label={saved ? "Hapus dari tersimpan" : "Simpan formasi"}
        title={saved ? "Hapus dari tersimpan" : "Simpan formasi"}
        className={`inline-flex size-7 items-center justify-center rounded-md border transition-colors ${
          saved ? "border-[#B91C1C]/40 bg-[#B91C1C]/5 text-[#B91C1C]" : "border-line text-muted hover:border-ink/30 hover:text-ink"
        }`}
      >
        <Bookmark aria-hidden className={`size-3.5 ${saved ? "fill-current" : ""}`} />
      </button>
      <button
        type="button"
        onClick={onCompare}
        aria-pressed={compared}
        aria-label={compared ? "Hapus dari perbandingan" : "Bandingkan formasi"}
        title={fullMsg ? `Maksimal ${MAX_COMPARE} formasi untuk dibandingkan` : compared ? "Hapus dari perbandingan" : "Bandingkan formasi"}
        className={`inline-flex size-7 items-center justify-center rounded-md border transition-colors ${
          compared ? "border-ink bg-ink text-white" : "border-line text-muted hover:border-ink/30 hover:text-ink"
        }`}
      >
        <Scale aria-hidden className="size-3.5" />
      </button>
    </div>
  );
}
