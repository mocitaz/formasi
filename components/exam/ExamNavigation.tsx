import type { SafeQuestion } from "@/lib/tryout/taxonomy";
import type { ExamAnswers } from "@/lib/tryout/exam-draft";

type GridProps = {
  questions: SafeQuestion[];
  flagged: Set<string>;
  answers: ExamAnswers;
  currentIdx: number;
  onPick: (index: number) => void;
};

/** Tab subtes dan kotak nomor. Yang tampil hanya subtes dari soal yang sedang dibuka. */
export function QuestionGrid({ questions, flagged, answers, currentIdx, onPick, className = "" }: GridProps & { className?: string }) {
  const categories = [...new Set(questions.map((q) => q.category))];
  const active = questions[currentIdx]?.category;
  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      {categories.length > 1 && (
        <div role="group" aria-label="Subtes" className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1">
          {categories.map((category) => {
            const items = questions.filter((q) => q.category === category);
            const done = items.filter((q) => answers[q.id]?.selected).length;
            const on = category === active;
            return (
              <button key={category} type="button" aria-pressed={on}
                onClick={() => { if (!on) onPick(questions.findIndex((q) => q.category === category)); }}
                className={`rounded-xl py-1.5 transition-colors ${on ? "bg-white shadow-sm" : "hover:bg-white/60"}`}>
                <span className={`block text-[12.5px] font-bold ${on ? "text-maroon-700" : "text-slate-600"}`}>{category}</span>
                <span className="block text-[10.5px] text-slate-500 tabular-nums">{done}/{items.length}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className="-mx-1.5 mt-2 grid min-h-0 grid-cols-6 content-start gap-1.5 overflow-y-auto p-1.5">
        {questions.map((q, idx) => {
          if (q.category !== active) return null;
          const current = idx === currentIdx;
          return (
            <button key={q.id} type="button" onClick={() => onPick(idx)} aria-current={current ? "step" : undefined}
              aria-label={`Soal ${idx + 1}${flagged.has(q.id) ? ", ragu" : answers[q.id]?.selected ? ", terjawab" : ""}`}
              className={`h-9 rounded-lg text-[12px] font-bold tabular-nums max-lg:h-10 ${
                flagged.has(q.id) ? "bg-amber-400 text-amber-950" : answers[q.id]?.selected ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              } ${current ? "ring-2 ring-maroon-600 ring-offset-2" : ""}`}>
              {idx + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ExamNavigation({ answeredCount, unansweredCount, setConfirmSubmit, ...grid }: Omit<GridProps, "onPick"> & {
  answeredCount: number;
  unansweredCount: number;
  setCurrentIdx: (value: number) => void;
  setConfirmSubmit: (open: boolean) => void;
}) {
  return (
    <aside className="hidden max-h-[calc(100dvh-104px)] flex-col rounded-[20px] bg-white p-4 shadow-[0_3px_18px_#401a2008] lg:sticky lg:top-[88px] lg:flex">
      <dl className="mb-3 grid grid-cols-3 gap-2 text-center tabular-nums">
        {([["Terjawab", answeredCount, "bg-emerald-50 text-emerald-700"], ["Ragu", grid.flagged.size, "bg-amber-50 text-amber-700"], ["Belum", unansweredCount, "bg-slate-100 text-slate-700"]] as const).map(([label, value, tone]) => (
          <div key={label} className={`rounded-xl py-1.5 ${tone}`}>
            <dd className="text-[15px] leading-tight font-bold">{value}</dd>
            <dt className="text-[10.5px] font-medium">{label}</dt>
          </div>
        ))}
      </dl>

      <QuestionGrid {...grid} onPick={grid.setCurrentIdx} className="flex-1" />

      <button type="button" onClick={() => setConfirmSubmit(true)}
        className={`mt-3 inline-flex h-10 w-full shrink-0 items-center justify-center rounded-full text-[13px] font-semibold transition-colors ${
          unansweredCount === 0 ? "bg-maroon-600 text-white hover:bg-maroon-700" : "border border-slate-300 text-slate-700 hover:bg-slate-50"
        }`}>
        Selesai &amp; Kumpulkan
      </button>
      <p className="mt-2 shrink-0 text-center text-[11px] text-slate-400">
        <strong className="text-slate-600">A–E</strong> pilih · <strong className="text-slate-600">←/→</strong> pindah · <strong className="text-slate-600">R</strong> ragu
      </p>
    </aside>
  );
}
