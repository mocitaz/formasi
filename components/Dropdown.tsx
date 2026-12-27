"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";

type Props = {
  /** Nama pilihan, juga judul lembar di HP. */
  title: string;
  /** Nilai yang sedang dipilih; null berarti belum ada. */
  value: string | null;
  onClear?: () => void;
  /** "pill" untuk filter, "plain" untuk urutan, "field" untuk isian formulir selebar kolom. */
  variant?: "pill" | "plain" | "field";
  align?: "left" | "right";
  /** Lebar popover di desktop. */
  width?: number;
  search?: { value: string; onChange: (v: string) => void; placeholder: string };
  footer?: (close: () => void) => ReactNode;
  children: (close: () => void) => ReactNode;
};

/** Satu template dropdown: popover di desktop, lembar dari bawah di HP. */
export function Dropdown({ title, value, onClear, variant = "pill", align = "left", width = 340, search, footer, children }: Props) {
  const [mode, setMode] = useState<"popover" | "sheet" | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const close = useCallback(() => {
    setMode(null);
    triggerRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!mode) return;
    // Di HP papan ketik tidak langsung dibuka supaya daftarnya terlihat dulu
    if (mode === "popover") inputRef.current?.focus();
    else panelRef.current?.focus();
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!wrapRef.current?.contains(t) && !panelRef.current?.contains(t)) setMode(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    // Lembar HP ditutup bila layar melebar ke ukuran desktop, dan sebaliknya
    const mq = window.matchMedia("(min-width: 768px)");
    const onResize = () => setMode(null);
    const overflow = document.body.style.overflow;
    if (mode === "sheet") document.body.style.overflow = "hidden";
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    mq.addEventListener("change", onResize);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onResize);
    };
  }, [mode, close]);

  const toggle = () => {
    search?.onChange("");
    setMode(mode ? null : window.matchMedia("(min-width: 768px)").matches ? "popover" : "sheet");
  };

  const body = (
    <>
      {search && (
        <div className="shrink-0 border-b border-slate-100 px-4 max-md:pb-3 md:px-0">
          <label className="flex h-11 items-center gap-2.5 max-md:rounded-full max-md:bg-slate-100 max-md:px-4 md:px-4">
            <Search aria-hidden className="size-4 shrink-0 text-slate-400" />
            <input ref={inputRef} type="text" value={search.value} onChange={(e) => search.onChange(e.target.value)}
              placeholder={search.placeholder} aria-label={search.placeholder}
              className="min-w-0 flex-1 bg-transparent text-[13.5px] placeholder:text-slate-400 focus:outline-none" />
          </label>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:thin] max-md:px-2 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]">{children(close)}</div>
      {footer && <div className="shrink-0 border-t border-slate-100 p-3 max-md:px-4 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer(close)}</div>}
    </>
  );

  const pill = value
    ? `border-maroon-600/40 bg-maroon-50 text-maroon-700 ${onClear ? "pr-9" : "pr-3.5"}`
    : "border-slate-200 bg-white pr-3.5 text-ink hover:border-slate-300 hover:bg-slate-50";

  return (
    <div ref={wrapRef} className={`relative ${variant === "field" ? "w-full" : "shrink-0"}`}>
      <button ref={triggerRef} type="button" aria-haspopup="listbox" aria-expanded={mode !== null} aria-label={value ? `${title}: ${value}` : title} onClick={toggle}
        className={variant === "field"
          ? `flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-left text-[14px] transition-colors hover:border-slate-300 ${value ? "text-ink" : "text-slate-500"}`
          : `inline-flex h-10 cursor-pointer items-center gap-2 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors ${
          variant === "pill" ? `border pl-4 ${pill}` : "px-3 text-ink hover:bg-slate-50 max-md:pr-0"
        }`}>
        <span className={variant === "field" ? "min-w-0" : "max-w-[180px] truncate"}>{value ?? title}</span>
        {!(value && onClear) && <ChevronDown aria-hidden className={`size-3.5 shrink-0 text-slate-400 transition-transform ${mode ? "rotate-180" : ""}`} />}
      </button>
      {value && onClear && (
        <button type="button" aria-label={`Hapus filter ${title.toLowerCase()}`} onClick={() => { onClear(); setMode(null); }}
          className="absolute top-1/2 right-1.5 grid size-7 -translate-y-1/2 place-items-center rounded-full text-maroon-700 hover:bg-maroon-100">
          <X aria-hidden className="size-3.5" />
        </button>
      )}
      {mode === "popover" && (
        <div ref={panelRef} style={{ width: variant === "field" ? "100%" : width }} className={`absolute top-full z-50 mt-2 flex max-h-96 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28)] animate-fade ${align === "right" ? "right-0" : "left-0"}`}>
          {body}
        </div>
      )}
      {mode === "sheet" && createPortal(
        <div className="fixed inset-0 z-[80] flex items-end">
          <button type="button" tabIndex={-1} aria-label="Tutup" onClick={close} className="absolute inset-0 bg-ink/40" />
          <div ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
            className={`relative flex w-full flex-col overflow-hidden rounded-t-[24px] bg-white shadow-2xl outline-none animate-fade ${search ? "h-[80dvh]" : "max-h-[80dvh]"}`}>
            <div className="flex shrink-0 items-center justify-between py-2.5 pr-2.5 pl-5">
              <h2 className="text-[16px] font-semibold tracking-tight">{title}</h2>
              <button type="button" onClick={close} aria-label="Tutup" className="grid size-11 place-items-center rounded-full text-slate-500 hover:bg-slate-100">
                <X aria-hidden className="size-5" />
              </button>
            </div>
            {body}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

/** Satu baris pilihan; tinggi 48px di HP. */
export function DropdownOption({ selected, onSelect, count, multi = false, children }: {
  selected: boolean;
  onSelect: () => void;
  count?: string;
  /** Kotak centang di kiri untuk pilihan ganda. */
  multi?: boolean;
  children: ReactNode;
}) {
  return (
    <li role="option" aria-selected={selected}>
      <button type="button" onClick={onSelect}
        className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[14px] md:min-h-10 md:text-[13px] ${selected ? "font-semibold text-maroon-700" : "text-ink"} ${selected && !multi ? "bg-maroon-50" : "hover:bg-slate-50"}`}>
        {multi && (
          <span aria-hidden className={`grid size-5 shrink-0 place-items-center rounded-md border md:size-4 md:rounded ${selected ? "border-maroon-600 bg-maroon-600 text-white" : "border-slate-300"}`}>
            {selected && <Check className="size-3" />}
          </span>
        )}
        <span className="flex min-w-0 flex-1 items-center gap-2.5">{children}</span>
        {count && <span className="shrink-0 text-[12px] font-normal text-slate-500 tabular-nums">{count}</span>}
        {selected && !multi && <Check aria-hidden className="size-4 shrink-0" />}
      </button>
    </li>
  );
}

/** Dropdown urutan dengan pilihan tetap, pengganti select bawaan browser. */
export function SortDropdown<T extends string>({ value, options, onChange }: { value: T; options: readonly { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <Dropdown title="Urutkan" variant="plain" align="right" width={220} value={options.find((o) => o.value === value)?.label ?? null}>
      {(close) => (
        <ul role="listbox" aria-label="Urutkan">
          {options.map((o) => (
            <DropdownOption key={o.value} selected={o.value === value} onSelect={() => { onChange(o.value); close(); }}>{o.label}</DropdownOption>
          ))}
        </ul>
      )}
    </Dropdown>
  );
}
