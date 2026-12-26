"use client";

import { useState } from "react";
import { CircleCheck, Flag, Inbox, Search } from "lucide-react";
import { num, relatif } from "@/lib/format";
import type { RuntimeStore } from "@/lib/tryout/runtime";
import type { BankQuestion } from "@/lib/tryout/taxonomy";
import { PageHeader, StatCards, TabLabel } from "./page";
import { Button, callApi, ConfirmDialog, Empty, Panel, Segmented, Textarea, type Notify } from "./ui";
import { withoutTables } from "@/lib/tryout/table";

export type QuestionReport = RuntimeStore["reports"][number];

export function Reports({
  reports,
  questions,
  onReports,
  onOpenQuestion,
  onSwitch,
  notify,
}: {
  onSwitch: () => void;
  reports: QuestionReport[];
  questions: Pick<BankQuestion, "id" | "category" | "stem" | "subTopic">[];
  onReports: (r: QuestionReport[]) => void;
  onOpenQuestion: (id: string) => void;
  notify: Notify;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [replying, setReplying] = useState<QuestionReport | null>(null);
  const [message, setMessage] = useState("");
  const act = async (id: string, body: Record<string, unknown>, done: string) => {
    setBusyId(id);
    const r = await callApi<{ reports: QuestionReport[] }>("/api/admin/growth", "POST", { id, ...body });
    setBusyId(null);
    if (!r.ok) return notify(r.error, "error");
    onReports(r.data.reports);
    notify(done);
    setReplying(null);
  };
  const byId = new Map(questions.map((q) => [q.id, q]));
  const open = reports.filter((r) => !r.resolved);
  const done = reports.filter((r) => r.resolved);

  const resolve = async (id: string) => {
    setBusyId(id);
    const r = await callApi<{ reports: QuestionReport[] }>("/api/admin/growth", "POST", { type: "resolve_report", id });
    setBusyId(null);
    if (!r.ok) return notify(r.error, "error");
    onReports(r.data.reports);
    notify("Laporan ditandai selesai.");
  };

  const checking = open.filter((r) => r.checking).length;
  const frequent = [...reports.reduce((m, r) => m.set(r.questionId, (m.get(r.questionId) ?? 0) + 1), new Map<string, number>())]
    .filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const reasonOf = (r: QuestionReport) => r.reason.replace(/^\[[^\]]*\]\s*/, "");
  const reporterOf = (r: QuestionReport) => r.reason.match(/^\[([^\]]*)\]/)?.[1];

  const [tab, setTab] = useState<"open" | "done" | "frequent">("open");
  const shown = tab === "done" ? done : open;

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <PageHeader title="Kualitas soal" desc="Laporan salah kunci, salah ketik, atau kendala soal dari peserta.">
        <Button onClick={onSwitch}>Analisis butir soal</Button>
      </PageHeader>

      <StatCards items={[
        { label: "Terbuka", value: num(open.length), note: "perlu ditangani", icon: Flag, tone: "red" },
        { label: "Sedang dicek", value: num(checking), note: "sudah dipegang", icon: Search, tone: "amber" },
        { label: "Selesai", value: num(done.length), note: `${num(done.filter((r) => r.reply).length)} dibalas email`, icon: CircleCheck, tone: "green" },
        { label: "Total", value: num(reports.length), note: "sejak awal", icon: Inbox, tone: "blue" },
      ]} />

      <Panel>
        <div className="p-4 pb-2 sm:p-5 sm:pb-2">
          <Segmented label="Daftar laporan" value={tab} onChange={setTab} options={[
            { value: "open", label: <TabLabel n={num(open.length)}>Terbuka</TabLabel> },
            { value: "done", label: <TabLabel n={num(done.length)}>Selesai</TabLabel> },
            ...(frequent.length ? [{ value: "frequent" as const, label: "Sering dilaporkan" }] : []),
          ]} />
        </div>
        <div className="px-4 pb-3 sm:px-5">
          {tab === "frequent" ? (
            <ul className="divide-y divide-slate-100">
              {frequent.map(([id, n]) => (
                <li key={id} className="flex items-center gap-4 px-3 py-3.5 text-[13px]">
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-1 text-slate-900">{withoutTables(byId.get(id)?.stem ?? id)}</span>
                    <span className="text-[12px] text-slate-500">{num(n)} laporan</span>
                  </span>
                  <Button size="sm" onClick={() => onOpenQuestion(id)}>Buka soal</Button>
                </li>
              ))}
            </ul>
          ) : shown.length === 0 ? (
            <Empty title={tab === "done" ? "Belum ada yang diselesaikan" : "Tidak ada laporan terbuka"}>{tab === "open" && "Laporan peserta akan muncul di sini."}</Empty>
          ) : (
            <ul className="divide-y divide-slate-100">
              {shown.map((r) => {
                const q = byId.get(r.questionId);
                return (
                  <li key={r.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-3 py-4 text-[12.5px] text-slate-500">
                    <div className="min-w-0 flex-1 basis-80">
                      <p className="text-[13.5px] text-slate-900 wrap-anywhere">{reasonOf(r)}</p>
                      <p className="mt-0.5 line-clamp-1">{q ? withoutTables(q.stem) : "Soal ini sudah dihapus dari bank soal."}</p>
                      <p className="mt-1 text-[12px] text-slate-400" suppressHydrationWarning>
                        {[q?.category, reporterOf(r), relatif(r.createdAt)].filter(Boolean).join(" · ")}
                        {r.checking && !r.resolved && <> · <span className="text-amber-700">sedang dicek</span></>}
                      </p>
                      {r.reply && <p className="mt-2 border-l-2 border-slate-200 pl-3">{r.reply}</p>}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {q && <Button size="sm" variant="ghost" onClick={() => onOpenQuestion(r.questionId)}>Buka soal</Button>}
                      {!r.resolved && (
                        <>
                          <Button size="sm" variant="ghost" disabled={busyId !== null}
                            onClick={() => void act(r.id, { type: "check_report", checking: !r.checking }, r.checking ? "Status dikembalikan." : "Ditandai sedang dicek.")}>
                            {r.checking ? "Batal cek" : "Tandai dicek"}
                          </Button>
                          {reporterOf(r)?.includes("@") && <Button size="sm" variant="ghost" onClick={() => { setMessage(""); setReplying(r); }}>Balas</Button>}
                          <Button size="sm" disabled={busyId !== null} onClick={() => void resolve(r.id)}>{busyId === r.id ? "Menyimpan…" : "Selesai"}</Button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Panel>

      {replying && (
        <ConfirmDialog title="Balas pelapor" confirmLabel="Kirim dan selesaikan" busy={busyId === replying.id} disabled={message.trim().length < 5}
          onClose={() => setReplying(null)} onConfirm={() => void act(replying.id, { type: "reply_report", message }, "Balasan terkirim.")}>
          <p className="mb-2">{replying.reason}</p>
          <Textarea autoFocus maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Terima kasih, soalnya sudah kami perbaiki…" />
        </ConfirmDialog>
      )}
    </div>
  );
}
