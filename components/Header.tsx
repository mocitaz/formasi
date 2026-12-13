"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { UserNav } from "./UserNav";

const NAV = [
  { href: "/tryout", label: "Tryout", match: ["/tryout", "/skb"] },
  { href: "/latihan", label: "Latihan", match: ["/latihan"] },
  { href: "/cari", label: "Formasi", match: ["/cari", "/instansi", "/jurusan", "/jabatan", "/formasi", "/lokasi"] },
  { href: "/informasi", label: "Informasi", match: ["/informasi", "/timeline"] },
  { href: "/statistik", label: "Statistik", match: ["/statistik", "/pelamar"] },
  { href: "/paket", label: "Paket", match: ["/paket"] },
];

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isNavActive = (prefixes: string[]) =>
    prefixes.some((p) => pathname === p || pathname.startsWith(p + "/"));

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/75 bg-white/90 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="Portal CPNS, beranda" className="shrink-0 rounded-md" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        {/* Navigasi tengah (desktop) */}
        <nav aria-label="Utama" className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => {
            const active = isNavActive(n.match);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`rounded-full px-3.5 py-1.5 text-[13.5px] transition-colors duration-150 ${
                  active
                    ? "bg-slate-100/90 font-semibold text-ink"
                    : "font-medium text-slate-500 hover:bg-slate-100/60 hover:text-ink"
                }`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        {/* Aksi kanan */}
        <div className="flex items-center gap-2">
          <UserNav />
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
            {NAV.map((n) => {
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
