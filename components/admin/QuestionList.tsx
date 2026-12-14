"use client";

import { useMemo, useState } from "react";
import { Eye, Image as ImageIcon, Plus, Trash2, Upload } from "lucide-react";
import { QuestionContent } from "@/components/QuestionContent";
import { num } from "@/lib/format";
import { isLive } from "@/lib/tryout/roles";
import { SUBTOPICS_BY_CATEGORY, type BankQuestion, type ContentStatus, type Difficulty, type QuestionCategory, type TryoutPackage } from "@/lib/tryout/taxonomy";
import { CATEGORIES, DIFFICULTY_LABEL, STATUS_LABEL, STATUS_TONE } from "./labels";
import { Trash } from "./History";
import { QuestionPreview } from "./QuestionPreview";
import { Badge, Button, callApi, ConfirmDialog, Dialog, Empty, IconButton, paginate, Pagination, Panel, SearchInput, Segmented, Select, type Notify } from "./ui";

export type QuestionFilter = {
  category: "ALL" | QuestionCategory;
  subTopic: string;
  difficulty: "" | Difficulty;
  status: "" | ContentStatus;
  practice: "" | "YES" | "NO";
  search: string;
  page: number;
};
export const EMPTY_FILTER: QuestionFilter = { category: "ALL", subTopic: "", difficulty: "", status: "", practice: "", search: "", page: 1 };

const PAGE_SIZE = 25;

export function filterQuestions(questions: BankQuestion[], f: QuestionFilter): BankQuestion[] {
  const s = f.search.trim().toLowerCase();
  return questions.filter(
    (q) =>
      (f.category === "ALL" || q.category === f.category) &&
      (!f.subTopic || q.subTopic === f.subTopic) &&
      (!f.difficulty || q.difficulty === f.difficulty) &&
      (!f.status || q.status === f.status) &&
      (!f.practice || (f.practice === "YES") === Boolean(q.practice)) &&
      (!s || q.stem.toLowerCase().includes(s) || q.subTopic.toLowerCase().includes(s) || q.id.toLowerCase().includes(s)),
  );
}

