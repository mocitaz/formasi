import Link from "next/link";
import { useState } from "react";
import { Play } from "lucide-react";
import { PackageCard } from "../PackageCard";
import type { DashboardPackageItem } from "../types";

const FILTERS = ["Semua", "SKD", "SKB"] as const;

export function TryoutShelf({ packages }: { packages: DashboardPackageItem[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Semua");
  const shown = packages.filter(p => filter === "Semua" || p.examType === filter).slice(0, 4);
  return (
    <section className="@container min-w-0">
      <div className="mb-3 flex min-h-9 flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold tracking-tight">Tryout untukmu</h2>
        <Link href="/dashboard?tab=tryout" className="inline-flex min-h-9 items-center text-[13px] font-medium text-slate-500 hover:text-maroon-600 sm:hidden">Lihat semua</Link>
        <div className="flex w-full items-center gap-1 sm:w-auto">
          {FILTERS.map(f => (
            <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f}
              className={`min-h-9 rounded-full px-4 text-[13px] font-semibold transition-colors ${filter === f ? "bg-maroon-100 text-maroon-700" : "text-slate-500 hover:bg-white hover:text-ink"}`}>
              {f}
            </button>
          ))}
          <Link href="/dashboard?tab=tryout" className="ml-1 hidden min-h-9 items-center px-2 text-[13px] font-medium text-slate-500 hover:text-maroon-600 sm:inline-flex">Lihat semua</Link>
        </div>
      </div>
      {shown.length ? (
        // Di ruang sempit digeser ke samping, lalu satu baris 3 atau 4 kartu mengikuti lebar kolom ini
        <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:mx-0 sm:px-0 @xl:grid @xl:grid-cols-3 @xl:overflow-visible @3xl:grid-cols-4 @xl:[&>*:nth-child(4)]:hidden @3xl:[&>*:nth-child(4)]:flex">
          {shown.map(p => (
            <PackageCard key={p.id} pkg={p} href={"/tryout/" + p.slug} label="Mulai"
              action={<><Play aria-hidden size={12} className="fill-current" /> Mulai</>}
              className="w-[62%] max-w-[240px] shrink-0 snap-start @xl:w-auto @xl:max-w-none" />
          ))}
        </div>
      ) : (
        <p className="rounded-[20px] bg-white p-5 text-sm text-slate-600">Tidak ada tryout {filter === "Semua" ? "" : filter + " "}yang belum dikerjakan. Buka katalog untuk melihat paket lain.</p>
      )}
    </section>
  );
}
