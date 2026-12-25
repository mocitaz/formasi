"use client";

import { useMemo, useState } from "react";
import { Flag } from "lucide-react";
import { num } from "@/lib/format";
import { MIN_SAMPLE, type ItemAnalysis as Analysis, type ItemVerdict } from "@/lib/tryout/item-analysis";
import type { BankQuestion } from "@/lib/tryout/taxonomy";
import { heroPrimary, PageHero } from "./PageHero";
import type { Tone } from "./labels";
import { Badge, Button, Empty, paginate, Pagination, Panel, PanelHeader } from "./ui";
import { withoutTables } from "@/lib/tryout/table";

const VERDICT: Record<ItemVerdict, { label: string; tone: Tone; hint: string }> = {
  KEY_SUSPECT: { label: "Kunci dicurigai", tone: "red", hint: "Peserta skor tertinggi pun lebih banyak memilih opsi lain." },
  TOO_HARD: { label: "Terlalu sulit", tone: "amber", hint: "Kurang dari 10% peserta menjawab benar." },
  TOO_EASY: { label: "Terlalu mudah", tone: "neutral", hint: "Lebih dari 95% peserta menjawab benar." },
  WEAK: { label: "Tidak membedakan", tone: "amber", hint: "Peserta skor rendah lebih sering benar daripada peserta skor tinggi." },
};
const PAGE_SIZE = 20;

