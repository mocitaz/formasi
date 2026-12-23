import type { SafeQuestion } from "@/lib/tryout/taxonomy";
import type { ExamAnswers } from "@/lib/tryout/exam-draft";
import { fmtClock } from "@/components/exam/clock";

type Props = {
  isTimeCritical: boolean;
  isTimeWarning: boolean;
  remainingSec: number;
  progressPct: number;
  answeredCount: number;
  unansweredCount: number;
  questions: SafeQuestion[];
  flagged: Set<string>;
  answers: ExamAnswers;
  currentIdx: number;
  setCurrentIdx: (value: number) => void;
  setConfirmSubmit: (open: boolean) => void;
};

export function ExamNavigation({
  isTimeCritical, isTimeWarning, remainingSec, progressPct, answeredCount,
  unansweredCount, questions, flagged, answers, currentIdx,
  setCurrentIdx, setConfirmSubmit,
}: Props) {
  return (
    <aside className="hidden overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-[0_8px_28px_-20px_rgba(15,23,42,0.12)] lg:sticky lg:top-[76px] lg:block">
      {/* Blok Jam Digital Sisa Waktu */}
      <div
        className={`border-b px-5 py-4 ${
          isTimeCritical
            ? "border-maroon-200 bg-maroon-50/70"
            : isTimeWarning
              ? "border-amber-200 bg-amber-50/70"
              : "border-slate-100 bg-slate-50"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            Sisa Waktu Ujian
          </span>
          <span
            className={`font-mono text-[11px] font-semibold tabular-nums ${
              isTimeCritical ? "text-maroon-600" : isTimeWarning ? "text-amber-700" : "text-muted"
            }`}
          >
            {answeredCount}/{questions.length}
          </span>
        </div>
        <p
          className={`mt-1 font-mono text-[30px] font-bold leading-none tracking-[-0.03em] tabular-nums ${
            isTimeCritical ? "text-maroon-600" : isTimeWarning ? "text-amber-900" : "text-ink"
          }`}
        >
          {fmtClock(remainingSec)}
        </p>
      </div>

      <div className="p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-ink">Navigasi Soal</h2>
          <span className="font-mono text-[11px] text-muted tabular-nums">{progressPct}%</span>
        </div>

        {/* Ringkasan Status 3 Kolom */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-emerald-50/70 px-2.5 py-2 text-center">
            <p className="font-mono text-[15px] font-bold leading-none text-emerald-700 tabular-nums">{answeredCount}</p>
            <p className="mt-1 text-[10.5px] font-medium text-emerald-800/80">Terjawab</p>
          </div>
          <div className="rounded-xl bg-amber-50/80 px-2.5 py-2 text-center">
            <p className="font-mono text-[15px] font-bold leading-none text-amber-700 tabular-nums">{flagged.size}</p>
            <p className="mt-1 text-[10.5px] font-medium text-amber-800/80">Ragu</p>
          </div>
          <div className="rounded-xl bg-slate-100/80 px-2.5 py-2 text-center">
            <p className="font-mono text-[15px] font-bold leading-none text-slate-700 tabular-nums">{unansweredCount}</p>
            <p className="mt-1 text-[10.5px] font-medium text-slate-500">Belum</p>
          </div>
        </div>

        {/* Grid Nomor 5 Kolom */}
        <div className="-mx-1.5 mt-3 grid max-h-[300px] grid-cols-5 gap-2 overflow-y-auto p-1.5">
          {questions.map((q, idx) => {
            const isAns = Boolean(answers[q.id]?.selected);
            const isFlg = flagged.has(q.id);
            const isCur = idx === currentIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`h-9 rounded-lg border font-mono text-[12px] font-bold tabular-nums transition-all ${
                  isFlg
                    ? "border-amber-400 bg-amber-400 text-amber-950"
                    : isAns
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-200/90 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50"
                } ${isCur ? "ring-2 ring-maroon-600 ring-offset-2 ring-offset-white" : ""}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Tombol Selesai di Bawah Navigasi */}
        <button
          type="button"
          onClick={() => setConfirmSubmit(true)}
          className={`mt-4 inline-flex h-10 w-full items-center justify-center rounded-full text-[13px] font-semibold text-white transition-colors ${
            unansweredCount === 0
              ? "bg-maroon-600 hover:bg-maroon-700"
              : "bg-slate-900 hover:bg-slate-800"
          }`}
        >
          Selesai &amp; Kumpulkan
        </button>

        {/* Footer Pintasan */}
        <div className="mt-3 text-center text-[11px] text-slate-400">
          <span className="font-mono font-semibold text-slate-600">A–E</span> pilih ·{" "}
          <span className="font-mono font-semibold text-slate-600">←/→</span> pindah ·{" "}
          <span className="font-mono font-semibold text-slate-600">R</span> ragu
        </div>
      </div>
    </aside>
  );
}
