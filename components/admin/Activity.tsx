"use client";

import { useState } from "react";
import { BadgeCheck, CreditCard, Eye, FileText, LogIn, Play, ReceiptText, User, UserPlus, type LucideIcon } from "lucide-react";
import { num, tanggal } from "@/lib/format";
import { ACTIVITY, type ActivityEntry, type ActivityKind } from "@/lib/activity-types";
import { UserAvatar } from "../UserAvatar";
import { useAdminPage } from "./useAdminPage";
import { PageHero } from "./PageHero";
import { ReloadButton } from "./Refresh";
import { Empty, Input, Pagination, Panel, PanelHeader, SearchInput, Select } from "./ui";

const ICONS: Record<ActivityKind, LucideIcon> = {
  register: UserPlus, login: LogIn, exam_start: Play, exam_submit: BadgeCheck, formasi: FileText,
  order: ReceiptText, paid: CreditCard, page: Eye,
};
const SIZE = 50;
const jam = (iso: string) => new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(11, 16).replace(":", ".");
type Data = { entries: ActivityEntry[]; total: number; avatars: Record<string, string>; today: { users: number; guests: number; started: number; finished: number; hourly: number[]; top: { path: string; n: number; label: string }[] } };

export function Activity({ onUser }: { onUser: (id: string) => void }) {
  const [filter, setFilter] = useState({ kind: "", who: "", q: "", from: "", to: "" });
  const [page, setPage] = useState(1);
  const set = (patch: Partial<typeof filter>) => {
    setFilter((f) => ({ ...f, ...patch }));
    setPage(1);
  };
  const { data, message, refreshing, reload } = useAdminPage<Data>(`/api/admin/activity?${new URLSearchParams({ ...filter, page: String(page) })}`);
  if (!data) return message;
  const pages = Math.max(1, Math.ceil(data.total / SIZE));

  const { today } = data;
  const people = today.users + today.guests;
  const busiest = Math.max(1, ...today.hourly);
  const topMax = Math.max(1, ...today.top.map((t) => t.n));
  // Dikelompokkan per tanggal, supaya jamnya cukup ditulis di tiap baris
  const days = new Map<string, ActivityEntry[]>();
  for (const e of data.entries) {
    const day = tanggal(e.at);
    days.set(day, [...(days.get(day) ?? []), e]);
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHero
        eyebrow="Aktivitas"
        title={people ? `${num(people)} orang aktif hari ini` : "Belum ada yang aktif hari ini"}
        detail="Jejak peserta dan tamu 30 hari terakhir, tanpa alamat IP."
        art="peserta-cpns"
        actions={<ReloadButton busy={refreshing} stamp={data} onClick={reload} />}
        stats={[
          { label: "Peserta hari ini", value: num(today.users), note: "sudah login", active: filter.who === "user", onClick: () => set({ who: filter.who === "user" ? "" : "user" }) },
          { label: "Tamu hari ini", value: num(today.guests), note: "belum login", active: filter.who === "guest", onClick: () => set({ who: filter.who === "guest" ? "" : "guest" }) },
          { label: "Tryout dimulai", value: num(today.started), note: "hari ini", active: filter.kind === "exam_start", onClick: () => set({ kind: filter.kind === "exam_start" ? "" : "exam_start" }) },
          { label: "Tryout selesai", value: num(today.finished), note: today.started ? `${Math.round((today.finished * 100) / today.started)}% dari dimulai` : "hari ini", active: filter.kind === "exam_submit", onClick: () => set({ kind: filter.kind === "exam_submit" ? "" : "exam_submit" }) },
        ]}
      />

      <div className="grid items-stretch gap-4 sm:gap-5 xl:grid-cols-2">
        <Panel className="flex flex-col">
          <PanelHeader title="Jam ramai hari ini" desc="Jumlah aktivitas tiap jam (WIB)." />
          <div className="flex flex-1 flex-col justify-end px-5 pt-4 pb-4">
            <div className="flex h-36 items-end gap-1 border-b border-slate-100">
              {today.hourly.map((n, h) => (
                <span key={h} title={`${String(h).padStart(2, "0")}.00 · ${num(n)} aktivitas`} className="flex h-full min-w-0 flex-1 items-end">
                  <span className={`w-full rounded-t ${n ? "bg-maroon-600" : "bg-slate-100"}`} style={{ height: `${n ? Math.max(6, (n / busiest) * 100) : 3}%` }} />
                </span>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-slate-400"><span>00.00</span><span>06.00</span><span>12.00</span><span>18.00</span><span>23.00</span></div>
          </div>
        </Panel>
        <Panel className="flex flex-col">
          <PanelHeader title="Paling sering dibuka hari ini" desc="Halaman, formasi, dan paket." />
          {today.top.length === 0 ? <Empty title="Belum ada halaman yang dibuka" /> : (
            <ul className="flex-1 space-y-3 px-5 py-4">
              {today.top.map((t) => (
                <li key={t.path}>
                  <span className="flex justify-between gap-3 text-[12.5px]"><span className="min-w-0 truncate text-slate-700" title={t.path}>{t.label}</span><b className="shrink-0 font-semibold text-slate-900 tabular-nums">{num(t.n)}</b></span>
                  <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-maroon-600" style={{ width: `${(t.n / topMax) * 100}%` }} /></span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel>
        <div className="space-y-2.5 border-b border-black/[0.05] p-4 sm:px-5">
          <SearchInput value={filter.q} onChange={(q) => set({ q })} placeholder="Cari nama, email, kode tamu, atau halaman…" />
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            <Select aria-label="Siapa" value={filter.who} onChange={(e) => set({ who: e.target.value })}>
              <option value="">Peserta dan tamu</option>
              <option value="user">Peserta saja</option>
              <option value="guest">Tamu saja</option>
            </Select>
            <Select aria-label="Jenis aktivitas" value={filter.kind} onChange={(e) => set({ kind: e.target.value })}>
              <option value="">Aktivitas penting</option>
              <option value="all">Semua, termasuk halaman</option>
              {Object.entries(ACTIVITY).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
            <Input type="date" aria-label="Dari tanggal" value={filter.from} max={filter.to || undefined} onChange={(e) => set({ from: e.target.value })} />
            <Input type="date" aria-label="Sampai tanggal" value={filter.to} min={filter.from || undefined} onChange={(e) => set({ to: e.target.value })} />
          </div>
        </div>

        <div className="admin-rows" data-stale={refreshing}>{data.entries.length === 0 ? (
          <Empty title="Belum ada aktivitas">Tercatat sejak fitur ini dipasang, dan disimpan 30 hari.</Empty>
        ) : [...days].map(([day, entries]) => (
          <section key={day}>
            <h2 className="border-b border-black/[0.05] bg-surface px-5 py-2 text-[11.5px] font-semibold text-slate-500">{day}</h2>
            <ul className="divide-y divide-black/[0.05]">
              {entries.map((e) => {
                const Icon = ICONS[e.kind] ?? Eye;
                const who = e.name || e.email;
                return (
                  <li key={e.id} className="grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-x-3.5 px-4 py-3 sm:px-5 lg:grid-cols-[2.25rem_minmax(0,1fr)_9rem_minmax(0,1.4fr)_3.5rem]">
                    <span className="relative size-9">
                      {who ? <UserAvatar name={who} avatarUrl={e.email && data.avatars[e.email]} size="md" />
                        : <span className="grid size-9 place-items-center rounded-full bg-slate-100 text-slate-400"><User aria-hidden className="size-4" /></span>}
                      <span className={`absolute -right-1 -bottom-1 grid size-[18px] place-items-center rounded-full ring-2 ring-white ${e.kind === "page" ? "bg-slate-200 text-slate-600" : "bg-maroon-600 text-white"}`}><Icon aria-hidden className="size-2.5" /></span>
                    </span>
                    <span className="min-w-0">
                      {who ? (
                        <button type="button" disabled={!e.userId} onClick={() => onUser(e.userId!)} className="block max-w-full truncate text-left text-[13px] font-semibold text-slate-900 enabled:hover:underline">{who}</button>
                      ) : (
                        <button type="button" disabled={!e.guest} onClick={() => set({ q: e.guest!, kind: "all" })} title="Lihat semua aktivitas browser ini" className="text-[13px] font-semibold text-slate-600 enabled:hover:underline">Tamu{e.guest ? ` ${e.guest}` : ""}</button>
                      )}
                      <span className="block truncate text-[11.5px] text-slate-500 lg:hidden">{ACTIVITY[e.kind] ?? e.kind} · {e.detail}</span>
                    </span>
                    <span className="hidden text-[12.5px] text-slate-600 lg:block">{ACTIVITY[e.kind] ?? e.kind}</span>
                    <span className="hidden truncate text-[12.5px] text-slate-900 lg:block" title={e.path ?? undefined}>{e.detail}</span>
                    <time className="text-right text-[11.5px] text-slate-400 tabular-nums" dateTime={e.at}>{jam(e.at)}</time>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}</div>
        <Pagination page={page} pages={pages} total={data.total} size={SIZE} unit="aktivitas" onPage={setPage} />
      </Panel>
    </div>
  );
}
