import { useEffect, useRef, useState } from "react";
import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Flag } from "lucide-react";
import { QuestionContent } from "@/components/QuestionContent";
import { ReportQuestionDialog } from "@/components/exam/ReportQuestionDialog";
import { NUMBER_TONE } from "@/components/exam/ExamNavigation";
import type { BankQuestion } from "@/lib/tryout/taxonomy";
import type { AttemptRecord } from "@/lib/tryout/runtime";
import { markMistake, saveMistakesToLocal } from "./mistakes";

type Filter = "ALL" | "WRONG" | BankQuestion["category"];

const TONE = { right: NUMBER_TONE.done, wrong: "bg-maroon-50 text-maroon-700", empty: NUMBER_TONE.empty };

/** Pembahasan satu soal per layar, dengan kotak nomor seperti di ruang ujian. */
export function ExamReview({ attempt, questions, storageScope }: { attempt: AttemptRecord; questions: BankQuestion[]; storageScope: string }) {
  const [filter, setFilter] = useState<Filter>("ALL");
  const [openId, setOpenId] = useState(questions[0]?.id);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [reporting, setReporting] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const numbers = useRef<HTMLDivElement>(null);

  const answerOf = (q: BankQuestion) => attempt.answers[q.id];
  const stateOf = (q: BankQuestion) => (answerOf(q)?.score === 5 ? "right" : answerOf(q)?.selected ? "wrong" : "empty");
  const matches = (q: BankQuestion, f: Filter) => f === "ALL" || (f === "WRONG" ? stateOf(q) !== "right" : q.category === f);
  const numbered = questions.map((q, i) => ({ q, number: i + 1 }));
  const shown = numbered.filter(({ q }) => matches(q, filter));
  const position = Math.max(0, shown.findIndex(({ q }) => q.id === openId));
  const current = shown[position];
  const categories = [...new Set(questions.map((q) => q.category))];
  const filters: [Filter, string][] = [
    ["ALL", "Semua"], ["WRONG", "Belum tepat"], ...(categories.length > 1 ? categories.map((c): [Filter, string] => [c, c]) : []),
  ];

  // Nomor yang dibuka selalu terlihat di deretnya, tanpa ikut menggeser halaman
  useEffect(() => {
    const box = numbers.current;
    const el = box?.querySelector<HTMLElement>("[aria-current]");
    if (!box || !el) return;
    const a = box.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    if (b.left < a.left || b.right > a.right) box.scrollLeft += b.left - a.left - (a.width - b.width) / 2;
    if (b.top < a.top || b.bottom > a.bottom) box.scrollTop += b.top - a.top - (a.height - b.height) / 2;
  }, [openId, filter]);

  function open(id: string) {
    setOpenId(id);
    if ((top.current?.getBoundingClientRect().top ?? 0) < 0) top.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }

  return (
    <div ref={top} className="@container scroll-mt-20">
      <div role="group" aria-label="Saring soal" className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
        {filters.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={filter === key}
            onClick={() => { setFilter(key); const first = questions.find((q) => matches(q, key)); if (first) setOpenId(first.id); }}
            className={`min-h-10 shrink-0 rounded-full border px-4 text-[13px] font-medium transition-colors ${filter === key ? "border-maroon-600 bg-maroon-600 text-white" : "border-slate-200 text-slate-600 hover:border-slate-400"}`}>
            {label} <span className="tabular-nums opacity-70">{questions.filter((q) => matches(q, key)).length}</span>
          </button>
        ))}
      </div>

      {!current ? (
        <p role="status" className="py-14 text-center text-[13.5px] text-slate-500">{filter === "WRONG" ? "Semua jawabanmu tepat." : "Tidak ada soal di saringan ini."}</p>
      ) : (
        <div className="mt-6 grid grid-cols-1 items-start gap-x-16 gap-y-7 @4xl:grid-cols-[minmax(0,1fr)_300px]">
          <aside className="min-w-0 @4xl:sticky @4xl:top-20 @4xl:col-start-2 @4xl:rounded-2xl @4xl:border @4xl:border-slate-200 @4xl:p-5">
            <div ref={numbers} className="-m-1.5 flex gap-2 overflow-x-auto p-1.5 [scrollbar-width:none] @4xl:grid @4xl:max-h-[calc(100dvh-13rem)] @4xl:grid-cols-6 @4xl:gap-1.5 @4xl:overflow-y-auto">
              {shown.map(({ q, number }) => {
                const on = q.id === current.q.id;
                return (
                  <button key={q.id} type="button" onClick={() => open(q.id)} aria-current={on ? "step" : undefined}
                    aria-label={`Soal ${number}, ${{ right: "tepat", wrong: "belum tepat", empty: "kosong" }[stateOf(q)]}`}
                    className={`h-11 w-11 shrink-0 rounded-lg text-[12.5px] font-medium tabular-nums hover:brightness-95 @4xl:h-9 @4xl:w-auto ${TONE[stateOf(q)]} ${on ? "outline-2 outline-offset-1 outline-maroon-600" : ""}`}>
                    {number}
                  </button>
                );
              })}
            </div>
            <p className="mt-5 flex gap-4 text-[12px] text-slate-500 @max-4xl:hidden">
              {([["Tepat", TONE.right], ["Belum tepat", TONE.wrong], ["Kosong", TONE.empty]] as const).map(([label, tone]) => (
                <span key={label} className="flex items-center gap-1.5"><span aria-hidden className={`size-2.5 rounded-[3px] ${tone}`} />{label}</span>
              ))}
            </p>
          </aside>

          <article className="min-w-0 @4xl:col-start-1 @4xl:row-start-1">
            <Question key={current.q.id} question={current.q} number={current.number} selected={answerOf(current.q)?.selected ?? null} score={answerOf(current.q)?.score ?? 0}
              seconds={answerOf(current.q)?.timeSpentSec ?? 0} saved={saved.has(current.q.id)} onReport={() => setReporting(true)}
              onSave={() => {
                const { q } = current;
                saveMistakesToLocal([{ question: q, lastSelected: answerOf(q)?.selected ?? null, savedAt: new Date().toISOString() }], storageScope);
                markMistake(q.id, false);
                setSaved((s) => new Set(s).add(q.id));
              }} />
            <div className="mt-10 flex items-center justify-between gap-3 border-t border-slate-200 pt-5">
              <button type="button" disabled={position === 0} onClick={() => open(shown[position - 1].q.id)}
                className="-ml-3 inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium text-slate-600 hover:text-ink disabled:opacity-40">
                <ChevronLeft aria-hidden className="size-4" /> Sebelumnya
              </button>
              <button type="button" disabled={position === shown.length - 1} onClick={() => open(shown[position + 1].q.id)}
                className="inline-flex h-11 items-center gap-1.5 rounded-full bg-maroon-600 px-5 text-[13.5px] font-semibold text-white hover:bg-maroon-700 disabled:opacity-40">
                Selanjutnya <ChevronRight aria-hidden className="size-4" />
              </button>
            </div>
          </article>
        </div>
      )}
      {reporting && current && <ReportQuestionDialog questionId={current.q.id} number={current.number} onClose={() => setReporting(false)} />}
    </div>
  );
}

