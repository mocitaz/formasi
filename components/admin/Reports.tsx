"use client";

import { useState } from "react";
import { relatif } from "@/lib/format";
import type { RuntimeStore } from "@/lib/tryout/runtime";
import type { BankQuestion } from "@/lib/tryout/taxonomy";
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
  questions: BankQuestion[];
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
    <>
      <Panel>
        <PanelHeader
          title="Laporan peserta"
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
          <ul className="divide-y divide-line">
            {list.map((r) => {
              const q = byId.get(r.questionId);
              return (
                <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                  <div className="min-w-0 flex-1 basis-72">
                    <p className="text-sm font-medium text-ink wrap-anywhere">{r.reason}</p>
                    <p className="mt-1 line-clamp-1 text-[13px] text-muted">{q ? q.stem : "Soal ini sudah dihapus dari bank soal."}</p>
                    <p className="mt-1 text-xs text-muted" suppressHydrationWarning>
                      {q ? `${q.category} · ${q.subTopic} · ` : ""}
                      {relatif(r.createdAt)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {q && (
                      <Button size="sm" onClick={() => onOpenQuestion(r.questionId)}>
                        Buka soal
                      </Button>
                    )}
                    {!r.resolved && (
                      <Button size="sm" variant="dark" disabled={busyId !== null} onClick={() => void resolve(r.id)}>
                        {busyId === r.id ? "Menyimpan…" : "Tandai selesai"}
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </>
  );
}
