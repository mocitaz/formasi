"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, Search } from "lucide-react";

export type ExamSelectOption = { value: string; label: string; note?: string; icon?: ReactNode };

/** Dropdown layar konfirmasi ujian: baris beruikon, bisa dicari bila pilihannya banyak. */
export function ExamSelect({ label, value, options, onChange, searchPlaceholder }: {
  label: string;
  value: string;
  options: ExamSelectOption[];
  onChange: (value: string) => void;
  /** Diisi = tampilkan kotak cari. */
  searchPlaceholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const selected = options.find((o) => o.value === value) ?? options[0];
  const q = query.trim().toLowerCase();
  const visible = q ? options.filter((o) => `${o.label} ${o.note ?? ""}`.toLowerCase().includes(q)) : options;

  const close = (focus = false) => {
    setOpen(false);
    setQuery("");
    if (focus) trigger.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    panel.current?.scrollIntoView({ block: "nearest" });
    // Kotak cari (bila ada) atau pilihan aktif langsung mendapat fokus
    (panel.current?.querySelector<HTMLElement>("input, [aria-selected=true]"))?.focus({ preventScroll: true });
    const outside = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close(true);
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...(panel.current?.querySelectorAll<HTMLElement>("[role=option]") ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const step = e.key === "ArrowDown" ? 1 : -1;
    items[at < 0 ? 0 : (at + step + items.length) % items.length]?.focus();
  };

  return (
    <div ref={box} className="relative" onKeyDown={onKeyDown}
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) close(); }}>
      <span id={`${id}-label`} className="mb-1.5 block text-[12.5px] font-medium text-slate-600">{label}</span>
      <button ref={trigger} type="button" aria-haspopup="listbox" aria-expanded={open} aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => (open ? close() : setOpen(true))}
        className={`flex min-h-12 w-full items-center gap-2.5 rounded-xl border bg-white px-3 py-1.5 text-left transition-colors ${open ? "border-maroon-600 ring-2 ring-maroon-600/10" : "border-slate-200 hover:border-slate-300"}`}>
        {selected?.icon}
        <span id={`${id}-value`} className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-semibold text-ink">{selected?.label}</span>
          {selected?.note && <span className="block truncate text-[11.5px] text-slate-500">{selected.note}</span>}
        </span>
        <ChevronDown aria-hidden className={`size-4 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div ref={panel} className="absolute inset-x-0 z-50 mt-1.5 overflow-hidden rounded-2xl bg-white shadow-[0_18px_45px_-12px_rgba(15,23,42,0.3)] ring-1 ring-slate-200/80">
          {searchPlaceholder && (
            <div className="relative border-b border-slate-100 p-2">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-5 size-3.5 -translate-y-1/2 text-slate-400" />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label={searchPlaceholder} placeholder={searchPlaceholder}
                className="h-10 w-full rounded-xl bg-slate-100 pr-3 pl-9 text-[13px] focus:outline-none max-sm:text-base" />
            </div>
          )}
          <div role="listbox" aria-label={label} className="max-h-64 overflow-y-auto overscroll-contain p-1.5">
            {visible.map((o) => {
              const on = o.value === value;
              return (
                <button key={o.value} type="button" role="option" aria-selected={on}
                  onClick={() => { onChange(o.value); close(true); }}
                  className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left ${on ? "bg-maroon-50" : "hover:bg-slate-50 focus:bg-slate-50"}`}>
                  {o.icon}
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-[13px] font-semibold ${on ? "text-maroon-700" : "text-ink"}`}>{o.label}</span>
                    {o.note && <span className="block truncate text-[11.5px] text-slate-500">{o.note}</span>}
                  </span>
                  {on && <Check aria-hidden className="size-4 shrink-0 text-maroon-600" />}
                </button>
              );
            })}
            {!visible.length && <p className="px-3 py-5 text-center text-[12.5px] text-slate-500">Tidak ditemukan.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
