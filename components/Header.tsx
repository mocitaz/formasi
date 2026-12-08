"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { ShortlistNav } from "./ShortlistNav";

const NAV = [
  { href: "/cari", label: "Cari" },
  { href: "/jurusan", label: "Jurusan" },
  { href: "/instansi", label: "Instansi" },
  { href: "/pelamar", label: "Pelamar" },
  { href: "/statistik", label: "Statistik" },
  { href: "/terbaru", label: "Terbaru" },
];

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-white/85 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="Formasi, beranda" className="shrink-0 rounded-md" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        {/* Navigasi tengah (desktop) */}
        <nav aria-label="Utama" className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => {
            const active = pathname === n.href || (n.href !== "/" && pathname.startsWith(n.href + "/"));
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`rounded-full px-3.5 py-1.5 text-sm transition-colors duration-150 ${
                  active ? "bg-surface font-medium text-ink" : "text-muted hover:bg-surface/70 hover:text-ink"
                }`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        {/* Aksi kanan */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <ul className="flex items-center gap-0.5 text-sm text-muted">
            <ShortlistNav />
          </ul>
          <Link
            href="/rekomendasi"
            className="hidden h-9 items-center rounded-full bg-ink px-4 text-xs font-medium text-white shadow-xs transition-all duration-150 hover:bg-ink/85 sm:inline-flex"
          >
            Rekomendasi
          </Link>
          <button
            type="button"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex size-9 items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-surface md:hidden"
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {/* Menu mobile halus */}
      {open && (
        <div className="border-t border-line bg-white px-4 pb-5 pt-3 shadow-lg animate-fade md:hidden">
          <nav aria-label="Menu mobile" className="flex flex-col gap-1">
            {NAV.map((n) => {
              const active = pathname === n.href;
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active ? "bg-surface text-ink" : "text-muted hover:bg-surface hover:text-ink"
                  }`}
                >
                  {n.label}
                </Link>
              );
            })}
            <Link
              href="/rekomendasi"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex h-11 items-center justify-center rounded-full bg-ink px-4 text-sm font-medium text-white"
            >
              Rekomendasi Formasi
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
