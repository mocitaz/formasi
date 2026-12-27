"use client";

import { useMemo } from "react";
import { computeSubTopicRadar, computeTimeAccuracyMatrix } from "@/lib/tryout/analytics";
import type { BankQuestion } from "@/lib/tryout/taxonomy";
import type { AttemptRecord } from "@/lib/tryout/runtime";
import { briefingHeading } from "@/components/exam/briefing";

const barTone = (pct: number) => (pct < 60 ? "bg-maroon-600" : pct < 80 ? "bg-amber-400" : "bg-emerald-600");

export function ExamDiagnosisPanel({ attempt, questions }: { attempt: AttemptRecord; questions: BankQuestion[] }) {
  const topics = useMemo(() => computeSubTopicRadar(attempt, questions), [attempt, questions]);
  const { counts, slowest } = useMemo(() => computeTimeAccuracyMatrix(attempt, questions), [attempt, questions]);
  const avgSec = Math.round(attempt.durationSec / Math.max(1, questions.length));
  const categories = [...new Set(questions.map((q) => q.category))];
  const pace = [
    ["Cepat dan tepat", counts.fast_correct],
    ["Lambat tapi tepat", counts.slow_correct],
    ["Cepat tapi belum tepat", counts.fast_wrong],
    ["Lambat dan belum tepat", counts.slow_wrong],
  ] as const;

  return (
    <div className="@container space-y-10">
      <section>
        <h2 className={briefingHeading}>Ketepatan per topik</h2>
        <p className="mt-1 text-[13px] text-slate-500">Mulai belajar dari yang paling atas.</p>
        <div className={`mt-6 grid gap-x-14 gap-y-8 ${categories.length > 1 ? "@2xl:grid-cols-2 @4xl:grid-cols-3" : ""}`}>
          {categories.map((category) => (
            <div key={category} className="min-w-0">
              {categories.length > 1 && <h3 className="text-[13px] font-semibold text-maroon-700">{category}</h3>}
              <ul className={categories.length > 1 ? "mt-3 space-y-4" : "grid gap-x-14 gap-y-4 @2xl:grid-cols-2"}>
                {topics.filter((t) => t.category === category).map((t) => (
                  <li key={t.subTopic}>
                    <div className="flex items-baseline justify-between gap-3 text-[13.5px] leading-snug">
                      <span className="min-w-0 text-slate-700">{t.subTopic}</span>
                      <span className="shrink-0 font-semibold tabular-nums">{t.accuracyPct}%</span>
                    </div>
                    <div aria-hidden className="mt-2 h-1 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${barTone(t.accuracyPct)}`} style={{ width: `${t.accuracyPct}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-slate-200 pt-8">
        <h2 className={briefingHeading}>Kecepatan</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
          Rata-rata {avgSec} detik per soal, target paling lama 60 detik.
          {slowest[0]?.timeSpentSec > 0 && ` Terlama di soal ${slowest[0].index}, ${slowest[0].timeSpentSec} detik.`}
        </p>
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-6 @2xl:grid-cols-4">
          {pace.map(([label, count]) => (
            <div key={label} className="flex flex-col-reverse justify-end">
              <dt className="mt-1 text-[12.5px] leading-snug text-slate-500">{label}</dt>
              <dd className="text-[24px] leading-none font-semibold tracking-tight tabular-nums">{count}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
