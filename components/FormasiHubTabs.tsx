"use client";

import Link from "next/link";
import { Building2, Search } from "lucide-react";

type Tab = "cari" | "instansi";

const TABS: { id: Tab; href: string; label: string; icon: typeof Search }[] = [
  { id: "cari", href: "/cari", label: "Cari Formasi", icon: Search },
  { id: "instansi", href: "/instansi", label: "Instansi", icon: Building2 },
];

export function FormasiHubTabs({ active }: { active: Tab }) {
  return (
    <nav aria-label="Eksplorasi formasi" className="flex items-center">
      <div className="grid w-full grid-cols-2 rounded-2xl bg-[#F5F5F7] p-1 sm:inline-flex sm:w-auto">
        {TABS.map((t) => {
          const Icon = t.icon;
          const isOn = active === t.id;
          return (
            <Link
              key={t.id}
              href={t.href}
              aria-current={isOn ? "page" : undefined}
              className={`inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-[12.5px] font-semibold transition-all sm:h-8 ${
                isOn
                  ? "bg-white text-ink shadow-2xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              <Icon aria-hidden className={`size-3.5 ${isOn ? "text-maroon-600" : "text-muted"}`} />
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
