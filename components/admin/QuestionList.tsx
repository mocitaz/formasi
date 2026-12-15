"use client";

import { useMemo, useState } from "react";
import { BookOpen, CheckCircle2, Clock3, Eye, Image as ImageIcon, Plus, Sparkles, Trash2, Upload } from "lucide-react";
import { QuestionContent } from "@/components/QuestionContent";
import { num } from "@/lib/format";
import { isLive } from "@/lib/tryout/roles";
import { SUBTOPICS_BY_CATEGORY, type BankQuestion, type ContentStatus, type Difficulty, type QuestionCategory, type TryoutPackage } from "@/lib/tryout/taxonomy";
import { Figures } from "./Figures";
import { CATEGORIES, DIFFICULTY_LABEL, STATUS_LABEL } from "./labels";
import { Trash } from "./History";
import { QuestionPreview } from "./QuestionPreview";
import { Button, callApi, ConfirmDialog, Dialog, Empty, IconButton, paginate, Pagination, Panel, SearchInput, Segmented, Select, type Notify } from "./ui";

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
    let published = 0;
    let draft = 0;
    let review = 0;
    let practice = 0;
    for (const q of questions) {
      c[q.category] = (c[q.category] ?? 0) + 1;
      if (q.status === "PUBLISHED") published++;
      else if (q.status === "DRAFT") draft++;
      else if (q.status === "REVIEW") review++;
      if (q.practice) practice++;
    }
    return { byCat: c, published, draft, review, practice };
  }, [questions]);

  const filtered = useMemo(() => filterQuestions(questions, filter), [questions, filter]);
  const { rows, page, pages } = paginate(filtered, filter.page, PAGE_SIZE);
  const set = (patch: Partial<QuestionFilter>) => onFilter({ ...filter, page: 1, ...patch });
  const isFiltered = filter.category !== "ALL" || filter.subTopic || filter.difficulty || filter.status || filter.practice || filter.search;
  const usedIn = deleting ? packages.filter((p) => p.questionIds.includes(deleting.id)) : [];
  const pubPct = questions.length > 0 ? Math.round((counts.published / questions.length) * 100) : 0;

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
    <div className="space-y-5">
      {/* Row 1: Bento KPI Summary */}
      <Figures
        items={[
          {
            label: "Total Bank Soal",
            value: num(questions.length),
            note: `${pubPct}% sudah tayang`,
            icon: BookOpen,
            hero: true,
            onClick: () => onFilter(EMPTY_FILTER),
          },
          {
            label: "Soal Tayang",
            value: num(counts.published),
            note: "aktif di simulasi",
            tone: "emerald",
            icon: CheckCircle2,
            onClick: () => set({ status: "PUBLISHED" }),
          },
          {
            label: "Draf & Tinjauan",
            value: num(counts.draft + counts.review),
            note: `${num(counts.draft)} draf · ${num(counts.review)} tinjauan`,
            tone: counts.review > 0 ? "crimson" : "neutral",
            icon: Clock3,
            onClick: () => set({ status: counts.review > 0 ? "REVIEW" : "DRAFT" }),
          },
          {
            label: "Latihan Publik",
            value: num(counts.practice),
            note: "tampil di /latihan",
            icon: Sparkles,
            onClick: () => set({ practice: "YES" }),
          },
        ]}
      />

      {/* Row 2: Filterable Modern Question Table */}
      <Panel>
        <div className="space-y-3.5 border-b border-black/[0.05] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Segmented
              label="Kategori soal"
              value={filter.category}
              onChange={(category) => set({ category, subTopic: "" })}
              options={[
                { value: "ALL" as const, label: `Semua ${num(questions.length)}` },
                ...CATEGORIES.map((c) => ({ value: c, label: `${c} ${num(counts.byCat[c] ?? 0)}` })),
              ]}
            />
            <div className="flex flex-wrap items-center gap-2">
              {isAdmin && (
                <Button variant="outline" onClick={() => setTrash(true)}>
                  Terhapus
                </Button>
              )}
              <Button variant="outline" onClick={onImport}>
                <Upload aria-hidden className="size-3.5" /> Impor
              </Button>
              <Button variant="dark" onClick={() => onOpen("baru")}>
                <Plus aria-hidden className="size-3.5" /> Tulis Soal
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SearchInput
              value={filter.search}
              onChange={(search) => set({ search })}
              placeholder="Cari teks soal, subtopik, atau ID..."
              className="min-w-56 flex-1"
            />
            <Select
              aria-label="Subtopik"
              value={filter.subTopic}
              disabled={filter.category === "ALL"}
              onChange={(e) => set({ subTopic: e.target.value })}
              className="sm:w-48"
            >
              <option value="">{filter.category === "ALL" ? "Pilih kategori dulu" : "Semua subtopik"}</option>
              {filter.category !== "ALL" && SUBTOPICS_BY_CATEGORY[filter.category].map((s) => <option key={s}>{s}</option>)}
            </Select>
            <Select
              aria-label="Kesulitan"
              value={filter.difficulty}
              onChange={(e) => set({ difficulty: e.target.value as Difficulty | "" })}
              className="flex-1 sm:w-38 sm:flex-none"
            >
              <option value="">Semua kesulitan</option>
              {Object.entries(DIFFICULTY_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Status"
              value={filter.status}
              onChange={(e) => set({ status: e.target.value as ContentStatus | "" })}
              className="flex-1 sm:w-38 sm:flex-none"
            >
              <option value="">Semua status</option>
              {Object.entries(STATUS_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Latihan publik"
              value={filter.practice}
              onChange={(e) => set({ practice: e.target.value as QuestionFilter["practice"] })}
              className="sm:w-40"
            >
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
          <ul className="divide-y divide-black/[0.05]">
            {rows.map((q) => (
              <li
                key={q.id}
                className="group relative flex items-start gap-4 px-5 py-4 transition-colors hover:bg-[#F8F9FA] sm:px-6"
              >
                <span className="mt-0.5 inline-flex h-7 w-12 shrink-0 items-center justify-center rounded-lg bg-[#F4F5F7] text-[11.5px] font-semibold text-[#0F172A]">
                  {q.category}
                </span>
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => onOpen(q.id)} className="block w-full text-left after:absolute after:inset-0">
                    <QuestionContent text={q.stem} className="line-clamp-2 text-[13.5px] leading-relaxed font-medium text-[#0F172A]" />
                  </button>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[#64748B]">
                    <span className="font-medium text-[#475569]">{q.subTopic}</span>
                    <span aria-hidden className="text-[#CBD5E1]">·</span>
                    <span>{DIFFICULTY_LABEL[q.difficulty]}</span>
                    {q.practice && (
                      <span className="rounded-md bg-[#F4F5F7] px-2 py-0.5 text-[11px] font-medium text-[#334155]">
                        Latihan publik
                      </span>
                    )}
                    {q.imageUrl && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#F4F5F7] px-2 py-0.5 text-[11px] font-medium text-[#334155]">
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
                          : "bg-[#F4F5F7] text-[#64748B]"
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        q.status === "PUBLISHED"
                          ? "bg-emerald-500"
                          : q.status === "REVIEW"
                            ? "bg-amber-500"
                            : "bg-[#94A3B8]"
                      }`}
                    />
                    {STATUS_LABEL[q.status]}
                  </span>
                  <IconButton label="Lihat soal" onClick={() => setPreview(q)}>
                    <Eye />
                  </IconButton>
                  {canDelete(q) && (
                    <IconButton label="Hapus soal" onClick={() => setDeleting(q)} className="hover:bg-[#FEF2F2] hover:text-[#DC2626]">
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
          <p className="line-clamp-3 rounded-2xl bg-[#F8F9FA] px-3.5 py-2.5 text-[#0F172A]">{deleting.stem}</p>
          {usedIn.length > 0 && (
            <p className="mt-3 text-[#0F172A]">
              Soal ini juga akan keluar dari {usedIn.length} paket: <strong>{usedIn.map((p) => p.title).join(", ")}</strong>.
            </p>
          )}
          <p className="mt-3">{isAdmin ? "Soal bisa dipulihkan dari tombol Terhapus." : "Kalau berubah pikiran, admin bisa memulihkannya."}</p>
        </ConfirmDialog>
      )}
      {trash && <Trash kind="QUESTION" onClose={() => setTrash(false)} onRestored={onRestored} notify={notify} />}
    </div>
  );
}
