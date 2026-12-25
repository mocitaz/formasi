"use client";

import { useEffect, useState } from "react";
import { ChevronRight, CircleCheck, ClipboardCheck, PenLine, RotateCcw } from "lucide-react";
import { num, relatif, tanggalJam } from "@/lib/format";
import type { AdminAuditLog } from "@/lib/tryout/runtime";
import type { Proposal } from "@/lib/tryout/content";
import { checkQuestion } from "@/lib/tryout/question-check";
import type { BankQuestion, TryoutPackage } from "@/lib/tryout/taxonomy";
import { heroPrimary, PageHero } from "./PageHero";
import { DIFFICULTY_LABEL } from "./labels";
import { QuestionPreview } from "./QuestionPreview";
import { Badge, Button, callApi, Dialog, Field, Panel, PanelHeader, Textarea, type Notify } from "./ui";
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

  const box = "flex min-h-[320px] flex-col";
  const steps = [
    { n: totals.draft, label: "Draf", note: "masih disusun penulis" },
    { n: queue.length, label: "Menunggu tinjauan", note: "belum dilihat peserta" },
    { n: totals.published, label: "Tayang", note: "sudah dipakai peserta" },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHero
        eyebrow="Tinjauan soal"
        title={queue.length ? `${num(queue.length)} kiriman menunggu ${isAdmin ? "keputusanmu" : "Admin"}` : "Antrean bersih"}
        detail={isAdmin ? "Peserta belum melihat kiriman sampai kamu setujui." : "Kirimanmu tampil ke peserta setelah disetujui Admin."}
        art="korpri-ngobrol"
        actions={
          <>
            {isAdmin && queue[0] ? (
              <button type="button" className={heroPrimary} onClick={() => setOpenKey(queue[0].key)}><ClipboardCheck aria-hidden className="size-4" /> Mulai meninjau</button>
            ) : (
              <button type="button" className={heroPrimary} onClick={() => onOpenQuestion("baru")}><PenLine aria-hidden className="size-4" /> Tulis soal</button>
            )}
          </>
        }
        stats={[
          { label: "Menunggu", value: num(queue.length), note: "perlu keputusan" },
          { label: "Soal baru", value: num(newCount), note: "belum pernah tayang" },
          { label: "Usulan perubahan", value: num(proposalCount), note: "atas soal tayang" },
          { label: "Dikembalikan", value: num(returned.length), note: "menunggu perbaikan", warn: returned.length > 0 },
        ]}
      />

      <ol className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {steps.map((step, i) => (
          <li key={step.label} className="flex items-center gap-3.5 rounded-[20px] bg-white p-4 shadow-[0_3px_18px_#401a2008]">
            <span className={`grid size-9 shrink-0 place-items-center rounded-full text-[13px] font-bold ${i === 1 ? "bg-maroon-600 text-white" : "bg-maroon-50 text-maroon-700"}`}>{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-slate-900">{step.label}</span>
              <span className="block truncate text-[11.5px] text-slate-500">{step.note}</span>
            </span>
            <b className="text-[22px] font-semibold tracking-[-0.03em] text-slate-900 tabular-nums">{num(step.n)}</b>
          </li>
        ))}
      </ol>

      <div className="grid items-stretch gap-4 sm:gap-5 xl:grid-cols-2">
        <Panel className={box}>
          <PanelHeader title={isAdmin ? "Menunggu keputusan" : "Kirimanmu"} desc="Soal baru dan usulan perubahan." />
          {queue.length === 0 ? (
            <div className="grid flex-1 place-items-center px-6 py-10 text-center">
              <div>
                <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-600"><CircleCheck aria-hidden /></span>
                <p className="mt-3 text-[14px] font-semibold text-slate-900">Tidak ada yang menunggu</p>
                <p className="mt-1 text-[12.5px] text-slate-500">Kiriman editor muncul di sini.</p>
              </div>
            </div>
          ) : (
            <ul className="max-h-[460px] divide-y divide-black/[0.05] overflow-y-auto">
              {queue.map((e) => (
                <li key={e.key}>
                  <button type="button" onClick={() => (isAdmin ? setOpenKey(e.key) : onOpenQuestion(e.q.id))} className="group flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-slate-50">
                    <span className="inline-flex h-7 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[11.5px] font-semibold text-slate-900">{e.q.category}</span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-1 text-[13px] font-medium text-slate-900">{withoutTables(e.q.stem)}</span>
                      <span className="mt-0.5 block truncate text-[11.5px] text-slate-500" suppressHydrationWarning>
                        {e.proposal && e.live ? `Mengubah ${changedFields(e.live, e.q).join(", ") || "tidak ada isi"} · ${relatif(e.proposal.createdAt)}` : `Soal baru · ${e.q.subTopic}`}
                      </span>
                    </span>
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-slate-300 group-hover:text-maroon-600" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className={box}>
          <PanelHeader title="Dikembalikan untuk revisi" desc="Menunggu perbaikan penulis." />
          {returned.length === 0 ? (
            <div className="grid flex-1 place-items-center px-6 py-10 text-center">
              <div>
                <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-500"><RotateCcw aria-hidden /></span>
                <p className="mt-3 text-[14px] font-semibold text-slate-900">Tidak ada revisi tertunda</p>
                <p className="mt-1 text-[12.5px] text-slate-500">Catatan pengembalian tampil di sini.</p>
              </div>
            </div>
          ) : (
            <ul className="max-h-[460px] divide-y divide-black/[0.05] overflow-y-auto">
              {returned.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="line-clamp-1 text-[13px] font-medium text-slate-900">{withoutTables(r.stem)}</p>
                    <p className="mt-1 line-clamp-2 text-[11.5px] text-amber-800">{r.note}</p>
                  </div>
                  <Button size="sm" onClick={() => onOpenQuestion(r.id)}>Buka</Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {isAdmin && history.length > 0 && (
        <Panel>
          <PanelHeader title="Keputusan terakhir" />
          <ul className="divide-y divide-black/[0.05]">
            {history.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-[12.5px]">
                <span className="flex min-w-0 items-center gap-2.5">
                  <Badge tone={h.action === "APPROVE_QUESTION" ? "green" : "amber"}>{h.action === "APPROVE_QUESTION" ? "Disetujui" : "Dikembalikan"}</Badge>
                  <button type="button" onClick={() => onOpenQuestion(h.target)} className="truncate font-medium text-slate-900 hover:underline">{h.target}</button>
                  <span className="truncate text-slate-500">{h.detail}</span>
                </span>
                <span className="text-[11.5px] text-slate-400">{tanggalJam(h.createdAt)} · {h.actor}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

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
            <Button variant="dark" disabled={busy || note.trim().length < 3} onClick={() => void decide(false)}>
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
              {busy ? "Memproses…" : "Setujui & Tayangkan"}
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
        <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-2.5 text-[13px] text-amber-950">
          Soal aslinya sudah diubah setelah usulan ini dibuat. Menyetujui akan menimpa perubahan itu.
        </p>
      )}
      {issues.length > 0 && (
        <ul className="mt-3 list-disc rounded-2xl bg-amber-50 py-2.5 pr-4 pl-8 text-[13px] text-amber-950">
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
          <section className="min-w-0 rounded-2xl border border-black/[0.05] bg-slate-50 p-4">
            <h3 className="mb-3 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-slate-500">Sekarang Tayang</h3>
            <QuestionPreview q={live} answers />
          </section>
        )}
        <section className={live ? "min-w-0 rounded-2xl border border-black/[0.05] bg-slate-50 p-4" : "min-w-0"}>
          {live && <h3 className="mb-3 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-maroon-600">Usulan Baru</h3>}
          <QuestionPreview q={q} answers />
        </section>
      </div>
    </Dialog>
  );
}
