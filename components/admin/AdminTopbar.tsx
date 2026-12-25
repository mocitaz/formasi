"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, Menu, PenLine, Search } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { num } from "@/lib/format";
import type { NavGroup } from "./AdminSidebar";
import type { TabId } from "./tabs";

/** Satu baris: cari menu atau peserta, tulis soal, antrean, dan akun. */
export function AdminTopbar({ groups, name, avatarUrl, role, pending, openMenu, onSelect, onFindUser, onWrite }: {
  groups: NavGroup[];
  name: string;
  avatarUrl: string | null;
  role: string;
  pending: number;
  openMenu: () => void;
  onSelect: (id: TabId) => void;
  /** Kosong untuk Editor: daftar peserta khusus Admin. */
  onFindUser?: (query: string) => void;
  onWrite: () => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const term = query.trim().toLowerCase();
  const items = groups.flatMap((g) => g.items).filter((i) => i.label.toLowerCase().includes(term));

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        input.current?.focus();
      }
      if (e.key === "Escape") {
        setOpen(false);
        input.current?.blur();
      }
    };
    const outside = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
    };
  }, []);

  const pick = (run: () => void) => {
    run();
    setOpen(false);
    setQuery("");
    input.current?.blur();
  };

  return (
    <header className="sticky top-0 z-30 bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-[56px] max-w-[1344px] items-center gap-2 px-3 sm:h-[72px] sm:px-6 lg:gap-3">
        <button type="button" onClick={openMenu} aria-label="Buka menu" className="grid size-11 shrink-0 place-items-center lg:hidden">
          <Menu size={21} />
        </button>
        <div ref={box} className="relative min-w-0 max-w-md flex-1">
          <form role="search" className="flex h-11 items-center gap-2.5 rounded-2xl bg-white px-4 text-slate-500 shadow-[0_3px_14px_#401a200a] focus-within:ring-2 focus-within:ring-maroon-300"
            onSubmit={(e) => {
              e.preventDefault();
              if (items[0] && term) pick(() => onSelect(items[0].id));
              else if (term && onFindUser) pick(() => onFindUser(query.trim()));
            }}>
            <Search size={16} className="shrink-0" />
            <input ref={input} type="search" value={query} aria-label={onFindUser ? "Cari menu atau peserta" : "Cari menu"} placeholder={onFindUser ? "Cari menu atau peserta…" : "Cari menu…"}
              onFocus={() => setOpen(true)} onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
              className="min-w-0 flex-1 bg-transparent text-base text-slate-800 outline-none placeholder:text-slate-500 sm:text-[13px]" />
            <kbd className="hidden rounded-md border border-slate-200 px-1.5 text-[11px] leading-4 lg:block">⌘ K</kbd>
          </form>
          {open && (
            <ul className="absolute inset-x-0 top-full z-40 mt-2 max-h-[320px] overflow-y-auto rounded-2xl border border-black/[0.06] bg-white p-1.5 shadow-xl">
              {term && onFindUser && (
                <li>
                  <button type="button" onClick={() => pick(() => onFindUser(query.trim()))} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] hover:bg-surface">
                    <Search size={14} className="text-slate-400" /> Cari peserta “{query.trim()}”
                  </button>
                </li>
              )}
              {items.map(({ id, label, icon: Icon }) => (
                <li key={id}>
                  <button type="button" onClick={() => pick(() => onSelect(id))} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] text-slate-700 hover:bg-surface">
                    <Icon aria-hidden size={14} className="text-slate-400" /> {label}
                  </button>
                </li>
              ))}
              {!items.length && !onFindUser && <li className="px-3 py-2 text-[13px] text-slate-500">Tidak ada menu yang cocok.</li>}
            </ul>
          )}
        </div>
        <span className="hidden flex-1 sm:block" />
        <button type="button" onClick={onWrite} className="hidden h-11 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-medium text-maroon-700 shadow-[0_3px_14px_#401a200a] hover:bg-maroon-50 sm:inline-flex">
          <PenLine size={15} /> Tulis soal
        </button>
        <button type="button" onClick={() => onSelect("overview")} aria-label={pending ? `${pending} antrean menunggu` : "Tidak ada antrean"} title="Yang perlu ditangani"
          className="relative grid size-11 shrink-0 place-items-center rounded-full bg-white text-slate-700 shadow-[0_3px_14px_#401a200a] hover:bg-maroon-50">
          <Bell size={18} />
          {pending > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-[18px] rounded-full bg-maroon-600 px-1 text-[10px] leading-[18px] font-semibold text-white tabular-nums">{num(pending)}</span>}
        </button>
        <div className="flex min-h-11 shrink-0 items-center gap-2.5 sm:before:mr-1 sm:before:h-6 sm:before:w-px sm:before:bg-slate-200">
          <UserAvatar name={name} avatarUrl={avatarUrl} className="size-8!" />
          <span className="hidden max-w-40 md:block">
            <strong className="block truncate text-[13px] leading-4 font-semibold">{name}</strong>
            <span className="block text-[11px] leading-4 text-slate-500">{role}</span>
          </span>
        </div>
      </div>
    </header>
  );
}
