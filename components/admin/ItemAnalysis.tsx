"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, BarChart3, CheckCircle2, ShieldAlert } from "lucide-react";
import { num } from "@/lib/format";
import { MIN_SAMPLE, type ItemAnalysis as Analysis, type ItemVerdict } from "@/lib/tryout/item-analysis";
import type { BankQuestion } from "@/lib/tryout/taxonomy";
import { Figures } from "./Figures";
import type { Tone } from "./labels";
import { Badge, Button, callApi, Empty, paginate, Pagination, Panel, PanelHeader, Segmented } from "./ui";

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
}: {
  initial: Analysis;
  questions: BankQuestion[];
  onOpenQuestion: (id: string) => void;
}) {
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
  const keySuspectCount = flagged.filter((i) => i.verdicts.includes("KEY_SUSPECT")).length;
  const order: ItemVerdict[] = ["KEY_SUSPECT", "TOO_HARD", "WEAK", "TOO_EASY"];
  const list =
    view === "flagged"
      ? [...flagged].sort((a, b) => order.indexOf(a.verdicts[0]) - order.indexOf(b.verdicts[0]))
      : [...data.items].sort((a, b) => a.correctPct - b.correctPct);
  const { rows, page, pages } = paginate(list, pageNo, PAGE_SIZE);

  return (
    <div className="space-y-5">
      <Figures
        items={[
          {
            label: "Perlu Diperiksa",
            value: num(flagged.length),
            note: flagged.length > 0 ? "terdeteksi anomali" : "semua soal normal",
            icon: AlertTriangle,
            hero: true,
            onClick: () => {
              setView("flagged");
              setPageNo(1);
            },
          },
          {
            label: "Kunci Dicurigai",
            value: num(keySuspectCount),
            note: keySuspectCount > 0 ? "prioritas cek kunci" : "tidak ada indikasi salah kunci",
            tone: keySuspectCount > 0 ? "crimson" : "emerald",
            icon: ShieldAlert,
          },
          {
            label: "Soal Teranalisis",
            value: num(data.items.length),
            note: `minimal ${MIN_SAMPLE} pengerjaan`,
            icon: BarChart3,
            onClick: () => {
              setView("all");
              setPageNo(1);
            },
          },
          {
            label: "Sampel Tryout",
            value: num(data.attempts),
            note: "mode Ujian terbaru",
            tone: "emerald",
            icon: CheckCircle2,
          },
        ]}
      />

      <Panel>
        <PanelHeader
          title={`Analisis Butir Soal (${num(data.attempts)} Tryout)`}
          desc={`Soal dinilai secara psikometrik setelah dikerjakan minimal ${MIN_SAMPLE} peserta.`}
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
        {error && (
          <p className="border-b border-black/[0.05] bg-amber-50 px-5 py-2.5 text-[12.5px] font-medium text-amber-950 sm:px-6">
            Angka ini mungkin belum terbaru. {error}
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
                  className="flex flex-wrap items-center gap-x-6 gap-y-4 px-5 py-4.5 transition-colors hover:bg-[#F8F9FA] sm:px-6"
                >
                  <div className="flex min-w-0 flex-1 basis-72 items-start gap-3.5">
                    <span className="mt-0.5 inline-flex h-7 w-12 shrink-0 items-center justify-center rounded-lg bg-[#F4F5F7] text-[11.5px] font-semibold text-[#0F172A]">
                      {q.category}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[13.5px] leading-relaxed font-medium text-[#0F172A]">{q.stem}</p>
                      <p className="mt-1 text-[12px] text-[#64748B] tabular-nums">
                        {q.subTopic} · {num(it.sample)} pengerjaan
                        {it.discrimination !== null && ` · daya beda ${it.discrimination} pp`}
                      </p>
                      {it.verdicts.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {it.verdicts.map((v) => (
                            <p key={v} className="flex flex-wrap items-center gap-2 text-[12px] text-[#475569]">
                              <Badge tone={VERDICT[v].tone}>{VERDICT[v].label}</Badge>
                              <span>{VERDICT[v].hint}</span>
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="w-64 shrink-0 rounded-2xl bg-[#F8F9FA] p-3">
                    <table className="w-full text-[11.5px] tabular-nums">
                      <caption className="sr-only">Sebaran pilihan peserta</caption>
                      <tbody>
                        {it.choices.map((c) => (
                          <tr key={c.key}>
                            <th scope="row" className={`w-5 text-left ${c.best ? "font-semibold text-[#0F172A]" : "font-medium text-[#64748B]"}`}>
                              {c.key}
                            </th>
                            <td className="py-1">
                              <div className="h-2 rounded-full bg-black/[0.06]">
                                <div
                                  className={`h-full rounded-full ${c.best ? "bg-emerald-600" : "bg-[#94A3B8]"}`}
                                  style={{ width: `${c.pct}%` }}
                                />
                              </div>
                            </td>
                            <td className="w-22 pl-2.5 text-right text-[#0F172A]">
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
