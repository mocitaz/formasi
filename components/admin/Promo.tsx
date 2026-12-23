"use client";

import { useState } from "react";
import { Megaphone, Plus, Tag, Ticket, Trash2 } from "lucide-react";
import { num } from "@/lib/format";
import type { DashboardAnnouncement, VoucherRecord } from "@/lib/tryout/runtime";
import { Figures } from "./Figures";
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

  const activeVouchers = vouchers.filter((v) => v.isActive).length;
  const totalUses = vouchers.reduce((s, v) => s + v.usedCount, 0);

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
    <div className="space-y-4">
      <Figures
        items={[
          {
            label: "Voucher Aktif",
            value: num(activeVouchers),
            note: `dari ${num(vouchers.length)} kode voucher`,
            icon: Tag,
            hero: true,
          },
          {
            label: "Total Klaim Voucher",
            value: num(totalUses),
            note: "dipakai di halaman checkout",
            tone: "emerald",
            icon: Ticket,
          },
          {
            label: "Banner Pengumuman",
            value: announcement.isActive ? "Tampil" : "Nonaktif",
            note: "baris info di dashboard peserta",
            tone: announcement.isActive ? "emerald" : "neutral",
            icon: Megaphone,
          },
        ]}
      />

      <div className="grid items-stretch gap-4 xl:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Daftar Voucher"
            desc="Kode potongan harga yang bisa dimasukkan peserta di checkout."
            action={
              <Button variant="dark" size="sm" onClick={() => setCreating(true)}>
                <Plus aria-hidden className="size-3.5" /> Buat Voucher
              </Button>
            }
          />
          {vouchers.length === 0 ? (
            <Empty title="Belum ada voucher">Buat voucher pertama untuk kampanye promo atau diskon musiman.</Empty>
          ) : (
            <ul className="divide-y divide-black/[0.05]">
              {vouchers.map((v) => {
                const spent = v.maxUses > 0 && v.usedCount >= v.maxUses;
                const pct = v.maxUses > 0 ? Math.min(100, Math.round((v.usedCount / v.maxUses) * 100)) : 0;
                return (
                  <li key={v.id} className="flex items-center gap-3.5 px-5 py-4 transition-colors hover:bg-slate-50 sm:px-6">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-slate-900 px-2.5 py-0.5 font-mono text-[12px] font-semibold text-white">
                          {v.code}
                        </span>
                        <span className="rounded-full bg-maroon-50 px-2.5 py-0.5 text-[11.5px] font-semibold text-maroon-600">
                          Diskon {v.discountType === "PERCENT" ? `${v.value}%` : `Rp${num(v.value)}`}
                        </span>
                        {spent && (
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                            Kuota habis
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-[12px] text-slate-500 tabular-nums">
                        {v.minOrderIdr > 0 ? `Min. belanja Rp${num(v.minOrderIdr)} · ` : ""}
                        Terpakai <strong className="font-semibold text-slate-900">{num(v.usedCount)}</strong>
                        {v.maxUses > 0 ? ` / ${num(v.maxUses)}` : " · tanpa batas"}
                      </p>
                      {v.maxUses > 0 && (
                        <div className="mt-2 h-1.5 w-full max-w-[200px] overflow-hidden rounded-full bg-black/[0.06]">
                          <div className="h-full rounded-full bg-maroon-600" style={{ width: `${pct}%` }} />
                        </div>
                      )}
                    </div>
                    <Switch
                      label={`Aktifkan voucher ${v.code}`}
                      checked={v.isActive}
                      disabled={busy}
                      onChange={(on) => void send({ type: "toggle_voucher", id: v.id, isActive: on }, `Voucher ${v.code} ${on ? "aktif" : "nonaktif"}.`)}
                    />
                    <IconButton
                      label={`Hapus voucher ${v.code}`}
                      className="hover:bg-maroon-50 hover:text-maroon-600"
                      onClick={() => setDeleting(v)}
                    >
                      <Trash2 />
                    </IconButton>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <AnnouncementForm announcement={announcement} onSaved={onAnnouncement} notify={notify} />
      </div>

      {creating && (
        <VoucherForm
          busy={busy}
          onClose={() => setCreating(false)}
          onSubmit={async (p) => (await send({ type: "create_voucher", ...p }, `Voucher ${p.code} dibuat dan aktif.`)) && setCreating(false)}
        />
      )}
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
          <Input required minLength={3} maxLength={32} value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, ""))} placeholder="CPNS2026" className="font-mono" />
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
        title="Pengumuman Dashboard"
        desc="Satu baris pengumuman di bagian atas dashboard peserta."
        action={
          <span className="flex items-center gap-2.5 rounded-full bg-slate-50 px-3 py-1.5 text-[12px] font-medium text-slate-600">
            {form.isActive ? "Tampil" : "Disembunyikan"}
            <Switch label="Tampilkan pengumuman" checked={form.isActive} onChange={(isActive) => set({ isActive })} />
          </span>
        }
      />
      <form onSubmit={(e) => void submit(e)} className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
        <Field label="Judul" className="sm:col-span-2" hint="Tampil tebal di depan isi pesan.">
          <Textarea rows={2} required minLength={3} maxLength={120} value={form.title} onChange={(e) => set({ title: e.target.value.replace(/[\r\n]+/g, " ") })} />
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
        <div className="sm:col-span-2">
          <Button type="submit" variant="dark" disabled={!dirty || busy}>
            {busy ? "Menyimpan…" : "Simpan Pengumuman"}
          </Button>
        </div>
      </form>
    </Panel>
  );
}
