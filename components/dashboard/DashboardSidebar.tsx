import { useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bookmark, ChartNoAxesColumn, CreditCard, FileText,
  History, LayoutDashboard, LogOut, Newspaper, Scale, Search, ShieldCheck, Target, UserRound,
  type LucideIcon } from "lucide-react";
import { LogoSymbol } from "@/components/Logo";
import type { TabId } from "./types";

type Item = { confirmPublic?: boolean; label: string; icon: LucideIcon; tab?: TabId; href?: string; count?: number };

export function DashboardSidebar({ compact = false, activeTab, savedCount, compareCount,
  staff, close, logout }: {
  compact?: boolean;
  activeTab: TabId;
  savedCount: number;
  compareCount: number;
  staff: boolean;
  close?: () => void;
  logout: () => void;
}) {
  const confirmation = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [destination, setDestination] = useState<{ label: string; href: string } | null>(null);
  const [tip, setTip] = useState<{ label: string; top: number } | null>(null);
  const fade = compact ? "opacity-0" : "opacity-100 motion-safe:delay-100";
  function hint(label: string) {
    function show(el: HTMLElement) {
      const rect = el.getBoundingClientRect();
      const top = Math.max(24, Math.min(window.innerHeight - 24, rect.top + rect.height / 2));
      setTip({ label, top });
    }
    if (!compact) return {};
    return {
      onMouseEnter: (e: React.MouseEvent<HTMLElement>) => show(e.currentTarget),
      onMouseLeave: () => setTip(null),
      onFocus: (e: React.FocusEvent<HTMLElement>) => show(e.currentTarget),
      onBlur: () => setTip(null),
    };
  }

  const groups: [string, Item[]][] = [
    ["Belajar", [
      { label: "Beranda", icon: LayoutDashboard, tab: "ringkasan" },
      { label: "Tryout CAT", icon: FileText, tab: "tryout" },
      { label: "Riwayat & Rapor", icon: History, tab: "riwayat" },
    ]],
    ["Formasi", [
      { label: "Target Saya", icon: Target, tab: "target" },
      { label: "Tersimpan", icon: Bookmark, tab: "tersimpan", count: savedCount },
      { label: "Bandingkan", icon: Scale, tab: "bandingkan", count: compareCount },
      { label: "Cari Formasi", icon: Search, href: "/cari", confirmPublic: true },
    ]],
    ["Eksplorasi", [
      { label: "Statistik", icon: ChartNoAxesColumn, href: "/statistik", confirmPublic: true },
      { label: "Informasi CPNS", icon: Newspaper, href: "/informasi", confirmPublic: true },
    ]],
  ];
  function item({ label, icon: Icon, tab, href, count, confirmPublic }: Item) {
    const active = tab === activeTab;
    return (
      <Link key={label} href={href ?? (tab === "ringkasan" ? "/dashboard" : "/dashboard?tab=" + tab)}
        aria-label={label} {...hint(label)} aria-current={active ? "page" : undefined}
        aria-haspopup={confirmPublic ? "dialog" : undefined}
        onClick={event => {
          if (!confirmPublic || !href) return close?.();
          event.preventDefault();
          setTip(null);
          setDestination({ label, href });
          confirmation.current?.showModal();
        }}
        className={`group relative flex min-h-10 items-center overflow-hidden rounded-xl text-[13px] transition-colors lg:min-h-9
          ${active ? "bg-maroon-50 font-semibold text-maroon-700 before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-r-full before:bg-maroon-600" : "font-medium text-slate-600 hover:bg-surface hover:text-ink"}`}>
        <span className="grid w-[52px] shrink-0 place-items-center">
          <Icon aria-hidden className={`size-[18px] ${active ? "text-maroon-600" : "text-slate-400 group-hover:text-slate-700"}`} strokeWidth={active ? 2.2 : 1.8} />
        </span>
        <span className={`flex min-w-0 flex-1 items-center gap-1 whitespace-nowrap pr-3 motion-safe:transition-opacity ${fade}`}>
          {label}
          {!!count && <span className="ml-auto rounded-md bg-maroon-600 px-1.5 text-[11px] leading-[18px] font-semibold text-white tabular-nums">{count}</span>}
          {href && !href.startsWith("/dashboard") && <ArrowUpRight className="ml-auto size-3.5 shrink-0 text-slate-300 group-hover:text-slate-500" />}
        </span>
      </Link>
    );
  }

  return (
    <div className="flex h-full flex-col bg-white px-3" onKeyDown={e => { if (e.key === "Escape") setTip(null); }}>
      <Link href="/" aria-label="Portal CPNS, beranda publik" {...hint("Beranda publik")}
        className="flex h-16 shrink-0 items-center overflow-hidden lg:h-[72px]">
        <span className="grid w-[52px] shrink-0 place-items-center">
          <LogoSymbol size={21} />
        </span>
        <span className={`whitespace-nowrap text-base font-bold tracking-tight motion-safe:transition-opacity ${fade}`}>Portal <span className="text-maroon-600">CPNS</span></span>
      </Link>
      <nav aria-label="Ruang peserta" onScroll={() => setTip(null)}
        className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto pb-3 [scrollbar-width:none]">
        {groups.map(([label, items]) => (
          <section key={label} className="mb-2 shrink-0 space-y-0.5">
            <div className="relative flex h-7 items-center overflow-hidden">
              <span aria-hidden className={`absolute left-3.5 h-px w-6 bg-slate-200 motion-safe:transition-opacity ${compact ? "opacity-100" : "opacity-0"}`} />
              <h2 className={`px-3.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 motion-safe:transition-opacity ${fade}`}>{label}</h2>
            </div>
            {items.map(item)}
          </section>
        ))}
        <div className="mt-auto shrink-0 space-y-0.5 border-t border-slate-100 pt-3">
          <Link href="/dashboard?tab=transaksi" onClick={close} aria-current={activeTab === "transaksi" ? "page" : undefined}
            aria-label="Paket & Tagihan" {...hint("Paket & Tagihan")}
            className={`group relative mb-2 flex items-center overflow-hidden rounded-2xl bg-maroon-800 text-white aria-[current=page]:ring-2 aria-[current=page]:ring-maroon-300 motion-safe:transition-[height] motion-safe:duration-300 ${compact ? "h-10" : "h-[76px]"}`}>
            <span aria-hidden className="absolute inset-y-0 right-0 w-[46%] bg-maroon-600 [clip-path:polygon(38%_0,100%_0,100%_100%,0_100%)]" />
            <CreditCard size={18} className={`absolute left-[17px] motion-safe:transition-opacity ${compact ? "opacity-100" : "opacity-0"}`} />
            <span className={`relative flex w-full items-center justify-between gap-2 px-3.5 whitespace-nowrap motion-safe:transition-opacity ${fade}`}>
              <span>
                <span className="block text-[13px] font-semibold">Paket belajar</span>
                <span className="mt-0.5 block text-[11px] text-maroon-100">Akses &amp; tagihan</span>
              </span>
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-maroon-700 motion-safe:transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight aria-hidden size={15} />
              </span>
            </span>
          </Link>
          {item({ label: "Profil & Akun", icon: UserRound, tab: "profil" })}
          {staff && item({ label: "Admin", icon: ShieldCheck, href: "/admin" })}
          <button type="button" aria-label="Keluar" {...hint("Keluar")} onClick={() => { close?.(); logout(); }}
            className="flex min-h-10 w-full items-center overflow-hidden rounded-xl text-[13px] font-medium text-slate-600 hover:bg-maroon-50 hover:text-maroon-800 lg:min-h-9">
            <span className="grid w-[52px] shrink-0 place-items-center"><LogOut size={18} className="text-slate-400" /></span>
            <span className={`motion-safe:transition-opacity ${fade}`}>Keluar</span>
          </button>
        </div>
      </nav>
      <dialog ref={confirmation} aria-labelledby={titleId} onClose={e => { if (!e.currentTarget.open) setDestination(null); }}
        className="fixed inset-0 m-auto w-[min(390px,calc(100vw-32px))] rounded-2xl bg-white p-5 text-slate-900 shadow-xl backdrop:bg-black/40 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-maroon-50 text-maroon-600"><ArrowUpRight size={21} /></span>
          <h2 id={titleId} className="text-lg font-semibold tracking-tight">Buka halaman umum?</h2>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">
          <strong className="font-semibold text-slate-900">{destination?.label}</strong> akan terbuka di luar dashboard. Kamu tetap masuk ke akunmu.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3 text-sm font-semibold">
          <button type="button" onClick={() => confirmation.current?.close()}
            className="min-h-11 rounded-xl border border-slate-200 hover:bg-slate-50">Batal</button>
          {destination && <Link href={destination.href} onClick={() => { confirmation.current?.close(); close?.(); }}
            className="grid min-h-11 place-items-center rounded-xl bg-maroon-600 text-white hover:bg-maroon-700">
            Ya, lanjutkan
          </Link>}
        </div>
      </dialog>
      {compact && tip && (
        <span role="tooltip" style={{ top: tip.top }}
          className="pointer-events-none fixed left-[86px] z-50 -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white shadow-md">
          {tip.label}
        </span>
      )}
    </div>
  );
}
