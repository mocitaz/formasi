import Link from "next/link";
import type { AttemptRecord } from "@/lib/tryout/runtime";
import type { TrendSummary, HistoryFilter, DashboardPackageItem } from "@/components/dashboard/types";
import { useMemo } from "react";
import { Search, History, ArrowRight } from "lucide-react";
import { fmtDateShort } from "@/components/dashboard/format";

type Props = {
  userAttempts: AttemptRecord[];
  bestScore: number;
  trendSummary: TrendSummary;
  histFilter: HistoryFilter;
  setHistFilter: (filter: HistoryFilter) => void;
  histQuery: string;
  setHistQuery: (query: string) => void;
  nextTryoutPkg: DashboardPackageItem | null;
  packageTitles: Record<string, string>;
};

const isSkbAttempt = (a: AttemptRecord) => a.examType === "SKB" || a.packageSlug.toLowerCase().includes("skb");

export function AttemptHistory({
  userAttempts, bestScore, trendSummary, histFilter, setHistFilter,
  histQuery, setHistQuery, nextTryoutPkg, packageTitles,
}: Props) {
  const filteredAttempts = useMemo(() => {
    const q = histQuery.trim().toLowerCase();
    return userAttempts.filter((a) => {
      const title = (packageTitles[a.packageSlug] ?? a.packageSlug).toLowerCase();
      const isSkb = isSkbAttempt(a);
      if (histFilter === "SKD" && isSkb) return false;
      if (histFilter === "SKB" && !isSkb) return false;
      if (histFilter === "LOLOS" && (isSkb || !a.passedPg)) return false;
      if (q && !title.includes(q) && !a.packageSlug.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [userAttempts, packageTitles, histFilter, histQuery]);

  // Passing grade hanya ada di SKD, jadi rekap kelulusan tidak menghitung SKB
  const skdAttempts = userAttempts.filter((a) => !isSkbAttempt(a));
  const passedCount = skdAttempts.filter((a) => a.passedPg).length;

  return (
    <>
      {/* 1 Flat Hairline 4-Col KPI Card (selaras /formasi/[id]) */}
      <section className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white">
        <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 sm:grid-cols-4 sm:divide-y-0">
          {[
            {
              label: "Total Percobaan",
              val: String(userAttempts.length),
              sub: "Simulasi tersimpan",
              tone: "text-ink",
            },
            {
              label: "Skor Terbaik",
              val: bestScore > 0 ? String(bestScore) : "0",
              sub: "Dari skala maks 550",
              tone: bestScore >= 311 ? "text-[#0D9488]" : "text-ink",
            },
            {
              label: "Lolos Passing Grade",
              val: String(passedCount),
              sub: skdAttempts.length
                ? `${Math.round((passedCount / skdAttempts.length) * 100)}% dari ${skdAttempts.length} tryout SKD`
                : "Belum ada tryout SKD",
              tone: "text-ink",
            },
            {
              label: "Rata-Rata Skor",
              val: trendSummary.avg > 0 ? String(trendSummary.avg) : "0",
              sub: "Percobaan terakhir",
              tone: "text-ink",
            },
          ].map((stat) => (
            <div key={stat.label} className="p-3.5 sm:p-4">
              <p className="text-[11px] font-medium text-slate-500">{stat.label}</p>
              <p className={`mt-1 text-[22px] font-bold leading-none tracking-[-0.03em] tabular-nums ${stat.tone}`}>
                {stat.val}
              </p>
              <p className="mt-1 truncate text-[11px] text-slate-400">{stat.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Filter Bar + Search */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/85 bg-white p-1">
          {(
            [
              ["ALL", "Semua"],
              ["SKD", "SKD"],
              ["SKB", "SKB"],
              ["LOLOS", "Lolos PG"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setHistFilter(key)}
              className={`h-8 shrink-0 rounded-lg px-3 text-[12px] font-semibold transition-colors ${
                histFilter === key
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
            value={histQuery}
            onChange={(e) => setHistQuery(e.target.value)}
            placeholder="Cari nama paket…"
            className="h-9.5 w-full rounded-xl border border-slate-200/85 bg-white pl-9 pr-3.5 text-[12.5px] text-ink placeholder:text-slate-400 transition-colors focus:border-slate-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Daftar Riwayat & Rapor */}
      <div className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white">
        {filteredAttempts.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <span className="mx-auto inline-flex size-11 items-center justify-center rounded-xl border border-slate-200/80 bg-[#FAFBFD] text-slate-500">
              <History aria-hidden className="size-5" />
            </span>
            <p className="mt-3 text-[14.5px] font-bold text-ink">
              {userAttempts.length === 0 ? "Belum ada riwayat tryout" : "Tidak ada hasil yang cocok"}
            </p>
            <p className="mx-auto mt-1 max-w-md text-[12.5px] text-slate-500">
              {userAttempts.length === 0
                ? "Selesaikan simulasi pertama untuk membuka rapor, analisis sub-tes, dan sertifikat PNG."
                : "Ubah filter atau kata kunci pencarian."}
            </p>
            {userAttempts.length === 0 ? (
              <Link
                href={nextTryoutPkg ? `/tryout/${nextTryoutPkg.slug}` : "/tryout"}
                className="mt-4 inline-flex h-9.5 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
              >
                Mulai Tryout Gratis <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredAttempts.map((a) => {
              const isSkb = isSkbAttempt(a);
              return (
              <div
                key={a.id}
                className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[#FAFAFB] sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`inline-flex size-11 shrink-0 flex-col items-center justify-center rounded-xl border tabular-nums ${
                      a.passedPg && !isSkb
                        ? "border-[#0D9488]/25 bg-[#F0FDFA] text-[#0F766E]"
                        : "border-slate-200/80 bg-[#FAFBFD] text-ink"
                    }`}
                  >
                    <span className="text-[14.5px] font-bold leading-none">{a.scoreTotal}</span>
                    <span className="mt-0.5 text-[9px] font-medium opacity-75">skor</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-[13.5px] font-bold text-ink">
                        {packageTitles[a.packageSlug] ?? a.packageSlug}
                      </p>
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        {a.mode === "EXAM" ? "Mode BKN" : "Mode Belajar"}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums text-slate-500">
                      <span>{fmtDateShort(a.submittedAt)}</span>
                      <span aria-hidden className="text-slate-300">·</span>
                      {(isSkb
                        ? [`SKB ${a.scoreTotal}`]
                        : [`TWK ${a.scoreTwk}`, `TIU ${a.scoreTiu}`, `TKP ${a.scoreTkp}`]
                      ).map((label) => (
                        <span key={label} className="rounded-md bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700">
                          {label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-end">
                  {!isSkb && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold text-white ${
                        a.passedPg ? "bg-[#0D9488]" : "bg-[#DC2626]"
                      }`}
                    >
                      {a.passedPg ? "Lolos PG" : "Belum PG"}
                    </span>
                  )}
                  <Link
                    href={`/dashboard/riwayat/${a.id}`}
                    className="inline-flex h-8.5 items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-slate-800"
                  >
                    Buka Rapor <ArrowRight aria-hidden className="size-3" />
                  </Link>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
