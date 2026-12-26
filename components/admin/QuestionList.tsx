"use client";

import { useMemo, useState } from "react";
import { BookOpen, Copy, Eye, PenLine, Target, Trash2 } from "lucide-react";
import { QuestionContent } from "@/components/QuestionContent";
import { num } from "@/lib/format";
import { isLive } from "@/lib/tryout/roles";
import { SUBTOPICS_BY_CATEGORY, type BankQuestion, type ContentStatus, type Difficulty, type TryoutPackage } from "@/lib/tryout/taxonomy";
import { PageHeader, StatCards } from "./page";
import { CATEGORIES, DIFFICULTY_LABEL, STATUS_LABEL } from "./labels";
import { Trash } from "./History";
import { QuestionPreview } from "./QuestionPreview";
import { Button, callApi, ConfirmDialog, Dialog, Empty, IconButton, Pagination, Panel, SearchInput, Segmented, Select, type Notify } from "./ui";

import { PAGE_SIZE } from "@/lib/admin/page";
import { EMPTY_FILTER, type QuestionFilter } from "@/lib/admin/question-filter";
import type { questionPage } from "@/lib/admin/questions";
import type { SimilarPair } from "@/lib/admin/similar";
import { withoutTables } from "@/lib/tryout/table";
export type { QuestionFilter } from "@/lib/admin/question-filter";

const STATUS_TEXT: Record<ContentStatus, string> = { PUBLISHED: "text-emerald-700", REVIEW: "text-amber-700", DRAFT: "text-slate-500", ARCHIVED: "text-slate-400" };

