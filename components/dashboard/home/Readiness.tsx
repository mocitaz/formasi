import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { JALUR_META } from "@/components/exam/rules";
import type { PlanTopic } from "@/lib/tryout/plan";
import { ScoreTrend } from "../ScoreTrend";
import type { useDashboardProgress } from "../useDashboardProgress";

const TREND_MIN = 3;

/** Satu pertanyaan per baris: sudah berapa jauh menuju ambang lolos. Bar penuh berarti lolos. */
export function Readiness({ progress, topics, titles, selectTrend }: {
  progress: ReturnType<typeof useDashboardProgress>;
  topics: PlanTopic[];
  titles: Record<string, string>;
  selectTrend: (index: number) => void;
}) {
  const { latestSkd, examTrack, subtestChecks, trendPoints, trendSummary, activeTrendAttempt } = progress;
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Yang paling jauh dari ambang dikerjakan lebih dulu
  const focus = subtestChecks.filter(c => !c.ok).sort((a, b) => a.score / a.pg - b.score / b.pg)[0];
  const topic = topics.find(t => !focus || focus.code === "TOTAL" || t.category === focus.code);
  return (
    <section className={`flex min-w-0 flex-col rounded-[20px] bg-white p-4 shadow-[0_3px_18px_#401a2008] sm:p-5 ${latestSkd ? "h-full" : ""}`}>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight">Kesiapan SKD</h2>
          <p className="text-xs text-slate-500">{JALUR_META[examTrack].label}</p>
        </div>
        {latestSkd && <p className="text-2xl leading-none font-bold tracking-tight tabular-nums">{latestSkd.scoreTotal}<span className="text-sm font-normal text-slate-500"> / 550</span></p>}
      </div>

      {!latestSkd ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">Belum ada skor SKD 110 soal.</p>
          <Link href="/dashboard?tab=tryout" className="inline-flex min-h-11 lg:min-h-9 items-center gap-1 text-[13px] font-semibold text-maroon-600">Pilih tryout <ArrowRight size={15} /></Link>
        </div>
      ) : <>
        <ul className="mt-5 flex flex-1 flex-col justify-between gap-4">
          {subtestChecks.map(c => (
            <li key={c.code}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="min-w-0 text-sm"><strong className="font-semibold">{c.code}</strong> <span className="text-slate-500">{c.label}</span></p>
                <p className="shrink-0 text-sm tabular-nums">
                  <strong className="font-semibold">{c.score}</strong><span className="text-slate-500"> dari {c.pg}</span>
                </p>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <div role="progressbar" aria-label={`${c.code} menuju ambang`} aria-valuenow={Math.min(c.score, c.pg)} aria-valuemin={0} aria-valuemax={c.pg} className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full motion-safe:transition-[width] motion-safe:duration-700 ${c.ok ? "bg-success" : "bg-maroon-600"}`} style={{ width: grown ? `${Math.min(100, (c.score / c.pg) * 100)}%` : 0 }} />
                </div>
                <span className={`flex w-20 shrink-0 items-center justify-end gap-1 text-xs font-medium tabular-nums ${c.ok ? "text-success" : "text-maroon-600"}`}>
                  {c.ok ? <><Check size={13} />Lolos</> : `Kurang ${c.pg - c.score}`}
                </span>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 rounded-2xl bg-maroon-50 px-4 py-2">
          <p className="py-1 text-[13px] text-maroon-900">
            {focus ? <>Fokus dulu: <strong className="font-semibold">{focus.code === "TOTAL" ? "skor total" : focus.code}{topic && ` · ${topic.topic}`}</strong></> : "Semua ambang sudah terlewati. Pertahankan."}
          </p>
          <Link href="/dashboard?tab=tryout" className="inline-flex min-h-11 lg:min-h-9 items-center gap-1 text-[13px] font-semibold text-maroon-700">Latihan <ArrowRight size={15} /></Link>
        </div>
        {trendPoints.length >= TREND_MIN && <div className="mt-5 border-t border-slate-100 pt-4">
          <ScoreTrend className="min-w-0" trendPoints={trendPoints} trendSummary={trendSummary} activeTrendAttempt={activeTrendAttempt}
            setSelectedTrendIdx={selectTrend} packageTitles={titles} />
        </div>}
      </>}
    </section>
  );
}
