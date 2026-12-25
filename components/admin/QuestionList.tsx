"use client";

import { useMemo, useState } from "react";
import { Eye, Image as ImageIcon, Plus, Trash2, Upload } from "lucide-react";
import { QuestionContent } from "@/components/QuestionContent";
import { num } from "@/lib/format";
import { isLive } from "@/lib/tryout/roles";
import { SUBTOPICS_BY_CATEGORY, type BankQuestion, type ContentStatus, type Difficulty, type TryoutPackage } from "@/lib/tryout/taxonomy";
import { heroPrimary, heroSecondary, PageHero } from "./PageHero";
import { CATEGORIES, DIFFICULTY_LABEL, STATUS_LABEL } from "./labels";
import { Trash } from "./History";
import { QuestionPreview } from "./QuestionPreview";
import { Button, callApi, ConfirmDialog, Dialog, Empty, IconButton, Pagination, Panel, SearchInput, Select, type Notify } from "./ui";

import { PAGE_SIZE } from "@/lib/admin/page";
import { EMPTY_FILTER, type QuestionFilter } from "@/lib/admin/question-filter";
import type { questionPage } from "@/lib/admin/questions";
import type { SimilarPair } from "@/lib/admin/similar";
import { withoutTables } from "@/lib/tryout/table";
export type { QuestionFilter } from "@/lib/admin/question-filter";

