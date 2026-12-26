"use client";

import { useEffect, useState } from "react";
import { BookOpen, ClipboardCheck, PenLine, RotateCcw } from "lucide-react";
import { num, relatif, tanggalJam } from "@/lib/format";
import type { AdminAuditLog } from "@/lib/tryout/runtime";
import type { Proposal } from "@/lib/tryout/content";
import { checkQuestion } from "@/lib/tryout/question-check";
import type { BankQuestion, TryoutPackage } from "@/lib/tryout/taxonomy";
import { PageHeader, StatCards } from "./page";
import { DIFFICULTY_LABEL } from "./labels";
import { QuestionPreview } from "./QuestionPreview";
import { Button, callApi, Dialog, Empty, Field, Panel, Segmented, Textarea, type Notify } from "./ui";
import { withoutTables } from "@/lib/tryout/table";

type Entry = { key: string; q: BankQuestion; live?: BankQuestion; proposal?: Proposal };

/** Antrean admin: soal berstatus Perlu ditinjau dan usulan perubahan atas soal tayang. */
export function reviewQueue(questions: BankQuestion[], proposals: Proposal[]): Entry[] {
  const byId = new Map(questions.map((q) => [q.id, q]));
  return [
    ...proposals.flatMap((p) => {
      const live = byId.get(p.targetId);
      return p.action === "PENDING" && live ? [{ key: p.id, q: p.snapshot, live, proposal: p }] : [];
    }),
    ...questions.filter((q) => q.status === "REVIEW").map((q) => ({ key: q.id, q })),
  ];
}

/** Yang dikembalikan admin dan menunggu perbaikan editor. */
export function returnedItems(questions: BankQuestion[], proposals: Proposal[]): { id: string; stem: string; note: string }[] {
  return [
    ...proposals.filter((p) => p.action === "REJECTED").map((p) => ({ id: p.targetId, stem: p.snapshot.stem, note: p.note ?? "" })),
    ...questions.filter((q) => q.status === "DRAFT" && q.reviewNote).map((q) => ({ id: q.id, stem: q.stem, note: q.reviewNote ?? "" })),
  ];
}

const FIELDS: { label: string; of: (q: BankQuestion) => unknown }[] = [
  { label: "kategori", of: (q) => [q.category, q.subTopic] },
  { label: "kesulitan", of: (q) => q.difficulty },
  { label: "teks soal", of: (q) => q.stem },
  { label: "gambar", of: (q) => q.imageUrl ?? null },
  { label: "isi opsi", of: (q) => q.options.map((o) => [o.text, o.rationale ?? ""]) },
  { label: "kunci atau poin", of: (q) => q.options.map((o) => o.score) },
  { label: "pembahasan", of: (q) => q.explanation },
  { label: "trik cepat", of: (q) => q.quickTip ?? null },
  { label: "referensi", of: (q) => q.reference ?? null },
];
export const changedFields = (a: BankQuestion, b: BankQuestion) => FIELDS.filter((f) => JSON.stringify(f.of(a)) !== JSON.stringify(f.of(b))).map((f) => f.label);

