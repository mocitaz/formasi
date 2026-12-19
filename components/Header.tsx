"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { UserNav } from "./UserNav";
import { useSlidingIndicator } from "./SlidingPill";

const BASE_NAV = [
  { href: "/tryout", label: "Tryout", match: ["/tryout", "/skb"] },
  // { href: "/latihan", label: "Latihan", match: ["/latihan"] }, // Disembunyikan sementara
  { href: "/cari", label: "Formasi", match: ["/cari", "/instansi", "/jurusan", "/jabatan", "/formasi", "/lokasi"] },
  { href: "/informasi", label: "Informasi", match: ["/informasi", "/timeline"] },
  { href: "/statistik", label: "Statistik", match: ["/statistik", "/pelamar"] },
  { href: "/paket", label: "Paket", match: ["/paket"] },
];

const DASHBOARD_NAV_ITEM = { href: "/dashboard", label: "Dashboard", match: ["/dashboard"] };

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);

  const navItems = isLoggedIn ? [DASHBOARD_NAV_ITEM, ...BASE_NAV] : BASE_NAV;

  const isNavActive = (prefixes: string[]) =>
    prefixes.some((p) => pathname === p || pathname.startsWith(p + "/"));

  const activeNavHref = navItems.find((n) => isNavActive(n.match))?.href ?? null;
  const indicator = useSlidingIndicator(hoveredHref ?? activeNavHref);

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md">
      <div className="container-page flex h-[72px] items-center justify-between gap-4">
        <Link href="/" aria-label="Portal CPNS, beranda" className="shrink-0 rounded-md" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        {/* Navigasi tengah (desktop) dengan sliding pill bergaris tipis */}
        <nav
          aria-label="Utama"
          ref={indicator.containerRef}
          onMouseLeave={() => setHoveredHref(null)}
          className="relative hidden items-center gap-1 md:flex"
        >
          {indicator.style.ready && (
            <span
              aria-hidden
              className={`sliding-pill pointer-events-none absolute left-0 top-0 rounded-full ${
                hoveredHref && hoveredHref !== activeNavHref
                  ? "bg-slate-100/80"
                  : "border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
              }`}
              style={{
                width: indicator.style.width,
                height: indicator.style.height,
                transform: `translate3d(${indicator.style.x}px, ${indicator.style.top}px, 0)`,
              }}
            />
          )}
          {navItems.map((n) => {
            const active = isNavActive(n.match);
            return (
              <Link
                key={n.href}
                href={n.href}
                ref={indicator.registerItem(n.href)}
                onMouseEnter={() => setHoveredHref(n.href)}
                className={`relative z-10 rounded-full px-4 py-1.5 text-[13.5px] transition-colors duration-150 ${
                  active ? "font-medium text-ink" : "font-normal text-slate-600 hover:text-ink"
                }`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        {/* Aksi kanan */}
        <div className="flex items-center gap-2">
          <UserNav onAuthChange={setIsLoggedIn} />
          <button
            type="button"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex size-9 items-center justify-center rounded-full border border-slate-200 text-ink transition-colors hover:bg-slate-50 md:hidden"
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {/* Menu mobile */}
      {open && (
        <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-white px-4 pb-6 pt-3 shadow-lg animate-fade md:hidden">
          <nav aria-label="Menu mobile" className="flex flex-col gap-1">
            {navItems.map((n) => {
              const active = isNavActive(n.match);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-11 items-center rounded-xl px-3.5 py-2.5 text-[14.5px] font-medium transition-colors ${
                    active ? "bg-surface font-semibold text-ink" : "text-muted hover:bg-surface hover:text-ink"
                  }`}
                >
                  {n.label}
                </Link>
              );
            })}
            <Link
              href="/panduan"
              onClick={() => setOpen(false)}
              className={`flex min-h-11 items-center rounded-xl px-3.5 py-2.5 text-[14.5px] font-medium transition-colors ${
                pathname.startsWith("/panduan") ? "bg-surface font-semibold text-ink" : "text-muted hover:bg-surface hover:text-ink"
              }`}
            >
              Panduan CPNS
            </Link>
            <Link
              href="/dashboard"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex h-11 items-center justify-center rounded-full bg-ink px-4 text-sm font-medium text-white"
            >
              Masuk / Dashboard Saya
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
