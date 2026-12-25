import { Bookmark, BookmarkCheck, HelpCircle } from "lucide-react";
import { QuestionContent } from "@/components/QuestionContent";
import { markMistake, saveMistakesToLocal } from "./mistakes";
import type { ExamResult } from "./types";

export type ReviewFilter = "ALL" | "WRONG" | "TWK" | "TIU" | "TKP";

type Props = {
  result: ExamResult;
  isSkb: boolean;
  wrongCount: number;
  storageScope: string;
  reviewFilter: ReviewFilter;
  setReviewFilter: (filter: ReviewFilter) => void;
  bookmarked: Set<string>;
  setBookmarked: React.Dispatch<React.SetStateAction<Set<string>>>;
  onReport: (questionId: string) => void;
};

export function ExamReview({
  result, isSkb, wrongCount, storageScope, reviewFilter, setReviewFilter,
  bookmarked, setBookmarked, onReport,
}: Props) {
  const { attempt, questions: fullQuestions } = result;
  const filteredReview = fullQuestions.filter((q) => {
    const a = attempt.answers[q.id];
    if (reviewFilter === "WRONG") return (a?.score ?? 0) < 5;
    if (reviewFilter === "TWK" || reviewFilter === "TIU" || reviewFilter === "TKP") return q.category === reviewFilter;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(isSkb
            ? (["ALL", "WRONG"] as const)
            : (["ALL", "WRONG", "TWK", "TIU", "TKP"] as const)
          ).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setReviewFilter(f)}
              className={`h-8 rounded-full border px-3.5 text-[12px] font-semibold transition-colors ${
                reviewFilter === f
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200/85 bg-white text-muted hover:border-slate-300 hover:text-ink"
              }`}
            >
              {f === "ALL" ? `Semua (${fullQuestions.length})` : f === "WRONG" ? `Perlu Evaluasi (${wrongCount})` : f}
            </button>
          ))}
        </div>
        <span className="font-mono text-[11.5px] text-muted tabular-nums">
          {filteredReview.length} soal ditampilkan
        </span>
      </div>

      {filteredReview.map((q, i) => {
        const userAns = attempt.answers[q.id];
        const isSaved = bookmarked.has(q.id);
        const gotFull = (userAns?.score ?? 0) === 5;
        return (
          <article
            key={q.id}
            className="overflow-hidden rounded-[22px] border border-slate-200/85 bg-white shadow-[0_6px_22px_-18px_rgba(15,23,42,0.1)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#FAFAFB]/80 px-5 py-3.5 sm:px-6">
              <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                <span className="font-mono font-bold text-ink tabular-nums">Soal #{i + 1}</span>
                <span aria-hidden className="text-slate-300">·</span>
                <span className="font-mono text-[11.5px] font-bold uppercase tracking-[0.08em] text-maroon-600">
                  {q.category}
                </span>
                <span aria-hidden className="text-slate-300">·</span>
                <span className="font-medium text-muted">{q.subTopic}</span>
                <span aria-hidden className="text-slate-300">·</span>
                <span
                  className={`font-mono text-[11.5px] font-bold tabular-nums ${
                    gotFull ? "text-emerald-600" : "text-amber-700"
                  }`}
                >
                  +{userAns?.score ?? 0} poin
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    saveMistakesToLocal(
                      [{ question: q, lastSelected: userAns?.selected ?? null, savedAt: new Date().toISOString() }],
                      storageScope,
                    );
                    markMistake(q.id, false);
                    setBookmarked((s) => new Set(s).add(q.id));
                  }}
                  className={`inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[11.5px] font-semibold transition-colors ${
                    isSaved
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-white text-muted hover:border-slate-300 hover:text-ink"
                  }`}
                >
                  {isSaved ? <BookmarkCheck className="size-3.5" /> : <Bookmark className="size-3.5" />}
                  <span>{isSaved ? "Tersimpan" : "Buku Salah"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onReport(q.id)}
                  title="Laporkan kendala soal"
                  className="inline-flex h-8 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 text-[11.5px] font-medium text-muted transition-colors hover:border-maroon-200 hover:text-maroon-600"
                >
                  <HelpCircle className="size-3.5" />
                  <span className="hidden sm:inline">Laporkan</span>
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <div className="text-[14.5px] leading-relaxed text-ink">
                <QuestionContent text={q.stem} imageUrl={q.imageUrl} />
              </div>

              <ul className="mt-4 space-y-2">
                {q.options.map((opt) => {
                  const isUserPick = userAns?.selected === opt.key;
                  const isBest = opt.score === 5;
                  return (
                    <li
                      key={opt.key}
                      className={`rounded-xl border px-3.5 py-2.5 text-[13px] ${
                        isBest
                          ? "border-emerald-300/90 bg-emerald-50/50"
                          : isUserPick
                            ? "border-maroon-200 bg-maroon-50/50"
                            : "border-slate-100 bg-slate-50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded font-mono text-[11px] font-bold ${
                              isBest
                                ? "bg-emerald-600 text-white"
                                : isUserPick
                                  ? "bg-maroon-600 text-white"
                                  : "bg-white text-slate-600 ring-1 ring-slate-200"
                            }`}
                          >
                            {opt.key}
                          </span>
                          <QuestionContent text={opt.text} />
                        </div>
                        <span
                          className={`shrink-0 font-mono text-[11.5px] font-bold tabular-nums ${
                            isBest ? "text-emerald-700" : isUserPick ? "text-maroon-600" : "text-muted"
                          }`}
                        >
                          +{opt.score}{isUserPick ? " · Pilihanmu" : ""}
                        </span>
                      </div>
                      {opt.rationale && <p className="mt-1 pl-7 text-[12px] text-muted">{opt.rationale}</p>}
                    </li>
                  );
                })}
              </ul>

              <div className="mt-4 rounded-2xl border border-slate-200/75 bg-slate-50 p-4 text-[13px]">
                <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.1em] text-muted">
                  Pembahasan
                </p>
                <QuestionContent text={q.explanation} className="mt-1.5 text-ink/90" />
                {q.quickTip && (
                  <div className="mt-2.5 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3.5 py-2 text-[12.5px] text-amber-950">
                    <strong>Trik Cepat:</strong> <QuestionContent text={q.quickTip} className="inline" />
                  </div>
                )}
                {q.reference && <p className="mt-2 text-[11.5px] text-muted">Ref: {q.reference}</p>}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
