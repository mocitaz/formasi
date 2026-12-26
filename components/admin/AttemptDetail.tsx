"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Clock3, TriangleAlert, XCircle } from "lucide-react";
import { QuestionContent } from "@/components/QuestionContent";
import { UserAvatar } from "@/components/UserAvatar";
import { num, tanggalJam } from "@/lib/format";
import type { AdminAttemptDetail } from "@/app/api/admin/sessions/route";
import { AttemptButtons, type ParticipantAction } from "./ParticipantActions";
import { Button, Dialog, Segmented } from "./ui";

export const fmtDuration = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}d`;
};

const card = "rounded-2xl border border-black/[0.06] bg-white";

/** Panel samping: hasil, ambang, peta nomor, subtopik lemah, lalu soal yang keliru. */
export function AttemptDetail({ detail, onClose, onAction }: {
  detail: AdminAttemptDetail;
  onClose: () => void;
  onAction: (action: ParticipantAction) => void;
}) {
  const { attempt, categoryBreakdown, wrongItems, passing } = detail;
  const [filter, setFilter] = useState<"ALL" | "WRONG" | "UNANSWERED">("ALL");
  const byNumber = new Map(wrongItems.map((w) => [w.number, w]));
  const shown = wrongItems.filter((w) => filter === "ALL" || (filter === "UNANSWERED") === (w.status === "UNANSWERED"));
  const empty = wrongItems.filter((w) => w.status === "UNANSWERED").length;
  const weak = [...wrongItems.reduce((m, w) => m.set(w.subTopic, (m.get(w.subTopic) ?? 0) + 1), new Map<string, number>())]
    .sort((a, b) => b[1] - a[1]).slice(0, 5);
  const who = { name: attempt.userName, packageTitle: attempt.packageTitle };

  return (
    <Dialog
      side
      width="max-w-3xl"
      title="Detail tryout"
      onClose={onClose}
      footer={
        <>
          <span className="mr-auto">
            <AttemptButtons
              ranked={attempt.ranked}
              rankExcluded={attempt.rankExcluded}
              onReopen={() => onAction({ action: "reopen", email: attempt.userEmail, packageId: attempt.packageId, ...who })}
              onRank={(excluded) => onAction({ action: "rank", attemptId: attempt.id, excluded, ...who })}
            />
          </span>
          <Button variant="dark" onClick={onClose}>Tutup</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="relative overflow-hidden rounded-2xl bg-maroon-800 p-4 text-white sm:p-5">
          <div aria-hidden className="absolute inset-y-0 right-0 w-[40%] bg-maroon-600 [clip-path:polygon(28%_0,100%_0,100%_100%,0_100%)]" />
          <div className="relative flex items-center gap-3.5">
            <UserAvatar name={attempt.userName} avatarUrl={detail.avatarUrl} size="md" />
            <div className="min-w-0 flex-1">
              <Link href={`/admin?tab=pengguna&q=${encodeURIComponent(attempt.userEmail)}`} title={attempt.userName} className="flex w-fit max-w-full items-center gap-1 text-[15px] font-bold hover:underline">
                <span className="truncate">{attempt.userName}</span> <ArrowUpRight aria-hidden size={14} className="shrink-0" />
              </Link>
              <p className="truncate text-[12px] text-maroon-50">{attempt.packageTitle}</p>
              <p className="truncate text-[11.5px] text-maroon-100">{tanggalJam(attempt.submittedAt)}{attempt.instansiNama && ` · ${attempt.instansiNama}`}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[34px] leading-none font-bold tracking-[-0.04em] tabular-nums">{num(attempt.scoreTotal)}</p>
              {attempt.examType !== "SKB" && <p className="mt-1 text-[11.5px] font-semibold text-maroon-50">{attempt.passedPg ? "Lolos PG" : "Belum lolos PG"}</p>}
            </div>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-slate-100 sm:grid-cols-4">
          {[
            ["Waktu", fmtDuration(attempt.durationSec)],
            ["Per soal", `${detail.avgSecPerQuestion} dtk`],
            ["Salah / kosong", `${num(wrongItems.length - empty)} / ${num(empty)}`],
            ["Pindah tab", attempt.tabSwitches === null ? "–" : `${num(attempt.tabSwitches)}×`],
          ].map(([k, v]) => (
            <div key={k} className="bg-surface px-3.5 py-3">
              <dt className="text-[11px] text-slate-500">{k}</dt>
              <dd className="mt-0.5 text-[17px] font-semibold text-slate-900 tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>

        <p className="text-[12px] text-slate-500">
          {attempt.ranked ? "Masuk peringkat." : attempt.rankExcluded ? "Dikeluarkan dari peringkat." : "Tidak masuk peringkat."}
        </p>
        {detail.speedFlag === "FAST_SUSPECT" && (
          <p className="flex items-center gap-2 rounded-2xl bg-amber-50 px-4 py-2.5 text-[12.5px] font-medium text-amber-950">
            <TriangleAlert aria-hidden className="size-4 shrink-0 text-amber-600" /> Rata-rata di bawah 12 detik per soal, kemungkinan asal klik.
          </p>
        )}

        <section className={`${card} p-4`}>
          <h3 className="text-[13px] font-semibold text-slate-900">Skor per subtes</h3>
          {passing && <p className="text-[11.5px] text-slate-500">{passing.rule}</p>}
          <div className="mt-3 space-y-3">
            {categoryBreakdown.map((c) => {
              const max = Math.max(1, c.total * 5);
              const min = passing?.min[c.category as "TWK" | "TIU" | "TKP"];
              return (
                <div key={c.category}>
                  <div className="flex justify-between text-[12px]">
                    <b className="text-slate-900">{c.category}</b>
                    <span className="text-slate-500 tabular-nums">
                      <b className={min && c.score < min ? "text-maroon-700" : "text-slate-900"}>{c.score}</b> / {max}{min ? ` · ambang ${min}` : ""}
                    </span>
                  </div>
                  <div className="relative mt-1 h-2 rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-maroon-600" style={{ width: `${(c.score / max) * 100}%` }} />
                    {min && <span aria-hidden className="absolute -top-0.5 h-3 w-0.5 rounded bg-slate-900" style={{ left: `${(min / max) * 100}%` }} />}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">Benar {c.correct} · salah {c.wrong} · kosong {c.unanswered}</p>
                </div>
              );
            })}
          </div>
        </section>

        <div className="grid items-stretch gap-4 sm:grid-cols-2">
          <section className={`${card} p-4`}>
            <h3 className="text-[13px] font-semibold text-slate-900">Peta jawaban</h3>
            <div className="mt-3 grid max-h-44 grid-cols-10 gap-1 overflow-y-auto">
              {Array.from({ length: attempt.totalQuestions }, (_, i) => {
                const w = byNumber.get(i + 1);
                const tone = !w ? "bg-emerald-100 text-emerald-800" : w.status === "UNANSWERED" ? "bg-slate-100 text-slate-400" : "bg-maroon-100 text-maroon-800";
                return (
                  <button key={i} type="button" disabled={!w} title={!w ? "Benar" : w.status === "UNANSWERED" ? "Kosong" : "Salah"}
                    onClick={() => { setFilter("ALL"); requestAnimationFrame(() => document.getElementById(`soal-${i + 1}`)?.scrollIntoView({ behavior: "smooth", block: "center" })); }}
                    className={`grid aspect-square place-items-center rounded-md text-[10px] font-semibold tabular-nums ${tone}`}>
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] text-slate-500">Hijau benar · marun salah · abu kosong</p>
          </section>
          <section className={`${card} p-4`}>
            <h3 className="text-[13px] font-semibold text-slate-900">Subtopik terlemah</h3>
            {weak.length === 0 ? <p className="mt-3 text-[12.5px] text-slate-500">Semua dijawab optimal.</p> : (
              <ul className="mt-3 space-y-2">
                {weak.map(([topic, n]) => (
                  <li key={topic} className="flex items-center justify-between gap-3 text-[12.5px]">
                    <span className="truncate text-slate-700">{topic}</span>
                    <b className="shrink-0 rounded-md bg-maroon-50 px-2 py-0.5 text-[11.5px] text-maroon-700 tabular-nums">{num(n)}</b>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-slate-900">Salah dan kosong</h3>
            <Segmented label="Saring soal" value={filter} onChange={setFilter}
              options={[{ value: "ALL", label: `Semua ${wrongItems.length}` }, { value: "WRONG", label: `Salah ${wrongItems.length - empty}` }, { value: "UNANSWERED", label: `Kosong ${empty}` }]} />
          </div>
          <ul className="mt-3 space-y-3">
            {shown.map((w) => (
              <li key={w.questionId} id={`soal-${w.number}`} className={`${card} p-4`}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                  <span className="text-slate-500"><b className="text-slate-900">No. {w.number}</b> · {w.category} · {w.subTopic}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-maroon-700">
                    {w.status === "UNANSWERED" ? <><Clock3 className="size-3" /> Kosong</> : w.status === "SUBOPTIMAL_TKP" ? `Poin ${w.userScore}/5` : <><XCircle className="size-3" /> Salah</>}
                  </span>
                </div>
                <QuestionContent text={w.stem} className="mt-2 text-[13px] leading-relaxed text-slate-900" />
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-xl bg-maroon-50/70 px-3 py-2 text-[12px]">
                    <p className="font-semibold text-maroon-700">Dijawab: {w.userKey ? `${w.userKey} (${w.userScore} poin)` : "kosong"}</p>
                    {w.userText && <p className="mt-0.5 line-clamp-2 text-slate-600">{w.userText}</p>}
                  </div>
                  <div className="rounded-xl bg-emerald-50/70 px-3 py-2 text-[12px]">
                    <p className="font-semibold text-emerald-700">Kunci: {w.bestKey} ({w.bestScore} poin)</p>
                    <p className="mt-0.5 line-clamp-2 text-slate-600">{w.bestText}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Dialog>
  );
}
