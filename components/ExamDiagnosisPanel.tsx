"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, Download } from "lucide-react";
import { computeSubTopicRadar, computeTimeAccuracyMatrix } from "@/lib/tryout/analytics";
import type { BankQuestion } from "@/lib/tryout/taxonomy";
import type { AttemptRecord } from "@/lib/tryout/runtime";
import { downloadScoreCardPng, type CardRank } from "./exam/score-card";


export function ExamDiagnosisPanel({
  attempt,
  questions,
  pkgTitle,
  rank = null,
}: {
  attempt: AttemptRecord;
  questions: BankQuestion[];
  pkgTitle: string;
  rank?: CardRank;
}) {
  const radar = useMemo(() => computeSubTopicRadar(attempt, questions), [attempt, questions]);
  const matrix = useMemo(() => computeTimeAccuracyMatrix(attempt, questions), [attempt, questions]);
  const weakest = radar[0];
  const totalQ = Math.max(1, questions.length);
  const avgSec = Math.round(attempt.durationSec / totalQ);
  const quadrants = [
    { label: "Cepat & Benar", count: matrix.counts.fast_correct, note: "Ideal", dot: "bg-emerald-500" },
    { label: "Lambat & Benar", count: matrix.counts.slow_correct, note: "Perlu tempo", dot: "bg-slate-500" },
    { label: "Cepat & Salah", count: matrix.counts.fast_wrong, note: "Kurang teliti", dot: "bg-amber-400" },
    { label: "Lambat & Salah", count: matrix.counts.slow_wrong, note: "Prioritas ulang", dot: "bg-maroon-600" },
  ];

  const tone = (pct: number) => pct < 60 ? ["bg-maroon-600", "text-maroon-700"] : pct < 80 ? ["bg-amber-400", "text-amber-700"] : ["bg-success", "text-success"];
  const panel = "min-w-0 rounded-[20px] bg-white p-4 shadow-[0_3px_18px_#401a2008] sm:p-5";

  const blank = questions.filter((q) => !attempt.answers[q.id]?.selected).length;

  return (
    <div className="space-y-4 sm:space-y-5">
      <section className={panel}>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold tracking-tight">Kecepatan &amp; ketepatan</h2>
          <span className="text-[11px] text-slate-500">Target ≤ 60 dtk per soal</span>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {quadrants.map((q) => (
            <div key={q.label} className="rounded-2xl bg-surface p-3">
              <dt className="flex items-center gap-1.5 text-[11.5px] text-slate-500"><span aria-hidden className={`size-2 shrink-0 rounded-full ${q.dot}`} />{q.label}</dt>
              <dd className="mt-1.5 text-2xl leading-none font-bold tabular-nums">{q.count}</dd>
              <dd className="mt-1 text-[11px] text-slate-500">{q.note}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-slate-500">
          Rata-rata {avgSec} dtk per soal.
          {blank > 0 && ` ${blank} soal kosong ikut terhitung sebagai salah.`}
          {matrix.slowest.length > 0 && ` Terlama: ${matrix.slowest.slice(0, 3).map((m) => `#${m.index} (${m.timeSpentSec} dtk)`).join(", ")}.`}
        </p>
      </section>

      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Akurasi per sub-topik</h2>
            <p className="text-xs text-slate-500">Diurutkan dari yang paling lemah.</p>
          </div>
          {weakest && (
            <Link href="/dashboard?tab=tryout" className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-maroon-50 px-4 text-[13px] font-semibold text-maroon-700 hover:bg-maroon-100">
              Latih di Tryout <ArrowRight aria-hidden size={14} />
            </Link>
          )}
        </div>
        <ul className={`mt-4 grid gap-2 ${radar.length > 1 ? "md:grid-cols-2" : ""}`}>
          {radar.map((s) => {
            const [bar, text] = tone(s.accuracyPct);
            return (
              <li key={`${s.category}-${s.subTopic}`} className="min-w-0 rounded-2xl bg-surface p-3">
                <div className="flex items-baseline justify-between gap-3 text-[13px]">
                  <span className="min-w-0 font-medium"><strong className="mr-1.5 text-[11px] font-semibold text-slate-500">{s.category}</strong>{s.subTopic}</span>
                  <strong className={`shrink-0 text-base tabular-nums ${text}`}>{s.accuracyPct}%</strong>
                </div>
                <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200/70">
                  <div className={`h-full rounded-full ${bar}`} style={{ width: `${s.accuracyPct}%` }} />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500 tabular-nums">Rata-rata {s.avgTimeSec} dtk per soal</p>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={`${panel} flex flex-wrap items-center justify-between gap-3`}>
        <div>
          <h2 className="text-base font-semibold tracking-tight">Bagikan hasilmu</h2>
          <p className="text-xs text-slate-500">Kartu skor ukuran postingan Instagram.</p>
        </div>
        <button type="button" onClick={() => downloadScoreCardPng(attempt, pkgTitle, questions.length, rank)}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-maroon-600 px-5 text-[13px] font-semibold text-white hover:bg-maroon-700 max-sm:w-full">
          <Download aria-hidden size={15} /> Unduh kartu skor (PNG)
        </button>
      </section>
    </div>
  );
}
