import Link from "next/link";
import type { AttemptSummary } from "@/lib/tryout/attempt-summary";
import type { TrendSummary } from "@/components/dashboard/types";
import { fmtDateCompact } from "@/components/dashboard/format";
import { ArrowRight } from "lucide-react";

type Props = {
  className: string;
  trendPoints: AttemptSummary[];
  trendSummary: TrendSummary;
  activeTrendAttempt: AttemptSummary | null;
  setSelectedTrendIdx: (index: number) => void;
  packageTitles: Record<string, string>;
};

export function ScoreTrend({
  className, trendPoints, trendSummary, activeTrendAttempt, setSelectedTrendIdx, packageTitles,
}: Props) {
  return (
    <section className={`${className} flex flex-col`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight sm:text-lg">Tren SKD · 110 soal</h2>
          {activeTrendAttempt && (
            <p className="mt-1 text-xs text-slate-500">Pilih batang untuk melihat rincian skor.</p>
          )}
        </div>

        {activeTrendAttempt && (
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 max-sm:[&>span]:px-1.5 max-sm:[&>span]:text-[11px]">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-500">
              Rata-rata
              <strong className="font-bold text-ink tabular-nums">{trendSummary.avg}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-500">
              Tertinggi
              <strong className="font-bold text-[#28735A] tabular-nums">{trendSummary.max}</strong>
            </span>
            {trendSummary.delta !== null ? (
              <span
                className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums text-white ${
                  trendSummary.delta >= 0 ? "bg-[#28735A]" : "bg-maroon-600"
                }`}
              >
                {trendSummary.delta >= 0 ? `+${trendSummary.delta}` : trendSummary.delta} dari sebelumnya
              </span>
            ) : null}
          </div>
        )}
      </div>

      {!activeTrendAttempt ? (
        <div className="flex flex-1 flex-col items-start">
          <p className="my-4 flex flex-1 items-center text-sm leading-6 text-slate-600">Tren skor akan muncul setelah kamu menyelesaikan simulasi SKD 110 soal.</p>
          <Link href="/dashboard?tab=tryout" className="mt-auto inline-flex min-h-11 pt-2 items-center gap-1 text-[13px] font-medium text-maroon-600 hover:underline">
            Pilih tryout <ArrowRight size={15} />
          </Link>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between pt-4">
          {/* Interactive Rounded Bar Chart */}
          <div className="relative my-auto overflow-x-auto">
            <div
              className="grid items-end gap-1 sm:gap-3"
              style={{
                gridTemplateColumns: `repeat(${trendPoints.length}, minmax(0, 1fr))`,
              }}
            >
              {trendPoints.map((a, idx) => {
                const isActive = activeTrendAttempt?.id === a.id;
                const percent = Math.min(550, Math.max(0, a.scoreTotal)) / 550 * 100;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedTrendIdx(idx)}
                    aria-pressed={isActive}
                    onMouseEnter={() => setSelectedTrendIdx(idx)}
                    aria-label={`${fmtDateCompact(a.submittedAt)}, ${a.scoreTotal} poin, ${a.packageTitle || a.packageSlug}`}
                    className="group flex min-w-0 flex-col items-center focus-visible:outline-maroon-600"
                  >
                    <div className="relative flex h-[116px] sm:h-[160px] w-full flex-col items-center justify-end">
                      <span
                        className={`mb-1 rounded-full px-0.5 sm:px-1.5 py-0.5 text-[11px] sm:text-xs font-bold tabular-nums transition-all ${
                          isActive
                            ? a.passedPg
                              ? "bg-[#28735A] text-white"
                              : "bg-maroon-600 text-white"
                            : "bg-transparent text-slate-500 group-hover:text-ink"
                        }`}
                      >
                        {a.scoreTotal}
                      </span>

                      <div className="relative flex h-[92px] sm:h-[136px] w-full max-w-[44px] items-end rounded-xl bg-slate-100 p-0.5 sm:p-1">
                        <div
                          className={`w-full rounded-lg transition-all duration-300 ${
                            isActive
                              ? a.passedPg
                                ? "bg-[#28735A]"
                                : "bg-maroon-600"
                              : a.passedPg
                                ? "bg-maroon-300 group-hover:bg-maroon-400"
                                : "bg-slate-300 group-hover:bg-slate-400"
                          }`}
                          style={{ height: `${percent}%` }}
                        />
                      </div>
                    </div>

                    <span
                      className={`mt-1.5 text-[11px] sm:text-xs font-medium tabular-nums ${trendPoints.length >= 6 ? "max-sm:max-w-7" : ""} ${
                        isActive ? "font-semibold text-ink" : "text-slate-500"
                      }`}
                    >
                      {fmtDateCompact(a.submittedAt)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail Bar Aktif */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 p-3 sm:gap-3 sm:px-3.5">
            <div className="min-w-0 flex-1 basis-44">
              <div className="flex items-center gap-2">
                <p className="[overflow-wrap:anywhere] sm:truncate text-[13px] font-bold text-ink">
                  {activeTrendAttempt.packageTitle || packageTitles[activeTrendAttempt.packageSlug] || activeTrendAttempt.packageSlug}
                </p>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${
                    activeTrendAttempt.passedPg ? "bg-[#28735A]" : "bg-maroon-600"
                  }`}
                >
                  {activeTrendAttempt.passedPg ? "Lolos PG" : "Belum PG"}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-medium tabular-nums text-slate-500">
                TWK {activeTrendAttempt.scoreTwk} · TIU {activeTrendAttempt.scoreTiu} · TKP{" "}
                {activeTrendAttempt.scoreTkp}
              </p>
            </div>

            <Link
              href={`/dashboard/riwayat/${activeTrendAttempt.id}`}
              className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-1 sm:h-8 sm:w-auto rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-ink transition-colors hover:bg-slate-50"
            >
              Buka Rapor <ArrowRight aria-hidden className="size-3 text-slate-500" />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
