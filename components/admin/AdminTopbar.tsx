"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, Menu, PanelLeft, Search } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import type { NavGroup } from "./AdminSidebar";
import type { TabId } from "./tabs";

const icon = "grid size-8 shrink-0 max-lg:size-10 place-items-center rounded-full text-slate-500 hover:bg-slate-50 hover:text-slate-900";

/** Satu baris: cari menu atau peserta, antrean, dan akun. */
export function AdminTopbar({ groups, name, avatarUrl, role, pending, openMenu, collapsed, onToggleSidebar, onSelect, onFindUser }: {
  groups: NavGroup[];
  name: string;
  avatarUrl: string | null;
  role: string;
  pending: number;
  openMenu: () => void;
  collapsed: boolean;
  onToggleSidebar: () => void;
  onSelect: (id: TabId) => void;
  /** Kosong untuk Editor: daftar peserta khusus Admin. */
  onFindUser?: (query: string) => void;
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
    <header className="sticky top-0 z-30 border-b border-slate-100 bg-white">
      <div className="flex h-13 items-center gap-2 px-3 sm:px-5">
        <button type="button" onClick={openMenu} aria-label="Buka menu" className={`${icon} lg:hidden`}>
          <Menu size={19} />
        </button>
        <button type="button" onClick={onToggleSidebar} aria-label={collapsed ? "Perluas sidebar" : "Ringkas sidebar"} aria-expanded={!collapsed} className={`${icon} hidden lg:grid`}>
          <PanelLeft size={15} />
        </button>
        <div ref={box} className="relative min-w-0 max-w-72 flex-1">
          <form role="search" className="flex h-8 items-center gap-2 rounded-full border border-slate-200 px-3 max-lg:h-9 text-slate-400 focus-within:border-slate-400"
            onSubmit={(e) => {
              e.preventDefault();
              if (items[0] && term) pick(() => onSelect(items[0].id));
              else if (term && onFindUser) pick(() => onFindUser(query.trim()));
            }}>
            <Search size={13} className="shrink-0" />
            <input ref={input} type="search" value={query} aria-label={onFindUser ? "Cari menu atau peserta" : "Cari menu"} placeholder={onFindUser ? "Cari menu atau peserta…" : "Cari menu…"}
              onFocus={() => setOpen(true)} onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
              className="min-w-0 flex-1 bg-transparent text-base text-slate-800 outline-none placeholder:text-slate-400 sm:text-[12.5px]" />
            <kbd className="hidden text-[11px] lg:block">⌘ K</kbd>
          </form>
          {open && (
            <ul className="absolute inset-x-0 top-full z-40 mt-2 max-h-[320px] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
              {term && onFindUser && (
                <li>
                  <button type="button" onClick={() => pick(() => onFindUser(query.trim()))} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[12.5px] hover:bg-surface">
                    <Search size={14} className="text-slate-400" /> Cari peserta “{query.trim()}”
                  </button>
                </li>
              )}
              {items.map(({ id, label, icon: Icon }) => (
                <li key={id}>
                  <button type="button" onClick={() => pick(() => onSelect(id))} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[12.5px] text-slate-700 hover:bg-surface">
                    <Icon aria-hidden size={14} className="text-slate-400" /> {label}
                  </button>
                </li>
              ))}
              {!items.length && !onFindUser && <li className="px-3 py-2 text-[12.5px] text-slate-500">Tidak ada menu yang cocok.</li>}
            </ul>
          )}
        </div>
        <span className="hidden flex-1 sm:block" />
        <button type="button" onClick={() => onSelect("overview")} aria-label={pending ? `${pending} antrean menunggu` : "Tidak ada antrean"} title="Yang perlu ditangani" className={`${icon} relative`}>
          <Bell size={15} />
          {pending > 0 && <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-maroon-600 ring-2 ring-white" />}
        </button>
        <span title={`${name} · ${role}`} className="flex shrink-0 items-center gap-2 pl-1">
          <UserAvatar name={name} avatarUrl={avatarUrl} className="size-7!" />
          <span className="hidden max-w-40 truncate text-[12.5px] text-slate-700 md:block">{name}</span>
        </span>
      </div>
    </header>
  );
}
