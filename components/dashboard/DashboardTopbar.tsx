import { flushSync } from "react-dom";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { NoticeFeed } from "@/lib/tryout/notifications";
import { NotificationBell } from "./NotificationBell";
import { Menu, Search, X } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { Logo, LogoSymbol } from "@/components/Logo";

export function DashboardTopbar({ name, avatarUrl, tier, openMenu, search, notices }: {
  name: string;
  avatarUrl: string | null;
  tier: string;
  openMenu: () => void;
  search: (query: string) => void;
  notices: NoticeFeed;
}) {
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const bell = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  function focusSearch() {
    flushSync(() => setSearching(true));
    input.current?.focus();
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        setOpen(false);
        focusSearch();
      }
      if (e.key === "Escape") {
        if (open) bell.current?.focus();
        setOpen(false);
        setSearching(false);
        input.current?.blur();
      }
    }
    function outside(e: Event) {
      if (!panel.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-30 bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-[56px] max-w-[1208px] items-center px-2 sm:h-[60px] sm:gap-2 sm:px-6 lg:gap-3 lg:px-6">
        <button type="button" onClick={openMenu} aria-label="Buka navigasi" className="grid size-11 place-items-center lg:hidden">
          <Menu size={21} />
        </button>
        <Link href="/" aria-label="Portal CPNS" className={searching ? "hidden" : "sm:hidden"}>
          <LogoSymbol className="min-[390px]:hidden" />
          <Logo size="sm" className="whitespace-nowrap max-[390px]:hidden" />
        </Link>
        <form role="search" className={`${searching ? "flex" : "hidden"} h-11 min-w-0 max-w-sm flex-1 lg:h-9 items-center gap-2.5 rounded-full bg-white px-4 shadow-[0_3px_14px_#401a200a] text-slate-500 focus-within:ring-2 focus-within:ring-maroon-300 sm:flex`}
          onSubmit={e => {
            e.preventDefault();
            const q = input.current?.value.trim();
            if (q) { search(q); setSearching(false); e.currentTarget.reset(); input.current?.blur(); }
          }}>
          <Search size={16} />
          <input type="search" ref={input} aria-label="Cari tryout" placeholder="Cari tryout SKD atau SKB" className="min-w-0 flex-1 bg-transparent text-base text-slate-800 outline-none placeholder:text-slate-500 sm:text-[13px]" />
          <kbd className="hidden rounded-md border border-slate-200 bg-white px-1.5 text-[11px] leading-4 lg:block">⌘ K</kbd>
        </form>
        <button type="button" aria-label={searching ? "Tutup pencarian" : "Cari tryout"} className="ml-auto grid size-11 place-items-center sm:hidden"
          onClick={() => searching ? setSearching(false) : focusSearch()}>
          {searching ? <X size={20} /> : <Search size={20} />}
        </button>
        <button type="button" aria-label="Tanya Zoey" id="dashboard-zoey" onClick={() => window.dispatchEvent(new Event("dashboard:zoey"))}
          className={`${searching ? "hidden" : "flex"} size-11 items-center justify-center gap-1.5 rounded-full text-[13px] font-medium text-maroon-700 hover:bg-maroon-50 sm:ml-auto sm:flex md:w-auto md:px-3 lg:h-9 lg:bg-white lg:shadow-[0_3px_14px_#401a200a]`}>
          <span className="relative size-6 shrink-0 overflow-hidden rounded-full bg-maroon-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/dashboard/zoey-avatar.webp" alt="" className="absolute -top-[8%] -left-[35%] w-[174%] max-w-none" />
          </span>
          <span className="hidden md:block">Tanya Zoey</span>
        </button>
        <div ref={panel} className={` sm:relative sm:block ${searching ? "hidden" : "max-sm:ml-0"}`}>
          <NotificationBell key={notices.owner} initial={notices} bell={bell} open={open} setOpen={setOpen} />
        </div>
        <Link href="/dashboard?tab=profil" aria-label="Buka profil" className={`${searching ? "hidden" : "flex"} min-h-11 items-center justify-center gap-2.5 max-sm:min-w-11 sm:flex sm:before:mr-1.5 sm:before:h-6 sm:before:w-px sm:before:bg-slate-200`}>
          <UserAvatar name={name} avatarUrl={avatarUrl} className="size-8!" />
          <span className="hidden max-w-40 sm:block"><strong className="block truncate text-[13px] leading-4 font-semibold">{name}</strong><span className="block truncate text-[11px] leading-4 text-slate-500">{tier}</span></span>
        </Link>
      </div>
    </header>
  );
}
