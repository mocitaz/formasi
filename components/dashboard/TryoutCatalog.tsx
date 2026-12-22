import Link from "next/link";
import type { DashboardPackageItem, PackageFilter, PackageStats, TabId } from "@/components/dashboard/types";
import { useMemo } from "react";
import { QuotaStrip } from "@/components/QuotaStrip";
import { quotaForPackage, type PackageQuota } from "@/lib/tryout/quota";
import { Search, Lock, FileCheck2, Clock, CheckCircle2, Play } from "lucide-react";

type Props = {
  quota: PackageQuota;
  packages: DashboardPackageItem[];
  unlockedCount: number;
  pkgFilter: PackageFilter;
  setPkgFilter: (filter: PackageFilter) => void;
  pkgQuery: string;
  setPkgQuery: (query: string) => void;
  pkgStats: PackageStats;
  switchTab: (tab: TabId) => void;
};

export function TryoutCatalog({
  quota, packages, unlockedCount, pkgFilter, setPkgFilter, pkgQuery,
  setPkgQuery, pkgStats, switchTab,
}: Props) {
  const filteredPackages = useMemo(() => {
    const q = pkgQuery.trim().toLowerCase();
    return packages
      .filter((p) => {
        if (pkgFilter === "SKD" && p.examType !== "SKD") return false;
        if (pkgFilter === "SKB" && p.examType !== "SKB") return false;
        if (pkgFilter === "UNLOCKED" && !p.unlocked) return false;
        if (q && !p.title.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => Number(b.isFree) - Number(a.isFree) || Number(b.unlocked) - Number(a.unlocked));
  }, [packages, pkgFilter, pkgQuery]);

  return (
    <>
      <QuotaStrip quota={quota} />

      {/* Toolbar Filter + Search (Mobile Scrollable) */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/85 bg-white p-1">
          {(
            [
              ["ALL", `Semua (${packages.length})`],
              ["SKD", "SKD"],
              ["SKB", "SKB"],
              ["UNLOCKED", `Terbuka (${unlockedCount})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPkgFilter(key)}
              className={`h-8 shrink-0 rounded-lg px-3 text-[12px] font-semibold transition-colors ${
                pkgFilter === key
                  ? "bg-[#0F172A] text-white"
                  : "text-slate-600 hover:bg-[#FAFAFB] hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={pkgQuery}
            onChange={(e) => setPkgQuery(e.target.value)}
            placeholder="Cari paket tryout…"
            className="h-9.5 w-full rounded-xl border border-slate-200/85 bg-white pl-9 pr-3.5 text-[12.5px] text-ink placeholder:text-slate-400 transition-colors focus:border-slate-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Clean Flat Hairline Tryout Cards Grid */}
      {filteredPackages.length === 0 ? (
        <div className="rounded-[20px] border border-slate-200/85 bg-white px-6 py-12 text-center">
          <p className="text-[14.5px] font-bold text-ink">Tidak ada paket yang cocok</p>
          <p className="mt-1 text-[12.5px] text-slate-500">Coba ganti filter atau kata kunci pencarian.</p>
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2">
          {filteredPackages.map((pkg) => {
            const st = pkgStats.get(pkg.slug);
            const isSkb = pkg.examType === "SKB";
            const slot = st ? null : quotaForPackage(quota, pkg);
            const iconSrc = isSkb
              ? "/tryout/icon-skb.webp"
              : pkg.isScheduled
                ? "/tryout/icon-nasional.webp"
                : pkg.isFree
                  ? "/tryout/icon-starter.webp"
                  : "/tryout/icon-hots.webp";

            return (
              <article
                key={pkg.id}
                className="group flex flex-col justify-between rounded-[20px] border border-slate-200/85 bg-white p-4 transition-colors hover:border-slate-300 hover:bg-[#FAFAFB]/60 sm:p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={iconSrc} alt="" className="size-7 object-contain" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                            {pkg.examType}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${
                              pkg.isFree
                                ? "bg-[#0D9488]"
                                : pkg.isScheduled
                                  ? "bg-[#DC2626]"
                                  : isSkb
                                    ? "bg-[#D97706]"
                                    : "bg-[#2563EB]"
                            }`}
                          >
                            {pkg.isFree ? "Gratis" : pkg.isScheduled ? "Nasional" : "Premium"}
                          </span>
                        </div>
                        <h2 className="mt-1.5 text-[15px] font-bold leading-snug tracking-[-0.015em] text-ink">
                          {pkg.title}
                        </h2>
                      </div>
                    </div>

                    {!pkg.unlocked ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-600">
                        <Lock aria-hidden className="size-3" /> {slot ? "Jatah habis" : "Terkunci"}
                      </span>
                    ) : st ? (
                      <span className="shrink-0 rounded-full bg-[#0D9488] px-2.5 py-0.5 text-[10.5px] font-bold text-white tabular-nums">
                        Skor {st.best}
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-2.5 line-clamp-2 text-[12.5px] leading-relaxed text-slate-500">
                    {pkg.description}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-3.5">
                  <div className="flex items-center gap-3 text-[11.5px] font-medium text-slate-500 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <FileCheck2 aria-hidden className="size-3.5 text-slate-400" />
                      {pkg.questionCount} soal
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock aria-hidden className="size-3.5 text-slate-400" />
                      {pkg.durationMinutes} mnt
                    </span>
                    {slot && pkg.unlocked && <span>Pakai 1 jatah {slot.type}</span>}
                  </div>

                  <div className="flex items-center gap-2">
                    {st ? (
                      <Link
                        href={`/dashboard/riwayat/${st.latestId}`}
                        className="inline-flex h-8.5 items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-slate-800"
                      >
                        <CheckCircle2 aria-hidden className="size-3.5 text-[#5EEAD4]" />
                        Buka Rapor
                      </Link>
                    ) : pkg.unlocked ? (
                      <Link
                        href={`/tryout/${pkg.slug}`}
                        className="inline-flex h-8.5 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                      >
                        <Play aria-hidden className="size-3 fill-current" />
                        Mulai Tryout
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => switchTab("transaksi")}
                        className="inline-flex h-8.5 items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-slate-800"
                      >
                        <Lock aria-hidden className="size-3" /> Buka Akses
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
