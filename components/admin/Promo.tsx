"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { num } from "@/lib/format";
import type { DashboardAnnouncement, VoucherRecord } from "@/lib/tryout/runtime";
import { Button, callApi, ConfirmDialog, Dialog, Empty, Field, IconButton, Input, Panel, PanelHeader, Select, Switch, Textarea, type Notify } from "./ui";

export function Promo({
  vouchers,
  announcement,
  onVouchers,
  onAnnouncement,
  notify,
}: {
  vouchers: VoucherRecord[];
  announcement: DashboardAnnouncement;
  onVouchers: (v: VoucherRecord[]) => void;
  onAnnouncement: (a: DashboardAnnouncement) => void;
  notify: Notify;
}) {
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<VoucherRecord | null>(null);
  const [busy, setBusy] = useState(false);

  const send = async (payload: Record<string, unknown>, okMessage: string) => {
    setBusy(true);
    const r = await callApi<{ vouchers: VoucherRecord[] }>("/api/admin/growth", "POST", payload);
    setBusy(false);
    if (!r.ok) {
      notify(r.error, "error");
      return false;
    }
    onVouchers(r.data.vouchers);
    notify(okMessage);
    return true;
  };

  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <Panel>
        <PanelHeader
          title="Voucher"
          action={
            <Button variant="primary" size="sm" onClick={() => setCreating(true)}>
              <Plus aria-hidden className="size-4" /> Buat voucher
            </Button>
          }
        />
        {vouchers.length === 0 ? (
          <Empty title="Belum ada voucher" />
        ) : (
          <ul className="divide-y divide-line">
            {vouchers.map((v) => {
              const spent = v.maxUses > 0 && v.usedCount >= v.maxUses;
              return (
                <li key={v.id} className="flex items-center gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-ink">
                      <span className="num font-semibold">{v.code}</span>
                      <span className="ml-2">diskon {v.discountType === "PERCENT" ? `${v.value}%` : `Rp${num(v.value)}`}</span>
                    </p>
                    <p className="mt-0.5 text-[13px] text-muted tabular-nums">
                      {v.minOrderIdr > 0 ? `Minimal belanja Rp${num(v.minOrderIdr)} · ` : ""}
                      Terpakai {num(v.usedCount)}
                      {v.maxUses > 0 ? ` dari ${num(v.maxUses)}` : ", tanpa batas"}
                      {spent && <span className="text-amber-800"> · Kuota habis</span>}
                    </p>
                  </div>
                  <Switch
                    label={`Aktifkan voucher ${v.code}`}
                    checked={v.isActive}
                    disabled={busy}
                    onChange={(on) => void send({ type: "toggle_voucher", id: v.id, isActive: on }, `Voucher ${v.code} ${on ? "aktif" : "nonaktif"}.`)}
                  />
                  <IconButton label={`Hapus voucher ${v.code}`} className="hover:text-accent" onClick={() => setDeleting(v)}>
                    <Trash2 />
                  </IconButton>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <AnnouncementForm announcement={announcement} onSaved={onAnnouncement} notify={notify} />

      {creating && <VoucherForm busy={busy} onClose={() => setCreating(false)} onSubmit={async (p) => (await send({ type: "create_voucher", ...p }, `Voucher ${p.code} dibuat dan aktif.`)) && setCreating(false)} />}
      {deleting && (
        <ConfirmDialog
          title={`Hapus voucher ${deleting.code}?`}
          confirmLabel="Hapus voucher"
          danger
          busy={busy}
          onClose={() => setDeleting(null)}
          onConfirm={() => void send({ type: "delete_voucher", id: deleting.id }, `Voucher ${deleting.code} dihapus.`).then((ok) => ok && setDeleting(null))}
        >
          Kode ini tidak bisa dipakai lagi dan catatan pemakaiannya ({num(deleting.usedCount)} kali) ikut hilang. Kalau hanya ingin menghentikan sementara, matikan saja.
        </ConfirmDialog>
      )}
    </div>
  );
}

type VoucherInput = { code: string; discountType: "PERCENT" | "FIXED"; value: number; minOrderIdr: number; maxUses: number };

function VoucherForm({ busy, onClose, onSubmit }: { busy: boolean; onClose: () => void; onSubmit: (v: VoucherInput) => unknown }) {
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [value, setValue] = useState("10");
  const [minOrder, setMinOrder] = useState("50000");
  const [maxUses, setMaxUses] = useState("100");
  return (
    <Dialog
      title="Buat voucher"
      onClose={() => !busy && onClose()}
      footer={
        <>
          <Button disabled={busy} onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="form-voucher" variant="primary" disabled={busy}>
            {busy ? "Menyimpan…" : "Buat voucher"}
          </Button>
        </>
      }
    >
      <form
        id="form-voucher"
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          void onSubmit({ code, discountType, value: Number(value), minOrderIdr: Number(minOrder || 0), maxUses: Number(maxUses || 0) });
        }}
      >
        <Field label="Kode" className="sm:col-span-2">
          <Input required minLength={3} maxLength={32} value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, ""))} placeholder="CPNS2026" className="num" />
        </Field>
        <Field label="Jenis diskon">
          <Select value={discountType} onChange={(e) => setDiscountType(e.target.value as "PERCENT" | "FIXED")}>
            <option value="PERCENT">Persen</option>
            <option value="FIXED">Potongan rupiah</option>
          </Select>
        </Field>
        <Field label={discountType === "PERCENT" ? "Besar diskon (%)" : "Besar diskon (Rp)"}>
          <Input type="number" required min={1} max={discountType === "PERCENT" ? 100 : undefined} value={value} onChange={(e) => setValue(e.target.value)} />
        </Field>
        <Field label="Minimal belanja (Rp)">
          <Input type="number" min={0} value={minOrder} onChange={(e) => setMinOrder(e.target.value)} />
        </Field>
        <Field label="Kuota pemakaian" hint="0 berarti tanpa batas">
          <Input type="number" min={0} value={maxUses} onChange={(e) => setMaxUses(e.target.value)} />
        </Field>
      </form>
    </Dialog>
  );
}

