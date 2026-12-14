"use client";

import { useEffect, useMemo, useState } from "react";
import { num } from "@/lib/format";
import { MIN_SAMPLE, type ItemAnalysis as Analysis, type ItemVerdict } from "@/lib/tryout/item-analysis";
import type { BankQuestion } from "@/lib/tryout/taxonomy";
import type { Tone } from "./labels";
import { Badge, Button, callApi, Empty, paginate, Pagination, Panel, PanelHeader, Segmented } from "./ui";

const VERDICT: Record<ItemVerdict, { label: string; tone: Tone; hint: string }> = {
  KEY_SUSPECT: { label: "Kunci dicurigai", tone: "red", hint: "Peserta dengan skor tertinggi pun lebih banyak memilih opsi lain." },
  TOO_HARD: { label: "Terlalu sulit", tone: "amber", hint: "Kurang dari 10% peserta menjawab benar." },
  TOO_EASY: { label: "Terlalu mudah", tone: "neutral", hint: "Lebih dari 95% peserta menjawab benar." },
  WEAK: { label: "Tidak membedakan", tone: "amber", hint: "Peserta skor rendah lebih sering benar daripada peserta skor tinggi." },
};
const PAGE_SIZE = 20;

export function ItemAnalysis({ initial, questions, onOpenQuestion }: { initial: Analysis; questions: BankQuestion[]; onOpenQuestion: (id: string) => void }) {
  const [data, setData] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"flagged" | "all">("flagged");
  const [pageNo, setPageNo] = useState(1);
  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  // Dihitung ulang tiap menu dibuka, jadi hasilnya mengikuti kunci yang baru diperbaiki
  useEffect(() => {
    let alive = true;
    void callApi<Analysis>("/api/admin/analysis").then((r) => {
      if (!alive) return;
      if (r.ok) setData(r.data);
      else setError(r.error);
    });
    return () => {
      alive = false;
    };
  }, []);

  const flagged = data.items.filter((i) => i.verdicts.length > 0);
  const order: ItemVerdict[] = ["KEY_SUSPECT", "TOO_HARD", "WEAK", "TOO_EASY"];
  const list = view === "flagged" ? [...flagged].sort((a, b) => order.indexOf(a.verdicts[0]) - order.indexOf(b.verdicts[0])) : [...data.items].sort((a, b) => a.correctPct - b.correctPct);
  const { rows, page, pages } = paginate(list, pageNo, PAGE_SIZE);

  return (
    <Panel>
      <PanelHeader
        title={`Dari ${num(data.attempts)} tryout mode Ujian terbaru`}
        desc={`Soal baru dinilai setelah dikerjakan minimal ${MIN_SAMPLE} peserta.`}
        action={
          <Segmented
            label="Soal yang ditampilkan"
            value={view}
            onChange={(v) => {
              setView(v);
              setPageNo(1);
            }}
            options={[
              { value: "flagged", label: `Perlu diperiksa ${num(flagged.length)}` },
              { value: "all", label: `Semua ${num(data.items.length)}` },
            ]}
          />
        }
      />
      {error && <p className="border-b border-line bg-amber-50 px-5 py-2.5 text-[13px] text-amber-950">Angka ini mungkin belum terbaru. {error}</p>}
      {rows.length === 0 ? (
        <Empty title={data.items.length === 0 ? "Belum ada soal yang dikerjakan" : "Tidak ada soal yang perlu diperiksa"} />
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((it) => {
            const q = byId.get(it.questionId);
            if (!q) return null;
            return (
              <li key={it.questionId} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
                <div className="min-w-0 flex-1 basis-72">
                  <p className="line-clamp-2 text-[13.5px] text-ink">{q.stem}</p>
                  <p className="mt-1 text-[12px] text-muted tabular-nums">
                    {q.category} · {q.subTopic} · {num(it.sample)} pengerjaan
                    {it.discrimination !== null && ` · selisih atas-bawah ${it.discrimination} poin persen`}
                  </p>
                  {it.verdicts.map((v) => (
                    <p key={v} className="mt-1.5 flex flex-wrap items-center gap-2 text-[12.5px] text-slate-600">
                      <Badge tone={VERDICT[v].tone}>{VERDICT[v].label}</Badge> {VERDICT[v].hint}
                    </p>
                  ))}
                </div>
                <table className="w-64 text-[12px] tabular-nums">
                  <caption className="sr-only">Sebaran pilihan peserta</caption>
                  <tbody>
                    {it.choices.map((c) => (
                      <tr key={c.key}>
                        <th scope="row" className={`w-5 text-left ${c.best ? "font-bold text-ink" : "font-medium text-muted"}`}>
                          {c.key}
                        </th>
                        <td className="py-0.5">
                          <div className="h-2 rounded-full bg-[#F1F3F7]">
                            <div className={`h-full rounded-full ${c.best ? "bg-emerald-600" : "bg-[#94A3B8]"}`} style={{ width: `${c.pct}%` }} />
                          </div>
                        </td>
                        <td className="w-24 pl-2 text-ink">
                          {c.pct}%{c.best && <span className="text-emerald-700"> {q.category === "TKP" ? "5 poin" : "kunci"}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Button size="sm" onClick={() => onOpenQuestion(it.questionId)}>
                  Buka soal
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <Pagination page={page} pages={pages} total={list.length} size={PAGE_SIZE} unit="soal" onPage={setPageNo} />
    </Panel>
  );
}
