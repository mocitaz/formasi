"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, CircleAlert, Upload } from "lucide-react";
import { assignScore, checkQuestion, convertScores, type QuestionField } from "@/lib/tryout/question-check";
import type { Proposal } from "@/lib/tryout/content";
import { EDITOR_STATUSES, isLive } from "@/lib/tryout/roles";
import { SUBTOPICS_BY_CATEGORY, type BankQuestion, type ContentStatus, type Difficulty, type QuestionCategory, type TryoutPackage } from "@/lib/tryout/taxonomy";
import { CATEGORIES, DIFFICULTY_LABEL, STATUS_LABEL, STATUS_TONE } from "./labels";
import { QuestionHistory } from "./History";
import { QuestionPreview } from "./QuestionPreview";
import { Badge, Button, buttonClass, callApi, Field, IconButton, Input, Panel, Segmented, Select, Switch, Textarea, type Notify } from "./ui";

type Draft = Omit<BankQuestion, "id" | "createdAt" | "updatedAt" | "reviewNote">;

const blank = (): Draft => ({
  examType: "SKD",
  category: "TWK",
  subTopic: SUBTOPICS_BY_CATEGORY.TWK[0],
  difficulty: "MEDIUM",
  stem: "",
  imageUrl: null,
  options: (["A", "B", "C", "D", "E"] as const).map((key, i) => ({ key, text: "", score: i === 0 ? 5 : 0 })),
  explanation: "",
  quickTip: null,
  reference: null,
  status: "DRAFT",
});

const MAX_IMAGE_MB = 1;

const toDraft = ({ id: _id, createdAt: _createdAt, updatedAt: _updatedAt, reviewNote: _reviewNote, ...rest }: BankQuestion): Draft => {
  void [_id, _createdAt, _updatedAt, _reviewNote];
  return rest;
};

/** Potongan rumus. Di luar $…$ potongan dibungkus $ supaya langsung terbaca sebagai rumus. */
const SNIPPETS = [
  { label: "B", title: "Tebal", wrap: "**" },
  { label: "a/b", title: "Pecahan", math: "\\frac{a}{b}" },
  { label: "√", title: "Akar", math: "\\sqrt{x}" },
  { label: "x²", title: "Pangkat", math: "x^{2}" },
  { label: "×", title: "Kali", math: "\\times" },
  { label: "÷", title: "Bagi", math: "\\div" },
  { label: "≤", title: "Kurang dari atau sama dengan", math: "\\le" },
  { label: "≥", title: "Lebih dari atau sama dengan", math: "\\ge" },
  { label: "Tabel", title: "Sisipkan tabel", block: "Tabel: Judul tabel\n| Uraian | Januari | Februari |\n| --- | --- | --- |\n| Baris 1 | 10 | 20 |\n| Baris 2 | 30 | 40 |\n" },
] as const;

