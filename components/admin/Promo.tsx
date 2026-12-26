"use client";

import { useState } from "react";
import { Copy, Megaphone, ReceiptText, Ticket, Trash2, Wallet } from "lucide-react";
import { num, rupiahRingkas, tanggalJam } from "@/lib/format";
import type { VoucherUsage } from "@/lib/tryout/growth";
import type { DashboardAnnouncement, VoucherRecord } from "@/lib/tryout/runtime";
import { pickAnnouncement } from "@/lib/tryout/announcements";
import { PageHeader, StatCards, StatusText, TabLabel, type StatusTone } from "./page";
import { Button, callApi, ConfirmDialog, Dialog, Empty, Field, IconButton, Input, Panel, Segmented, Select, Switch, Textarea, type Notify } from "./ui";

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
  const [tab, setTab] = useState<"vouchers" | "news">("vouchers");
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
  const voucherState = (v: VoucherRecord): { label: string; tone: StatusTone } =>
    !v.isActive ? { label: "Dimatikan", tone: "slate" }
    : v.maxUses > 0 && v.usedCount >= v.maxUses ? { label: "Kuota habis", tone: "amber" }
    : v.validUntil && Date.parse(v.validUntil) <= now ? { label: "Kedaluwarsa", tone: "amber" }
    : v.validFrom && Date.parse(v.validFrom) > now ? { label: "Belum mulai", tone: "amber" }
    : { label: "Bisa dipakai", tone: "green" };
  const usable = vouchers.filter((v) => voucherState(v).tone === "green").length;
  const sold = Object.values(usage).reduce((sum, u) => ({ orders: sum.orders + u.orders, revenueIdr: sum.revenueIdr + u.revenueIdr }), { orders: 0, revenueIdr: 0 });
  const seen = [
    { who: "gratis", item: pickAnnouncement(announcements, false, now) },
    { who: "berbayar", item: pickAnnouncement(announcements, true, now) },
  ];

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <PageHeader title="Promo" desc="Kode potongan di checkout dan pengumuman untuk peserta.">
        <Button onClick={() => setEditing("new")}>Buat pengumuman</Button>
        <Button variant="primary" onClick={() => setCreating(true)}>Buat voucher</Button>
      </PageHeader>

      <StatCards items={[
        { label: "Voucher aktif", value: num(usable), note: `dari ${num(vouchers.length)} kode`, icon: Ticket, tone: "red" },
        { label: "Pesanan bervoucher", value: num(sold.orders), note: "sudah lunas", icon: ReceiptText, tone: "blue" },
        { label: "Pendapatan voucher", value: rupiahRingkas(sold.revenueIdr), note: "setelah potongan", icon: Wallet, tone: "green" },
        { label: "Pengumuman aktif", value: num(announcements.filter((x) => x.isActive).length), note: `dari ${num(announcements.length)} dibuat`, icon: Megaphone, tone: "amber" },
      ]} />

      <Panel>
        <div className="p-4 pb-2 sm:p-5 sm:pb-2">
          <Segmented label="Daftar promo" value={tab} onChange={setTab} options={[
            { value: "vouchers", label: <TabLabel n={num(vouchers.length)}>Voucher</TabLabel> },
            { value: "news", label: <TabLabel n={num(announcements.length)}>Pengumuman</TabLabel> },
          ]} />
        </div>
        <div className="px-4 pb-3 sm:px-5">
          {tab === "news" ? <Announcements items={announcements} seen={seen} onEdit={setEditing} />
            : vouchers.length === 0 ? <Empty title="Belum ada voucher">Buat kode pertama untuk promo.</Empty> : (
            <ul className="divide-y divide-slate-100">
              {vouchers.map((v) => {
                const state = voucherState(v);
                return (
                  <li key={v.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-3 py-4 text-[12.5px] text-slate-500 tabular-nums">
                    <div className="min-w-0 flex-1 basis-64">
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <button type="button" title="Salin kode" onClick={() => void navigator.clipboard?.writeText(v.code).then(() => notify(`Kode ${v.code} disalin.`))}
                          className="inline-flex min-w-0 items-center gap-1.5 text-[13.5px] font-semibold text-slate-900 hover:text-maroon-700">
                          <span className="truncate">{v.code}</span> <Copy aria-hidden size={13} className="shrink-0 text-slate-400" />
                        </button>
                        <StatusText tone={state.tone}>{state.label}</StatusText>
                      </p>
                      <p className="mt-1">
                        Potongan {v.discountType === "PERCENT" ? `${v.value}%` : `Rp${num(v.value)}`} · {v.minOrderIdr > 0 ? `minimal Rp${num(v.minOrderIdr)}` : "tanpa minimal belanja"} · {v.validUntil ? `sampai ${tanggalJam(v.validUntil)}` : "tanpa batas waktu"}
                      </p>
                    </div>
                    <p className="w-44">
                      <span className="block text-slate-700">{num(v.usedCount)} dari {v.maxUses > 0 ? num(v.maxUses) : "tak terbatas"} dipakai</span>
                      <span className="text-[12px] text-slate-400">Rp{num(usage[v.id]?.revenueIdr ?? 0)} pendapatan</span>
                    </p>
                    <span className="ml-auto flex items-center gap-1.5">
                      <Switch label={`Aktifkan voucher ${v.code}`} checked={v.isActive} disabled={busy}
                        onChange={(on) => void send({ type: "toggle_voucher", id: v.id, isActive: on }, `Voucher ${v.code} ${on ? "aktif" : "nonaktif"}.`)} />
                      <IconButton label={`Hapus voucher ${v.code}`} className="hover:text-maroon-600" onClick={() => setDeleting(v)}><Trash2 /></IconButton>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Panel>

      {editing && (
        <AnnouncementForm announcement={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={(list) => { onAnnouncements(list); setEditing(null); setTab("news"); }} notify={notify} />
      )}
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
          <Input required minLength={3} maxLength={32} value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, ""))} placeholder="CPNS2026" />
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

type Seen = { who: string; item?: DashboardAnnouncement };

/** Yang terbaru dan cocok sasarannya yang tampil, jadi tiap baris menyebut siapa yang sedang melihatnya. */
function Announcements({ items, seen, onEdit }: { items: DashboardAnnouncement[]; seen: Seen[]; onEdit: (a: DashboardAnnouncement) => void }) {
  const [now] = useState(() => Date.now());
  const state = (a: DashboardAnnouncement): [string, StatusTone] => {
    if (!a.isActive) return ["Disembunyikan", "slate"];
    if (a.endsAt && Date.parse(a.endsAt) <= now) return ["Sudah berakhir", "slate"];
    if (a.startsAt && Date.parse(a.startsAt) > now) return [`Mulai ${tanggalJam(a.startsAt)}`, "amber"];
    const by = seen.filter((s) => s.item?.id === a.id).map((s) => s.who);
    return by.length ? [`Sedang dilihat peserta ${by.join(" dan ")}`, "green"] : ["Tertutup pengumuman yang lebih baru", "amber"];
  };
  if (items.length === 0) return <Empty title="Belum ada pengumuman" />;
  return (
    <ul className="divide-y divide-slate-100">
      {[...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map((a) => {
        const [label, tone] = state(a);
        return (
          <li key={a.id} className="flex items-center gap-6 px-3 py-4">
            <div className="min-w-0 flex-1 text-[12.5px] text-slate-500">
              <p className="truncate text-[13.5px] text-slate-900">{a.title}</p>
              <p className="mt-0.5 line-clamp-1">{a.message}</p>
              <p className="mt-1.5 text-[12px] text-slate-400">
                <StatusText tone={tone}>{label}</StatusText> · untuk {AUDIENCE[a.audience ?? "ALL"].toLowerCase()}{a.endsAt && ` · sampai ${tanggalJam(a.endsAt)}`}
              </p>
            </div>
            <Button size="sm" onClick={() => onEdit(a)}>Ubah</Button>
          </li>
        );
      })}
    </ul>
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
