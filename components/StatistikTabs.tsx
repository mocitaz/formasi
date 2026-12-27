"use client";

import type { MouseEvent, ReactNode } from "react";
import { useSearchParams } from "next/navigation";

const TABS = [
  { id: "pelamar", href: "/statistik", label: "Persaingan" },
  { id: "tren", href: "/statistik?tab=tren", label: "Tren" },
  { id: "nasional", href: "/statistik?tab=nasional", label: "Gaji dan kuota" },
] as const;
type TabKey = (typeof TABS)[number]["id"];
type Panels = Record<TabKey, ReactNode>;

/** Tampilan tab; dipakai juga sebagai fallback supaya HTML awal sudah berisi tabel persaingan. */
export function StatistikTabsView({ active, panels }: { active: TabKey; panels: Partial<Panels> }) {
  // Ganti alamat tanpa memuat ulang; tombol kembali di browser tetap berfungsi
  const go = (e: MouseEvent, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    window.history.pushState(null, "", href);
  };
  return (
    <div>
      <nav aria-label="Kategori statistik" className="flex gap-7 border-b border-slate-200">
        {TABS.map((t) => (
          <a key={t.id} href={t.href} onClick={(e) => go(e, t.href)} aria-current={active === t.id ? "page" : undefined}
            className={`-mb-px inline-flex min-h-11 items-center border-b-2 text-[14px] font-semibold transition-colors ${
              active === t.id ? "border-maroon-600 text-maroon-700" : "border-transparent text-slate-500 hover:text-ink"
            }`}>
            {t.label}
          </a>
        ))}
      </nav>
      <div className="pt-7">{panels[active]}</div>
    </div>
  );
}

export function StatistikTabs({ panels }: { panels: Panels }) {
  const tab = useSearchParams().get("tab");
  return <StatistikTabsView active={tab === "tren" || tab === "nasional" ? tab : "pelamar"} panels={panels} />;
}
