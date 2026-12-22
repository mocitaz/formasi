import Link from "next/link";
import type { AttemptRecord } from "@/lib/tryout/runtime";
import type { TrendSummary } from "@/components/dashboard/types";
import { fmtDateCompact } from "@/components/dashboard/format";
import { ArrowRight } from "lucide-react";

type Props = {
  trendPoints: AttemptRecord[];
  trendSummary: TrendSummary;
  activeTrendAttempt: AttemptRecord;
  setSelectedTrendIdx: (index: number) => void;
  packageTitles: Record<string, string>;
};

export function ScoreTrend({
  trendPoints, trendSummary, activeTrendAttempt, setSelectedTrendIdx, packageTitles,
}: Props) {
  return (
    <section className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
        <div>
          <h2 className="text-[14.5px] font-bold tracking-[-0.015em] text-ink">
            Perkembangan Skor
          </h2>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            Ketuk batang grafik untuk rincian TWK · TIU · TKP
          </p>
        </div>

        {/* Mini Stat Strip */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-[#FAFBFD] px-2.5 py-1 text-[11px] font-medium text-slate-500">
            Rata-rata
            <strong className="font-bold text-ink tabular-nums">{trendSummary.avg}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-[#FAFBFD] px-2.5 py-1 text-[11px] font-medium text-slate-500">
            Tertinggi
            <strong className="font-bold text-[#0D9488] tabular-nums">{trendSummary.max}</strong>
          </span>
          {trendSummary.delta !== null ? (
            <span
              className={`inline-flex items-center rounded-lg px-2.5 py-1 text-[11px] font-bold tabular-nums text-white ${
                trendSummary.delta >= 0 ? "bg-[#0D9488]" : "bg-[#DC2626]"
              }`}
            >
              {trendSummary.delta >= 0 ? `+${trendSummary.delta}` : trendSummary.delta}
            </span>
          ) : null}
        </div>
      </div>

      <div className="p-4 sm:p-5">
        {/* Interactive Rounded Bar Chart */}
        <div className="relative">
          {/* Garis Ambang 311 */}
          <div
            className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
            style={{ bottom: `${Math.round((311 / 550) * 136) + 24}px` }}
          >
            <div className="h-px flex-1 border-t border-dashed border-[#DC2626]/40" />
            <span className="ml-2 rounded-full bg-[#DC2626] px-2 py-0.5 text-[9.5px] font-bold text-white">
              PG 311
            </span>
          </div>

          <div
            className="grid items-end gap-2 sm:gap-3"
            style={{
              gridTemplateColumns: `repeat(${Math.max(trendPoints.length, 4)}, minmax(0, 1fr))`,
            }}
          >
            {trendPoints.map((a, idx) => {
              const isActive = activeTrendAttempt?.id === a.id;
              const heightPx = Math.max(
                18,
                Math.round((Math.min(550, Math.max(0, a.scoreTotal)) / 550) * 136),
              );
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSelectedTrendIdx(idx)}
                  onMouseEnter={() => setSelectedTrendIdx(idx)}
                  className="group flex flex-col items-center focus:outline-none"
                >
                  <div className="relative flex h-[160px] w-full flex-col items-center justify-end">
                    <span
                      className={`mb-1 rounded-full px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums transition-all ${
                        isActive
                          ? a.passedPg
                            ? "bg-[#0D9488] text-white"
                            : "bg-[#0F172A] text-white"
                          : "bg-transparent text-slate-500 group-hover:text-ink"
                      }`}
                    >
                      {a.scoreTotal}
                    </span>

                    <div className="relative flex h-[136px] w-full max-w-[36px] items-end rounded-xl bg-slate-100 p-1">
                      <div
                        className={`w-full rounded-lg transition-all duration-300 ${
                          isActive
                            ? a.passedPg
                              ? "bg-[#0D9488]"
                              : "bg-[#DC2626]"
                            : a.passedPg
                              ? "bg-[#5EEAD4] group-hover:bg-[#14B8A6]"
                              : "bg-slate-300 group-hover:bg-slate-400"
                        }`}
                        style={{ height: `${heightPx}px` }}
                      />
                    </div>
                  </div>

                  <span
                    className={`mt-1.5 text-[10.5px] font-medium tabular-nums ${
                      isActive ? "font-semibold text-ink" : "text-slate-400"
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
        {activeTrendAttempt ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-3.5 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-[13px] font-bold text-ink">
                  {packageTitles[activeTrendAttempt.packageSlug] ?? activeTrendAttempt.packageSlug}
                </p>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${
                    activeTrendAttempt.passedPg ? "bg-[#0D9488]" : "bg-[#DC2626]"
                  }`}
                >
                  {activeTrendAttempt.passedPg ? "Lolos PG" : "Belum PG"}
                </span>
              </div>
              <p className="mt-0.5 text-[11.5px] font-medium tabular-nums text-slate-500">
                TWK {activeTrendAttempt.scoreTwk} · TIU {activeTrendAttempt.scoreTiu} · TKP{" "}
                {activeTrendAttempt.scoreTkp}
              </p>
            </div>

            <Link
              href={`/dashboard/riwayat/${activeTrendAttempt.id}`}
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-[11.5px] font-semibold text-ink transition-colors hover:bg-[#FAFAFB]"
            >
              Buka Rapor <ArrowRight aria-hidden className="size-3 text-slate-500" />
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}
