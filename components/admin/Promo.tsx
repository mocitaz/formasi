"use client";

import { useState } from "react";
import { Copy, Megaphone, Plus, Trash2 } from "lucide-react";
import { num, tanggalJam } from "@/lib/format";
import type { VoucherUsage } from "@/lib/tryout/growth";
import type { DashboardAnnouncement, VoucherRecord } from "@/lib/tryout/runtime";
import { pickAnnouncement } from "@/lib/tryout/announcements";
import { heroPrimary, heroSecondary, PageHero } from "./PageHero";
import { Badge, Button, callApi, ConfirmDialog, Dialog, Empty, Field, IconButton, Input, Panel, PanelHeader, Select, Switch, Textarea, type Notify } from "./ui";

export function Promo({
  vouchers,
  announcements,
  usage,
  onVouchers,
  onAnnouncements,
  notify,
}: {
  vouchers: VoucherRecord[];
  announcements: DashboardAnnouncement[];
  usage: VoucherUsage;
  onVouchers: (v: VoucherRecord[]) => void;
  onAnnouncements: (a: DashboardAnnouncement[]) => void;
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

  const [now] = useState(() => Date.now());
  const [editing, setEditing] = useState<DashboardAnnouncement | "new" | null>(null);
  const voucherState = (v: VoucherRecord): { label: string; tone: "green" | "amber" | "neutral" } =>
    !v.isActive ? { label: "Dimatikan", tone: "neutral" }
    : v.maxUses > 0 && v.usedCount >= v.maxUses ? { label: "Kuota habis", tone: "amber" }
    : v.validUntil && Date.parse(v.validUntil) <= now ? { label: "Kedaluwarsa", tone: "amber" }
    : v.validFrom && Date.parse(v.validFrom) > now ? { label: "Belum mulai", tone: "amber" }
    : { label: "Bisa dipakai", tone: "green" };
  const usable = vouchers.filter((v) => voucherState(v).tone === "green").length;
  const sold = Object.values(usage).reduce((sum, u) => ({ orders: sum.orders + u.orders, revenueIdr: sum.revenueIdr + u.revenueIdr }), { orders: 0, revenueIdr: 0 });
  const seen = [
    { who: "Peserta gratis", item: pickAnnouncement(announcements, false, now) },
    { who: "Peserta berbayar", item: pickAnnouncement(announcements, true, now) },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHero
        eyebrow="Promo"
        title={usable ? `${num(usable)} voucher bisa dipakai sekarang` : "Tidak ada voucher yang aktif"}
        detail="Kode potongan di checkout dan pengumuman di dashboard peserta."
        art="korpri-duo"
        actions={
          <>
            <button type="button" className={heroPrimary} onClick={() => setCreating(true)}><Plus aria-hidden className="size-4" /> Voucher</button>
            <button type="button" className={heroSecondary} onClick={() => setEditing("new")}><Megaphone aria-hidden className="size-4" /> Pengumuman</button>
          </>
        }
        stats={[
          { label: "Voucher aktif", value: num(usable), note: `dari ${num(vouchers.length)} kode` },
          { label: "Pesanan bervoucher", value: num(sold.orders), note: "sudah lunas" },
          { label: "Pendapatan voucher", value: `Rp${num(sold.revenueIdr)}`, note: "setelah potongan" },
          { label: "Pengumuman aktif", value: num(announcements.filter((x) => x.isActive).length), note: `dari ${num(announcements.length)} dibuat` },
        ]}
      />

      <div className="grid items-stretch gap-4 sm:gap-5 xl:grid-cols-2">
        <Panel className="flex min-h-[320px] flex-col">
          <PanelHeader title="Voucher" desc="Dimasukkan peserta di checkout." action={<Button size="sm" onClick={() => setCreating(true)}><Plus aria-hidden className="size-3.5" /> Buat</Button>} />
          {vouchers.length === 0 ? <Empty title="Belum ada voucher">Buat kode pertama untuk promo.</Empty> : (
            <ul className="space-y-3 p-4 sm:p-5">
              {vouchers.map((v) => {
                const state = voucherState(v);
                const pct = v.maxUses > 0 ? Math.min(100, Math.round((v.usedCount / v.maxUses) * 100)) : 0;
                return (
                  <li key={v.id} className="flex overflow-hidden rounded-2xl border border-black/[0.07]">
                    <div className={`grid w-24 shrink-0 place-items-center border-r border-dashed border-white/50 px-2 text-center text-white sm:w-28 ${state.tone === "green" ? "bg-maroon-700" : "bg-slate-400"}`}>
                      <span>
                        <b className="block text-[19px] leading-tight font-bold tracking-[-0.03em] tabular-nums">{v.discountType === "PERCENT" ? `${v.value}%` : `Rp${num(v.value)}`}</b>
                        <span className="text-[11px] text-white/85">potongan</span>
                      </span>
                    </div>
                    <div className="min-w-0 flex-1 p-3.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                        <button type="button" title="Salin kode" onClick={() => void navigator.clipboard?.writeText(v.code).then(() => notify(`Kode ${v.code} disalin.`))}
                          className="inline-flex w-full items-center gap-1.5 font-mono sm:w-auto text-[13.5px] font-bold text-slate-900 hover:text-maroon-700">
                          <span className="truncate">{v.code}</span> <Copy aria-hidden size={13} className="shrink-0 text-slate-400" />
                        </button>
                        <Badge tone={state.tone}>{state.label}</Badge>
                        <span className="ml-auto flex items-center gap-1">
                          <Switch label={`Aktifkan voucher ${v.code}`} checked={v.isActive} disabled={busy}
                            onChange={(on) => void send({ type: "toggle_voucher", id: v.id, isActive: on }, `Voucher ${v.code} ${on ? "aktif" : "nonaktif"}.`)} />
                          <IconButton label={`Hapus voucher ${v.code}`} className="hover:bg-maroon-50 hover:text-maroon-600" onClick={() => setDeleting(v)}><Trash2 /></IconButton>
                        </span>
                      </div>
                      <p className="mt-1.5 text-[12px] text-slate-500 tabular-nums">
                        {v.minOrderIdr > 0 ? `Min. Rp${num(v.minOrderIdr)}` : "Tanpa minimal belanja"} · {v.validUntil ? `sampai ${tanggalJam(v.validUntil)}` : "tanpa batas waktu"}
                      </p>
                      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-maroon-600" style={{ width: `${pct}%` }} /></div>
                      <p className="mt-1.5 flex justify-between gap-2 text-[11.5px] text-slate-500 tabular-nums">
                        <span>{num(v.usedCount)} dari {v.maxUses > 0 ? num(v.maxUses) : "tak terbatas"} dipakai</span>
                        <span>Rp{num(usage[v.id]?.revenueIdr ?? 0)}</span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Announcements items={announcements} editing={editing} setEditing={setEditing} onSaved={onAnnouncements} notify={notify} />
      </div>

      <section className="grid gap-4 sm:gap-5 xl:grid-cols-2">
        {seen.map(({ who, item }) => (
          <div key={who} className="flex flex-col rounded-[20px] bg-white p-5 shadow-[0_3px_18px_#401a2008]">
            <p className="text-[12px] text-slate-500">Yang dilihat <b className="font-semibold text-slate-900">{who.toLowerCase()}</b> sekarang</p>
            {item ? (
              <div className="mt-3 flex flex-1 items-center gap-3.5 rounded-2xl bg-maroon-50 p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-maroon-600 text-white"><Megaphone aria-hidden size={18} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-semibold text-slate-900">{item.title}</span>
                  <span className="line-clamp-2 text-[12.5px] leading-5 text-slate-600">{item.message}</span>
                </span>
                <span className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-maroon-700">{item.ctaLabel}</span>
              </div>
            ) : <p className="mt-3 flex-1 rounded-2xl bg-surface p-4 text-[12.5px] text-slate-500">Tidak ada pengumuman yang tampil.</p>}
          </div>
        ))}
      </section>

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

type VoucherInput = { code: string; discountType: "PERCENT" | "FIXED"; value: number; minOrderIdr: number; maxUses: number; validFrom: string | null; validUntil: string | null };

function VoucherForm({ busy, onClose, onSubmit }: { busy: boolean; onClose: () => void; onSubmit: (v: VoucherInput) => unknown }) {
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [value, setValue] = useState("10");
  const [minOrder, setMinOrder] = useState("50000");
  const [maxUses, setMaxUses] = useState("100");
  const [validFrom, setValidFrom] = useState("");
  const [validUntil, setValidUntil] = useState("");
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
          void onSubmit({ code, discountType, value: Number(value), minOrderIdr: Number(minOrder || 0), maxUses: Number(maxUses || 0), validFrom: fromWib(validFrom), validUntil: fromWib(validUntil) });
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
        <Field label="Berlaku mulai (WIB)" hint="Kosong: langsung">
          <Input type="datetime-local" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} />
        </Field>
        <Field label="Berlaku sampai (WIB)" hint="Kosong: tanpa batas">
          <Input type="datetime-local" value={validUntil} min={validFrom} onChange={(e) => setValidUntil(e.target.value)} />
        </Field>
      </form>
    </Dialog>
  );
}

/** Input datetime-local dibaca dan ditulis sebagai WIB. */
const toWib = (iso?: string | null) => (iso ? new Date(Date.parse(iso) + 7 * 3600_000).toISOString().slice(0, 16) : "");
const fromWib = (value: string) => (value ? `${value}:00+07:00` : null);
const AUDIENCE = { ALL: "Semua peserta", FREE: "Peserta gratis", PAID: "Peserta berbayar" };

function Announcements({ items, editing, setEditing, onSaved, notify }: {
  items: DashboardAnnouncement[];
  editing: DashboardAnnouncement | "new" | null;
  setEditing: (a: DashboardAnnouncement | "new" | null) => void;
  onSaved: (a: DashboardAnnouncement[]) => void;
  notify: Notify;
}) {
  const [now] = useState(() => Date.now());
  const state = (a: DashboardAnnouncement) =>
    !a.isActive ? "Disembunyikan"
    : a.endsAt && Date.parse(a.endsAt) <= now ? "Sudah berakhir"
    : a.startsAt && Date.parse(a.startsAt) > now ? `Mulai ${tanggalJam(a.startsAt)}`
    : "Tampil";

  return (
    <Panel className="flex min-h-[320px] flex-col">
      <PanelHeader
        title="Pengumuman"
        desc="Yang terbaru dan cocok sasarannya yang tampil."
        action={<Button size="sm" onClick={() => setEditing("new")}><Plus aria-hidden className="size-3.5" /> Buat</Button>}
      />
      {items.length === 0 ? <Empty title="Belum ada pengumuman" /> : (
        <ul className="divide-y divide-black/[0.05]">
          {[...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-semibold text-slate-900">{a.title}</p>
                <p className="text-[11.5px] text-slate-500">
                  {state(a)} · {AUDIENCE[a.audience ?? "ALL"]}{a.endsAt && ` · sampai ${tanggalJam(a.endsAt)}`}
                </p>
              </div>
              <Button size="sm" onClick={() => setEditing(a)}>Ubah</Button>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <AnnouncementForm announcement={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={(list) => { onSaved(list); setEditing(null); }} notify={notify} />
      )}
    </Panel>
  );
}

function AnnouncementForm({ announcement, onClose, onSaved, notify }: {
  announcement: DashboardAnnouncement | null;
  onClose: () => void;
  onSaved: (a: DashboardAnnouncement[]) => void;
  notify: Notify;
}) {
  const [form, setForm] = useState({
    title: announcement?.title ?? "",
    message: announcement?.message ?? "",
    ctaLabel: announcement?.ctaLabel ?? "Lihat",
    ctaHref: announcement?.ctaHref ?? "/tryout",
    isActive: announcement?.isActive ?? true,
    startsAt: toWib(announcement?.startsAt),
    endsAt: toWib(announcement?.endsAt),
    audience: announcement?.audience ?? "ALL",
  });
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const send = async (payload: Record<string, unknown>, done: string) => {
    setBusy(true);
    const r = await callApi<{ announcements: DashboardAnnouncement[] }>("/api/admin/growth", "POST", payload);
    setBusy(false);
    if (!r.ok) return notify(r.error, "error");
    notify(done);
    onSaved(r.data.announcements);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void send({ type: "save_announcement", id: announcement?.id, ...form, startsAt: fromWib(form.startsAt), endsAt: fromWib(form.endsAt) }, "Pengumuman disimpan.");
  };

  return (
    <Dialog
      title={announcement ? "Ubah pengumuman" : "Buat pengumuman"}
      onClose={() => !busy && onClose()}
      footer={
        <>
          {announcement && (
            <Button variant="ghost" className="mr-auto" disabled={busy} onClick={() => void send({ type: "delete_announcement", id: announcement.id }, "Pengumuman dihapus.")}>
              Hapus
            </Button>
          )}
          <Button disabled={busy} onClick={onClose}>Batal</Button>
          <Button type="submit" form="form-pengumuman" variant="primary" disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</Button>
        </>
      }
    >
      <form id="form-pengumuman" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Judul" className="sm:col-span-2">
          <Input required minLength={3} maxLength={120} value={form.title} onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label="Isi pesan" className="sm:col-span-2" hint={`${form.message.length}/300 karakter`}>
          <Textarea required minLength={5} maxLength={300} value={form.message} onChange={(e) => set({ message: e.target.value })} />
        </Field>
        <Field label="Teks tombol">
          <Input required minLength={2} maxLength={40} value={form.ctaLabel} onChange={(e) => set({ ctaLabel: e.target.value })} />
        </Field>
        <Field label="Tujuan tombol">
          <Input required maxLength={120} value={form.ctaHref} onChange={(e) => set({ ctaHref: e.target.value })} />
        </Field>
        <Field label="Mulai tampil (WIB)" hint="Kosong: langsung">
          <Input type="datetime-local" value={form.startsAt} onChange={(e) => set({ startsAt: e.target.value })} />
        </Field>
        <Field label="Berakhir (WIB)" hint="Kosong: tanpa batas">
          <Input type="datetime-local" value={form.endsAt} onChange={(e) => set({ endsAt: e.target.value })} />
        </Field>
        <Field label="Sasaran">
          <Select value={form.audience} onChange={(e) => set({ audience: e.target.value as typeof form.audience })}>
            {Object.entries(AUDIENCE).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
        <label className="flex items-center gap-2.5 self-end pb-2 text-[13px] text-slate-600">
          <Switch label="Tampilkan pengumuman" checked={form.isActive} onChange={(isActive) => set({ isActive })} />
          {form.isActive ? "Ditampilkan" : "Disembunyikan"}
        </label>
      </form>
    </Dialog>
  );
}