export function QuestionList({
  questions,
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
  questions: BankQuestion[];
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
  const packaged = useMemo(() => new Set(packages.flatMap((p) => p.questionIds)), [packages]);
  const canDelete = (q: BankQuestion) => isAdmin || (!isLive(q.status) && !packaged.has(q.id));

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const q of questions) c[q.category] = (c[q.category] ?? 0) + 1;
    return c;
  }, [questions]);
  const filtered = useMemo(() => filterQuestions(questions, filter), [questions, filter]);
  const { rows, page, pages } = paginate(filtered, filter.page, PAGE_SIZE);
  const set = (patch: Partial<QuestionFilter>) => onFilter({ ...filter, page: 1, ...patch });
  const isFiltered = filter.category !== "ALL" || filter.subTopic || filter.difficulty || filter.status || filter.practice || filter.search;
  const usedIn = deleting ? packages.filter((p) => p.questionIds.includes(deleting.id)) : [];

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

  return (
    <>
      <Panel>
        <div className="space-y-3 border-b border-line p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Segmented
              label="Kategori soal"
              value={filter.category}
              onChange={(category) => set({ category, subTopic: "" })}
              options={[
                { value: "ALL" as const, label: `Semua ${num(questions.length)}` },
                ...CATEGORIES.map((c) => ({ value: c, label: `${c} ${num(counts[c] ?? 0)}` })),
              ]}
            />
            <div className="flex gap-2">
              {isAdmin && <Button onClick={() => setTrash(true)}>Terhapus</Button>}
              <Button onClick={onImport}>
                <Upload aria-hidden className="size-4" /> Impor
              </Button>
              <Button variant="primary" onClick={() => onOpen("baru")}>
                <Plus aria-hidden className="size-4" /> Tulis soal
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput value={filter.search} onChange={(search) => set({ search })} placeholder="Cari teks soal, subtopik, atau ID" className="min-w-56 flex-1" />
            <Select
              aria-label="Subtopik"
              value={filter.subTopic}
              disabled={filter.category === "ALL"}
              onChange={(e) => set({ subTopic: e.target.value })}
              className="sm:w-52"
            >
              <option value="">{filter.category === "ALL" ? "Pilih kategori dulu" : "Semua subtopik"}</option>
              {filter.category !== "ALL" && SUBTOPICS_BY_CATEGORY[filter.category].map((s) => <option key={s}>{s}</option>)}
            </Select>
            <Select aria-label="Kesulitan" value={filter.difficulty} onChange={(e) => set({ difficulty: e.target.value as Difficulty | "" })} className="flex-1 sm:w-40 sm:flex-none">
              <option value="">Semua kesulitan</option>
              {Object.entries(DIFFICULTY_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
            <Select aria-label="Status" value={filter.status} onChange={(e) => set({ status: e.target.value as ContentStatus | "" })} className="flex-1 sm:w-40 sm:flex-none">
              <option value="">Semua status</option>
              {Object.entries(STATUS_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
            <Select aria-label="Latihan publik" value={filter.practice} onChange={(e) => set({ practice: e.target.value as QuestionFilter["practice"] })} className="sm:w-44">
              <option value="">Semua penggunaan</option>
              <option value="YES">Latihan publik</option>
              <option value="NO">Bukan latihan</option>
            </Select>
            {isFiltered && (
              <Button variant="ghost" onClick={() => onFilter(EMPTY_FILTER)}>
                Reset
              </Button>
            )}
          </div>
        </div>

        {rows.length === 0 ? (
          <Empty title="Tidak ada soal yang cocok">Ubah kata kunci atau reset filter untuk melihat semua soal.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((q) => (
              <li key={q.id} className="group relative flex items-start gap-4 px-5 py-3.5 hover:bg-surface">
                <span className="w-9 shrink-0 pt-px text-[13px] font-semibold text-slate-600">{q.category}</span>
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => onOpen(q.id)} className="block w-full text-left after:absolute after:inset-0">
                    <QuestionContent text={q.stem} className="line-clamp-2 text-sm text-ink" />
                  </button>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
                    <span>{q.subTopic}</span>
                    <span aria-hidden>·</span>
                    <span>{DIFFICULTY_LABEL[q.difficulty]}</span>
                    {q.practice && (
                      <>
                        <span aria-hidden>·</span>
                        <span>Latihan publik</span>
                      </>
                    )}
                    {q.imageUrl && (
                      <>
                        <span aria-hidden>·</span>
                        <span className="inline-flex items-center gap-1">
                          <ImageIcon aria-hidden className="size-3.5" /> Bergambar
                        </span>
                      </>
                    )}
                  </p>
                </div>
                <div className="relative z-10 flex shrink-0 items-center gap-1">
                  <span className="mr-1 max-sm:hidden">
                    <Badge tone={STATUS_TONE[q.status]}>{STATUS_LABEL[q.status]}</Badge>
                  </span>
                  <IconButton label="Lihat soal" onClick={() => setPreview(q)}>
                    <Eye />
                  </IconButton>
                  {canDelete(q) && (
                    <IconButton label="Hapus soal" onClick={() => setDeleting(q)} className="hover:text-accent">
                      <Trash2 />
                    </IconButton>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} pages={pages} total={filtered.length} size={PAGE_SIZE} unit="soal" onPage={(p) => onFilter({ ...filter, page: p })} />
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
          <p className="line-clamp-3 rounded-2xl bg-surface px-3 py-2 text-ink">{deleting.stem}</p>
          {usedIn.length > 0 && (
            <p className="mt-3 text-ink">
              Soal ini juga akan keluar dari {usedIn.length} paket: <strong>{usedIn.map((p) => p.title).join(", ")}</strong>.
            </p>
          )}
          <p className="mt-3">{isAdmin ? "Soal bisa dipulihkan dari tombol Terhapus." : "Kalau berubah pikiran, admin bisa memulihkannya."}</p>
        </ConfirmDialog>
      )}
      {trash && <Trash kind="QUESTION" onClose={() => setTrash(false)} onRestored={onRestored} notify={notify} />}
    </>
  );
}
