"use client";

import { useMemo, useState } from "react";
import { Upload } from "lucide-react";
import { firstError } from "@/lib/tryout/question-check";
import { SUBTOPICS_BY_CATEGORY, type BankQuestion } from "@/lib/tryout/taxonomy";
import { Button, buttonClass, callApi, Dialog, Textarea, type Notify } from "./ui";

const MAX = 200;
const SAMPLE = JSON.stringify(
  [
    {
      examType: "SKD",
      category: "TIU",
      subTopic: "Numerik — Berhitung & Pecahan",
      difficulty: "MEDIUM",
      stem: "Nilai dari $\\frac{2}{5} \\times 25 + \\sqrt{144}$ adalah...",
      options: [
        { key: "A", text: "$20$", score: 0 },
        { key: "B", text: "$22$", score: 5 },
        { key: "C", text: "$24$", score: 0 },
        { key: "D", text: "$25$", score: 0 },
        { key: "E", text: "$18$", score: 0 },
      ],
      explanation: "$\\frac{2}{5} \\times 25 = 10$ dan $\\sqrt{144} = 12$, maka $10 + 12 = 22$.",
      status: "DRAFT",
    },
  ],
  null,
  2,
);

type Parsed = { items: Record<string, unknown>[]; problems: string[]; overwrites: number };

/** Periksa tiap soal sebelum dikirim, supaya kesalahan menunjuk ke nomor soalnya. */
export function parseImport(text: string, existingIds: Set<string>): Parsed {
  const fail = (message: string): Parsed => ({ items: [], problems: [message], overwrites: 0 });
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    return fail(`JSON tidak bisa dibaca: ${(e as Error).message}`);
  }
  const items = (Array.isArray(raw) ? raw : [raw]) as Record<string, unknown>[];
  if (items.length === 0) return fail("Berkas tidak berisi soal.");
  if (items.length > MAX) return fail(`Maksimal ${MAX} soal sekali impor, berkas ini berisi ${items.length}.`);

  const problems: string[] = [];
  let overwrites = 0;
  items.forEach((it, i) => {
    const at = `Soal ke-${i + 1}`;
    const q = it as Partial<BankQuestion> | null;
    if (!q || typeof q !== "object") return problems.push(`${at}: bukan objek soal.`);
    if (!q.category || !(q.category in SUBTOPICS_BY_CATEGORY)) return problems.push(`${at}: category harus TWK, TIU, TKP, atau SKB.`);
    if (!q.subTopic || !SUBTOPICS_BY_CATEGORY[q.category].includes(q.subTopic)) return problems.push(`${at}: subTopic "${q.subTopic ?? ""}" tidak ada di ${q.category}.`);
    const keys = Array.isArray(q.options) ? q.options.map((o) => o?.key).join("") : "";
    if (keys !== "ABCDE") return problems.push(`${at}: options harus berisi A, B, C, D, E berurutan.`);
    if (!q.options!.every((o) => typeof o.text === "string" && typeof o.score === "number")) return problems.push(`${at}: tiap opsi perlu text dan score (angka).`);
    if (typeof q.stem !== "string" || typeof q.explanation !== "string") return problems.push(`${at}: stem dan explanation wajib diisi.`);
    const problem = firstError(q as BankQuestion);
    if (problem) return problems.push(`${at}: ${problem}`);
    if (q.id && existingIds.has(q.id)) overwrites += 1;
  });
  return { items, problems, overwrites };
}

export function BulkImport({ isAdmin, questions, onClose, onImported, notify }: { isAdmin: boolean; questions: { id: string }[]; onClose: () => void; onImported: () => Promise<void>; notify: Notify }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const ids = useMemo(() => new Set(questions.map((q) => q.id)), [questions]);
  const parsed = useMemo(() => (text.trim() ? parseImport(text, ids) : null), [text, ids]);
  const ready = parsed && parsed.problems.length === 0;

  const submit = async () => {
    if (!ready) return;
    setBusy(true);
    const r = await callApi<{ imported: number; inReview: number }>("/api/admin/questions", "POST", { bulk: parsed.items });
    if (r.ok) await onImported();
    setBusy(false);
    if (!r.ok) return notify(r.error, "error");
    notify(`${r.data.imported} soal diimpor${r.data.inReview ? `, ${r.data.inReview} menunggu tinjauan admin` : ""}.`);
    onClose();
  };

  return (
    <Dialog
      title="Impor soal dari JSON"
      width="max-w-2xl"
      onClose={() => !busy && onClose()}
      footer={
        <>
          <Button disabled={busy} onClick={onClose}>
            Batal
          </Button>
          <Button variant="primary" disabled={!ready || busy} onClick={() => void submit()}>
            {busy ? "Mengimpor…" : ready ? `Impor ${parsed.items.length} soal` : "Impor"}
          </Button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <label className={`${buttonClass("outline")} cursor-pointer focus-within:outline-2 focus-within:outline-primary`}>
          <Upload aria-hidden className="size-4" /> Pilih berkas .json
          <input
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void file.text().then(setText);
            }}
          />
        </label>
        <Button variant="ghost" onClick={() => setText(SAMPLE)}>
          Isi dengan contoh
        </Button>
        <span className="text-[13px] text-muted">Maksimal {MAX} soal sekali impor.{!isAdmin && " Soal selain draf masuk antrean tinjauan admin."}</span>
      </div>
      <Textarea
        aria-label="Isi JSON"
        placeholder="Atau tempel isi JSON di sini"
        value={text}
        spellCheck={false}
        onChange={(e) => setText(e.target.value)}
        className="num mt-3 h-72 !text-[12.5px] [field-sizing:fixed]"
      />
      <div aria-live="polite" className="mt-3 text-[13.5px]">
        {ready && (
          <p className="text-emerald-800">
            {parsed.items.length} soal siap diimpor.
            {parsed.overwrites > 0 && <strong className="text-amber-800"> {parsed.overwrites} di antaranya menimpa soal yang sudah ada (ID sama).</strong>}
          </p>
        )}
        {parsed && !ready && (
          <div className="text-ink">
            <p className="font-medium text-accent">Belum bisa diimpor. Perbaiki {parsed.problems.length} masalah ini:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {parsed.problems.slice(0, 8).map((p) => (
                <li key={p}>{p}</li>
              ))}
              {parsed.problems.length > 8 && <li>dan {parsed.problems.length - 8} lainnya</li>}
            </ul>
          </div>
        )}
      </div>
    </Dialog>
  );
}
