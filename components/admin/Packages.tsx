"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock3, Layers, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { num } from "@/lib/format";
import { assembleSkd } from "@/lib/tryout/assemble";
import { SKD_COMPOSITION, type BankQuestion, type ContentStatus, type TryoutPackage } from "@/lib/tryout/taxonomy";
import { Figures } from "./Figures";
import { CATEGORIES, STATUS_LABEL } from "./labels";
import { Trash } from "./History";
import { Button, callApi, ConfirmDialog, Dialog, Empty, Field, IconButton, Input, Panel, PanelHeader, Select, TD, Textarea, TH, type Notify } from "./ui";

const SKD_CATS = ["TWK", "TIU", "TKP"] as const;

export function describePackage(pkg: TryoutPackage, byId: Map<string, BankQuestion>) {
  const items = pkg.questionIds.map((id) => byId.get(id)).filter((q): q is BankQuestion => Boolean(q));
  const count = (c: string) => items.filter((q) => q.category === c).length;
  const composition = CATEGORIES.filter((c) => count(c) > 0).map((c) => `${count(c)} ${c}`).join(" · ");
  const unpublished = items.filter((q) => q.status !== "PUBLISHED").length;
  const problems: string[] = [];
  if (items.length === 0) problems.push("Paket kosong, tidak tampil ke peserta");
  if (pkg.examType === "SKD" && items.length >= 90 && SKD_CATS.some((c) => count(c) !== SKD_COMPOSITION[c].count)) {
    problems.push("Komposisi tidak sesuai 30 TWK, 35 TIU, 45 TKP");
  }
  if (unpublished) problems.push(`${unpublished} soal di dalamnya belum tayang`);
  return { total: items.length, composition, problems };
}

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
  questions: BankQuestion[];
  lockedIds: string[];
  isAdmin: boolean;
  onRestored: () => Promise<void>;
  onChange: (next: TryoutPackage[]) => void;
  notify: Notify;
}) {
  const [editing, setEditing] = useState<TryoutPackage | "new" | null>(null);
  const [deleting, setDeleting] = useState<TryoutPackage | null>(null);
  const [busy, setBusy] = useState(false);
  const [trash, setTrash] = useState(false);
  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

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

  return (
    <div className="space-y-5">
      <Figures
        items={[
          {
            label: "Total Paket Tryout",
            value: num(packages.length),
            note: `${num(stats.published)} aktif tayang`,
            icon: Layers,
            hero: true,
          },
          {
            label: "Paket Gratis",
            value: num(stats.free),
            note: "terbuka untuk semua peserta",
            tone: "emerald",
            icon: Sparkles,
          },
          {
            label: "Paket Premium",
            value: num(stats.paid),
            note: "khusus akun berbayar",
            icon: CheckCircle2,
          },
          {
            label: "Perlu Perhatian",
            value: num(stats.problems),
            note: stats.problems > 0 ? "periksa komposisi soal" : "semua paket sehat",
            tone: stats.problems > 0 ? "crimson" : "emerald",
            icon: AlertTriangle,
          },
        ]}
      />

      <Panel>
        <PanelHeader
          title={`Daftar Paket (${num(packages.length)})`}
          desc={
            isAdmin
              ? "Hanya paket berstatus Tayang yang tampil di katalog tryout peserta."
              : "Anda bisa mengubah judul dan deskripsi. Akses, status, dan penghapusan diatur admin."
          }
          action={
            isAdmin && (
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={() => setTrash(true)}>
                  Terhapus
                </Button>
                <Button variant="dark" onClick={() => setEditing("new")}>
                  <Plus aria-hidden className="size-3.5" /> Rakit Paket SKD
                </Button>
              </div>
            )
          }
        />
        {packages.length === 0 ? (
          <Empty title="Belum ada paket">Rakit paket pertama dari soal yang sudah tayang.</Empty>
        ) : (
          <ul className="divide-y divide-black/[0.05]">
            {packages.map((p) => {
              const info = describePackage(p, byId);
              return (
                <li
                  key={p.id}
                  className="flex items-start justify-between gap-4 px-5 py-4.5 transition-colors hover:bg-[#F8F9FA] sm:px-6"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[14.5px] font-semibold tracking-[-0.01em] text-[#0F172A]">{p.title}</h3>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          p.status === "PUBLISHED"
                            ? "bg-emerald-50 text-emerald-700"
                            : p.status === "REVIEW"
                              ? "bg-amber-50 text-amber-800"
                              : "bg-[#F4F5F7] text-[#64748B]"
                        }`}
                      >
                        <span
                          className={`size-1.5 rounded-full ${
                            p.status === "PUBLISHED"
                              ? "bg-emerald-500"
                              : p.status === "REVIEW"
                                ? "bg-amber-500"
                                : "bg-[#94A3B8]"
                          }`}
                        />
                        {STATUS_LABEL[p.status]}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          p.isFree ? "bg-[#FEF2F2] text-[#DC2626]" : "bg-[#F4F5F7] text-[#334155]"
                        }`}
                      >
                        {p.isFree ? "Gratis" : "Premium"}
                      </span>
                    </div>
                    <p className="mt-1.5 max-w-3xl text-[13px] leading-relaxed text-[#64748B]">{p.description}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[12px] text-[#475569] tabular-nums">
                      <span className="rounded-lg bg-[#F4F5F7] px-2.5 py-1 font-medium text-[#0F172A]">
                        {info.total} soal
                      </span>
                      {info.composition && (
                        <span className="rounded-lg bg-[#F4F5F7] px-2.5 py-1 text-[#475569]">{info.composition}</span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#F4F5F7] px-2.5 py-1 text-[#475569]">
                        <Clock3 aria-hidden className="size-3 text-[#64748B]" /> {p.durationMinutes} menit
                      </span>
                    </div>
                    {info.problems.length > 0 && (
                      <div className="mt-2.5 space-y-1">
                        {info.problems.map((t) => (
                          <p
                            key={t}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 text-[12px] font-medium text-amber-900"
                          >
                            <AlertTriangle aria-hidden className="size-3.5 shrink-0 text-amber-600" /> {t}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <IconButton label={`Edit ${p.title}`} onClick={() => setEditing(p)}>
                      <Pencil />
                    </IconButton>
                    {isAdmin && (
                      <IconButton
                        label={`Hapus ${p.title}`}
                        className="hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                        onClick={() => setDeleting(p)}
                      >
                        <Trash2 />
                      </IconButton>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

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
      {deleting && (
        <ConfirmDialog title="Hapus paket ini?" confirmLabel="Hapus paket" danger busy={busy} onConfirm={() => void onDelete()} onClose={() => setDeleting(null)}>
          <strong className="text-[#0F172A]">{deleting.title}</strong> hilang dari daftar tryout peserta. Soalnya tetap ada di bank soal dan tidak masuk latihan publik.
          Paket bisa dipulihkan dari tombol Terhapus.
        </ConfirmDialog>
      )}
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
  questions: BankQuestion[];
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
  const [busy, setBusy] = useState(false);

  // Perhitungan yang sama dijalankan server saat paket dibuat
  const plan = useMemo(() => assembleSkd(questions, packages, lockedIds), [questions, packages, lockedIds]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await callApi<{ package: TryoutPackage }>(
      "/api/admin/packages",
      pkg ? "PATCH" : "POST",
      { ...(pkg ? { id: pkg.id } : {}), title, description, ...(isAdmin ? { isFree, status } : {}) },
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
        {!pkg && (
          <div className="overflow-hidden rounded-2xl border border-black/[0.06]">
            <table className="w-full text-[13px] tabular-nums">
              <thead className="border-b border-black/[0.06] bg-[#F8F9FA]">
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
            <p className="border-t border-black/[0.06] bg-[#F8F9FA] px-4 py-2.5 text-[12.5px] text-[#64748B]">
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