export function ItemAnalysis({
  initial,
  questions,
  onOpenQuestion,
  onSwitch,
}: {
  onSwitch: () => void;
  initial: Analysis;
  questions: Pick<BankQuestion, "id" | "category" | "stem" | "subTopic">[];
  onOpenQuestion: (id: string) => void;
}) {
  const data = initial;
  const [view, setView] = useState<"flagged" | "keys" | "all">("flagged");
  const [pageNo, setPageNo] = useState(1);
  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  const flagged = data.items.filter((i) => i.verdicts.length > 0);
  const keySuspectCount = flagged.filter((i) => i.verdicts.includes("KEY_SUSPECT")).length;
  const order: ItemVerdict[] = ["KEY_SUSPECT", "TOO_HARD", "WEAK", "TOO_EASY"];
  const waiting = data.items.filter((i) => i.sample < MIN_SAMPLE);
  const closest = waiting.length ? MIN_SAMPLE - Math.max(...waiting.map((i) => i.sample)) : 0;
  const list =
    view === "keys" ? flagged.filter((i) => i.verdicts.includes("KEY_SUSPECT"))
    : view === "flagged"
      ? [...flagged].sort((a, b) => order.indexOf(a.verdicts[0]) - order.indexOf(b.verdicts[0]))
      : [...data.items].sort((a, b) => a.correctPct - b.correctPct);
  const { rows, page, pages } = paginate(list, pageNo, PAGE_SIZE);

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHero
        eyebrow="Kualitas soal"
        title={flagged.length ? `${num(flagged.length)} soal perlu diperiksa` : "Belum ada soal yang janggal"}
        detail={`Dinilai dari pengerjaan Mode Ujian, minimal ${MIN_SAMPLE} peserta per soal.`}
        art="korpri-duo"
        actions={<button type="button" className={heroPrimary} onClick={onSwitch}><Flag aria-hidden className="size-4" /> Laporan peserta</button>}
        stats={[
          { label: "Perlu diperiksa", value: num(flagged.length), note: "klik untuk melihat", warn: flagged.length > 0, active: view === "flagged", onClick: () => { setView("flagged"); setPageNo(1); } },
          { label: "Kunci dicurigai", value: num(keySuspectCount), note: "prioritas pertama", warn: keySuspectCount > 0, active: view === "keys", onClick: () => { setView("keys"); setPageNo(1); } },
          { label: "Soal teranalisis", value: num(data.items.length), note: "klik untuk semua", active: view === "all", onClick: () => { setView("all"); setPageNo(1); } },
          { label: "Sampel", value: num(data.attempts), note: "pengerjaan terbaru" },
        ]}
      />

      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {order.map((v) => (
          <li key={v} className="rounded-[20px] bg-white p-4 shadow-[0_3px_18px_#401a2008]">
            <div className="flex items-baseline justify-between gap-2">
              <Badge tone={VERDICT[v].tone}>{VERDICT[v].label}</Badge>
              <b className="text-[22px] font-semibold tracking-[-0.03em] text-slate-900 tabular-nums">{num(flagged.filter((i) => i.verdicts.includes(v)).length)}</b>
            </div>
            <p className="mt-2.5 text-[12px] leading-5 text-slate-500">{VERDICT[v].hint}</p>
          </li>
        ))}
      </ul>

      <Panel>
        <PanelHeader title={view === "all" ? "Semua soal teranalisis" : view === "keys" ? "Kunci dicurigai" : "Perlu diperiksa"} desc="Hasil diperbarui tiap 5 menit." />
        {(data.items.length === 0 || waiting.length > 0) && (
          <p className="border-b border-black/[0.05] bg-slate-50 px-5 py-3 text-[12.5px] text-slate-600 sm:px-6">
            {data.items.length === 0
              ? `Belum ada pengerjaan Mode Ujian yang bisa dinilai. Tiap soal butuh ${MIN_SAMPLE} pengerjaan.`
              : `${num(waiting.length)} soal belum cukup data. Yang paling dekat butuh ${num(closest)} pengerjaan lagi.`}
          </p>
        )}
        {rows.length === 0 ? (
          <Empty title={data.items.length === 0 ? "Belum ada soal yang dikerjakan" : "Tidak ada soal yang perlu diperiksa"} />
        ) : (
          <ul className="divide-y divide-black/[0.05]">
            {rows.map((it) => {
              const q = byId.get(it.questionId);
              if (!q) return null;
              return (
                <li
                  key={it.questionId}
                  className="flex flex-wrap items-center gap-x-6 gap-y-4 px-5 py-4.5 transition-colors hover:bg-slate-50 sm:px-6"
                >
                  <div className="flex min-w-0 flex-1 basis-72 items-start gap-3.5">
                    <span className="mt-0.5 inline-flex h-7 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[11.5px] font-semibold text-slate-900">
                      {q.category}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[13.5px] leading-relaxed font-medium text-slate-900">{withoutTables(q.stem)}</p>
                      <p className="mt-1 text-[12px] text-slate-500 tabular-nums">
                        {q.subTopic} · {num(it.sample)} pengerjaan
                        {it.discrimination !== null && ` · daya beda ${it.discrimination} pp`}
                      </p>
                      {it.verdicts.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {it.verdicts.map((v) => (
                            <p key={v} className="flex flex-wrap items-center gap-2 text-[12px] text-slate-600">
                              <Badge tone={VERDICT[v].tone}>{VERDICT[v].label}</Badge>
                              <span>{VERDICT[v].hint}</span>
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="w-64 shrink-0 rounded-2xl bg-slate-50 p-3">
                    <table className="w-full text-[11.5px] tabular-nums">
                      <caption className="sr-only">Sebaran pilihan peserta</caption>
                      <tbody>
                        {it.choices.map((c) => (
                          <tr key={c.key}>
                            <th scope="row" className={`w-5 text-left ${c.best ? "font-semibold text-slate-900" : "font-medium text-slate-500"}`}>
                              {c.key}
                            </th>
                            <td className="py-1">
                              <div className="h-2 rounded-full bg-black/[0.06]">
                                <div
                                  className={`h-full rounded-full ${c.best ? "bg-emerald-600" : "bg-slate-400"}`}
                                  style={{ width: `${c.pct}%` }}
                                />
                              </div>
                            </td>
                            <td className="w-22 pl-2.5 text-right text-slate-900">
                              {c.pct}%
                              {c.best && (
                                <span className="ml-1 font-medium text-emerald-700">{q.category === "TKP" ? "5pt" : "kunci"}</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <Button size="sm" variant="outline" onClick={() => onOpenQuestion(it.questionId)}>
                    Buka Soal
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination page={page} pages={pages} total={list.length} size={PAGE_SIZE} unit="soal" onPage={setPageNo} />
      </Panel>
    </div>
  );
}