function Question({ question: q, number, selected, score, seconds, saved, onSave, onReport }: {
  question: BankQuestion;
  number: number;
  selected: string | null;
  score: number;
  seconds: number;
  saved: boolean;
  onSave: () => void;
  onReport: () => void;
}) {
  // TKP tidak punya satu kunci: setiap pilihan bernilai 1 sampai 5
  const graded = q.category === "TKP";
  const image = q.options.some((o) => Boolean(o.imageUrl));
  const action = "inline-flex min-h-10 items-center gap-1.5 rounded-full px-2.5 text-[12.5px] font-medium text-slate-500 hover:bg-slate-100 hover:text-ink";
  return (
    <>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12.5px] text-slate-500"><span className="font-semibold text-maroon-700">{q.category}</span> · {q.subTopic}</p>
          <h2 className="mt-1 text-[18px] leading-snug font-semibold tracking-tight">
            Soal {number}
            <span className={`ml-2.5 text-[13px] font-medium tracking-normal tabular-nums ${score === 5 ? "text-emerald-700" : "text-slate-500"}`}>{score} poin · {seconds} detik</span>
          </h2>
        </div>
        <div className="-mr-2.5 flex shrink-0">
          <button type="button" onClick={onSave} disabled={saved} aria-label={saved ? "Tersimpan di Buku Salah" : "Simpan ke Buku Salah"} className={`${action} ${saved ? "text-emerald-700" : ""}`}>
            {saved ? <BookmarkCheck aria-hidden className="size-4" /> : <Bookmark aria-hidden className="size-4" />}
            <span className="max-sm:hidden">{saved ? "Tersimpan" : "Simpan"}</span>
          </button>
          <button type="button" onClick={onReport} aria-label="Laporkan soal ini" className={action}>
            <Flag aria-hidden className="size-4" /><span className="max-sm:hidden">Laporkan</span>
          </button>
        </div>
      </header>

      <QuestionContent text={q.stem} imageUrl={q.imageUrl} className="mt-5 text-[14.5px] text-ink" />

      <ul className={image ? "mt-7 grid grid-cols-2 gap-3 sm:grid-cols-5" : "mt-7 space-y-2.5"}>
        {q.options.map((opt) => {
          const best = opt.score === 5;
          const picked = selected === opt.key;
          const label = [best && !graded && "Kunci", picked && "Jawabanmu", graded && `${opt.score} poin`].filter(Boolean).join(" · ");
          return (
            <li key={opt.key} className={`rounded-xl border text-[14px] ${image ? "flex flex-col p-3" : "flex items-start gap-3.5 px-3.5 py-3"} ${
              best ? "border-emerald-600 bg-emerald-50/50" : picked ? "border-maroon-600 bg-maroon-50/50" : "border-slate-200"}`}>
              <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[12.5px] font-semibold ${best ? "bg-emerald-600 text-white" : picked ? "bg-maroon-600 text-white" : "border border-slate-300 text-slate-600"}`}>
                {opt.key}
              </span>
              <div className={`min-w-0 flex-1 ${image ? "mt-1" : "self-center"}`}>
                <QuestionContent text={opt.text} imageUrl={opt.imageUrl} compact />
                {label && <p className={`mt-1 text-[12px] font-medium ${best ? "text-emerald-700" : picked ? "text-maroon-700" : "text-slate-500"}`}>{label}</p>}
                {opt.rationale && !image && <p className="mt-1 text-[12.5px] leading-relaxed text-slate-500">{opt.rationale}</p>}
              </div>
            </li>
          );
        })}
      </ul>

      <section className="mt-8 border-t border-slate-200 pt-6 text-[14px] leading-relaxed text-slate-700">
        <h3 className="font-semibold text-ink">Pembahasan</h3>
        <QuestionContent text={q.explanation} className="mt-2" />
        {q.quickTip && (
          <>
            <h3 className="mt-6 font-semibold text-ink">Trik cepat</h3>
            <QuestionContent text={q.quickTip} className="mt-2" />
          </>
        )}
        {q.reference && <p className="mt-6 text-[12.5px] text-slate-500">Referensi: {q.reference}</p>}
      </section>
    </>
  );
}
