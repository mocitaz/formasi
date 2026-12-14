"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LayoutDashboard, SlidersHorizontal, User, UserCog } from "lucide-react";
import { invalidateShortlistAuth } from "@/lib/shortlist";
import { UserAvatar } from "./UserAvatar";

type MiniUser = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  role: string;
  activeTier?: string;
};

export function UserNav() {
  const pathname = usePathname();
  const [user, setUser] = useState<MiniUser | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive) {
          setUser(d?.user ?? null);
          invalidateShortlistAuth(d?.user?.email ?? null);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  if (!loaded) {
    return <span className="hidden h-9 w-24 rounded-full bg-slate-100 sm:inline-block" aria-hidden />;
  }

  if (user) {
    const isStaff = user.role === "ADMIN" || user.role === "EDITOR";
    return (
      <div ref={menuRef} className="relative hidden sm:inline-flex">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          title={user.name}
          className={`group inline-flex h-9 items-center gap-2 rounded-full px-1.5 pr-2 text-[13px] font-medium tracking-[-0.01em] text-[#0F172A] transition-colors ${
            menuOpen ? "bg-slate-100/90" : "hover:bg-slate-100/75"
          }`}
        >
          <UserAvatar
            name={user.name}
            avatarUrl={user.avatarUrl}
            size="sm"
            tone="dark"
            className="ring-1 ring-black/[0.08]"
          />
          <span className="max-w-[132px] truncate">{user.name}</span>
          <ChevronDown
            aria-hidden
            className={`size-3.5 shrink-0 text-slate-400 transition-transform duration-150 group-hover:text-slate-600 ${
              menuOpen ? "rotate-180 text-slate-600" : ""
            }`}
          />
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 top-11 z-50 w-60 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_16px_40px_-16px_rgba(15,23,42,0.22)]"
          >
            <div className="flex items-center gap-2.5 border-b border-slate-100 px-2.5 py-2.5">
              <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="sm" tone="dark" className="size-8" />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-[13px] font-semibold text-ink">{user.name}</p>
                <p className="truncate text-[11px] text-slate-400">{user.email}</p>
              </div>
            </div>

            <div className="mt-1 space-y-0.5">
              <Link
                href="/dashboard"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[12.5px] font-medium text-ink transition-colors hover:bg-slate-50"
              >
                <LayoutDashboard aria-hidden className="size-4 text-slate-400" />
                <span>Dashboard Saya</span>
              </Link>
              {isStaff && (
                <Link
                  href="/admin"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[12.5px] font-medium text-ink transition-colors hover:bg-slate-50"
                >
                  <SlidersHorizontal aria-hidden className="size-4 text-slate-400" />
                  <span>Console Operasional</span>
                </Link>
              )}
              <Link
                href="/dashboard?tab=profil"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[12.5px] font-medium text-ink transition-colors hover:bg-slate-50"
              >
                <UserCog aria-hidden className="size-4 text-slate-400" />
                <span>Profil &amp; Target</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <Link
      href="/masuk"
      className="hidden h-9 items-center gap-1.5 rounded-full bg-[#0F172A] px-4 text-[12.5px] font-semibold text-white shadow-[0_2px_8px_-4px_rgba(15,23,42,0.45)] transition-all duration-150 hover:bg-[#1E293B] sm:inline-flex"
    >
      <User aria-hidden className="size-3.5" />
      <span>Masuk</span>
    </Link>
  );
}
