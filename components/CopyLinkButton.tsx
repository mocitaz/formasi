"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";

/** Salin URL halaman (pakai Web Share di HP bila tersedia). */
export function CopyLinkButton({ title, className = "" }: { title?: string; className?: string }) {
  const [done, setDone] = useState(false);
  const onClick = async () => {
    const url = window.location.href;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      /* dibatalkan pengguna */
    }
  };
  return (
    <button type="button" onClick={onClick} className={`inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-[#B91C1C] ${className}`}>
      {done ? <Check aria-hidden className="size-4 text-success" /> : <Link2 aria-hidden className="size-4" />}
      {done ? "Tautan tersalin" : "Bagikan"}
    </button>
  );
}
