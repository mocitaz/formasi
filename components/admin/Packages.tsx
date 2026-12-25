"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, CheckCircle2, Eye, ListOrdered, Pencil, Plus, Trash2, X } from "lucide-react";
import { num, tanggalJam } from "@/lib/format";
import { useAdminPage } from "./useAdminPage";
import { assembleSkd, sortPackageQuestionIds, type PackageSortMode } from "@/lib/tryout/assemble";
import { isLivePackage, type ContentStatus, type TryoutPackage } from "@/lib/tryout/taxonomy";
import { heroPrimary, heroSecondary, PageHero } from "./PageHero";
import { artOf, PACKAGE_COLOR } from "@/components/dashboard/PackageCard";
import { describePackage } from "@/lib/admin/package-info";
import type { PackageQuestion } from "@/lib/tryout/assemble";
import { STATUS_LABEL } from "./labels";
import { Trash } from "./History";
import { Button, buttonClass, callApi, ConfirmDialog, Dialog, Empty, Field, IconButton, Input, Panel, SearchInput, Segmented, Select, TD, Textarea, TH, type Notify } from "./ui";
import { QuestionContent } from "@/components/QuestionContent";

export function Packages({
  packages,
  questions,
  lockedIds,
  isAdmin,
  onChange,
  onRestored,
  notify,
}: {
  packages: TryoutPackage[];
  questions: PackageQuestion[];
  lockedIds: string[];
  isAdmin: boolean;
  onRestored: () => Promise<void>;
  onChange: (next: TryoutPackage[]) => void;
  notify: Notify;
}) {
  const [editing, setEditing] = useState<TryoutPackage | "new" | null>(null);
  const [ordering, setOrdering] = useState<TryoutPackage | null>(null);
  const [deleting, setDeleting] = useState<TryoutPackage | null>(null);
  const [busy, setBusy] = useState(false);
  const [tidyingAll, setTidyingAll] = useState(false);
  const [trash, setTrash] = useState(false);
  const [preview, setPreview] = useState<TryoutPackage | null>(null);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"ALL" | "SKD" | "SKB">("ALL");
  const [access, setAccess] = useState<"ALL" | "FREE" | "PAID">("ALL");
  const [onlyBroken, setOnlyBroken] = useState(false);
  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const needsWork = (p: TryoutPackage) => {
    const info = describePackage(p, byId);
    return info.duplicates > 0 || info.problems.length > 0;
  };
  const shown = packages.filter((p) =>
    (!onlyBroken || needsWork(p)) &&
    (kind === "ALL" || (kind === "SKB" ? p.examType === "SKB" : p.examType !== "SKB")) &&
    (access === "ALL" || p.isFree === (access === "FREE")) &&
    p.title.toLowerCase().includes(query.trim().toLowerCase()));

  const onTidyAll = async () => {
    setTidyingAll(true);
    const r = await callApi<{ packages: TryoutPackage[]; updatedCount: number; removedPracticeTotal: number }>(
      "/api/admin/packages",
      "PATCH",
      { action: "tidy_all", sortMode: "bkn_progressive" },
    );
    setTidyingAll(false);
    if (!r.ok) return notify(r.error, "error");
    onChange(r.data.packages);
    notify(
      r.data.updatedCount > 0
        ? `${r.data.updatedCount} paket dirapikan ke urutan standar BKN.${r.data.removedPracticeTotal ? ` ${r.data.removedPracticeTotal} soal latihan dibuang.` : ""}`
        : "Semua paket sudah tersusun rapi sesuai standar BKN.",
    );
  };

  const stats = useMemo(() => {
    let published = 0;
    let free = 0;
    let problems = 0;
    for (const p of packages) {
      if (p.status === "PUBLISHED") published++;
      if (p.isFree) free++;
      if (describePackage(p, byId).problems.length > 0) problems++;
    }
    return { published, free, paid: packages.length - free, problems };
  }, [packages, byId]);

  const onDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    const r = await callApi(`/api/admin/packages?id=${encodeURIComponent(deleting.id)}`, "DELETE");
    setBusy(false);
    if (!r.ok) return notify(r.error, "error");
    onChange(packages.filter((p) => p.id !== deleting.id));
    setDeleting(null);
    notify(`Paket "${deleting.title}" dihapus.`);
  };

  const twinPackages = packages.filter((p) => describePackage(p, byId).duplicates > 0).length;
  const scheduled = packages.filter((p) => p.status === "PUBLISHED" && !isLivePackage(p)).length;

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHero
        eyebrow="Paket tryout"
        title={`${num(stats.published)} dari ${num(packages.length)} paket tayang`}
        detail={twinPackages ? `${num(twinPackages)} paket memuat soal yang sama lebih dari sekali.` : "Semua paket berisi soal yang berbeda."}
        art="peserta-cpns"
        actions={isAdmin && (
          <>
            <button type="button" className={heroPrimary} onClick={() => setEditing("new")}><Plus aria-hidden className="size-4" /> Rakit paket</button>
            <button type="button" className={heroSecondary} disabled={tidyingAll} onClick={() => void onTidyAll()}><ArrowUpDown aria-hidden className="size-4" /> {tidyingAll ? "Merapikan…" : "Rapikan semua"}</button>
            <button type="button" className={heroSecondary} onClick={() => setTrash(true)}>Terhapus</button>
          </>
        )}
        stats={[
          { label: "Gratis", value: num(stats.free), note: "terbuka untuk semua", onClick: () => setAccess(access === "FREE" ? "ALL" : "FREE"), active: access === "FREE" },
          { label: "Premium", value: num(stats.paid), note: "akun berbayar", onClick: () => setAccess(access === "PAID" ? "ALL" : "PAID"), active: access === "PAID" },
          { label: "Terjadwal", value: num(scheduled), note: "belum waktunya tayang" },
          { label: "Perlu dibereskan", value: num(packages.filter(needsWork).length), note: "kembar atau janggal", warn: packages.some(needsWork), onClick: () => setOnlyBroken(!onlyBroken), active: onlyBroken },
        ]}
      />

      <div className="flex flex-wrap items-center gap-2.5 rounded-[20px] bg-white p-3 shadow-[0_3px_18px_#401a2008]">
        <Segmented label="Jenis ujian" value={kind} onChange={setKind} options={[{ value: "ALL", label: "Semua" }, { value: "SKD", label: "SKD" }, { value: "SKB", label: "SKB" }]} />
        <SearchInput value={query} onChange={setQuery} placeholder="Cari judul paket…" className="min-w-48 flex-1" />
        <span className="text-[12.5px] text-slate-500 tabular-nums">{num(shown.length)} paket</span>
      </div>

      {shown.length === 0 ? (
        <Panel><Empty title={packages.length ? "Tidak ada paket yang cocok" : "Belum ada paket"}>{packages.length ? undefined : "Rakit paket pertama dari soal yang sudah tayang."}</Empty></Panel>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
          {shown.map((p) => {
            const info = describePackage(p, byId);
            const waiting = p.status === "PUBLISHED" && !isLivePackage(p);
            const state = waiting ? `Tayang ${tanggalJam(p.publishAt)}` : STATUS_LABEL[p.status];
            return (
              <li key={p.id} className="flex flex-col overflow-hidden rounded-[20px] bg-white shadow-[0_3px_18px_#401a2008]">
                <div className={`relative h-32 overflow-hidden bg-linear-to-br p-4 text-white ${PACKAGE_COLOR[p.examType === "SKB" ? "SKB" : "SKD"]}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/tryout/art/${artOf(p)}.svg`} alt="" loading="lazy" className="pointer-events-none absolute -right-3 -bottom-3 size-24 opacity-90" />
                  <span className="relative flex gap-1.5 text-[11px] font-semibold">
                    <span className="rounded-full bg-black/25 px-2.5 py-0.5">{p.isFree ? "Gratis" : "Premium"}</span>
                    <span className="rounded-full bg-black/25 px-2.5 py-0.5">{state}</span>
                  </span>
                  <h3 className="relative mt-2.5 line-clamp-2 w-[78%] text-[15px] leading-5 font-bold" title={p.title}>{p.title}</h3>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <p className="line-clamp-2 min-h-10 text-[12.5px] leading-5 text-slate-500">{p.description}</p>
                  <dl className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-xl bg-slate-100 text-center">
                    {[["Soal", num(info.total)], ["Menit", num(p.durationMinutes)], ["Unik", num(info.total - info.duplicates)]].map(([k, v]) => (
                      <div key={k} className="bg-surface py-2">
                        <dd className="text-[15px] font-semibold text-slate-900 tabular-nums">{v}</dd>
                        <dt className="text-[10.5px] text-slate-500">{k}</dt>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-2.5 truncate text-[11.5px] text-slate-500">{info.composition || "Belum ada soal"}</p>
                  <div className="mt-2 min-h-[44px] space-y-1">
                    {info.duplicates > 0 && (
                      <p className="flex items-center gap-1.5 text-[12px] font-medium text-amber-800">
                        <AlertTriangle aria-hidden className="size-3.5 shrink-0" /> {num(info.duplicates)} soal kembar
                      </p>
                    )}
                    {info.problems.map((t) => (
                      <p key={t} className="flex items-start gap-1.5 text-[12px] text-amber-800"><AlertTriangle aria-hidden className="mt-0.5 size-3.5 shrink-0" /> {t}</p>
                    ))}
                    {!info.duplicates && !info.problems.length && (
                      <p className="flex items-center gap-1.5 text-[12px] text-emerald-700"><CheckCircle2 aria-hidden className="size-3.5" /> Siap dipakai</p>
                    )}
                  </div>
                  <div className="mt-auto flex items-center gap-1 border-t border-slate-100 pt-3">
                    <Button size="sm" onClick={() => setPreview(p)}><Eye aria-hidden className="size-3.5" /> Pratinjau</Button>
                    <span className="flex-1" />
                    {isAdmin && <IconButton label={`Rapikan susunan ${p.title}`} onClick={() => setOrdering(p)}><ListOrdered /></IconButton>}
                    <IconButton label={`Edit ${p.title}`} onClick={() => setEditing(p)}><Pencil /></IconButton>
                    {isAdmin && (
                      <IconButton label={`Hapus ${p.title}`} className="hover:bg-maroon-50 hover:text-maroon-600" onClick={() => setDeleting(p)}><Trash2 /></IconButton>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <PackageForm
          pkg={editing === "new" ? null : editing}
          packages={packages}
          questions={questions}
          lockedIds={lockedIds}
          isAdmin={isAdmin}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            onChange(editing === "new" ? [saved, ...packages] : packages.map((p) => (p.id === saved.id ? saved : p)));
            setEditing(null);
          }}
          notify={notify}
        />
      )}
      {ordering && (
        <PackageOrderDialog
          pkg={ordering}
          byId={byId}
          onClose={() => setOrdering(null)}
          onSaved={(saved) => {
            onChange(packages.map((p) => (p.id === saved.id ? saved : p)));
            setOrdering(null);
          }}
          notify={notify}
        />
      )}
      {deleting && (
        <ConfirmDialog title="Hapus paket ini?" confirmLabel="Hapus paket" danger busy={busy} onConfirm={() => void onDelete()} onClose={() => setDeleting(null)}>
          <strong className="text-slate-900">{deleting.title}</strong> hilang dari daftar tryout peserta. Soalnya tetap ada di bank soal dan tidak masuk latihan publik.
          Paket bisa dipulihkan dari tombol Terhapus.
        </ConfirmDialog>
      )}
      {preview && <PackagePreview pkg={preview} onClose={() => setPreview(null)} />}
      {trash && <Trash kind="PACKAGE" onClose={() => setTrash(false)} onRestored={onRestored} notify={notify} />}
    </div>
  );
}

function PackageForm({
  pkg,
  packages,
  questions,
  lockedIds,
  isAdmin,
  onClose,
  onSaved,
  notify,
}: {
  pkg: TryoutPackage | null;
  packages: TryoutPackage[];
  questions: PackageQuestion[];
  lockedIds: string[];
  isAdmin: boolean;
  onClose: () => void;
  onSaved: (p: TryoutPackage) => void;
  notify: Notify;
}) {
  const [title, setTitle] = useState(pkg?.title ?? "");
  const [description, setDescription] = useState(pkg?.description ?? "");
  const [isFree, setIsFree] = useState(pkg?.isFree ?? false);
  const [status, setStatus] = useState<ContentStatus>(pkg?.status ?? "DRAFT");
  const [publishAt, setPublishAt] = useState(() => toWibInput(pkg?.publishAt));
  const [busy, setBusy] = useState(false);

  // Perhitungan yang sama dijalankan server saat paket dibuat
  const plan = useMemo(() => assembleSkd(questions, packages, lockedIds), [questions, packages, lockedIds]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await callApi<{ package: TryoutPackage }>(
      "/api/admin/packages",
      pkg ? "PATCH" : "POST",
      { ...(pkg ? { id: pkg.id } : {}), title, description, ...(isAdmin ? { isFree, status, publishAt: status === "PUBLISHED" && publishAt ? `${publishAt}:00+07:00` : null } : {}) },
    );
    setBusy(false);
    if (!r.ok) return notify(r.error, "error");
    notify(pkg ? "Perubahan paket disimpan." : `Paket dibuat dengan ${r.data.package.questionIds.length} soal sebagai ${STATUS_LABEL[r.data.package.status]}.`);
    onSaved(r.data.package);
  };

  return (
    <Dialog
      title={pkg ? "Edit paket" : "Rakit paket SKD"}
      onClose={() => !busy && onClose()}
      footer={
        <>
          <Button disabled={busy} onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="form-paket" variant="primary" disabled={busy || (!pkg && plan.questionIds.length === 0)}>
            {busy ? "Menyimpan…" : pkg ? "Simpan" : "Buat paket"}
          </Button>
        </>
      }
    >
      <form id="form-paket" onSubmit={(e) => void submit(e)} className="space-y-4">
        <Field label="Judul">
          <Input required minLength={3} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tryout SKD 2026 #7" />
        </Field>
        <Field label="Deskripsi">
          <Textarea required minLength={5} maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        {isAdmin && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Akses">
              <Select value={isFree ? "free" : "paid"} onChange={(e) => setIsFree(e.target.value === "free")}>
                <option value="paid">Berbayar</option>
                <option value="free">Gratis</option>
              </Select>
            </Field>
            <Field label="Status">
              <Select value={status} onChange={(e) => setStatus(e.target.value as ContentStatus)}>
                {Object.entries(STATUS_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        )}
        {isAdmin && status === "PUBLISHED" && (
          <Field label="Tayang mulai (WIB)" hint="Kosongkan agar langsung tayang.">
            <Input type="datetime-local" value={publishAt} onChange={(e) => setPublishAt(e.target.value)} />
          </Field>
        )}
        {!pkg && (
          <div className="overflow-hidden rounded-2xl border border-black/[0.06]">
            <table className="w-full text-[13px] tabular-nums">
              <thead className="border-b border-black/[0.06] bg-slate-50">
                <tr>
                  <th className={TH}>Kategori</th>
                  <th className={`${TH} !text-right`}>Dibutuhkan</th>
                  <th className={`${TH} !text-right`}>Belum dipakai</th>
                  <th className={`${TH} !text-right`}>Bisa dirakit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {plan.picks.map((p) => (
                  <tr key={p.category}>
                    <td className={`${TD} !py-2 font-medium`}>{p.category}</td>
                    <td className={`${TD} !py-2 text-right`}>{p.need}</td>
                    <td className={`${TD} !py-2 text-right ${p.unused < p.need ? "font-semibold text-amber-800" : ""}`}>{num(p.unused)}</td>
                    <td className={`${TD} !py-2 text-right ${p.available < p.need ? "font-semibold text-amber-800" : ""}`}>{num(p.available)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="border-t border-black/[0.06] bg-slate-50 px-4 py-2.5 text-[12.5px] text-slate-500">
              {plan.reused === 0
                ? `${plan.questionIds.length} soal, semuanya belum dipakai paket lain, dengan subtopik tersebar merata.`
                : `${plan.questionIds.length} soal dengan subtopik tersebar merata. ${plan.reused} di antaranya terpaksa dipakai ulang karena soal yang belum dipakai tidak cukup.`}{" "}
              Soal latihan publik tidak ikut dirakit karena kuncinya sudah terbuka.
            </p>
          </div>
        )}
      </form>
    </Dialog>
  );
}

/** Nilai untuk input datetime-local, dalam WIB. */
const toWibInput = (iso?: string | null) => (iso ? new Date(Date.parse(iso) + 7 * 3600_000).toISOString().slice(0, 16) : "");

type PreviewQuestion = { id: string; category: string; subTopic: string; stem: string; imageUrl: string | null; options: { key: string; text: string }[] };

/** Paket seperti dilihat peserta: urutan asli, tanpa kunci. */
function PackagePreview({ pkg, onClose }: { pkg: TryoutPackage; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const { data, message } = useAdminPage<{ questions: PreviewQuestion[] }>(`/api/admin/packages?preview=${encodeURIComponent(pkg.id)}`, "rows");
  const q = data?.questions[index];
  return (
    <Dialog
      title={`Pratinjau — ${pkg.title}`}
      onClose={onClose}
      footer={data?.questions.length ? (
        <>
          <span className="mr-auto text-[12.5px] text-slate-500 tabular-nums">Soal {index + 1} dari {data.questions.length}</span>
          <Button disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>Sebelumnya</Button>
          <Button variant="dark" disabled={index >= data.questions.length - 1} onClick={() => setIndex((i) => i + 1)}>Berikutnya</Button>
        </>
      ) : undefined}
    >
      {!data ? message : !q ? <Empty title="Belum ada soal tayang di paket ini" /> : (
        <div className="space-y-3 text-[13.5px]">
          <p className="text-[11.5px] font-semibold text-slate-500">{q.category} · {q.subTopic}</p>
          <QuestionContent text={q.stem} className="text-slate-900" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {q.imageUrl && <img src={q.imageUrl} alt="Gambar soal" className="max-h-60 rounded-xl" />}
          <ul className="space-y-1.5">
            {q.options.map((o) => (
              <li key={o.key} className="flex gap-2.5 rounded-xl border border-black/[0.08] px-3 py-2">
                <b className="text-slate-500">{o.key}</b> <span>{o.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Dialog>
  );
}

const SORT_PRESETS: { value: PackageSortMode; label: string; desc: string }[] = [
  { value: "bkn_progressive", label: "Standar BKN (Subtopik + Mudah→HOTS)", desc: "TWK → TIU (Verbal, Numerik, Figural) → TKP, progresif" },
  { value: "bkn_subtopic", label: "Urut Subtopik Resmi", desc: "TWK → TIU → TKP dikelompokkan per subtopik" },
  { value: "bkn_difficulty", label: "Urut Kesulitan (Mudah→HOTS)", desc: "TWK → TIU → TKP dari Mudah ke HOTS" },
];

function PackageOrderDialog({
  pkg,
  byId,
  onClose,
  onSaved,
  notify,
}: {
  pkg: TryoutPackage;
  byId: Map<string, PackageQuestion>;
  onClose: () => void;
  onSaved: (p: TryoutPackage) => void;
  notify: Notify;
}) {
  const [ids, setIds] = useState<string[]>(pkg.questionIds);
  const [mode, setMode] = useState<PackageSortMode>("bkn_progressive");
  const [busy, setBusy] = useState(false);

  const items = useMemo(() => ids.map((id) => ({ id, q: byId.get(id) ?? null })), [ids, byId]);

  const applyPreset = (nextMode: PackageSortMode) => {
    setMode(nextMode);
    const res = sortPackageQuestionIds(ids, byId, nextMode);
    setIds(res.questionIds);
    notify(
      `Susunan dirapikan (${SORT_PRESETS.find((x) => x.value === nextMode)?.label}).${
        res.removedPractice > 0 ? ` ${res.removedPractice} soal latihan dibuang.` : ""
      }`,
    );
  };

  const move = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= ids.length) return;
    setIds((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const removeAt = (idx: number) => {
    setIds((prev) => prev.filter((_, i) => i !== idx));
  };

  // Berkas yang sama dengan yang diimpor. Hanya soal tayang yang boleh masuk, supaya paket tidak kurang soal.
  const replaceFrom = async (file: File) => {
    try {
      const next = (JSON.parse(await file.text()) as { id: string }[]).map((q) => q.id);
      const live = next.filter((id) => byId.get(id)?.status === "PUBLISHED");
      if (next.length === 0 || new Set(next).size !== next.length) return notify("Berkas tidak berisi daftar soal yang benar.", "error");
      if (live.length < next.length) return notify(`${next.length - live.length} dari ${next.length} soal di berkas ini belum tayang. Setujui dulu di Tinjauan.`, "error");
      setIds(sortPackageQuestionIds(next, byId, mode).questionIds);
      notify(`${next.length} soal dari berkas siap menggantikan isi paket. Periksa, lalu simpan.`);
    } catch {
      notify("Berkas tidak bisa dibaca. Pilih berkas .json yang dipakai saat impor.", "error");
    }
  };

  const save = async () => {
    setBusy(true);
    const r = await callApi<{ package: TryoutPackage }>("/api/admin/packages", "PATCH", {
      id: pkg.id,
      questionIds: ids,
    });
    setBusy(false);
    if (!r.ok) return notify(r.error, "error");
    notify(`Susunan ${r.data.package.questionIds.length} soal pada "${pkg.title}" berhasil disimpan.`);
    onSaved(r.data.package);
  };

  return (
    <Dialog
      title={`Susunan Soal — ${pkg.title}`}
      onClose={() => !busy && onClose()}
      footer={
        <>
          <Button disabled={busy} onClick={onClose}>
            Batal
          </Button>
          <Button variant="primary" disabled={busy || ids.length === 0} onClick={() => void save()}>
            {busy ? "Menyimpan…" : `Simpan Susunan (${ids.length} soal)`}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-black/[0.06] bg-slate-50 p-3.5">
          <p className="text-[12px] font-semibold text-slate-900">Rapikan Otomatis (Anti-Duplikat &amp; Tolak Soal Latihan)</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {SORT_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => applyPreset(preset.value)}
                title={preset.desc}
                className={`rounded-xl border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                  mode === preset.value
                    ? "border-maroon-600 bg-maroon-600 text-white"
                    : "border-black/[0.08] bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[12.5px] text-slate-500">Hasil ujian yang sudah ada tidak berubah.</p>
          <label className={`${buttonClass("outline")} cursor-pointer focus-within:outline-2 focus-within:outline-primary`}>
            Ganti isi dari berkas
            <input
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void replaceFrom(file);
              }}
            />
          </label>
        </div>

        <div className="max-h-[380px] overflow-y-auto rounded-2xl border border-black/[0.06]">
          <ul className="divide-y divide-black/[0.05] text-[12.5px]">
            {items.map(({ id, q }, idx) => (
              <li key={id} className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50">
                <span className="w-7 shrink-0 text-right font-mono text-[11px] font-semibold text-slate-500 tabular-nums">
                  {idx + 1}.
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {q?.category ?? "?"}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-medium text-slate-600">
                      {q?.subTopic ?? "Tidak ditemukan"}
                    </span>
                    {q?.difficulty && (
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          q.difficulty === "HOTS"
                            ? "bg-maroon-50 text-maroon-600"
                            : q.difficulty === "MEDIUM"
                              ? "bg-amber-50 text-amber-800"
                              : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {q.difficulty}
                      </span>
                    )}
                    {q?.practice && (
                      <span className="rounded bg-maroon-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        LATIHAN (HARUS DIBUANG)
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[12px] text-slate-600">{q?.stem ?? id}</p>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => move(idx, -1)}
                    aria-label="Naikkan"
                    className="rounded-lg p-1 text-slate-500 hover:bg-black/[0.05] hover:text-slate-900 disabled:opacity-30"
                  >
                    <ArrowUp className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => move(idx, 1)}
                    aria-label="Turunkan"
                    className="rounded-lg p-1 text-slate-500 hover:bg-black/[0.05] hover:text-slate-900 disabled:opacity-30"
                  >
                    <ArrowDown className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeAt(idx)}
                    aria-label="Keluarkan dari paket"
                    className="rounded-lg p-1 text-slate-400 hover:bg-maroon-50 hover:text-maroon-600"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Dialog>
  );
}
