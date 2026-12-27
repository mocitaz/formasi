"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";

const AWAL = 12;
const TABS = [
  { id: "semua", href: "/tryout", label: "Semua" },
  { id: "gratis", href: "/tryout?jenis=gratis", label: "Gratis" },
  { id: "skd", href: "/tryout?jenis=skd", label: "SKD" },
  { id: "skb", href: "/tryout?jenis=skb", label: "SKB" },
] as const;
type TabKey = (typeof TABS)[number]["id"];

export type KartuTryout = { id: string; jenis: "skd" | "skb"; gratis: boolean; kartu: ReactNode };

const cocok = (tab: TabKey, k: KartuTryout) => tab === "semua" || (tab === "gratis" ? k.gratis : k.jenis === tab);

/** Katalog paket dengan tab. Kartu yang belum tampil tetap ada di HTML supaya tautannya terbaca mesin pencari. */
export function TryoutKatalog({ items, atas }: { items: KartuTryout[]; atas?: ReactNode }) {
  const jenis = useSearchParams().get("jenis");
  const active = TABS.find((t) => t.id === jenis)?.id ?? "semua";
  // Tab yang sudah dibuka penuh; berganti tab kembali ke tampilan ringkas
  const [penuh, setPenuh] = useState<TabKey | null>(null);
  const terpilih = items.filter((k) => cocok(active, k));
  const tampil = new Set((penuh === active ? terpilih : terpilih.slice(0, AWAL)).map((k) => k.id));

  // Ganti alamat tanpa memuat ulang; tombol kembali di browser tetap berfungsi
  const go = (e: MouseEvent, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setPenuh(null);
    window.history.pushState(null, "", href);
  };

  return (
    <section id="paket" aria-label="Paket tryout" className="scroll-mt-24">
      <nav aria-label="Jenis paket" className="flex gap-7 border-b border-slate-200">
        {TABS.map((t) => (
          <a key={t.id} href={t.href} onClick={(e) => go(e, t.href)} aria-current={active === t.id ? "page" : undefined}
            className={`-mb-px inline-flex min-h-11 items-center gap-1.5 border-b-2 text-[14px] font-semibold transition-colors ${
              active === t.id ? "border-maroon-600 text-maroon-700" : "border-transparent text-slate-500 hover:text-ink"
            }`}>
            {t.label}
            <span className="text-[12px] font-medium text-slate-400 tabular-nums">{items.filter((k) => cocok(t.id, k)).length}</span>
          </a>
        ))}
      </nav>
      <h2 className="sr-only">Pilih paket tryout</h2>
      {atas}
      <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {items.map((k) => <div key={k.id} hidden={!tampil.has(k.id)}>{k.kartu}</div>)}
      </div>
      {terpilih.length > tampil.size && (
        <div className="mt-8 flex justify-center">
          <button type="button" onClick={() => setPenuh(active)}
            className="h-11 rounded-full border border-slate-300 px-6 text-sm font-medium text-ink transition-colors hover:bg-slate-50">
            Tampilkan {terpilih.length - tampil.size} paket lagi
          </button>
        </div>
      )}
    </section>
  );
}
