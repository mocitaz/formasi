"use client";

import { useState } from "react";
import { num, tanggalJam } from "@/lib/format";
import { SEGMENTS, type Broadcast, type Segment } from "@/lib/tryout/broadcast-types";
import { Bell, Megaphone, PenLine } from "lucide-react";
import { heroPrimary, PageHero } from "./PageHero";
import { useAdminPage } from "./useAdminPage";
import { Badge, Button, callApi, ConfirmDialog, Empty, Field, Input, Panel, PanelHeader, Select, Textarea, type Notify } from "./ui";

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
    reload();
  };
  const remove = async (id: string) => {
    const r = await callApi(`/api/admin/broadcasts?id=${encodeURIComponent(id)}`, "DELETE");
    if (!r.ok) return notify(r.error, "error");
    notify("Pemberitahuan ditarik.");
    reload();
  };

  const live = data.items.filter((b) => Date.parse(b.expiresAt) > now).length;

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHero
        eyebrow="Notifikasi"
        title={live ? `${num(live)} pemberitahuan sedang tampil` : "Belum ada pemberitahuan yang tampil"}
        detail="Muncul di lonceng dashboard peserta. Bukan email."
        art="korpri-ngobrol"
        actions={<button type="button" className={heroPrimary} onClick={() => document.getElementById("judul-notifikasi")?.focus()}><PenLine aria-hidden className="size-4" /> Tulis pemberitahuan</button>}
        stats={(Object.keys(SEGMENTS) as Segment[]).map((k) => ({
          label: SEGMENTS[k], value: num(data.sizes[k]), note: "penerima", active: form.segment === k, onClick: () => set({ segment: k }),
        }))}
      />

      <div className="grid items-stretch gap-4 sm:gap-5 xl:grid-cols-2">
        <Panel>
          <PanelHeader title="Tulis pesan" desc="Mulai dari contoh, atau tulis sendiri." />
          <div className="flex flex-wrap gap-2 px-5 pt-4">
            {IDEAS.map((idea) => (
              <button key={idea.title} type="button" onClick={() => set(idea)} className="rounded-full border border-black/[0.08] px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:border-maroon-200 hover:bg-maroon-50 hover:text-maroon-700">{idea.name}</button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); setAsking(true); }} className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="Judul" className="sm:col-span-2">
              <Input id="judul-notifikasi" required minLength={3} maxLength={80} value={form.title} onChange={(e) => set({ title: e.target.value })} />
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
            <Button type="submit" variant="dark" className="justify-center sm:col-span-2" disabled={busy}>Kirim ke {num(data.sizes[form.segment])} peserta</Button>
          </form>
        </Panel>

        <Panel className="flex flex-col">
          <PanelHeader title="Pratinjau" desc="Seperti di lonceng peserta." />
          <div className="grid flex-1 place-items-center bg-surface p-5">
            <div className="w-full max-w-[340px] overflow-hidden rounded-2xl bg-white shadow-[0_18px_40px_-20px_rgba(15,23,42,0.35)]">
              <p className="flex items-center justify-between border-b border-slate-100 px-4 py-3 text-[13.5px] font-semibold text-slate-900">Notifikasi <Bell aria-hidden size={16} className="text-maroon-600" /></p>
              <div className="flex gap-3 px-4 py-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-maroon-50 text-maroon-600"><Megaphone aria-hidden size={16} /></span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-slate-900 wrap-anywhere">{form.title || "Judul pemberitahuan"}</p>
                  <p className="mt-0.5 text-[12.5px] leading-5 text-slate-600 wrap-anywhere">{form.detail || "Isi pesan tampil di sini."}</p>
                  {form.href.trim() && <p className="mt-1.5 text-[12.5px] font-semibold text-maroon-700">Buka</p>}
                  <p className="mt-1 text-[11px] text-slate-400">baru saja</p>
                </div>
              </div>
            </div>
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelHeader title="Terkirim" desc="Yang ditarik langsung hilang dari lonceng peserta." />
        {data.items.length === 0 ? <Empty title="Belum ada pemberitahuan" /> : (
          <ul className="divide-y divide-black/[0.05]">
            {data.items.map((b) => {
              const on = Date.parse(b.expiresAt) > now;
              return (
                <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5">
                  <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${on ? "bg-maroon-50 text-maroon-600" : "bg-slate-100 text-slate-400"}`}><Megaphone aria-hidden size={16} /></span>
                  <div className="min-w-0 flex-1 basis-60">
                    <p className="truncate text-[13.5px] font-semibold text-slate-900">{b.title}</p>
                    <p className="truncate text-[12.5px] text-slate-600">{b.detail}</p>
                    <p className="text-[11.5px] text-slate-400">{SEGMENTS[b.segment]} · {tanggalJam(b.createdAt)} · {on ? "sampai" : "berakhir"} {tanggalJam(b.expiresAt)}</p>
                  </div>
                  <Badge tone={on ? "green" : "neutral"}>{on ? "Tampil" : "Berakhir"}</Badge>
                  <Button size="sm" onClick={() => setForm({ title: b.title, detail: b.detail, href: b.href ?? "", segment: b.segment, days: "7" })}>Pakai lagi</Button>
                  <Button size="sm" variant="ghost" onClick={() => void remove(b.id)}>{on ? "Tarik" : "Hapus"}</Button>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      {asking && (
        <ConfirmDialog title={`Kirim ke ${num(data.sizes[form.segment])} peserta?`} confirmLabel="Kirim" busy={busy} onClose={() => setAsking(false)} onConfirm={() => void send()}>
          <b>{form.title}</b>
          <p className="mt-1">{form.detail}</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
