"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/** Angka dengan penjelasan: muncul saat kursor diarahkan di desktop, atau saat diketuk di HP. */
export function InfoTip({
  icon: Icon,
  label,
  value,
  valueClass = "text-ink",
  dot,
  align,
  children,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  valueClass?: string;
  /** Warna titik di depan angka. */
  dot?: string;
  align: "center" | "right";
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    tipRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const onPointer = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="group/tip relative z-10 min-w-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`${label} ${value}. Lihat penjelasan`}
        onClick={() => setOpen((v) => !v)}
        className="-my-2 block w-full min-w-0 py-2 text-left cursor-pointer"
      >
        <span className="flex items-center gap-1 text-[11.5px] text-slate-500">
          <Icon aria-hidden className="size-3 shrink-0 text-slate-400 transition-colors group-hover/tip:text-maroon-600" />
          <span className="truncate underline decoration-slate-300 decoration-dotted underline-offset-[3px]">{label}</span>
        </span>
        <span className={`mt-1 flex items-center gap-1.5 text-[14px] font-semibold tabular-nums ${valueClass}`}>
          {dot && <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${dot}`} />}
          <span className="truncate">{value}</span>
        </span>
      </button>
      <div
        ref={tipRef}
        id={id}
        className={`absolute top-full z-50 mt-2.5 scroll-mb-28 rounded-xl border border-slate-200/95 bg-white p-3 text-left shadow-[0_14px_34px_-12px_rgba(15,23,42,0.22)] transition-all duration-150 ${
          align === "center" ? "left-1/2 w-[264px] -translate-x-1/2" : "right-0 w-[256px]"
        } ${
          open
            ? "block"
            : "pointer-events-none invisible hidden -translate-y-1 opacity-0 group-hover/tip:visible group-hover/tip:translate-y-0 group-hover/tip:opacity-100 sm:block"
        }`}
      >
        <span
          aria-hidden
          className={`absolute -top-1.5 size-2.5 rotate-45 border-l border-t border-slate-200/95 bg-white ${align === "center" ? "left-1/2 -translate-x-1/2" : "right-6"}`}
        />
        {children}
      </div>
    </div>
  );
}
