"use client";

import { QuestionContent } from "@/components/QuestionContent";
import type { BankQuestion } from "@/lib/tryout/taxonomy";

type Previewable = Pick<BankQuestion, "category" | "stem" | "imageUrl" | "options" | "explanation" | "quickTip" | "reference">;

/** `answers` memperlihatkan kunci, poin, dan pembahasan seperti halaman hasil; tanpa itu seperti ruang ujian. */
export function QuestionPreview({ q, answers }: { q: Previewable; answers: boolean }) {
  return (
    <div className="text-ink">
      <QuestionContent text={q.stem || "Teks soal akan tampil di sini."} imageUrl={q.imageUrl} className="text-[13px] wrap-anywhere" />
      <ul className={q.options.some((o) => Boolean(o.imageUrl)) ? "mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5" : "mt-5 space-y-2"}>
        {q.options.map((o) => {
          const best = answers && o.score === 5;
          const isImgGrid = q.options.some((x) => Boolean(x.imageUrl));
          return (
            <li key={o.key} className={`rounded-xl border px-3 py-2 text-[12.5px] ${best ? "border-emerald-300 bg-emerald-50" : "border-line bg-white"}`}>
              {isImgGrid ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[11.5px] font-semibold ${
                        best ? "bg-emerald-700 text-white" : "border border-slate-300 text-slate-600"
                      }`}
                    >
                      {o.key}
                    </span>
                    {answers && best && <span className="text-[11px] font-semibold text-emerald-700">Kunci</span>}
                  </div>
                  <QuestionContent text={o.text} imageUrl={o.imageUrl} compact className="w-full" />
                </div>
              ) : (
                <>
                  <div className="flex items-start gap-3">
                    <span
                      className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[11.5px] font-semibold ${
                        best ? "bg-emerald-700 text-white" : "border border-slate-300 text-slate-600"
                      }`}
                    >
                      {o.key}
                    </span>
                    <QuestionContent text={o.text || "…"} imageUrl={o.imageUrl} compact className="min-w-0 flex-1 wrap-anywhere" />
                    {answers && (q.category === "TKP" || best) && (
                      <span className="shrink-0 text-[11.5px] font-medium text-slate-600 tabular-nums">{q.category === "TKP" ? `${o.score} poin` : "Kunci"}</span>
                    )}
                  </div>
                  {answers && o.rationale && <p className="mt-1.5 pl-9 text-[12.5px] text-muted">{o.rationale}</p>}
                </>
              )}
            </li>
          );
        })}
      </ul>
      {answers && (
        <div className="mt-5 border-t border-line pt-4 text-[12.5px]">
          <h3 className="font-semibold">Pembahasan</h3>
          <QuestionContent text={q.explanation || "Pembahasan akan tampil di sini."} className="mt-1.5 text-slate-700 wrap-anywhere" />
          {q.quickTip && (
            <div className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-amber-950">
              <p className="text-[12.5px] font-semibold">Trik cepat</p>
              <QuestionContent text={q.quickTip} />
            </div>
          )}
          {q.reference && <p className="mt-3 text-[12.5px] text-muted">Referensi: {q.reference}</p>}
        </div>
      )}
    </div>
  );
}
