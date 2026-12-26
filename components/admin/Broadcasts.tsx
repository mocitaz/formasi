"use client";

import { useState } from "react";
import { num, tanggalJam } from "@/lib/format";
import { SEGMENTS, type Broadcast, type Segment } from "@/lib/tryout/broadcast-types";
import { Bell, Crown, Gift, Hourglass, Users } from "lucide-react";
import { Dot, PageHeader, StatCards, StatusText, TabLabel, type Stat } from "./page";
import { useAdminPage } from "./useAdminPage";
import { Button, callApi, ConfirmDialog, Dialog, Empty, Field, Input, Panel, Segmented, Select, Textarea, type Notify } from "./ui";

const SEGMENT_LOOK: Record<Segment, Pick<Stat, "icon" | "tone">> = {
  ALL: { icon: Users, tone: "blue" }, FREE: { icon: Gift, tone: "violet" }, PAID: { icon: Crown, tone: "green" }, NEVER: { icon: Hourglass, tone: "amber" },
};

const EMPTY = { title: "", detail: "", href: "/tryout", segment: "ALL" as Segment, days: "7" };

const IDEAS: { name: string; title: string; detail: string; href: string; segment: Segment }[] = [
  { name: "Ajak tryout pertama", title: "Sudah tahu skor awalmu?", detail: "Kerjakan satu tryout gratis untuk melihat bagian yang perlu dikejar.", href: "/tryout", segment: "NEVER" },
  { name: "Paket baru", title: "Ada paket tryout baru", detail: "Coba paket terbaru dan bandingkan dengan skormu sebelumnya.", href: "/tryout", segment: "ALL" },
  { name: "Tawarkan paket", title: "Buka semua paket SKD", detail: "Latihan penuh dengan pembahasan dan rapor lengkap.", href: "/paket", segment: "FREE" },
  { name: "Tinjau Buku Salah", title: "Soal yang keliru menunggu", detail: "Tinjau lagi soal yang belum tepat di Buku Salah.", href: "/dashboard?tab=tryout&section=buku-salah", segment: "ALL" },
];

