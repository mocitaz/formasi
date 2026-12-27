"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Flag } from "lucide-react";
import { QuestionContent } from "@/components/QuestionContent";
import { AnswerCounts, numberTone } from "@/components/exam/ExamNavigation";
import type { ExamAnswers } from "@/lib/tryout/exam-draft";
import type { SafeQuestion } from "@/lib/tryout/taxonomy";

type Filter = "all" | "empty" | "doubt" | "done";

const NAMES: Record<string, string> = {
  TWK: "Tes Wawasan Kebangsaan",
  TIU: "Tes Intelegensia Umum",
  TKP: "Tes Karakteristik Pribadi",
  SKB: "Seleksi Kompetensi Bidang",
};

/** Layar review sebelum jawaban dikumpulkan. Waktu tetap tampil: di kotak kanan (desktop) atau bar atas (HP). */
export function SubmitReview({ clock, questions, answers, flagged, submitting, disabled, onBack, onJump, onConfirm }: {
  clock: ReactNode;
  questions: SafeQuestion[];
  answers: ExamAnswers;
  flagged: Set<string>;
  submitting: boolean;
  disabled: boolean;
  onBack: () => void;
  onJump: (index: number) => void;
  onConfirm: () => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, []);

  const isDone = (q: SafeQuestion) => Boolean(answers[q.id]?.selected);
  const answered = questions.filter(isDone).length;
  const empty = questions.length - answered;
  const matches: Record<Filter, (q: SafeQuestion) => boolean> = {
    all: () => true, empty: (q) => !isDone(q), doubt: (q) => flagged.has(q.id), done: isDone,
  };
  const filters = [
    ["all", "Semua", questions.length], ["empty", "Belum dijawab", empty], ["doubt", "Ragu", flagged.size], ["done", "Terjawab", answered],
  ] as const;
  const numbered = questions.map((q, index) => ({ q, index }));
  const shown = numbered.filter(({ q }) => matches[filter](q));
  const categories = [...new Set(questions.map((q) => q.category))];
  const tone = (q: SafeQuestion) => numberTone(flagged.has(q.id), isDone(q));

  const actions = (
    <>
      <button type="button" onClick={onConfirm} disabled={disabled || submitting} className="inline-flex h-12 min-w-0 flex-1 items-center justify-center rounded-full bg-maroon-600 px-4 text-sm font-semibold text-white hover:bg-maroon-700 disabled:opacity-60 lg:h-11 lg:w-full lg:flex-none">
        {submitting ? "Menghitung skor…" : "Ya, kumpulkan"}
      </button>
      <button type="button" onClick={onBack} disabled={submitting} className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60 lg:h-11 lg:w-full">
        Cek lagi
      </button>
    </>
  );

  return (
    <div className="grid w-full items-start gap-x-14 gap-y-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-7 lg:pb-14">
        <header>
          <h1 ref={heading} tabIndex={-1} className="text-[22px] leading-snug font-semibold tracking-tight focus:outline-none">Periksa jawabanmu</h1>
          <p className="mt-1 text-[13.5px] leading-relaxed text-slate-500">Setelah dikumpulkan, jawaban tidak bisa diubah lagi.</p>
          <div className="mt-5 max-w-xs lg:hidden"><AnswerCounts done={answered} doubt={flagged.size} empty={empty} /></div>
        </header>

        <div role="group" aria-label="Saring soal" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
          {filters.map(([key, label, count]) => (
            <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}
              className={`min-h-10 shrink-0 rounded-full border px-4 text-[13px] font-medium ${filter === key ? "border-maroon-600 bg-maroon-600 text-white" : "border-slate-200 text-slate-600 hover:border-slate-400"}`}>
              {label} <span className="tabular-nums opacity-70">{count}</span>
            </button>
          ))}
        </div>

        {categories.map((category) => {
          const list = shown.filter(({ q }) => q.category === category);
          if (!list.length) return null;
          const all = questions.filter((q) => q.category === category);
          return (
            <section key={category}>
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <h2 className="text-[14px] font-semibold tracking-tight"><span className="text-maroon-700">{category}</span> · {NAMES[category] ?? category}</h2>
                <span className="shrink-0 text-xs text-slate-500 tabular-nums">{all.filter(isDone).length}/{all.length} dijawab</span>
              </div>
              <ul className="divide-y divide-slate-100 border-y border-slate-200">
                {list.map(({ q, index }) => {
                  const picked = q.options.find((o) => o.key === answers[q.id]?.selected);
                  return (
                    <li key={q.id} className="relative flex min-w-0 gap-3.5 py-3.5 hover:bg-slate-50">
                      <span className={`grid size-9 shrink-0 place-items-center rounded-lg text-[12.5px] font-medium tabular-nums ${tone(q)}`}>{index + 1}</span>
                      <div className="min-w-0 flex-1">
                        <QuestionContent locked brief text={q.stem} className="line-clamp-2 text-[13.5px] leading-5 text-slate-700" />
                        <div className="mt-1.5 flex items-center gap-2 text-[12.5px]">
                          {picked ? (
                            <>
                              <span className="shrink-0 font-semibold text-maroon-700">{picked.key}</span>
                              <QuestionContent locked text={picked.text || "Jawaban bergambar"} className="line-clamp-1 min-w-0 text-slate-500" />
                            </>
                          ) : <span className="text-slate-500">Belum dijawab</span>}
                          {flagged.has(q.id) && <Flag aria-label="Ditandai ragu" className="ml-auto size-3.5 shrink-0 fill-amber-400 text-amber-500" />}
                        </div>
                      </div>
                      <button type="button" onClick={() => onJump(index)} aria-label={`Buka soal ${index + 1}`} className="absolute inset-0" />
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        {!shown.length && <p className="border-y border-slate-200 py-10 text-center text-[13.5px] text-slate-500">Tidak ada soal di saringan ini.</p>}
      </div>

      <aside className="hidden max-h-[calc(100dvh-114px)] flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 lg:sticky lg:top-[90px] lg:flex">
        {clock}
        <AnswerCounts done={answered} doubt={flagged.size} empty={empty} />
        <div className="-mx-1 grid min-h-0 flex-1 grid-cols-8 content-start gap-1 overflow-y-auto p-1">
          {numbered.map(({ q, index }) => (
            <button key={q.id} type="button" onClick={() => onJump(index)} aria-label={`Soal ${index + 1}`} className={`h-7 rounded-md text-[11px] font-medium tabular-nums ${tone(q)}`}>
              {index + 1}
            </button>
          ))}
        </div>
        {empty > 0 && <p className="text-[12.5px] leading-relaxed text-amber-800">Masih ada <strong>{empty} soal</strong> yang belum dijawab.</p>}
        {actions}
      </aside>

      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-slate-200 bg-white px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 lg:hidden">{actions}</div>
    </div>
  );
}
