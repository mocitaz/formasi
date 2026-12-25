"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Flag, Send } from "lucide-react";
import { QuestionContent } from "@/components/QuestionContent";
import type { ExamAnswers } from "@/lib/tryout/exam-draft";
import type { SafeQuestion } from "@/lib/tryout/taxonomy";

type Filter = "all" | "empty" | "doubt" | "done";

const NAMES: Record<string, string> = {
  TWK: "Tes Wawasan Kebangsaan",
  TIU: "Tes Intelegensia Umum",
  TKP: "Tes Karakteristik Pribadi",
  SKB: "Seleksi Kompetensi Bidang",
};

/** Layar review sebelum jawaban dikumpulkan. Bar waktu ruang ujian tetap tampil di atasnya. */
export function SubmitReview({ questions, answers, flagged, submitting, disabled, onBack, onJump, onConfirm }: {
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
  const tone = (q: SafeQuestion) => flagged.has(q.id) ? "bg-amber-400 text-amber-950" : isDone(q) ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-600";

  const actions = (
    <>
      <button type="button" onClick={onConfirm} disabled={disabled || submitting} className="inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-maroon-600 px-4 text-sm font-semibold text-white hover:bg-maroon-700 disabled:opacity-60 lg:w-full lg:flex-none">
        <Send aria-hidden className="size-4" /> {submitting ? "Menghitung skor…" : "Ya, kumpulkan"}
      </button>
      <button type="button" onClick={onBack} disabled={submitting} className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60 lg:h-11 lg:w-full">
        <ArrowLeft aria-hidden className="size-4" /> Cek lagi
      </button>
    </>
  );

  return (
    <div className="grid w-full items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-4">
        <section className="rounded-[20px] bg-maroon-800 p-4 text-white sm:p-6">
          <h1 ref={heading} tabIndex={-1} className="text-xl font-bold tracking-tight focus:outline-none sm:text-2xl">Review jawabanmu</h1>
          <p className="mt-1 text-[13px] text-maroon-100">Periksa dulu sebelum dikumpulkan. Setelah dikumpulkan, jawaban tidak bisa diubah.</p>
          <dl className="mt-4 grid grid-cols-3 divide-x divide-white/20 rounded-2xl bg-white/10 py-3 text-center tabular-nums">
            {([["Terjawab", answered], ["Ragu", flagged.size], ["Belum", empty]] as const).map(([label, value]) => (
              <div key={label}>
                <dd className="text-2xl leading-tight font-bold sm:text-3xl">{value}</dd>
                <dt className="text-[11.5px] text-maroon-100">{label}</dt>
              </div>
            ))}
          </dl>
        </section>

        <div role="group" aria-label="Saring soal" className="flex gap-1.5 overflow-x-auto pb-1">
          {filters.map(([key, label, count]) => (
            <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}
              className={`min-h-10 shrink-0 rounded-full px-4 text-[13px] font-semibold ${filter === key ? "bg-maroon-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}>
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
              <div className="mb-2 flex items-baseline justify-between gap-2 px-1">
                <h2 className="text-[15px] font-semibold tracking-tight"><span className="text-maroon-700">{category}</span> · {NAMES[category] ?? category}</h2>
                <span className="shrink-0 text-xs text-slate-500 tabular-nums">{all.filter(isDone).length}/{all.length} dijawab</span>
              </div>
              <ul className="grid gap-2 xl:grid-cols-2">
                {list.map(({ q, index }) => {
                  const picked = q.options.find((o) => o.key === answers[q.id]?.selected);
                  return (
                    <li key={q.id} className="relative flex min-w-0 gap-3 rounded-2xl bg-white p-3 shadow-[0_3px_18px_#401a2008] hover:ring-2 hover:ring-maroon-200">
                      <span className={`grid size-10 shrink-0 place-items-center rounded-xl text-[13px] font-bold tabular-nums ${tone(q)}`}>{index + 1}</span>
                      <div className="min-w-0 flex-1">
                        <QuestionContent locked brief text={q.stem} className="line-clamp-2 text-[12.5px] leading-5 text-slate-700" />
                        <div className="mt-1.5 flex items-center gap-1.5 text-[11.5px]">
                          {picked ? (
                            <>
                              <span className="shrink-0 rounded-md bg-maroon-50 px-1.5 py-0.5 font-bold text-maroon-700">{picked.key}</span>
                              <QuestionContent locked text={picked.text || "Jawaban bergambar"} className="line-clamp-1 min-w-0 text-slate-500" />
                            </>
                          ) : <span className="font-semibold text-slate-400">Belum dijawab</span>}
                          {flagged.has(q.id) && <Flag aria-label="Ditandai ragu" className="ml-auto size-3.5 shrink-0 fill-amber-400 text-amber-500" />}
                        </div>
                      </div>
                      <button type="button" onClick={() => onJump(index)} aria-label={`Buka soal ${index + 1}`} className="absolute inset-0 rounded-2xl" />
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        {!shown.length && <p className="rounded-2xl bg-white p-6 text-center text-[13px] text-slate-500">Tidak ada soal di saringan ini.</p>}
      </div>

      <aside className="hidden max-h-[calc(100dvh-104px)] flex-col gap-3 rounded-[20px] bg-white p-4 shadow-[0_3px_18px_#401a2008] lg:sticky lg:top-[88px] lg:flex">
        <h2 className="text-[13.5px] font-semibold">Peta jawaban</h2>
        <div className="-mx-1 grid min-h-0 flex-1 grid-cols-8 content-start gap-1 overflow-y-auto p-1">
          {numbered.map(({ q, index }) => (
            <button key={q.id} type="button" onClick={() => onJump(index)} aria-label={`Soal ${index + 1}`} className={`h-7 rounded-md text-[10.5px] font-bold tabular-nums ${tone(q)}`}>
              {index + 1}
            </button>
          ))}
        </div>
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
          {[["bg-emerald-600", "Terjawab"], ["bg-amber-400", "Ragu"], ["bg-slate-200", "Belum"]].map(([color, label]) => (
            <span key={label} className="inline-flex items-center gap-1"><span aria-hidden className={`size-2.5 rounded-sm ${color}`} />{label}</span>
          ))}
        </p>
        {empty > 0 && <p className="rounded-xl bg-amber-50 px-3 py-2 text-[12px] text-amber-900">Masih ada <strong>{empty} soal</strong> yang belum dijawab.</p>}
        {actions}
      </aside>

      <div className="sticky bottom-0 -mx-3 flex gap-2 bg-[#F3F5F9] px-3 py-3 lg:hidden">{actions}</div>
    </div>
  );
}