export function Review({
  isAdmin,
  questions,
  proposals,
  packages,
  totals,
  history,
  onOpenQuestion,
  onDecided,
  notify,
}: {
  isAdmin: boolean;
  questions: BankQuestion[];
  proposals: Proposal[];
  packages: TryoutPackage[];
  totals: { draft: number; published: number };
  history: AdminAuditLog[];
  onOpenQuestion: (id: string) => void;
  onDecided: () => Promise<void>;
  notify: Notify;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const queue = reviewQueue(questions, proposals);
  const returned = returnedItems(questions, proposals);
  const proposalCount = queue.filter((e) => Boolean(e.proposal)).length;
  const newCount = queue.length - proposalCount;
  const index = queue.findIndex((e) => e.key === openKey);
  const entry = queue[index];

  const decided = isAdmin ? history : [];
  const [tab, setTab] = useState<"queue" | "returned" | "history">("queue");
  const count = (n: number) => <span className="opacity-60">{num(n)}</span>;

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <PageHeader title="Tinjauan" desc={isAdmin ? "Kiriman editor tampil ke peserta setelah kamu setujui." : "Kirimanmu tampil ke peserta setelah disetujui admin."}>
        {isAdmin && queue[0]
          ? <Button variant="primary" onClick={() => setOpenKey(queue[0].key)}>Mulai meninjau</Button>
          : <Button variant="primary" onClick={() => onOpenQuestion("baru")}>Tulis soal</Button>}
      </PageHeader>

      <StatCards items={[
        { label: "Menunggu", value: num(queue.length), note: `${num(newCount)} baru, ${num(proposalCount)} perubahan`, icon: ClipboardCheck, tone: "blue" },
        { label: "Dikembalikan", value: num(returned.length), note: "menunggu perbaikan", icon: RotateCcw, tone: "red" },
        { label: "Draf", value: num(totals.draft), note: "masih disusun", icon: PenLine, tone: "amber" },
        { label: "Tayang", value: num(totals.published), note: "dipakai peserta", icon: BookOpen, tone: "green" },
      ]} />

      <Panel>
        <div className="p-4 pb-2 sm:p-5 sm:pb-2">
          <Segmented label="Daftar tinjauan" value={tab} onChange={setTab} options={[
            { value: "queue", label: <>Menunggu {count(queue.length)}</> },
            { value: "returned", label: <>Dikembalikan {count(returned.length)}</> },
            ...(decided.length ? [{ value: "history" as const, label: "Riwayat" }] : []),
          ]} />
        </div>
        <div className="px-4 pb-3 sm:px-5">
          {tab === "queue" && (queue.length === 0
            ? <Empty title="Tidak ada yang menunggu">{isAdmin ? "Kiriman editor akan muncul di sini." : "Kirimanmu akan muncul di sini."}</Empty>
            : (
              <ul className="divide-y divide-slate-100">
                {queue.map((e) => (
                  <Row key={e.key} text={withoutTables(e.q.stem)} onOpen={() => (isAdmin ? setOpenKey(e.key) : onOpenQuestion(e.q.id))} action={isAdmin ? "Tinjau" : "Buka"}
                    note={e.proposal && e.live ? `Mengubah ${changedFields(e.live, e.q).join(", ") || "tidak ada isi"} · ${relatif(e.proposal.createdAt)}` : `Soal baru · ${e.q.category} · ${e.q.subTopic}`} />
                ))}
              </ul>
            ))}
          {tab === "returned" && (returned.length === 0
            ? <Empty title="Tidak ada revisi tertunda">Soal yang dikembalikan tampil di sini bersama catatannya.</Empty>
            : (
              <ul className="divide-y divide-slate-100">
                {returned.map((r) => <Row key={r.id} text={withoutTables(r.stem)} note={r.note} onOpen={() => onOpenQuestion(r.id)} action="Buka" />)}
              </ul>
            ))}
          {tab === "history" && (
            <ul className="divide-y divide-slate-100">
              {decided.map((h) => {
                const ok = h.action === "APPROVE_QUESTION";
                return (
                  <li key={h.id} className="flex flex-wrap items-center gap-x-5 gap-y-1 px-3 py-3.5 text-[12.5px] text-slate-500">
                    <span className={`w-28 shrink-0 ${ok ? "text-emerald-700" : "text-amber-700"}`}><span aria-hidden className="mr-1.5 inline-block size-1.5 rounded-full bg-current align-middle" />{ok ? "Disetujui" : "Dikembalikan"}</span>
                    <button type="button" onClick={() => onOpenQuestion(h.target)} className="shrink-0 text-slate-900 hover:underline">{h.target}</button>
                    <span className="min-w-0 flex-1 truncate max-sm:basis-full">{h.detail}</span>
                    <span className="text-[12px] text-slate-400">{tanggalJam(h.createdAt)} · {h.actor}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Panel>

      {entry && (
        <Decision
          key={entry.key}
          entry={entry}
          position={`${index + 1} dari ${queue.length}`}
          usedIn={packages.filter((p) => p.questionIds.includes(entry.q.id)).length}
          onClose={() => setOpenKey(null)}
          onEdit={() => onOpenQuestion(entry.q.id)}
          onDone={async () => {
            const next = queue[index + 1] ?? queue[index - 1];
            await onDecided();
            setOpenKey(next?.key ?? null);
          }}
          onStale={onDecided}
          notify={notify}
        />
      )}
    </div>
  );
}

function Row({ text, note, action, onOpen }: { text: string; note: string; action: string; onOpen: () => void }) {
  return (
    <li className="relative flex items-center gap-4 rounded-lg px-3 py-3.5 transition-colors hover:bg-surface">
      <span className="min-w-0 flex-1">
        <span className="line-clamp-1 text-[13px] text-slate-900">{text}</span>
        <span className="mt-0.5 line-clamp-2 text-[12px] text-slate-500" suppressHydrationWarning>{note}</span>
      </span>
      <Button size="sm" onClick={onOpen} className="after:absolute after:inset-0">{action}</Button>
    </li>
  );
}

/** Hanya bagian teks yang berubah, sebelum dan sesudahnya. */
function FieldDiff({ before, after }: { before: BankQuestion; after: BankQuestion }) {
  const texts = (q: BankQuestion): [string, string][] => [
    ["Teks soal", q.stem],
    ...q.options.map((o): [string, string] => [`Opsi ${o.key}`, `${o.text} (${o.score} poin)`]),
    ["Pembahasan", q.explanation],
    ["Trik cepat", q.quickTip ?? ""],
    ["Referensi", q.reference ?? ""],
  ];
  const next = new Map(texts(after));
  const changes = texts(before).filter(([label, value]) => next.get(label) !== value);
  if (!changes.length) return null;
  return (
    <dl className="mt-3 space-y-2.5">
      {changes.map(([label, value]) => (
        <div key={label} className="text-[13px]">
          <dt className="mb-1 text-[11.5px] font-semibold text-slate-500">{label}</dt>
          <dd className="whitespace-pre-line rounded-xl bg-maroon-50 px-3 py-1.5 text-maroon-800 line-through decoration-maroon-300">{value || "(kosong)"}</dd>
          <dd className="mt-1 whitespace-pre-line rounded-xl bg-emerald-50 px-3 py-1.5 text-emerald-900">{next.get(label) || "(kosong)"}</dd>
        </div>
      ))}
    </dl>
  );
}

function Decision({
  entry,
  position,
  usedIn,
  onClose,
  onEdit,
  onDone,
  onStale,
  notify,
}: {
  entry: Entry;
  position: string;
  usedIn: number;
  onClose: () => void;
  onEdit: () => void;
  onDone: () => Promise<void>;
  onStale: () => Promise<void>;
  notify: Notify;
}) {
  const { q, live, proposal } = entry;
  const [returning, setReturning] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const issues = checkQuestion(q);
  const moved = proposal && live && proposal.baseUpdatedAt !== (live.updatedAt ?? null);

  const decide = async (approve: boolean) => {
    setBusy(true);
    const r = await callApi("/api/admin/review", "POST", {
      ...(proposal ? { target: "proposal", id: proposal.id } : { target: "question", id: q.id, updatedAt: q.updatedAt ?? null }),
      approve,
      ...(approve ? {} : { note }),
    });
    if (!r.ok) {
      notify(r.error, "error");
      await onStale();
      return setBusy(false);
    }
    notify(approve ? "Disetujui dan sudah tayang." : "Dikembalikan ke editor.");
    await onDone();
  };

  // Pintasan: S setujui, K kembalikan. Diabaikan saat sedang mengetik.
  const blocked = busy || returning || issues.some((i) => i.level === "error");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
      if (e.key.toLowerCase() === "s" && !blocked) void decide(true);
      if (e.key.toLowerCase() === "k" && !busy) {
        e.preventDefault();
        setReturning(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <Dialog
      title={`${proposal ? "Tinjau usulan" : "Tinjau soal baru"} (${position})`}
      width={live ? "max-w-5xl" : "max-w-2xl"}
      onClose={() => !busy && onClose()}
      footer={
        returning ? (
          <>
            <Button disabled={busy} onClick={() => setReturning(false)}>
              Batal
            </Button>
            <Button variant="primary" disabled={busy || note.trim().length < 3} onClick={() => void decide(false)}>
              {busy ? "Mengirim…" : "Kembalikan ke editor"}
            </Button>
          </>
        ) : (
          <>
            {!proposal && (
              <Button variant="ghost" disabled={busy} onClick={onEdit} className="mr-auto">
                Buka di editor
              </Button>
            )}
            <Button disabled={busy} onClick={() => setReturning(true)}>
              Kembalikan
            </Button>
            <Button variant="primary" disabled={busy || issues.some((i) => i.level === "error")} onClick={() => void decide(true)}>
              {busy ? "Memproses…" : "Setujui dan tayangkan"}
            </Button>
          </>
        )
      }
    >
      <p className="text-[13px] text-slate-500">
        {q.category} · {q.subTopic} · {DIFFICULTY_LABEL[q.difficulty]}
        {usedIn > 0 && ` · dipakai di ${usedIn} paket`}
      </p>
      {live && <p className="mt-1 text-[13px] font-medium text-slate-900">Yang berubah: {changedFields(live, q).join(", ") || "tidak ada"}.</p>}
      <p className="mt-1 text-[11.5px] text-slate-400">Pintasan: S setujui, K kembalikan.</p>
      {live && <FieldDiff before={live} after={q} />}
      {moved && (
        <p className="mt-3 rounded-xl bg-amber-50 px-4 py-2.5 text-[13px] text-amber-950">
          Soal aslinya sudah diubah setelah usulan ini dibuat. Menyetujui akan menimpa perubahan itu.
        </p>
      )}
      {issues.length > 0 && (
        <ul className="mt-3 list-disc rounded-xl bg-amber-50 py-2.5 pr-4 pl-8 text-[13px] text-amber-950">
          {issues.map((i) => (
            <li key={i.message}>{i.message}</li>
          ))}
        </ul>
      )}
      {returning && (
        <Field label="Apa yang perlu diperbaiki?" className="mt-4">
          <Textarea
            autoFocus
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Contoh: kunci seharusnya C, hitungan di pembahasan langkah 2 keliru."
          />
        </Field>
      )}
      <div className={`mt-4 grid gap-4 ${live ? "md:grid-cols-2" : ""}`}>
        {live && (
          <section className="min-w-0 rounded-xl border border-slate-200/70 p-4">
            <h3 className="mb-3 text-[12.5px] text-slate-500">Sekarang tayang</h3>
            <QuestionPreview q={live} answers />
          </section>
        )}
        <section className={live ? "min-w-0 rounded-xl border border-slate-200/70 p-4" : "min-w-0"}>
          {live && <h3 className="mb-3 text-[12.5px] font-medium text-maroon-600">Usulan baru</h3>}
          <QuestionPreview q={q} answers />
        </section>
      </div>
    </Dialog>
  );
}
