"use client";

import { useState } from "react";
import { CheckCircle2, Flag, Inbox } from "lucide-react";
import { num, relatif } from "@/lib/format";
import type { RuntimeStore } from "@/lib/tryout/runtime";
import type { BankQuestion } from "@/lib/tryout/taxonomy";
import { Figures } from "./Figures";
import { Button, callApi, Empty, Panel, PanelHeader, Segmented, type Notify } from "./ui";

export type QuestionReport = RuntimeStore["reports"][number];

export function Reports({
  reports,
  questions,
  onReports,
  onOpenQuestion,
  notify,
}: {
  reports: QuestionReport[];
  questions: Pick<BankQuestion, "id" | "category" | "stem" | "subTopic">[];
  onReports: (r: QuestionReport[]) => void;
  onOpenQuestion: (id: string) => void;
  notify: Notify;
}) {
  const [view, setView] = useState<"open" | "done">("open");
  const [busyId, setBusyId] = useState<string | null>(null);
  const byId = new Map(questions.map((q) => [q.id, q]));
  const open = reports.filter((r) => !r.resolved);
  const done = reports.filter((r) => r.resolved);
  const list = view === "open" ? open : done;

  const resolve = async (id: string) => {
    setBusyId(id);
    const r = await callApi<{ reports: QuestionReport[] }>("/api/admin/growth", "POST", { type: "resolve_report", id });
    setBusyId(null);
    if (!r.ok) return notify(r.error, "error");
    onReports(r.data.reports);
    notify("Laporan ditandai selesai.");
  };

  return (
    <div className="space-y-5">
      <Figures
        items={[
          {
            label: "Laporan Terbuka",
            value: num(open.length),
            note: open.length > 0 ? "menunggu peninjauan" : "antrean bersih",
            icon: Flag,
            hero: true,
            onClick: () => setView("open"),
          },
          {
            label: "Laporan Selesai",
            value: num(done.length),
            note: "sudah ditindaklanjuti",
            tone: "emerald",
            icon: CheckCircle2,
            onClick: () => setView("done"),
          },
          {
            label: "Total Laporan",
            value: num(reports.length),
            note: "dari ruang ujian & pembahasan",
            icon: Inbox,
          },
        ]}
      />

      <Panel>
        <PanelHeader
          title="Laporan Soal dari Peserta"
          desc="Keluhan salah kunci, typo, atau kendala soal yang dikirim langsung oleh peserta."
          action={
            <Segmented
              label="Status laporan"
              value={view}
              onChange={setView}
              options={[
                { value: "open", label: `Terbuka ${open.length}` },
                { value: "done", label: `Selesai ${done.length}` },
              ]}
            />
          }
        />
        {list.length === 0 ? (
          <Empty title={view === "open" ? "Tidak ada laporan yang menunggu" : "Belum ada laporan yang diselesaikan"}>
            {view === "open" && "Laporan dari ruang ujian dan halaman pembahasan akan muncul di sini."}
          </Empty>
        ) : (
          <ul className="divide-y divide-black/[0.05]">
            {list.map((r) => {
              const q = byId.get(r.questionId);
              return (
                <li
                  key={r.id}
                  className="flex flex-wrap items-start justify-between gap-4 px-5 py-4.5 transition-colors hover:bg-[#F8F9FA] sm:px-6"
                >
                  <div className="flex min-w-0 flex-1 basis-72 items-start gap-3.5">
                    <span className="mt-0.5 inline-flex h-7 w-12 shrink-0 items-center justify-center rounded-lg bg-[#F4F5F7] text-[11.5px] font-semibold text-[#0F172A]">
                      {q ? q.category : "—"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-semibold text-[#0F172A] wrap-anywhere">{r.reason}</p>
                      <p className="mt-1 line-clamp-1 text-[12.5px] text-[#64748B]">
                        {q ? q.stem : "Soal ini sudah dihapus dari bank soal."}
                      </p>
                      <p className="mt-1.5 text-[11.5px] font-medium text-[#94A3B8]" suppressHydrationWarning>
                        {q ? `${q.subTopic} · ` : ""}
                        {relatif(r.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {q && (
                      <Button size="sm" variant="outline" onClick={() => onOpenQuestion(r.questionId)}>
                        Buka Soal
                      </Button>
                    )}
                    {!r.resolved && (
                      <Button size="sm" variant="dark" disabled={busyId !== null} onClick={() => void resolve(r.id)}>
                        {busyId === r.id ? "Menyimpan…" : "Tandai Selesai"}
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
