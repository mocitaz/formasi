"use client";

import { useEffect, useState } from "react";
import { num, tanggalJam } from "@/lib/format";
import type { AdminProduct } from "@/lib/tryout/bank";
import type { ContentRevision } from "@/lib/tryout/revisions";
import type { BankQuestion, TryoutPackage } from "@/lib/tryout/taxonomy";
import { STATUS_LABEL } from "./labels";
import { QuestionPreview } from "./QuestionPreview";
import { Button, callApi, Dialog, Empty, type Notify } from "./ui";
import { RowsLoading } from "./Loading";
import { withoutTables } from "@/lib/tryout/table";

function useRevisions<T>(query: string) {
  const [rows, setRows] = useState<(ContentRevision & { snapshot: T })[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void callApi<{ revisions: (ContentRevision & { snapshot: T })[] }>(`/api/admin/revisions?${query}`).then((r) => {
      if (!alive) return;
      if (r.ok) setRows(r.data.revisions);
      else setError(r.error);
    });
    return () => {
      alive = false;
    };
  }, [query]);
  return { rows, setRows, error };
}

const Loading = ({ error }: { error: string | null }) => error ? <Empty title="Riwayat tidak bisa dimuat">{error}</Empty> : <RowsLoading />;

/** Versi lama dimuat ke formulir, belum tersimpan. Jadi pengembalian lewat pemeriksaan dan persetujuan yang sama. */
export function QuestionHistory({ id, onUse, onClose }: { id: string; onUse: (q: BankQuestion) => void; onClose: () => void }) {
  const { rows, error } = useRevisions<BankQuestion>(`kind=QUESTION&id=${encodeURIComponent(id)}`);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Dialog side width="max-w-xl" title="Riwayat soal" onClose={onClose}>
      {!rows ? (
        <Loading error={error} />
      ) : rows.length === 0 ? (
        <Empty title="Belum ada versi lama">Setiap kali soal ini disimpan, versi sebelumnya masuk ke sini.</Empty>
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((r) => (
            <li key={r.id} className="py-2.5 first:pt-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[12.5px] font-semibold text-ink">Berlaku sampai {tanggalJam(r.createdAt)}</p>
                  <p className="text-[11.5px] text-muted">
                    Diganti oleh {r.actor}. Status {STATUS_LABEL[r.snapshot.status].toLowerCase()}.
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <Button size="sm" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                    {open === r.id ? "Tutup" : "Lihat"}
                  </Button>
                  <Button size="sm" variant="dark" onClick={() => onUse(r.snapshot)}>
                    Pakai versi ini
                  </Button>
                </div>
              </div>
              {open === r.id && (
                <div className="mt-3 rounded-xl bg-slate-50 p-3.5">
                  <QuestionPreview q={r.snapshot} answers />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}

export function ProductHistory({ product, onUse, onClose }: { product: AdminProduct; onUse: (p: AdminProduct) => void; onClose: () => void }) {
  const { rows, error } = useRevisions<AdminProduct>(`kind=PRODUCT&id=${encodeURIComponent(product.id)}`);
  return (
    <Dialog title={`Riwayat harga ${product.name}`} onClose={onClose}>
      {!rows ? (
        <Loading error={error} />
      ) : rows.length === 0 ? (
        <Empty title="Belum ada perubahan harga" />
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0">
              <div>
                <p className="text-[12.5px] font-semibold text-ink tabular-nums">
                  Rp{num(r.snapshot.priceIdr)} · {num(r.snapshot.durationDays)} hari{r.snapshot.isActive ? "" : " · tidak dijual"}
                </p>
                <p className="text-[11.5px] text-muted">
                  Berlaku sampai {tanggalJam(r.createdAt)}, diganti {r.actor}
                </p>
              </div>
              <Button size="sm" onClick={() => onUse(r.snapshot)}>
                Isi ke formulir
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}

export function Trash({ kind, onClose, onRestored, notify }: { kind: "QUESTION" | "PACKAGE"; onClose: () => void; onRestored: () => Promise<void>; notify: Notify }) {
  const { rows, setRows, error } = useRevisions<BankQuestion | TryoutPackage>(`kind=${kind}`);
  const [busy, setBusy] = useState<string | null>(null);

  const restore = async (id: string) => {
    setBusy(id);
    const r = await callApi("/api/admin/revisions", "POST", { restore: id });
    if (r.ok) await onRestored();
    setBusy(null);
    if (!r.ok) return notify(r.error, "error");
    setRows((prev) => prev?.filter((x) => x.id !== id) ?? null);
    notify(kind === "PACKAGE" ? "Paket dipulihkan sebagai Draf. Periksa dulu sebelum ditayangkan." : "Soal dipulihkan.");
  };

  return (
    <Dialog title={kind === "PACKAGE" ? "Paket terhapus" : "Soal terhapus"} width="max-w-2xl" onClose={onClose}>
      {!rows ? (
        <Loading error={error} />
      ) : rows.length === 0 ? (
        <Empty title="Tidak ada yang terhapus" />
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-4 py-2.5 first:pt-0">
              <div className="min-w-0">
                <p className="line-clamp-2 text-[12.5px] text-ink">{"title" in r.snapshot ? r.snapshot.title : withoutTables(r.snapshot.stem)}</p>
                <p className="mt-0.5 text-[11.5px] text-muted">
                  Dihapus {r.actor}, {tanggalJam(r.createdAt)}
                  {r.packageIds.length > 0 && `. Kembali ke ${r.packageIds.length} paket asalnya`}
                </p>
              </div>
              <Button size="sm" disabled={busy !== null} onClick={() => void restore(r.id)}>
                {busy === r.id ? "Memulihkan…" : "Pulihkan"}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
