import type { ReactNode } from "react";
import { fmtClock } from "@/components/exam/clock";

import type { SafeQuestion } from "@/lib/tryout/taxonomy";
import type { ExamAnswers } from "@/lib/tryout/exam-draft";

type GridProps = {
  questions: SafeQuestion[];
  flagged: Set<string>;
  answers: ExamAnswers;
  currentIdx: number;
  onPick: (index: number) => void;
};

export const NUMBER_TONE = {
  done: "bg-emerald-600 text-white",
  doubt: "bg-amber-300 text-amber-950",
  empty: "bg-white text-slate-600 ring-1 ring-inset ring-slate-200",
};

export const numberTone = (doubt: boolean, done: boolean) => (doubt ? NUMBER_TONE.doubt : done ? NUMBER_TONE.done : NUMBER_TONE.empty);

/** Sisa waktu di kotak kanan (desktop). Di HP dan tablet waktunya tetap di bar atas. */
export function ExamClock({ remainingSec, critical, violations }: { remainingSec: number; critical: boolean; violations: number }) {
  return (
    <div className="shrink-0 border-b border-slate-200 pb-4">
      <div className="flex items-baseline justify-between gap-2 text-[12px] text-slate-500">
        <span>Sisa waktu</span>
        {violations > 0 && <span className="font-medium text-maroon-700 tabular-nums">Pelanggaran {violations}×</span>}
      </div>
      <p role="timer" aria-label={`Sisa waktu ${fmtClock(remainingSec)}`}
        className={`mt-1 text-[32px] leading-none font-semibold tracking-tight tabular-nums ${critical ? "text-red-600" : "text-ink"}`}>
        {fmtClock(remainingSec)}
      </p>
    </div>
  );
}

/** Jumlah terjawab, ragu, dan belum, sekaligus keterangan warna kotak nomor. */
export function AnswerCounts({ done, doubt, empty }: { done: number; doubt: number; empty: number }) {
  return (
    <dl className="grid grid-cols-3 gap-2 tabular-nums">
      {([["Terjawab", done, NUMBER_TONE.done], ["Ragu", doubt, NUMBER_TONE.doubt], ["Belum", empty, NUMBER_TONE.empty]] as const).map(([label, value, tone]) => (
        <div key={label} className="flex flex-col-reverse">
          <dt className="flex items-center gap-1.5 text-[12px] text-slate-500"><span aria-hidden className={`size-2.5 rounded-[3px] ${tone}`} />{label}</dt>
          <dd className="text-[18px] leading-snug font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Tab subtes dan kotak nomor. Yang tampil hanya subtes dari soal yang sedang dibuka. */
export function QuestionGrid({ questions, flagged, answers, currentIdx, onPick, className = "" }: GridProps & { className?: string }) {
  const categories = [...new Set(questions.map((q) => q.category))];
  const active = questions[currentIdx]?.category;
  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      {categories.length > 1 && (
        <div role="group" aria-label="Subtes" className="grid grid-cols-3 border-b border-slate-200">
          {categories.map((category) => {
            const items = questions.filter((q) => q.category === category);
            const done = items.filter((q) => answers[q.id]?.selected).length;
            const on = category === active;
            return (
              <button key={category} type="button" aria-pressed={on}
                onClick={() => { if (!on) onPick(questions.findIndex((q) => q.category === category)); }}
                className={`-mb-px min-h-11 border-b-2 pb-2 transition-colors ${on ? "border-maroon-600 text-maroon-700" : "border-transparent text-slate-500 hover:text-ink"}`}>
                <span className="block text-[13px] leading-snug font-semibold">{category}</span>
                <span className="block text-[11px] text-slate-500 tabular-nums">{done}/{items.length}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className="-mx-1.5 mt-3 grid min-h-0 grid-cols-6 content-start gap-1.5 overflow-y-auto p-1.5 max-lg:gap-2">
        {questions.map((q, idx) => {
          if (q.category !== active) return null;
          const current = idx === currentIdx;
          return (
            <button key={q.id} type="button" onClick={() => onPick(idx)} aria-current={current ? "step" : undefined}
              aria-label={`Soal ${idx + 1}${flagged.has(q.id) ? ", ragu" : answers[q.id]?.selected ? ", terjawab" : ""}`}
              className={`h-9 rounded-lg text-[12.5px] font-medium tabular-nums transition-colors hover:brightness-95 max-lg:h-11 ${numberTone(flagged.has(q.id), Boolean(answers[q.id]?.selected))} ${
                current ? "outline-2 outline-offset-1 outline-maroon-600" : ""
              }`}>
              {idx + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ExamNavigation({ clock, answeredCount, unansweredCount, setConfirmSubmit, ...grid }: Omit<GridProps, "onPick"> & {
  clock: ReactNode;
  answeredCount: number;
  unansweredCount: number;
  setCurrentIdx: (value: number) => void;
  setConfirmSubmit: (open: boolean) => void;
}) {
  return (
    <aside className="hidden max-h-[calc(100dvh-114px)] flex-col rounded-2xl border border-slate-200 bg-white p-5 lg:sticky lg:top-[90px] lg:flex">
      {clock}
      <div className="mt-4 shrink-0"><AnswerCounts done={answeredCount} doubt={grid.flagged.size} empty={unansweredCount} /></div>
      <QuestionGrid {...grid} onPick={grid.setCurrentIdx} className="mt-4 flex-1" />
      <button type="button" onClick={() => setConfirmSubmit(true)}
        className={`mt-4 h-11 w-full shrink-0 rounded-full text-[13.5px] font-semibold transition-colors ${
          unansweredCount === 0 ? "bg-maroon-600 text-white hover:bg-maroon-700" : "border border-slate-300 text-slate-700 hover:border-slate-400 hover:bg-slate-50"
        }`}>
        Selesai dan kumpulkan
      </button>
      <p className="mt-3 shrink-0 text-center text-[11.5px] text-slate-500">A–E pilih · ←/→ pindah · R ragu</p>
    </aside>
  );
}