export function QuestionList({
  result,
  message,
  packages,
  filter,
  isAdmin,
  onFilter,
  onOpen,
  onImport,
  onDeleted,
  onRestored,
  notify,
}: {
  message: React.ReactNode;
  result: ReturnType<typeof questionPage>;
  packages: TryoutPackage[];
  filter: QuestionFilter;
  isAdmin: boolean;
  onFilter: (f: QuestionFilter) => void;
  onOpen: (id: string) => void;
  onImport: () => void;
  onDeleted: (id: string) => void;
  onRestored: () => Promise<void>;
  notify: Notify;
}) {
  const [preview, setPreview] = useState<BankQuestion | null>(null);
  const [deleting, setDeleting] = useState<BankQuestion | null>(null);
  const [busy, setBusy] = useState(false);
  const [trash, setTrash] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [change, setChange] = useState<{ status: ContentStatus | ""; difficulty: Difficulty | ""; subTopic: string }>({ status: "", difficulty: "", subTopic: "" });
  const [confirmBulk, setConfirmBulk] = useState(false);
  const [similar, setSimilar] = useState<SimilarPair[] | null>(null);
  const [searching, setSearching] = useState(false);
  const toggle = (id: string) => setPicked((s) => {
    const next = new Set(s);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  const pickMatching = async () => {
    const query = new URLSearchParams({ matching: "1", category: filter.category, subTopic: filter.subTopic, difficulty: filter.difficulty, status: filter.status, practice: filter.practice, search: filter.search });
    const r = await callApi<{ ids: string[] }>(`/api/admin/store?${query}`);
    if (!r.ok) return notify(r.error, "error");
    if (r.data.ids.length > 500) notify("Hanya 500 soal pertama yang dipilih. Persempit saringan untuk sisanya.", "error");
    setPicked(new Set(r.data.ids.slice(0, 500)));
  };
  const applyBulk = async () => {
    setBusy(true);
    const body = Object.fromEntries(Object.entries(change).filter(([, v]) => v));
    const r = await callApi<{ updated: number }>("/api/admin/questions", "PATCH", { ids: [...picked], change: body });
    setBusy(false);
    setConfirmBulk(false);
    if (!r.ok) return notify(r.error, "error");
    notify(`${r.data.updated} soal diperbarui.`);
    setPicked(new Set());
    setChange({ status: "", difficulty: "", subTopic: "" });
    await onRestored();
  };
  const findSimilar = async () => {
    setSearching(true);
    const r = await callApi<{ pairs: SimilarPair[] }>("/api/admin/store?similar=1");
    setSearching(false);
    if (!r.ok) return notify(r.error, "error");
    setSimilar(r.data.pairs);
  };
  const packaged = useMemo(() => new Set(packages.flatMap((p) => p.questionIds)), [packages]);
  const canDelete = (q: BankQuestion) => isAdmin || (!isLive(q.status) && !packaged.has(q.id));

  const { rows, page, pages, counts, total } = result;
  const set = (patch: Partial<QuestionFilter>) => onFilter({ ...filter, page: 1, ...patch });
  const isFiltered = filter.category !== "ALL" || filter.subTopic || filter.difficulty || filter.status || filter.practice || filter.search;
  const usedIn = deleting ? packages.filter((p) => p.questionIds.includes(deleting.id)) : [];
  const pubPct = counts.all > 0 ? Math.floor((counts.published / counts.all) * 100) : 0;

  const onDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    const r = await callApi(`/api/admin/questions?id=${encodeURIComponent(deleting.id)}`, "DELETE");
    setBusy(false);
    if (!r.ok) return notify(r.error, "error");
    onDeleted(deleting.id);
    setDeleting(null);
    notify("Soal dihapus.");
  };

  const LEVELS = [["EASY", "bg-maroon-200"], ["MEDIUM", "bg-maroon-400"], ["HOTS", "bg-maroon-700"]] as const;
  const selectClass = "!w-full";

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHero
        eyebrow="Bank soal"
        title={`${num(counts.all)} soal, ${pubPct}% sudah tayang`}
        detail={counts.duplicates ? `${num(counts.duplicates)} di antaranya kembar atau hanya berganti nama instansi. Bereskan sebelum menambah paket baru.` : "Tidak ada soal yang tersalin persis."}
        art="korpri-duo-laptop"
        actions={
          <>
            <button type="button" className={heroPrimary} onClick={() => onOpen("baru")}><Plus aria-hidden className="size-4" /> Tulis soal</button>
            <button type="button" className={heroSecondary} onClick={onImport}><Upload aria-hidden className="size-4" /> Impor</button>
            {isAdmin && <button type="button" className={heroSecondary} onClick={() => setTrash(true)}>Terhapus</button>}
          </>
        }
        stats={[
          { label: "Tayang", value: num(counts.published), note: "dipakai peserta", onClick: () => set({ status: "PUBLISHED" }), active: filter.status === "PUBLISHED" },
          { label: "Draf & tinjauan", value: num(counts.draft + counts.review), note: `${num(counts.draft)} draf · ${num(counts.review)} tinjauan`, onClick: () => set({ status: counts.review > 0 ? "REVIEW" : "DRAFT" }), active: filter.status === "DRAFT" || filter.status === "REVIEW" },
          { label: "Latihan publik", value: num(counts.practice), note: "tidak dipakai paket", onClick: () => set({ practice: "YES" }), active: filter.practice === "YES" },
          { label: "Soal kembar", value: num(counts.duplicates), note: searching ? "mencari…" : "klik untuk melihat", warn: counts.duplicates > 0, onClick: () => void findSimilar() },
        ]}
      />

      <div role="group" aria-label="Kategori soal" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {CATEGORIES.map((c) => {
          const total = counts.byCat[c] ?? 0;
          const level = counts.levels[c] ?? { EASY: 0, MEDIUM: 0, HOTS: 0 };
          const on = filter.category === c;
          return (
            <button key={c} type="button" aria-pressed={on} onClick={() => set({ category: on ? "ALL" : c, subTopic: "" })}
              className="rounded-[20px] bg-white p-4 text-left shadow-[0_3px_18px_#401a2008] ring-maroon-600 transition hover:-translate-y-0.5 aria-pressed:ring-2">
              <span className="flex items-baseline justify-between gap-2">
                <b className="text-[14px] font-bold text-slate-900">{c}</b>
                <span className="text-[20px] font-semibold tracking-[-0.03em] text-slate-900 tabular-nums">{num(total)}</span>
              </span>
              <span className="mt-3 flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-slate-100">
                {LEVELS.map(([key, color]) => level[key] > 0 && <span key={key} className={color} style={{ width: `${(level[key] / Math.max(1, total)) * 100}%` }} />)}
              </span>
              <span className="mt-2 flex flex-col gap-0.5 text-[11px] text-slate-500 tabular-nums sm:flex-row sm:justify-between">
                {LEVELS.map(([key, color]) => (
                  <span key={key} className="inline-flex items-center gap-1"><i className={`size-1.5 rounded-full ${color}`} />{DIFFICULTY_LABEL[key]} {num(level[key])}</span>
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <Panel>
        <div className="space-y-2.5 border-b border-black/[0.05] p-4 sm:px-5">
          <div className="flex items-center gap-2.5">
            <SearchInput value={filter.search} onChange={(search) => set({ search })} placeholder="Cari teks soal, subtopik, atau ID…" className="min-w-0 flex-1" />
            {isFiltered && <Button variant="ghost" onClick={() => onFilter(EMPTY_FILTER)}>Reset</Button>}
          </div>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            <Select aria-label="Subtopik" value={filter.subTopic} disabled={filter.category === "ALL"} onChange={(e) => set({ subTopic: e.target.value })} className={selectClass}>
              <option value="">{filter.category === "ALL" ? "Subtopik (pilih kategori)" : "Semua subtopik"}</option>
              {filter.category !== "ALL" && SUBTOPICS_BY_CATEGORY[filter.category].map((s) => <option key={s}>{s}</option>)}
            </Select>
            <Select aria-label="Kesulitan" value={filter.difficulty} onChange={(e) => set({ difficulty: e.target.value as Difficulty | "" })} className={selectClass}>
              <option value="">Semua kesulitan</option>
              {Object.entries(DIFFICULTY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
            <Select aria-label="Status" value={filter.status} onChange={(e) => set({ status: e.target.value as ContentStatus | "" })} className={selectClass}>
              <option value="">Semua status</option>
              {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
            <Select aria-label="Latihan publik" value={filter.practice} onChange={(e) => set({ practice: e.target.value as QuestionFilter["practice"] })} className={selectClass}>
              <option value="">Semua penggunaan</option>
              <option value="YES">Latihan publik</option>
              <option value="NO">Bukan latihan</option>
            </Select>
          </div>
        </div>

        {isAdmin && rows.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5 border-b border-black/[0.05] bg-slate-50 px-5 py-2.5 text-[12.5px] sm:px-6">
            <label className="flex items-center gap-2 text-slate-600">
              <input type="checkbox" checked={rows.every((q) => picked.has(q.id))}
                onChange={(e) => setPicked((s) => {
                  const next = new Set(s);
                  for (const q of rows) if (e.target.checked) next.add(q.id); else next.delete(q.id);
                  return next;
                })} />
              Pilih halaman ini
            </label>
            <button type="button" className="font-medium text-maroon-700" onClick={() => void pickMatching()}>Pilih semua hasil saringan</button>
            {picked.size > 0 && (
              <>
                <b className="text-slate-900">{num(picked.size)} dipilih</b>
                <button type="button" className="text-slate-500 underline" onClick={() => setPicked(new Set())}>Batal</button>
                <Select aria-label="Ubah status" value={change.status} onChange={(e) => setChange((c) => ({ ...c, status: e.target.value as ContentStatus | "" }))} className="!w-36">
                  <option value="">Status…</option>
                  {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </Select>
                <Select aria-label="Ubah kesulitan" value={change.difficulty} onChange={(e) => setChange((c) => ({ ...c, difficulty: e.target.value as Difficulty | "" }))} className="!w-36">
                  <option value="">Kesulitan…</option>
                  {Object.entries(DIFFICULTY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </Select>
                {filter.category !== "ALL" && (
                  <Select aria-label="Ubah subtopik" value={change.subTopic} onChange={(e) => setChange((c) => ({ ...c, subTopic: e.target.value }))} className="!w-44">
                    <option value="">Subtopik…</option>
                    {SUBTOPICS_BY_CATEGORY[filter.category].map((s) => <option key={s}>{s}</option>)}
                  </Select>
                )}
                <Button size="sm" variant="dark" disabled={!change.status && !change.difficulty && !change.subTopic} onClick={() => setConfirmBulk(true)}>
                  Terapkan
                </Button>
              </>
            )}
          </div>
        )}

        {message ?? (rows.length === 0 ? (
          <Empty title="Tidak ada soal yang cocok">Ubah kata kunci atau reset filter untuk melihat semua soal.</Empty>
        ) : (
          <ul className="divide-y divide-black/[0.05]">
            {rows.map((q) => (
              <li
                key={q.id}
                className="group relative flex items-start gap-4 px-5 py-4 transition-colors hover:bg-slate-50 sm:px-6"
              >
                {isAdmin && (
                  <input type="checkbox" aria-label={`Pilih soal ${q.id}`} checked={picked.has(q.id)} onChange={() => toggle(q.id)} className="relative z-10 mt-2" />
                )}
                <span className="mt-0.5 inline-flex h-7 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[11.5px] font-semibold text-slate-900">
                  {q.category}
                </span>
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => onOpen(q.id)} className="block w-full text-left after:absolute after:inset-0">
                    <QuestionContent brief text={q.stem} className="line-clamp-2 text-[13.5px] leading-relaxed font-medium text-slate-900" />
                  </button>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-slate-500">
                    <span className="font-medium text-slate-600">{q.subTopic}</span>
                    <span aria-hidden className="text-slate-300">·</span>
                    <span>{DIFFICULTY_LABEL[q.difficulty]}</span>
                    {q.practice && (
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        Latihan publik
                      </span>
                    )}
                    {q.imageUrl && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        <ImageIcon aria-hidden className="size-3" /> Bergambar
                      </span>
                    )}
                  </div>
                </div>
                <div className="relative z-10 flex shrink-0 items-center gap-1.5">
                  <span
                    className={`mr-1.5 hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium sm:inline-flex ${
                      q.status === "PUBLISHED"
                        ? "bg-emerald-50 text-emerald-700"
                        : q.status === "REVIEW"
                          ? "bg-amber-50 text-amber-800"
                          : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        q.status === "PUBLISHED"
                          ? "bg-emerald-500"
                          : q.status === "REVIEW"
                            ? "bg-amber-500"
                            : "bg-slate-400"
                      }`}
                    />
                    {STATUS_LABEL[q.status]}
                  </span>
                  <IconButton label="Lihat soal" onClick={() => setPreview(q)}>
                    <Eye />
                  </IconButton>
                  {canDelete(q) && (
                    <IconButton label="Hapus soal" onClick={() => setDeleting(q)} className="hover:bg-maroon-50 hover:text-maroon-600">
                      <Trash2 />
                    </IconButton>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ))}
        <Pagination page={page} pages={pages} total={total} size={PAGE_SIZE} unit="soal" onPage={(p) => onFilter({ ...filter, page: p })} />
      </Panel>

      {preview && (
        <Dialog
          side
          width="max-w-xl"
          title={`${preview.category} · ${preview.subTopic}`}
          onClose={() => setPreview(null)}
          footer={
            <Button variant="dark" onClick={() => onOpen(preview.id)}>
              Buka di editor
            </Button>
          }
        >
          <QuestionPreview q={preview} answers />
        </Dialog>
      )}

      {deleting && (
        <ConfirmDialog title="Hapus soal ini?" confirmLabel="Hapus soal" danger busy={busy} onConfirm={() => void onDelete()} onClose={() => setDeleting(null)}>
          <p className="line-clamp-3 rounded-2xl bg-slate-50 px-3.5 py-2.5 text-slate-900">{withoutTables(deleting.stem)}</p>
          {usedIn.length > 0 && (
            <p className="mt-3 text-slate-900">
              Soal ini juga akan keluar dari {usedIn.length} paket: <strong>{usedIn.map((p) => p.title).join(", ")}</strong>.
            </p>
          )}
          <p className="mt-3">{isAdmin ? "Soal bisa dipulihkan dari tombol Terhapus." : "Kalau berubah pikiran, admin bisa memulihkannya."}</p>
        </ConfirmDialog>
      )}
      {confirmBulk && (
        <ConfirmDialog title={`Ubah ${num(picked.size)} soal?`} confirmLabel="Ubah" busy={busy} onClose={() => setConfirmBulk(false)} onConfirm={() => void applyBulk()}>
          {change.status && <p>Status menjadi <b>{STATUS_LABEL[change.status]}</b>.</p>}
          {change.difficulty && <p>Kesulitan menjadi <b>{DIFFICULTY_LABEL[change.difficulty]}</b>.</p>}
          {change.subTopic && <p>Subtopik menjadi <b>{change.subTopic}</b>.</p>}
          <p className="mt-2">Versi lama tiap soal tersimpan di riwayat.</p>
        </ConfirmDialog>
      )}
      {similar && (
        <Dialog side width="max-w-2xl" title={`Soal mirip (${similar.length})`} onClose={() => setSimilar(null)}>
          {similar.length === 0 ? <Empty title="Tidak ada soal yang mirip" /> : (
            <ul className="space-y-3">
              {similar.map((p) => (
                <li key={`${p.a.id}-${p.b.id}`} className="rounded-2xl border border-black/[0.08] p-3 text-[13px]">
                  <p className="mb-2 text-[11.5px] font-semibold text-slate-500">{p.a.category} · mirip {p.score}%</p>
                  {[p.a, p.b].map((q) => (
                    <button key={q.id} type="button" onClick={() => onOpen(q.id)} className="block w-full rounded-xl px-2 py-1.5 text-left hover:bg-slate-50">
                      <span className="line-clamp-2 text-slate-900">{withoutTables(q.stem)}</span>
                      <span className="text-[11px] text-slate-400">{q.id} · buka</span>
                    </button>
                  ))}
                </li>
              ))}
            </ul>
          )}
        </Dialog>
      )}
      {trash && <Trash kind="QUESTION" onClose={() => setTrash(false)} onRestored={onRestored} notify={notify} />}
    </div>
  );
}
