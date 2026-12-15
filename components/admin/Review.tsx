"use client";

import { useState } from "react";
import { ChevronRight, ClipboardCheck, FileDiff, RotateCcw } from "lucide-react";
import { num, relatif } from "@/lib/format";
import type { Proposal } from "@/lib/tryout/content";
import { checkQuestion } from "@/lib/tryout/question-check";
import type { BankQuestion, TryoutPackage } from "@/lib/tryout/taxonomy";
import { Figures } from "./Figures";
import { DIFFICULTY_LABEL } from "./labels";
import { QuestionPreview } from "./QuestionPreview";
import { Badge, Button, callApi, Dialog, Empty, Field, Panel, PanelHeader, Textarea, type Notify } from "./ui";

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
  onOpenQuestion,
  onDecided,
  notify,
}: {
  isAdmin: boolean;
  questions: BankQuestion[];
  proposals: Proposal[];
  packages: TryoutPackage[];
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

  return (
    <div className="space-y-5">
      <Figures
        items={[
          {
            label: isAdmin ? "Menunggu Keputusan" : "Menunggu Admin",
            value: num(queue.length),
            note: `${num(newCount)} soal baru · ${num(proposalCount)} usulan`,
            icon: ClipboardCheck,
            hero: true,
          },
          {
            label: "Usulan Perubahan",
            value: num(proposalCount),
            note: "perubahan atas soal tayang",
            icon: FileDiff,
          },
          {
            label: "Dikembalikan (Revisi)",
            value: num(returned.length),
            note: returned.length > 0 ? "menunggu perbaikan editor" : "tidak ada revisi tertunda",
            tone: returned.length > 0 ? "crimson" : "emerald",
            icon: RotateCcw,
          },
        ]}
      />

      <Panel>
        <PanelHeader
          title={isAdmin ? "Antrean Menunggu Keputusan" : "Kiriman Menunggu Admin"}
          desc={
            isAdmin
              ? "Soal baru dan usulan perubahan dari editor. Peserta belum melihatnya sampai Anda setujui."
              : "Peserta belum melihatnya sampai admin menyetujui."
          }
        />
        {queue.length === 0 ? (
          <Empty title="Antrean tinjauan kosong">
            {isAdmin ? "Kiriman editor akan muncul di sini." : "Simpan soal dengan status Perlu ditinjau untuk mengirimnya ke admin."}
          </Empty>
        ) : (
          <ul className="divide-y divide-black/[0.05]">
            {queue.map((e) => (
              <li key={e.key}>
                <button
                  type="button"
                  onClick={() => (isAdmin ? setOpenKey(e.key) : onOpenQuestion(e.q.id))}
                  className="group flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-[#F8F9FA] sm:px-6"
                >
                  <span className="inline-flex h-7 w-12 shrink-0 items-center justify-center rounded-lg bg-[#F4F5F7] text-[11.5px] font-semibold text-[#0F172A]">
                    {e.q.category}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-1 text-[13.5px] font-medium text-[#0F172A]">{e.q.stem}</span>
                    <span className="mt-1 block text-[12px] text-[#64748B]" suppressHydrationWarning>
                      {e.proposal && e.live
                        ? `Mengubah ${changedFields(e.live, e.q).join(", ") || "tidak ada isi"} · ${e.proposal.actor} · ${relatif(e.proposal.createdAt)}`
                        : e.q.subTopic}
                    </span>
                  </span>
                  <Badge tone={e.proposal ? "blue" : "amber"}>{e.proposal ? "Usulan perubahan" : "Soal baru"}</Badge>
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-[#CBD5E1] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F172A]" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {returned.length > 0 && (
        <Panel>
          <PanelHeader title="Dikembalikan untuk Revisi" desc="Catatan dari admin yang menunggu perbaikan editor." />
          <ul className="divide-y divide-black/[0.05]">
            {returned.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6">
                <div className="min-w-0 flex-1 basis-72">
                  <p className="line-clamp-1 text-[13.5px] font-medium text-[#0F172A]">{r.stem}</p>
                  <p className="mt-1.5 inline-block rounded-xl bg-amber-50 px-3 py-1.5 text-[12px] font-medium text-amber-900 wrap-anywhere">
                    {r.note}
                  </p>
                </div>
                <Button size="sm" variant="dark" onClick={() => onOpenQuestion(r.id)}>
                  Buka Soal
                </Button>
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
      <p className="text-[13px] text-[#64748B]">
        {q.category} · {q.subTopic} · {DIFFICULTY_LABEL[q.difficulty]}
        {usedIn > 0 && ` · dipakai di ${usedIn} paket`}
      </p>
      {live && <p className="mt-1 text-[13px] font-medium text-[#0F172A]">Yang berubah: {changedFields(live, q).join(", ") || "tidak ada"}.</p>}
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
          <section className="min-w-0 rounded-2xl border border-black/[0.05] bg-[#F8F9FA] p-4">
            <h3 className="mb-3 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">Sekarang Tayang</h3>
            <QuestionPreview q={live} answers />
          </section>
        )}
        <section className={live ? "min-w-0 rounded-2xl border border-black/[0.05] bg-[#F8F9FA] p-4" : "min-w-0"}>
          {live && <h3 className="mb-3 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#DC2626]">Usulan Baru</h3>}
          <QuestionPreview q={q} answers />
        </section>
      </div>
    </Dialog>
  );
}