export function Broadcasts({ notify }: { notify: Notify }) {
  const { data, message, reload } = useAdminPage<{ items: Broadcast[]; sizes: Record<Segment, number> }>("/api/admin/broadcasts");
  const [form, setForm] = useState(EMPTY);
  const [tab, setTab] = useState<"all" | "live">("all");
  const [writing, setWriting] = useState(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [now] = useState(() => Date.now());
  if (!data) return message;
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const send = async () => {
    setBusy(true);
    const r = await callApi("/api/admin/broadcasts", "POST", { ...form, href: form.href.trim() || null, days: Number(form.days) });
    setBusy(false);
    setAsking(false);
    if (!r.ok) return notify(r.error, "error");
    notify("Pemberitahuan dikirim.");
    setForm(EMPTY);
    setWriting(false);
    reload();
  };
  const remove = async (id: string) => {
    const r = await callApi(`/api/admin/broadcasts?id=${encodeURIComponent(id)}`, "DELETE");
    if (!r.ok) return notify(r.error, "error");
    notify("Pemberitahuan ditarik.");
    reload();
  };

  const live = data.items.filter((b) => Date.parse(b.expiresAt) > now).length;
  const rows = tab === "live" ? data.items.filter((b) => Date.parse(b.expiresAt) > now) : data.items;

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <PageHeader title="Notifikasi" desc={`${live ? `${num(live)} pemberitahuan sedang tampil` : "Belum ada yang tampil"} di lonceng dashboard peserta`}>
        <Button variant="primary" onClick={() => setWriting(true)}>Tulis pemberitahuan</Button>
      </PageHeader>

      <StatCards items={(Object.keys(SEGMENTS) as Segment[]).map((k) => ({
        label: SEGMENTS[k], value: num(data.sizes[k]), note: "penerima", ...SEGMENT_LOOK[k],
      }))} />

      <Panel>
        <div className="p-4 pb-2 sm:p-5 sm:pb-2">
          <Segmented label="Daftar pemberitahuan" value={tab} onChange={setTab} options={[
            { value: "all", label: <TabLabel n={num(data.items.length)}>Semua</TabLabel> },
            { value: "live", label: <TabLabel n={num(live)}>Sedang tampil</TabLabel> },
          ]} />
        </div>
        {rows.length === 0 ? <Empty title={tab === "live" ? "Tidak ada yang sedang tampil" : "Belum ada pemberitahuan"} /> : (
          <ul className="divide-y divide-slate-100 px-5 pb-3 sm:px-6">
            {rows.map((b) => {
              const on = Date.parse(b.expiresAt) > now;
              return (
                <li key={b.id} className="flex flex-wrap items-center gap-x-6 gap-y-2.5 py-4">
                  <div className="min-w-0 flex-1 basis-60 text-[12.5px] text-slate-500">
                    <p className="truncate text-[13.5px] text-slate-900">{b.title}</p>
                    <p className="mt-0.5 truncate">{b.detail}</p>
                    <p className="mt-1.5 text-[12px] text-slate-400">
                      <StatusText tone={on ? "green" : "slate"}>{on ? "Tampil" : "Berakhir"}</StatusText> · {SEGMENTS[b.segment]} · {on ? "sampai" : "sejak"} {tanggalJam(b.expiresAt)}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="ghost" onClick={() => void remove(b.id)}>{on ? "Tarik" : "Hapus"}</Button>
                    <Button size="sm" onClick={() => { setForm({ title: b.title, detail: b.detail, href: b.href ?? "", segment: b.segment, days: "7" }); setWriting(true); }}>Pakai lagi</Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      {writing && (
        <Dialog
          title="Tulis pemberitahuan"
          width="max-w-xl"
          onClose={() => setWriting(false)}
          footer={
            <>
              <Button onClick={() => setWriting(false)}>Batal</Button>
              <Button type="submit" form="form-notifikasi" variant="primary" disabled={busy}>Kirim ke {num(data.sizes[form.segment])} peserta</Button>
            </>
          }
        >
          <p className="text-[12.5px] text-slate-500">Mulai dari contoh, atau tulis sendiri.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {IDEAS.map(({ name, ...idea }) => <Button key={name} size="sm" onClick={() => set(idea)}>{name}</Button>)}
          </div>
          <form id="form-notifikasi" onSubmit={(e) => { e.preventDefault(); setAsking(true); }} className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Judul" className="sm:col-span-2">
              <Input required minLength={3} maxLength={80} value={form.title} onChange={(e) => set({ title: e.target.value })} />
            </Field>
            <Field label="Isi" className="sm:col-span-2" hint={`${form.detail.length}/200 karakter`}>
              <Textarea required minLength={5} maxLength={200} value={form.detail} onChange={(e) => set({ detail: e.target.value })} />
            </Field>
            <Field label="Untuk">
              <Select value={form.segment} onChange={(e) => set({ segment: e.target.value as Segment })}>
                {Object.entries(SEGMENTS).map(([v, l]) => <option key={v} value={v}>{l} ({num(data.sizes[v as Segment])})</option>)}
              </Select>
            </Field>
            <Field label="Tampil selama (hari)">
              <Input type="number" required min={1} max={60} value={form.days} onChange={(e) => set({ days: e.target.value })} />
            </Field>
            <Field label="Tautan" hint="Kosongkan bila tidak perlu" className="sm:col-span-2">
              <Input maxLength={120} value={form.href} onChange={(e) => set({ href: e.target.value })} placeholder="/tryout" />
            </Field>
          </form>
          <p className="mt-6 text-[13px] font-medium text-ink">Yang dilihat peserta</p>
          <div className="mt-1.5 flex gap-3 rounded-xl bg-surface p-4">
            <Dot icon={Bell} tone="red" />
            <div className="min-w-0 text-[12.5px]">
              <p className="text-[13px] font-medium text-slate-900 wrap-anywhere">{form.title || "Judul pemberitahuan"}</p>
              <p className="mt-0.5 leading-5 text-slate-500 wrap-anywhere">{form.detail || "Isi pesan tampil di sini."}</p>
              {form.href.trim() && <p className="mt-1.5 font-medium text-maroon-600">Buka</p>}
            </div>
          </div>
        </Dialog>
      )}
      {asking && (
        <ConfirmDialog title={`Kirim ke ${num(data.sizes[form.segment])} peserta?`} confirmLabel="Kirim" busy={busy} onClose={() => setAsking(false)} onConfirm={() => void send()}>
          <b>{form.title}</b>
          <p className="mt-1">{form.detail}</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
