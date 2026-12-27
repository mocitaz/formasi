import Link from "next/link";
import { useState } from "react";
import { ArrowRight, LockKeyhole, Play } from "lucide-react";
import { num } from "@/lib/format";
import { quotaForPackage, type PackageQuota } from "@/lib/tryout/quota";
import { PackageCard } from "../PackageCard";
import type { DashboardPackageItem } from "../types";

const FILTERS = ["Semua", "SKD", "SKB"] as const;

export function TryoutShelf({ open, locked, quota, priceFrom }: {
  /** Paket yang bisa dikerjakan sekarang. */
  open: DashboardPackageItem[];
  locked: DashboardPackageItem[];
  quota: PackageQuota;
  /** Harga termurah yang bisa dibeli; null bila tidak ada lagi yang bisa dibeli. */
  priceFrom: number | null;
}) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Semua");
  const inFilter = (p: DashboardPackageItem) => filter === "Semua" || p.examType === filter;
  const shown = [...open.filter(inFilter), ...locked.filter(inFilter)].slice(0, 4);
  const exhausted = !open.length && locked.length > 0;
  return (
    <section className="@container min-w-0">
      <div className="mb-3 flex min-h-9 flex-wrap items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold tracking-tight">{exhausted ? "Lanjut latihan" : "Tryout untukmu"}</h2>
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
          {shown.map(p => {
            const lock = !p.unlocked;
            const slot = lock ? null : quotaForPackage(quota, p);
            return (
              <PackageCard key={p.id} pkg={p} href={lock ? "/dashboard?tab=transaksi" : "/tryout/" + p.slug}
                label={lock ? "Buka akses" : "Mulai"}
                badge={lock ? <><LockKeyhole aria-hidden size={11} />Terkunci</> : p.isFree ? "Gratis" : undefined}
                note={slot ? `Pakai 1 jatah ${slot.type}` : undefined}
                action={lock ? <>Buka akses <ArrowRight aria-hidden size={13} /></> : <><Play aria-hidden size={12} className="fill-current" /> Mulai</>}
                className="w-[62%] max-w-[240px] shrink-0 snap-start @xl:w-auto @xl:max-w-none" />
            );
          })}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-white p-5">
          <p className="text-sm text-slate-600">
            {open.length || locked.length ? `Tidak ada tryout ${filter} yang belum dikerjakan.` : "Semua tryout sudah kamu kerjakan."}
          </p>
          <Link href="/dashboard?tab=tryout&section=buku-salah" className="inline-flex min-h-10 lg:min-h-8 items-center gap-1.5 rounded-full bg-maroon-50 px-4 text-[13px] font-semibold text-maroon-700 hover:bg-maroon-100">
            Tinjau Buku Salah <ArrowRight aria-hidden size={14} />
          </Link>
        </div>
      )}
      {exhausted && priceFrom !== null && (
        <p className="mt-1 text-[13px] text-slate-600">
          Paket yang terbuka sudah kamu kerjakan semua.{" "}
          <Link href="/dashboard?tab=transaksi" className="font-semibold text-maroon-700 hover:underline">Buka paket lain mulai Rp{num(priceFrom)}</Link>
        </p>
      )}
    </section>
  );
}