function AnnouncementForm({ announcement, onSaved, notify }: { announcement: DashboardAnnouncement; onSaved: (a: DashboardAnnouncement) => void; notify: Notify }) {
  const [form, setForm] = useState({
    title: announcement.title,
    message: announcement.message,
    ctaLabel: announcement.ctaLabel,
    ctaHref: announcement.ctaHref,
    isActive: announcement.isActive,
  });
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const dirty = (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k] !== announcement[k]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await callApi<{ announcement: DashboardAnnouncement }>("/api/admin/growth", "POST", { type: "update_announcement", ...form });
    setBusy(false);
    if (!r.ok) return notify(r.error, "error");
    onSaved(r.data.announcement);
    notify(form.isActive ? "Pengumuman disimpan dan tampil di dashboard peserta." : "Pengumuman disimpan, tidak ditampilkan.");
  };

  return (
    <Panel>
      <PanelHeader
        title="Pengumuman dashboard"
        desc="Satu baris di bagian atas dashboard peserta."
        action={
          <span className="flex items-center gap-2 text-[13px] text-muted">
            {form.isActive ? "Tampil" : "Disembunyikan"}
            <Switch label="Tampilkan pengumuman" checked={form.isActive} onChange={(isActive) => set({ isActive })} />
          </span>
        }
      />
      <form onSubmit={(e) => void submit(e)} className="grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Judul" className="sm:col-span-2" hint="Tampil tebal di depan isi pesan.">
          <Input required minLength={3} maxLength={120} value={form.title} onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label="Isi pesan" className="sm:col-span-2" hint={`${form.message.length}/300 karakter`}>
          <Textarea required minLength={5} maxLength={300} value={form.message} onChange={(e) => set({ message: e.target.value })} />
        </Field>
        <Field label="Teks tombol">
          <Input required minLength={2} maxLength={40} value={form.ctaLabel} onChange={(e) => set({ ctaLabel: e.target.value })} />
        </Field>
        <Field label="Tujuan tombol">
          <Input required maxLength={120} value={form.ctaHref} onChange={(e) => set({ ctaHref: e.target.value })} placeholder="/tryout" />
        </Field>
        <div>
          <Button type="submit" variant="dark" disabled={!dirty || busy}>
            {busy ? "Menyimpan…" : "Simpan pengumuman"}
          </Button>
        </div>
      </form>
    </Panel>
  );
}
