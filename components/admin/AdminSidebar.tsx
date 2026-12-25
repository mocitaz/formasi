"use client";

import Link from "next/link";
import { ArrowUpRight, LogOut, type LucideIcon } from "lucide-react";
import { LogoSymbol } from "@/components/Logo";
import { num } from "@/lib/format";
import type { TabId } from "./tabs";

export type NavGroup = { heading: string | null; items: { id: TabId; label: string; icon: LucideIcon }[] };

/** Senada dengan sidebar dashboard peserta. */
export function AdminSidebar({ groups, active, waiting, compact = false, local, onSelect, onLogout }: {
  groups: NavGroup[];
  active: TabId;
  waiting: Partial<Record<TabId, number>>;
  compact?: boolean;
  local: boolean;
  onSelect: (id: TabId) => void;
  onLogout: () => void;
}) {
  const fade = compact ? "opacity-0" : "opacity-100 motion-safe:delay-100";
  return (
    <div className="flex h-full flex-col bg-white px-3">
      <button type="button" onClick={() => onSelect("overview")} aria-label="Ringkasan" className="flex h-16 shrink-0 items-center overflow-hidden lg:h-[72px]">
        <span className="grid w-[52px] shrink-0 place-items-center"><LogoSymbol size={21} /></span>
        <span className={`whitespace-nowrap text-base font-bold tracking-tight motion-safe:transition-opacity ${fade}`}>Portal <span className="text-maroon-600">CPNS</span></span>
      </button>
      <nav aria-label="Menu admin" className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto pb-3 [scrollbar-width:none]">
        {groups.map((group) => (
          <section key={group.heading ?? "utama"} className="mb-2 shrink-0 space-y-0.5">
            {group.heading && (
              <div className="relative flex h-7 items-center overflow-hidden">
                <span aria-hidden className={`absolute left-3.5 h-px w-6 bg-slate-200 ${compact ? "opacity-100" : "opacity-0"}`} />
                <h2 className={`px-3.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 ${fade}`}>{group.heading}</h2>
              </div>
            )}
            {group.items.map(({ id, label, icon: Icon }) => {
              const on = id === active;
              const count = waiting[id];
              return (
                <button key={id} type="button" onClick={() => onSelect(id)} aria-label={label} title={compact ? label : undefined} aria-current={on ? "page" : undefined}
                  className={`group relative flex min-h-10 w-full items-center overflow-hidden rounded-xl text-left text-[13px] transition-colors lg:min-h-9
                    ${on ? "bg-maroon-50 font-semibold text-maroon-700 before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-r-full before:bg-maroon-600" : "font-medium text-slate-600 hover:bg-surface hover:text-ink"}`}>
                  <span className="grid w-[52px] shrink-0 place-items-center">
                    <Icon aria-hidden className={`size-[18px] ${on ? "text-maroon-600" : "text-slate-400 group-hover:text-slate-700"}`} strokeWidth={on ? 2.2 : 1.8} />
                  </span>
                  <span className={`flex min-w-0 flex-1 items-center gap-1 whitespace-nowrap pr-3 ${fade}`}>
                    <span className="truncate">{label}</span>
                    {Boolean(count) && <span className="ml-auto rounded-md bg-maroon-600 px-1.5 text-[11px] leading-[18px] font-semibold text-white tabular-nums">{num(count)}</span>}
                  </span>
                </button>
              );
            })}
          </section>
        ))}
      </nav>
      <div className="shrink-0 space-y-0.5 border-t border-slate-100 py-3">
        <Link href="/" target="_blank" aria-label="Lihat situs publik"
          className={`group relative mb-2 flex items-center overflow-hidden rounded-2xl bg-maroon-800 text-white ${compact ? "h-10" : "h-[68px]"}`}>
          <span aria-hidden className="absolute inset-y-0 right-0 w-[46%] bg-maroon-600 [clip-path:polygon(38%_0,100%_0,100%_100%,0_100%)]" />
          <ArrowUpRight aria-hidden size={18} className={`absolute left-[17px] ${compact ? "opacity-100" : "opacity-0"}`} />
          <span className={`relative flex w-full items-center justify-between gap-2 px-3.5 whitespace-nowrap ${fade}`}>
            <span>
              <span className="block text-[13px] font-semibold">Lihat situs</span>
              <span className="mt-0.5 block text-[11px] text-maroon-100">{local ? "Mode lokal" : "Seperti peserta"}</span>
            </span>
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-maroon-700 motion-safe:transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
              <ArrowUpRight aria-hidden size={15} />
            </span>
          </span>
        </Link>
        <button type="button" aria-label="Keluar" onClick={onLogout}
          className="flex min-h-10 w-full items-center overflow-hidden rounded-xl text-[13px] font-medium text-slate-600 hover:bg-maroon-50 hover:text-maroon-800 lg:min-h-9">
          <span className="grid w-[52px] shrink-0 place-items-center"><LogOut size={18} className="text-slate-400" /></span>
          <span className={fade}>Keluar</span>
        </button>
      </div>
    </div>
  );
}
