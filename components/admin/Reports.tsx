"use client";

import { useState } from "react";
import { ChartNoAxesColumn, CheckCircle2, Inbox } from "lucide-react";
import { num, relatif } from "@/lib/format";
import type { RuntimeStore } from "@/lib/tryout/runtime";
import type { BankQuestion } from "@/lib/tryout/taxonomy";
import { heroPrimary, PageHero } from "./PageHero";
import { Badge, Button, callApi, ConfirmDialog, Panel, PanelHeader, Textarea, type Notify } from "./ui";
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

  const item = (r: QuestionReport) => {
    const q = byId.get(r.questionId);
    return (
      <li key={r.id} className="px-5 py-4">
        <div className="flex items-center gap-2 text-[11.5px] text-slate-500">
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-900">{q?.category ?? "—"}</span>
          {r.checking && !r.resolved && <Badge tone="amber">Sedang dicek</Badge>}
          <span className="ml-auto" suppressHydrationWarning>{relatif(r.createdAt)}</span>
        </div>
        <p className="mt-2 text-[13.5px] font-semibold text-slate-900 wrap-anywhere">{reasonOf(r)}</p>
        <p className="mt-0.5 line-clamp-2 text-[12px] text-slate-500">{q ? withoutTables(q.stem) : "Soal ini sudah dihapus dari bank soal."}</p>
        {reporterOf(r) && <p className="mt-0.5 text-[11.5px] text-slate-400">Dari {reporterOf(r)}</p>}
        {r.reply && <p className="mt-2 rounded-xl bg-surface px-3 py-1.5 text-[12px] text-slate-600">Balasan: {r.reply}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          {q && <Button size="sm" onClick={() => onOpenQuestion(r.questionId)}>Buka soal</Button>}
          {!r.resolved && (
            <>
              {reporterOf(r)?.includes("@") && <Button size="sm" onClick={() => { setMessage(""); setReplying(r); }}>Balas</Button>}
              <Button size="sm" variant="ghost" disabled={busyId !== null}
                onClick={() => void act(r.id, { type: "check_report", checking: !r.checking }, r.checking ? "Status dikembalikan." : "Ditandai sedang dicek.")}>
                {r.checking ? "Batal cek" : "Sedang dicek"}
              </Button>
              <span className="flex-1" />
              <Button size="sm" variant="dark" disabled={busyId !== null} onClick={() => void resolve(r.id)}>{busyId === r.id ? "Menyimpan…" : "Selesai"}</Button>
            </>
          )}
        </div>
      </li>
    );
  };
  const column = (title: string, desc: string, list: QuestionReport[], emptyTitle: string, icon: React.ReactNode) => (
    <Panel className="flex min-h-[320px] flex-col">
      <PanelHeader title={title} desc={desc} />
      {list.length === 0 ? (
        <div className="grid flex-1 place-items-center px-6 py-10 text-center">
          <div>
            {icon}
            <p className="mt-3 text-[14px] font-semibold text-slate-900">{emptyTitle}</p>
          </div>
        </div>
      ) : <ul className="max-h-[560px] divide-y divide-black/[0.05] overflow-y-auto">{list.map(item)}</ul>}
    </Panel>
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHero
        eyebrow="Kualitas soal"
        title={open.length ? `${num(open.length)} laporan menunggu ditangani` : "Tidak ada laporan terbuka"}
        detail="Salah kunci, salah ketik, atau kendala soal yang dikirim peserta."
        art="korpri-duo"
        actions={<button type="button" className={heroPrimary} onClick={onSwitch}><ChartNoAxesColumn aria-hidden className="size-4" /> Analisis butir soal</button>}
        stats={[
          { label: "Terbuka", value: num(open.length), note: "perlu ditangani", warn: open.length > 0 },
          { label: "Sedang dicek", value: num(checking), note: "sudah dipegang" },
          { label: "Selesai", value: num(done.length), note: `${num(done.filter((r) => r.reply).length)} dibalas email` },
          { label: "Total", value: num(reports.length), note: "sejak awal" },
        ]}
      />

      <div className="grid items-stretch gap-4 sm:gap-5 xl:grid-cols-2">
        {column("Terbuka", "Paling baru di atas.", open, "Antrean bersih",
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-600"><CheckCircle2 aria-hidden /></span>)}
        {column("Selesai", "Sudah ditindaklanjuti.", done, "Belum ada yang diselesaikan",
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-500"><Inbox aria-hidden /></span>)}
      </div>

      {frequent.length > 0 && (
        <Panel>
          <PanelHeader title="Paling sering dilaporkan" desc="Soal dengan lebih dari satu laporan." />
          <ul className="divide-y divide-black/[0.05]">
            {frequent.map(([id, n]) => (
              <li key={id} className="flex items-center gap-3 px-5 py-3 text-[13px]">
                <b className="grid h-8 min-w-10 place-items-center rounded-lg bg-maroon-50 text-maroon-700 tabular-nums">{n}×</b>
                <span className="min-w-0 flex-1 truncate text-slate-700">{withoutTables(byId.get(id)?.stem ?? id)}</span>
                <Button size="sm" onClick={() => onOpenQuestion(id)}>Buka</Button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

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
