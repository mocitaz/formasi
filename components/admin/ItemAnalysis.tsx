"use client";

import { useMemo, useState } from "react";
import { ChartNoAxesColumn, KeyRound, TriangleAlert, Users } from "lucide-react";
import { num } from "@/lib/format";
import { MIN_SAMPLE, type ItemAnalysis as Analysis, type ItemVerdict } from "@/lib/tryout/item-analysis";
import type { BankQuestion } from "@/lib/tryout/taxonomy";
import { PageHeader, StatCards, StatusText, TabLabel, type StatusTone } from "./page";
import { Button, Empty, paginate, Pagination, Panel, Segmented, Select } from "./ui";
import { withoutTables } from "@/lib/tryout/table";

const VERDICT: Record<ItemVerdict, { label: string; tone: StatusTone; hint: string }> = {
  KEY_SUSPECT: { label: "Kunci dicurigai", tone: "red", hint: "Peserta skor tertinggi pun lebih banyak memilih opsi lain." },
  TOO_HARD: { label: "Terlalu sulit", tone: "amber", hint: "Kurang dari 10% peserta menjawab benar." },
  TOO_EASY: { label: "Terlalu mudah", tone: "slate", hint: "Lebih dari 95% peserta menjawab benar." },
  WEAK: { label: "Tidak membedakan", tone: "amber", hint: "Peserta skor rendah lebih sering benar daripada peserta skor tinggi." },
};
type View = "flagged" | "all" | ItemVerdict;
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
  const [view, setView] = useState<View>("flagged");
  const [pageNo, setPageNo] = useState(1);
  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  const flagged = data.items.filter((i) => i.verdicts.length > 0);
  const countOf = (v: ItemVerdict) => flagged.filter((i) => i.verdicts.includes(v)).length;
  const show = (v: View) => { setView(v); setPageNo(1); };
  const order: ItemVerdict[] = ["KEY_SUSPECT", "TOO_HARD", "WEAK", "TOO_EASY"];
  const waiting = data.items.filter((i) => i.sample < MIN_SAMPLE);
  const closest = waiting.length ? MIN_SAMPLE - Math.max(...waiting.map((i) => i.sample)) : 0;
  const list =
    view !== "all" && view !== "flagged" ? flagged.filter((i) => i.verdicts.includes(view))
    : view === "flagged"
      ? [...flagged].sort((a, b) => order.indexOf(a.verdicts[0]) - order.indexOf(b.verdicts[0]))
      : [...data.items].sort((a, b) => a.correctPct - b.correctPct);
  const { rows, page, pages } = paginate(list, pageNo, PAGE_SIZE);

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <PageHeader title="Analisis butir soal" desc={`Dinilai dari Mode Ujian, minimal ${MIN_SAMPLE} peserta per soal. Diperbarui tiap 5 menit.`}>
        <Button onClick={onSwitch}>Laporan peserta</Button>
      </PageHeader>

      <StatCards items={[
        { label: "Perlu diperiksa", value: num(flagged.length), note: "hasilnya janggal", icon: TriangleAlert, tone: "amber" },
        { label: "Kunci dicurigai", value: num(countOf("KEY_SUSPECT")), note: "prioritas pertama", icon: KeyRound, tone: "red", active: view === "KEY_SUSPECT", onClick: () => show(view === "KEY_SUSPECT" ? "flagged" : "KEY_SUSPECT") },
        { label: "Soal teranalisis", value: num(data.items.length), note: "pernah dikerjakan", icon: ChartNoAxesColumn, tone: "blue" },
        { label: "Sampel", value: num(data.attempts), note: "pengerjaan terbaru", icon: Users, tone: "green" },
      ]} />

      <Panel>
        <div className="flex flex-wrap items-center gap-3 p-4 pb-3 sm:p-5 sm:pb-3">
          <Segmented label="Daftar soal" value={view === "all" ? "all" : "flagged"} onChange={show} options={[
            { value: "flagged", label: <TabLabel n={num(flagged.length)}>Perlu diperiksa</TabLabel> },
            { value: "all", label: <TabLabel n={num(data.items.length)}>Semua</TabLabel> },
          ]} />
          {view !== "all" && flagged.length > 0 && (
            <Select aria-label="Jenis masalah" value={view} onChange={(e) => show(e.target.value as View)} className="w-full sm:w-52">
              <option value="flagged">Jenis masalah</option>
              {order.map((v) => <option key={v} value={v}>{VERDICT[v].label} ({num(countOf(v))})</option>)}
            </Select>
          )}
        </div>
        {(data.items.length === 0 || waiting.length > 0) && (
          <p className="px-5 pb-2 text-[12.5px] text-slate-500 sm:px-6">
            {data.items.length === 0
              ? `Belum ada pengerjaan Mode Ujian yang bisa dinilai. Tiap soal butuh ${MIN_SAMPLE} pengerjaan.`
              : `${num(waiting.length)} soal belum cukup data. Yang paling dekat butuh ${num(closest)} pengerjaan lagi.`}
          </p>
        )}
        {rows.length === 0 ? (
          <Empty title={data.items.length === 0 ? "Belum ada soal yang dikerjakan" : "Tidak ada soal yang perlu diperiksa"} />
        ) : (
          <ul className="divide-y divide-slate-100 px-4 pb-2 sm:px-5">
            {rows.map((it) => {
              const q = byId.get(it.questionId);
              if (!q) return null;
              return (
                <li key={it.questionId} className="flex flex-wrap items-center gap-x-8 gap-y-4 px-3 py-4">
                  <div className="min-w-0 flex-1 basis-72">
                    <p className="line-clamp-2 text-[13px] leading-relaxed text-slate-900">{withoutTables(q.stem)}</p>
                    <p className="mt-1 text-[12px] text-slate-400 tabular-nums">
                      {q.category} · {q.subTopic} · {num(it.sample)} pengerjaan{it.discrimination !== null && ` · daya beda ${it.discrimination} pp`}
                    </p>
                    {it.verdicts.map((v) => (
                      <p key={v} className="mt-1.5 text-[12.5px] text-slate-500"><StatusText tone={VERDICT[v].tone}>{VERDICT[v].label}</StatusText> · {VERDICT[v].hint}</p>
                    ))}
                  </div>

                  <div className="w-60 shrink-0">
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
                    Buka soal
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