export function QuestionList({
  result,
  refreshing,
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
  refreshing: boolean;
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

  // Jumlah per tingkat mengikuti kategori yang sedang dibuka
  const levelCount = (d: Difficulty) => (filter.category === "ALL" ? CATEGORIES : [filter.category]).reduce((n, c) => n + (counts.levels[c]?.[d] ?? 0), 0);
  const allPicked = rows.length > 0 && rows.every((q) => picked.has(q.id));
  const columns = isAdmin
    ? "grid-cols-[auto_minmax(0,1fr)_auto] md:grid-cols-[auto_minmax(0,1fr)_170px_70px_96px_76px]"
    : "grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_170px_70px_96px_76px]";
  const pageCheck = (
    <input type="checkbox" aria-label="Pilih semua soal di halaman ini" checked={allPicked}
      onChange={(e) => setPicked((s) => {
        const next = new Set(s);
        for (const q of rows) if (e.target.checked) next.add(q.id); else next.delete(q.id);
        return next;
      })} />
  );

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <PageHeader title="Bank soal" desc={`${num(counts.all)} soal, ${pubPct}% sudah tayang`}>
        {isAdmin && <Button variant="ghost" onClick={() => setTrash(true)}>Terhapus</Button>}
        <Button variant="ghost" onClick={onImport}>Impor soal</Button>
        <Button variant="primary" onClick={() => onOpen("baru")}>Tulis soal</Button>
      </PageHeader>

      <StatCards items={[
        { label: "Tayang", value: num(counts.published), note: "dipakai peserta", icon: BookOpen, tone: "green", active: filter.status === "PUBLISHED", onClick: () => set({ status: filter.status === "PUBLISHED" ? "" : "PUBLISHED" }) },
        { label: "Belum tayang", value: num(counts.draft + counts.review), note: `${num(counts.draft)} draf, ${num(counts.review)} tinjauan`, icon: PenLine, tone: "amber", active: filter.status === "DRAFT" || filter.status === "REVIEW", onClick: () => set({ status: filter.status === "DRAFT" || filter.status === "REVIEW" ? "" : counts.review > 0 ? "REVIEW" : "DRAFT" }) },
        { label: "Latihan publik", value: num(counts.practice), note: "tidak dipakai paket", icon: Target, tone: "blue", active: filter.practice === "YES", onClick: () => set({ practice: filter.practice === "YES" ? "" : "YES" }) },
        { label: "Soal kembar", value: num(counts.duplicates), note: searching ? "mencari…" : counts.duplicates ? "lihat soal yang mirip" : "tidak ada", icon: Copy, tone: "violet", onClick: () => void findSimilar() },
      ]} />

      <Panel>
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Segmented label="Kategori soal" value={filter.category} onChange={(category) => set({ category, subTopic: "" })}
              options={[{ value: "ALL", label: "Semua" }, ...CATEGORIES.map((c) => ({ value: c, label: <>{c} <span className="opacity-60">{num(counts.byCat[c] ?? 0)}</span></> }))]} />
            <SearchInput value={filter.search} onChange={(search) => set({ search })} placeholder="Cari soal, subtopik, atau ID" className="w-full sm:w-64" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {filter.category !== "ALL" && (
              <Select aria-label="Subtopik" value={filter.subTopic} onChange={(e) => set({ subTopic: e.target.value })} className="sm:w-48">
                <option value="">Subtopik</option>
                {SUBTOPICS_BY_CATEGORY[filter.category].map((s) => <option key={s}>{s}</option>)}
              </Select>
            )}
            <Select aria-label="Kesulitan" value={filter.difficulty} onChange={(e) => set({ difficulty: e.target.value as Difficulty | "" })} className="sm:w-44">
              <option value="">Kesulitan</option>
              {(Object.entries(DIFFICULTY_LABEL) as [Difficulty, string][]).map(([v, l]) => <option key={v} value={v}>{l} ({num(levelCount(v))})</option>)}
            </Select>
            <Select aria-label="Status" value={filter.status} onChange={(e) => set({ status: e.target.value as ContentStatus | "" })} className="sm:w-40">
              <option value="">Status</option>
              {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
            <Select aria-label="Latihan publik" value={filter.practice} onChange={(e) => set({ practice: e.target.value as QuestionFilter["practice"] })} className="sm:w-44">
              <option value="">Penggunaan</option>
              <option value="YES">Latihan publik</option>
              <option value="NO">Bukan latihan</option>
            </Select>
            {isFiltered && <Button variant="ghost" onClick={() => onFilter(EMPTY_FILTER)}>Reset</Button>}
          </div>
        </div>

        <div className="px-4 sm:px-5">
          {picked.size > 0 ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-surface px-3 py-2 text-[12.5px]">
              {rows.length > 0 && pageCheck}
              <b className="ml-1 font-semibold text-slate-900">{num(picked.size)} dipilih</b>
              <Button size="sm" variant="ghost" onClick={() => void pickMatching()}>Pilih semua hasil</Button>
              <Button size="sm" variant="ghost" onClick={() => setPicked(new Set())}>Batal</Button>
              <span className="hidden flex-1 lg:block" />
              <Select aria-label="Ubah status" value={change.status} onChange={(e) => setChange((c) => ({ ...c, status: e.target.value as ContentStatus | "" }))} className="w-32">
                <option value="">Status…</option>
                {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </Select>
              <Select aria-label="Ubah kesulitan" value={change.difficulty} onChange={(e) => setChange((c) => ({ ...c, difficulty: e.target.value as Difficulty | "" }))} className="w-32">
                <option value="">Kesulitan…</option>
                {Object.entries(DIFFICULTY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </Select>
              {filter.category !== "ALL" && (
                <Select aria-label="Ubah subtopik" value={change.subTopic} onChange={(e) => setChange((c) => ({ ...c, subTopic: e.target.value }))} className="w-40">
                  <option value="">Subtopik…</option>
                  {SUBTOPICS_BY_CATEGORY[filter.category].map((s) => <option key={s}>{s}</option>)}
                </Select>
              )}
              <Button size="sm" variant="primary" disabled={!change.status && !change.difficulty && !change.subTopic} onClick={() => setConfirmBulk(true)}>Terapkan</Button>
            </div>
          ) : rows.length > 0 && (
            <div className={`grid ${columns} min-h-10 items-center gap-x-4 rounded-lg bg-surface px-3 text-[12px] text-slate-500`}>
              {isAdmin && pageCheck}
              <span>Soal</span>
              <span className="hidden md:block">Subtopik</span>
              <span className="hidden md:block">Tingkat</span>
              <span className="hidden md:block">Status</span>
              <span className="hidden md:block" />
            </div>
          )}

          <div className="admin-rows" data-stale={refreshing}>{rows.length === 0 ? (
            <Empty title="Tidak ada soal yang cocok">Ubah kata kunci atau reset filter untuk melihat semua soal.</Empty>
          ) : (
            <ul className="divide-y divide-slate-100">
              {rows.map((q) => {
                const status = <span className={`whitespace-nowrap ${STATUS_TEXT[q.status]}`}><span aria-hidden className="mr-1.5 inline-block size-1.5 rounded-full bg-current align-middle" />{STATUS_LABEL[q.status]}</span>;
                return (
                  <li key={q.id} className={`relative grid ${columns} items-center gap-x-4 rounded-lg px-3 py-3.5 text-[12.5px] text-slate-500 transition-colors hover:bg-surface`}>
                    {isAdmin && <input type="checkbox" aria-label={`Pilih soal ${q.id}`} checked={picked.has(q.id)} onChange={() => toggle(q.id)} className="relative z-10" />}
                    <div className="min-w-0">
                      <button type="button" onClick={() => onOpen(q.id)} className="block w-full text-left after:absolute after:inset-0">
                        <QuestionContent brief text={q.stem} className="line-clamp-2 text-[13px] leading-relaxed text-slate-900" />
                      </button>
                      <p className="mt-1 text-[12px] text-slate-400 md:hidden">{q.category} · {q.subTopic} · {DIFFICULTY_LABEL[q.difficulty]}</p>
                      <p className="mt-0.5 text-[12px] md:hidden">{status}</p>
                      {(q.practice || q.imageUrl) && <p className="mt-0.5 text-[12px] text-slate-400">{[q.practice && "Latihan publik", q.imageUrl && "Bergambar"].filter(Boolean).join(" · ")}</p>}
                    </div>
                    <span className="hidden min-w-0 md:block"><span className="block truncate text-slate-700">{q.subTopic}</span><span className="text-[12px] text-slate-400">{q.category}</span></span>
                    <span className="hidden md:block">{DIFFICULTY_LABEL[q.difficulty]}</span>
                    <span className="hidden md:block">{status}</span>
                    <span className="relative z-10 flex flex-col items-end md:flex-row md:justify-end">
                      <IconButton label="Lihat soal" onClick={() => setPreview(q)}><Eye /></IconButton>
                      {canDelete(q) && <IconButton label="Hapus soal" onClick={() => setDeleting(q)} className="hover:text-maroon-600"><Trash2 /></IconButton>}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}</div>
        </div>
        <Pagination page={page} pages={pages} total={total} size={PAGE_SIZE} unit="soal" onPage={(p) => onFilter({ ...filter, page: p })} />
      </Panel>

      {preview && (
        <Dialog
          side
          width="max-w-xl"
          title={`${preview.category} · ${preview.subTopic}`}
          onClose={() => setPreview(null)}
          footer={
            <Button variant="primary" onClick={() => onOpen(preview.id)}>
              Buka di editor
            </Button>
          }
        >
          <QuestionPreview q={preview} answers />
        </Dialog>
      )}

      {deleting && (
        <ConfirmDialog title="Hapus soal ini?" confirmLabel="Hapus soal" danger busy={busy} onConfirm={() => void onDelete()} onClose={() => setDeleting(null)}>
          <p className="line-clamp-3 rounded-xl bg-surface px-4 py-3 text-slate-900">{withoutTables(deleting.stem)}</p>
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
        <Dialog side width="max-w-2xl" title={similar.length < 100 ? `${num(similar.length)} pasang soal mirip` : "100 pasang soal paling mirip"} onClose={() => setSimilar(null)}>
          {similar.length === 0 ? <Empty title="Tidak ada soal yang mirip" /> : (
            <ul className="divide-y divide-slate-100">
              {similar.map((p) => (
                <li key={`${p.a.id}-${p.b.id}`} className="py-4 text-[13px] first:pt-0">
                  <p className="mb-1 text-[12px] text-slate-500">{p.a.category} · mirip {p.score}%</p>
                  {[p.a, p.b].map((q) => (
                    <button key={q.id} type="button" onClick={() => onOpen(q.id)} className="-mx-3 block w-[calc(100%+1.5rem)] rounded-lg px-3 py-2 text-left hover:bg-surface">
                      <span className="line-clamp-2 text-slate-900">{withoutTables(q.stem)}</span>
                      <span className="text-[12px] text-slate-400">{q.id}</span>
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
