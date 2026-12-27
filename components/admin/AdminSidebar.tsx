"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, LogOut, type LucideIcon } from "lucide-react";
import { LogoSymbol } from "@/components/Logo";
import { num } from "@/lib/format";
import type { TabId } from "./tabs";

/** `more` untuk menu yang jarang dibuka: terlipat sampai diminta. */
export type NavGroup = { heading: string | null; more?: boolean; items: { id: TabId; label: string; icon: LucideIcon }[] };

const row = "flex min-h-10 w-full items-center overflow-hidden rounded-full border border-transparent text-left text-[12.5px] whitespace-nowrap transition-colors lg:min-h-7.5";
const idle = "text-slate-500 hover:bg-slate-100 hover:text-slate-900";
const Slot = ({ children }: { children: React.ReactNode }) => <span className="grid w-8.5 shrink-0 place-items-center">{children}</span>;

export function AdminSidebar({ groups, active, waiting, compact = false, onSelect, onLogout }: {
  groups: NavGroup[];
  active: TabId;
  waiting: Partial<Record<TabId, number>>;
  compact?: boolean;
  onSelect: (id: TabId) => void;
  onLogout: () => void;
}) {
  const [more, setMore] = useState(false);
  const fade = compact ? "opacity-0" : "opacity-100 motion-safe:transition-opacity motion-safe:delay-100";
  return (
    <div className="flex h-full flex-col bg-surface px-2.5">
      <button type="button" onClick={() => onSelect("overview")} aria-label="Ringkasan" className="flex h-13 shrink-0 items-center overflow-hidden">
        <Slot><LogoSymbol size={16} /></Slot>
        <span className={`text-[13px] font-bold tracking-tight whitespace-nowrap ${fade}`}>Portal <span className="text-maroon-600">CPNS</span></span>
      </button>
      <nav aria-label="Menu admin" className="min-h-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto pt-3 pb-5 [scrollbar-width:none]">
        {groups.map((group) => {
          const open = !group.more || more || group.items.some((i) => i.id === active);
          return (
            <section key={group.heading ?? "utama"} className="space-y-0.5">
              {group.more ? (
                <button type="button" aria-expanded={open} aria-label={group.heading ?? undefined} title={compact ? group.heading ?? undefined : undefined} onClick={(e) => {
                  const section = e.currentTarget.parentElement;
                  setMore(!more);
                  // Isinya ada di bawah tepi layar pada layar pendek
                  requestAnimationFrame(() => section?.scrollIntoView({ block: "nearest" }));
                }} className={`${row} ${idle}`}>
                  <Slot><ChevronDown aria-hidden size={14} className={`text-slate-400 motion-safe:transition-transform ${open ? "" : "-rotate-90"}`} /></Slot>
                  <span className={fade}>{group.heading}</span>
                </button>
              ) : group.heading && <h2 className={`h-6 overflow-hidden px-3 text-[11px] whitespace-nowrap text-slate-500 ${fade}`}>{group.heading}</h2>}
              {open && group.items.map(({ id, label, icon: Icon }) => {
                const on = id === active;
                const count = waiting[id];
                return (
                  <button key={id} type="button" onClick={() => onSelect(id)} aria-label={count ? `${label}, ${count} menunggu` : label} title={compact ? label : undefined} aria-current={on ? "page" : undefined}
                    className={`${row} ${on ? "border-slate-200! bg-white font-medium text-slate-900 shadow-[0_4px_12px_-6px_rgba(15,23,42,0.16)]" : idle}`}>
                    <Slot><Icon aria-hidden size={14} strokeWidth={1.8} className={on ? "text-maroon-600" : "text-slate-400"} /></Slot>
                    <span className={`flex min-w-0 flex-1 items-center gap-2 pr-3 ${fade}`}>
                      <span className="truncate">{label}</span>
                      {Boolean(count) && <span className="ml-auto text-[11.5px] font-medium text-maroon-600 tabular-nums">{num(count)}</span>}
                    </span>
                  </button>
                );
              })}
            </section>
          );
        })}
      </nav>
      <div className="shrink-0 space-y-0.5 border-t border-slate-200/70 py-2.5">
        <Link href="/" target="_blank" aria-label="Lihat situs" title={compact ? "Lihat situs" : undefined} className={`${row} ${idle}`}>
          <Slot><ArrowUpRight aria-hidden size={14} className="text-slate-400" /></Slot>
          <span className={fade}>Lihat situs</span>
        </Link>
        <button type="button" aria-label="Keluar" title={compact ? "Keluar" : undefined} onClick={onLogout} className={`${row} ${idle}`}>
          <Slot><LogOut aria-hidden size={14} className="text-slate-400" /></Slot>
          <span className={fade}>Keluar</span>
        </button>
      </div>
    </div>
  );
}