function insertAtCursor(el: HTMLTextAreaElement | HTMLInputElement, snippet: (typeof SNIPPETS)[number]) {
  const start = el.selectionStart ?? el.value.length;
  const end = el.selectionEnd ?? start;
  const selected = el.value.slice(start, end);
  const insideMath = (el.value.slice(0, start).match(/\$/g)?.length ?? 0) % 2 === 1;
  const text = "block" in snippet ? `${start > 0 && el.value[start - 1] !== "\n" ? "\n" : ""}${snippet.block}` : "wrap" in snippet ? `**${selected || "teks"}**` : insideMath ? `${snippet.math} ` : `$${snippet.math}$`;
  el.focus();
  // execCommand menjaga riwayat undo (Ctrl/⌘+Z); setRangeText jadi cadangan bila browser menolaknya
  if (!document.execCommand("insertText", false, text)) {
    el.setRangeText(text, start, end, "end");
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

export function QuestionEditor({
  isAdmin,
  question,
  proposal,
  packages,
  prevId,
  nextId,
  position,
  onOpen,
  onBack,
  onSaved,
  onReview,
  notify,
}: {
  isAdmin: boolean;
  question: BankQuestion | null;
  /** Usulan yang belum diputuskan atau dikembalikan atas soal ini. */
  proposal?: Proposal;
  packages: TryoutPackage[];
  prevId?: string;
  nextId?: string;
  position?: string;
  onOpen: (id: string) => void;
  onBack: () => void;
  /** Null berarti yang tersimpan adalah usulan, bukan soalnya. */
  onSaved: (q: BankQuestion | null) => Promise<void> | void;
  onReview: () => void;
  notify: Notify;
}) {
  const proposing = !isAdmin && question !== null && isLive(question.status);
  const base = useMemo(() => (question ? toDraft(proposing && proposal ? proposal.snapshot : question) : blank()), [question, proposing, proposal]);
  const baseJson = useMemo(() => JSON.stringify(base), [base]);
  const storageKey = `admin-soal:${question?.id ?? "baru"}`;

  const [draft, setDraft] = useState<Draft>(base);
  const [restored, setRestored] = useState<null | "same" | "stale">(null);
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showIssues, setShowIssues] = useState(Boolean(question));
  const [view, setView] = useState<"ujian" | "pembahasan">("ujian");
  const lastField = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const dirty = JSON.stringify(draft) !== baseJson;
  const issues = useMemo(() => checkQuestion(draft), [draft]);
  const errors = issues.filter((i) => i.level === "error");
  const usedIn = question ? packages.filter((p) => p.questionIds.includes(question.id)) : [];
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  // Isian yang belum disimpan bertahan saat halaman dimuat ulang atau berpindah menu
  const ready = useRef(false);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw) as { base: string; draft: Draft };
        setDraft(saved.draft);
        setRestored(saved.base === baseJson ? "same" : "stale");
      }
    } catch {
      // Penyimpanan browser tidak tersedia: editor tetap jalan tanpa pemulihan
    }
    // Hanya saat editor dibuka; panel memakai key per soal
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!ready.current) {
      ready.current = true;
      return;
    }
    try {
      if (dirty) sessionStorage.setItem(storageKey, JSON.stringify({ base: baseJson, draft }));
      else sessionStorage.removeItem(storageKey);
    } catch {
      // lihat catatan di atas
    }
  }, [dirty, draft, baseJson, storageKey]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const discard = () => {
    setDraft(base);
    setRestored(null);
  };

  const focusField = (field: QuestionField) => {
    formRef.current?.querySelector<HTMLElement>(`[data-field="${field}"]`)?.focus();
  };

  const save = async () => {
    if (saving) return;
    setShowIssues(true);
    if (errors.length) {
      focusField(errors[0].field);
      notify(errors[0].message, "error");
      return;
    }
    setSaving(true);
    const sent = draft;
    const r = await callApi<{ question?: BankQuestion }>("/api/admin/questions", "POST", {
      ...draft,
      ...(question ? { seen: { updatedAt: question.updatedAt ?? null, proposalId: proposal?.id ?? null } } : {}),
      id: question?.id,
      examType: draft.category === "SKB" ? "SKB" : draft.examType === "SKB" ? "SKD" : draft.examType,
      imageUrl: draft.imageUrl?.trim() || null,
      quickTip: draft.quickTip?.trim() || null,
      reference: draft.reference?.trim() || null,
    });
    setSaving(false);
    if (!r.ok) return notify(r.error, "error");
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      // lihat catatan di atas
    }
    setRestored(null);
    const saved = r.data.question;
    if (!saved) {
      notify("Usulan terkirim. Versi lama tetap tayang sampai admin menyetujui.");
      return void onSaved(null);
    }
    // Soal baru: panel membuka ulang editor dengan ID-nya. Ketikan selama proses simpan tidak ditimpa
    if (question) setDraft((d) => (d === sent ? toDraft(saved) : d));
    notify(!isAdmin && saved.status === "REVIEW" ? "Soal dikirim untuk ditinjau admin." : question ? "Perubahan soal disimpan." : "Soal baru disimpan.");
    void onSaved(saved);
  };

  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onCategory = (category: QuestionCategory) => {
    if (category === draft.category) return;
    const crossesTkp = (category === "TKP") !== (draft.category === "TKP");
    set({
      category,
      subTopic: SUBTOPICS_BY_CATEGORY[category][0],
      options: crossesTkp ? convertScores(draft.options, category) : draft.options,
    });
  };
  const upload = async (file: File) => {
    if (file.size > MAX_IMAGE_MB * 1_000_000) return notify(`Gambar terlalu besar. Maksimal ${MAX_IMAGE_MB} MB.`, "error");
    setUploading(true);
    try {
      const res = await fetch("/api/admin/images", { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: file });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (data.url) set({ imageUrl: data.url });
      else notify(data.error ?? "Gambar gagal diunggah. Coba lagi.", "error");
    } catch {
      notify("Tidak bisa menghubungi server. Periksa koneksi, lalu coba lagi.", "error");
    } finally {
      setUploading(false);
    }
  };
  const setOption = (i: number, patch: Partial<Draft["options"][number]>) =>
    setDraft((d) => ({ ...d, options: d.options.map((o, x) => (x === i ? { ...o, ...patch } : o)) }));
  const track = {
    onFocus: (e: React.FocusEvent<HTMLTextAreaElement | HTMLInputElement>) => {
      lastField.current = e.currentTarget;
    },
  };

  return (
    <div ref={formRef} className="mx-auto max-w-[1080px]">
      <div className="sticky top-[60px] z-20 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-black/[0.06] bg-white/95 px-3 py-2 shadow-[0_2px_10px_rgba(15,23,42,0.04)] backdrop-blur-md">
        <Button variant="ghost" size="sm" onClick={onBack} className="-ml-1">
          <ArrowLeft aria-hidden className="size-4" /> <span className="max-sm:sr-only">Bank soal</span>
        </Button>
        <div className="h-5 w-px bg-black/[0.08] max-sm:hidden" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-[13px] font-semibold tracking-[-0.015em] text-slate-900">
              {question ? "Edit Soal" : "Tulis Soal Baru"}
            </h1>
            <span
              aria-live="polite"
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                saving
                  ? "bg-slate-100 text-slate-600"
                  : dirty
                    ? "bg-amber-50 text-amber-800"
                    : question
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-500"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  saving ? "bg-slate-400" : dirty ? "bg-amber-500" : question ? "bg-emerald-500" : "bg-slate-300"
                }`}
              />
              {saving ? "Menyimpan…" : dirty ? "Belum disimpan" : question ? "Tersimpan" : "Draf baru"}
            </span>
          </div>
          {question && <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500 max-sm:hidden">{question.id}</p>}
        </div>
        {question && position && (
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 px-1.5 py-0.5 text-[11.5px] font-medium text-slate-600 tabular-nums max-md:hidden">
            <IconButton label="Soal sebelumnya" disabled={!prevId} onClick={() => prevId && onOpen(prevId)} className="!size-7">
              <ChevronLeft />
            </IconButton>
            <span className="px-1">{position}</span>
            <IconButton label="Soal berikutnya" disabled={!nextId} onClick={() => nextId && onOpen(nextId)} className="!size-7">
              <ChevronRight />
            </IconButton>
          </div>
        )}
        <div className="flex items-center gap-2">
          {question && (
            <Button variant="ghost" size="sm" onClick={() => setHistory(true)}>
              Riwayat
            </Button>
          )}
          {proposing ? (
            <span className="max-sm:hidden">
              <Badge tone={STATUS_TONE[question.status]}>{STATUS_LABEL[question.status]}</Badge>
            </span>
          ) : (
            <Select aria-label="Status soal" value={draft.status} onChange={(e) => set({ status: e.target.value as ContentStatus })} className="!h-8.5 !w-auto !rounded-lg">
              {(Object.keys(STATUS_LABEL) as ContentStatus[])
                .filter((v) => isAdmin || EDITOR_STATUSES.includes(v))
                .map((v) => (
                  <option key={v} value={v}>
                    {STATUS_LABEL[v]}
                  </option>
                ))}
            </Select>
          )}
          <Button variant="primary" size="sm" disabled={saving || (!dirty && Boolean(question))} onClick={() => void save()} title="Ctrl/⌘ + S">
            {proposing ? "Ajukan Perubahan" : "Simpan"}
          </Button>
        </div>
      </div>

      {restored && (
        <div role="status" className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-[12.5px] text-amber-950">
          <span>
            {restored === "same"
              ? "Isian terakhir yang belum disimpan sudah dipulihkan."
              : "Isian yang belum disimpan dipulihkan, tetapi soal ini sudah berubah sejak itu. Cek lagi sebelum menyimpan."}
          </span>
          <Button size="sm" onClick={discard}>
            Buang isian ini
          </Button>
        </div>
      )}

      {proposal && !restored && (
        <div role="status" className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 px-3.5 py-2 text-[12.5px] text-amber-950">
          <span>
            {proposal.action === "REJECTED"
              ? `${isAdmin ? "Usulan perubahan soal ini sudah dikembalikan" : "Admin mengembalikan usulan ini"}: ${proposal.note}`
              : isAdmin
                ? `${proposal.actor} mengusulkan perubahan atas soal ini.`
                : "Usulan ini menunggu keputusan admin. Kamu masih bisa memperbaikinya."}
          </span>
          {isAdmin && proposal.action === "PENDING" && (
            <Button size="sm" onClick={onReview}>
              Tinjau usulan
            </Button>
          )}
        </div>
      )}
      {question?.reviewNote && question.status === "DRAFT" && (
        <p role="status" className="mt-4 rounded-xl bg-amber-50 px-3.5 py-2 text-[12.5px] text-amber-950 wrap-anywhere">
          Dikembalikan admin: {question.reviewNote}
        </p>
      )}
      {proposing && !proposal && (
        <p className="mt-4 rounded-xl bg-white px-3.5 py-2 text-[12.5px] text-slate-600 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          Soal ini sudah tayang. Perubahanmu menjadi usulan dan baru berlaku setelah disetujui admin.
        </p>
      )}

      <div className="mt-4 grid items-start gap-4 sm:mt-5 sm:gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4 sm:space-y-4">
          <Panel className="p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <p className="mb-1.5 text-[12.5px] font-medium text-ink">Kategori</p>
                <Segmented label="Kategori" value={draft.category} onChange={onCategory} options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
              </div>
              <Field label="Subtopik">
                <Select value={draft.subTopic} onChange={(e) => set({ subTopic: e.target.value })}>
                  {!SUBTOPICS_BY_CATEGORY[draft.category].includes(draft.subTopic) && <option>{draft.subTopic}</option>}
                  {SUBTOPICS_BY_CATEGORY[draft.category].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Kesulitan">
                <Select value={draft.difficulty} onChange={(e) => set({ difficulty: e.target.value as Difficulty })}>
                  {Object.entries(DIFFICULTY_LABEL).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            {usedIn.length > 0 && (
              <p className="mt-4 text-[12.5px] text-muted">
                Dipakai di {usedIn.map((p) => p.title).join(", ")}.
                {draft.status !== "PUBLISHED" && (
                  <span className="text-amber-800"> Selama tidak tayang, soal ini tidak diberikan ke peserta yang baru mulai.</span>
                )}
              </p>
            )}
            {isAdmin && draft.category !== "SKB" && usedIn.length === 0 && (
              <div className="mt-4 flex items-center justify-between gap-4 border-t border-line pt-4">
                <div>
                  <p className="text-[12.5px] font-medium text-ink">Tampilkan di latihan publik</p>
                  <p className="text-[11.5px] text-muted">Siapa pun bisa melihat kunci dan pembahasannya. Soal ini tidak ikut dirakit ke paket.</p>
                </div>
                <Switch label="Soal latihan (tidak masuk paket)" checked={Boolean(draft.practice)} onChange={(practice) => set({ practice })} />
              </div>
            )}
          </Panel>

          <Panel>
            <div
              role="toolbar"
              aria-label="Format teks"
              className="z-10 flex items-center gap-1 overflow-x-auto rounded-t-xl sm:sticky sm:top-[118px] border-b border-black/[0.05] bg-slate-50 px-3.5 py-2"
            >
              {SNIPPETS.map((s) => (
                <button
                  key={s.title}
                  type="button"
                  title={s.title}
                  aria-label={s.title}
                  // Tanpa ini klik mengambil fokus dan posisi kursor di isian hilang
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    const el = lastField.current ?? formRef.current?.querySelector<HTMLTextAreaElement>('[data-field="stem"]');
                    if (el) insertAtCursor(el, s);
                  }}
                  className={`h-8 min-w-8 shrink-0 rounded-lg px-2 text-[12.5px] text-slate-700 transition-colors hover:bg-white hover:text-slate-900 hover:shadow-xs ${s.label === "B" ? "font-bold" : ""}`}
                >
                  {s.label}
                </button>
              ))}
              <span className="ml-2 text-[11.5px] whitespace-nowrap text-slate-500 max-sm:hidden">
                Rumus ditulis di antara <code className="font-mono text-slate-600">$…$</code>
              </span>
            </div>

            <div className="space-y-4 p-4">
              <Field label="Teks soal">
                <Textarea {...track} data-field="stem" value={draft.stem} onChange={(e) => set({ stem: e.target.value })} className="min-h-28" />
              </Field>
              <div className="flex items-end gap-2">
                <Field label="Gambar (opsional)" className="min-w-0 flex-1">
                  <Input value={draft.imageUrl ?? ""} placeholder="Unggah, atau tempel alamat gambar" onChange={(e) => set({ imageUrl: e.target.value || null })} />
                </Field>
                <label className={`${buttonClass("outline")} cursor-pointer focus-within:ring-2 focus-within:ring-maroon-600/40 ${uploading ? "pointer-events-none opacity-50" : ""}`}>
                  <Upload aria-hidden className="size-3.5" /> {uploading ? "Mengunggah…" : "Unggah"}
                  <input
                    type="file"
                    aria-label="Unggah gambar soal"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploading}
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) void upload(file);
                    }}
                  />
                </label>
              </div>
              <p className="!mt-1.5 text-[11.5px] text-muted">PNG, JPG, atau WebP, maksimal {MAX_IMAGE_MB} MB.</p>

              <fieldset>
                <legend className="text-[12.5px] font-medium text-ink">Jawaban</legend>
                <p className="mt-0.5 mb-2.5 text-[11.5px] text-muted">
                  {draft.category === "TKP" ? "Tiap opsi punya poin berbeda, 1 sampai 5. Poin yang sudah terpakai akan bertukar." : "Pilih satu opsi sebagai kunci jawaban."}
                </p>
                <ul className="space-y-2.5">
                  {draft.options.map((o, i) => {
                    const tkp = draft.category === "TKP";
                    const key = !tkp && o.score === 5;
                    return (
                      <li key={o.key} className={`flex gap-3 rounded-xl border p-2.5 ${key ? "border-emerald-400 bg-emerald-50/60" : "border-line"}`}>
                        {tkp ? (
                          <span className="mt-1.5 w-5 shrink-0 text-center text-[12.5px] font-semibold text-slate-600">{o.key}</span>
                        ) : (
                          <label className="flex h-9 shrink-0 cursor-pointer items-center gap-2 text-[12.5px] font-semibold text-slate-600">
                            <input
                              type="radio"
                              name="kunci"
                              checked={key}
                              onChange={() => set({ options: assignScore(draft.options, o.key, 5, draft.category) })}
                              aria-label={`Jadikan opsi ${o.key} kunci jawaban`}
                              className="size-4 accent-emerald-700"
                            />
                            {o.key}
                          </label>
                        )}
                        <div className="min-w-0 flex-1 space-y-2">
                          <Textarea
                            {...track}
                            data-field={i === 0 ? "options" : undefined}
                            rows={1}
                            aria-label={`Teks opsi ${o.key}`}
                            placeholder={`Teks opsi ${o.key} (boleh kosong jika pakai gambar)`}
                            value={o.text}
                            onChange={(e) => setOption(i, { text: e.target.value })}
                            className="!min-h-8 !py-1.5"
                          />
                          <div className="flex items-center gap-2">
                            <Input
                              aria-label={`URL gambar opsi ${o.key}`}
                              placeholder={`URL gambar opsi ${o.key} (opsional, mis. /images/soal/...)`}
                              value={o.imageUrl ?? ""}
                              onChange={(e) => setOption(i, { imageUrl: e.target.value.trim() || null })}
                              className="!h-8 text-[11.5px]"
                            />
                            {o.imageUrl && (
                              <button
                                type="button"
                                onClick={() => setOption(i, { imageUrl: null })}
                                className="shrink-0 rounded-lg border border-black/[0.08] px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-maroon-50 hover:text-maroon-600"
                              >
                                Hapus
                              </button>
                            )}
                          </div>
                          {tkp && (
                            <Textarea
                              {...track}
                              rows={1}
                              aria-label={`Alasan poin opsi ${o.key}`}
                              placeholder="Alasan poin ini"
                              value={o.rationale ?? ""}
                              onChange={(e) => setOption(i, { rationale: e.target.value })}
                              className="!min-h-8 !py-1.5 text-[12.5px]"
                            />
                          )}
                        </div>
                        {tkp && (
                          <Select
                            aria-label={`Poin opsi ${o.key}`}
                            value={o.score}
                            onChange={(e) => set({ options: assignScore(draft.options, o.key, Number(e.target.value), "TKP") })}
                            className="!w-24 shrink-0"
                          >
                            {![1, 2, 3, 4, 5].includes(o.score) && <option value={o.score}>{o.score} poin</option>}
                            {[5, 4, 3, 2, 1].map((n) => (
                              <option key={n} value={n}>
                                {n} poin
                              </option>
                            ))}
                          </Select>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </fieldset>

              <Field label="Pembahasan">
                <Textarea {...track} data-field="explanation" value={draft.explanation} onChange={(e) => set({ explanation: e.target.value })} className="min-h-28" />
              </Field>
              <Field label="Trik cepat (opsional)">
                <Textarea {...track} rows={1} value={draft.quickTip ?? ""} onChange={(e) => set({ quickTip: e.target.value || null })} className="!min-h-8 !py-1.5" />
              </Field>
              <Field label="Referensi (opsional)" hint="Misalnya UU No. 20 Tahun 2023 Pasal 24">
                <Input value={draft.reference ?? ""} onChange={(e) => set({ reference: e.target.value || null })} />
              </Field>
            </div>
          </Panel>
        </div>

        <div className="min-w-0 space-y-4 sm:space-y-4 xl:sticky xl:top-[118px] xl:max-h-[calc(100dvh-134px)] xl:overflow-y-auto">
          {showIssues && (
            <Panel className="px-4 py-3">
              {issues.length === 0 ? (
                <p className="flex items-center gap-2 text-[12.5px] font-medium text-emerald-700">
                  <CheckCircle2 aria-hidden className="size-4 text-emerald-600" /> Isian lengkap, soal siap tayang.
                </p>
              ) : (
                <ul className="space-y-2">
                  {issues.map((i) => (
                    <li key={i.message}>
                      <button type="button" onClick={() => focusField(i.field)} className="flex items-start gap-2 text-left text-[12.5px] text-slate-900 hover:underline">
                        {i.level === "error" ? (
                          <CircleAlert aria-label="Wajib diperbaiki" className="mt-0.5 size-4 shrink-0 text-maroon-600" />
                        ) : (
                          <AlertTriangle aria-label="Peringatan" className="mt-0.5 size-4 shrink-0 text-amber-600" />
                        )}
                        {i.message}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          )}
          <Panel>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.05] px-4 py-2.5">
              <div>
                <h2 className="text-[13px] font-semibold text-slate-900">Pratinjau Layar CAT</h2>
                <p className="text-[11px] text-slate-500">
                  {draft.category} · {draft.subTopic}
                </p>
              </div>
              <Segmented
                label="Mode pratinjau"
                value={view}
                onChange={setView}
                options={[
                  { value: "ujian", label: "Saat Ujian" },
                  { value: "pembahasan", label: "Pembahasan" },
                ]}
              />
            </div>
            <div className="p-4">
              <QuestionPreview q={draft} answers={view === "pembahasan"} />
            </div>
          </Panel>
        </div>
      </div>

      {history && question && (
        <QuestionHistory
          id={question.id}
          onClose={() => setHistory(false)}
          onUse={(old) => {
            setDraft((d) => ({ ...toDraft(old), status: d.status, practice: d.practice }));
            setHistory(false);
            notify("Versi lama dimuat ke editor. Periksa, lalu simpan.");
          }}
        />
      )}
    </div>
  );
}
