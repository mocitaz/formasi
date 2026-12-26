"use client";

import { useState } from "react";
import { CircleCheck, Play, User, Users } from "lucide-react";
import { num, tanggal } from "@/lib/format";
import { ACTIVITY, type ActivityEntry } from "@/lib/activity-types";
import { UserAvatar } from "../UserAvatar";
import { useAdminPage } from "./useAdminPage";
import { PageHeader, StatCards } from "./page";
import { ReloadButton } from "./Refresh";
import { Empty, Input, Pagination, Panel, SearchInput, Segmented, Select } from "./ui";

const SIZE = 50;
const jam = (iso: string) => new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(11, 16).replace(":", ".");
type Data = { entries: ActivityEntry[]; total: number; avatars: Record<string, string>; today: { users: number; guests: number; started: number; finished: number; hourly: number[]; top: { path: string; n: number; label: string }[] } };

export function Activity({ onUser }: { onUser: (id: string) => void }) {
  const [filter, setFilter] = useState({ kind: "", who: "", q: "", from: "", to: "" });
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"list" | "stats">("list");
  const set = (patch: Partial<typeof filter>) => {
    setFilter((f) => ({ ...f, ...patch }));
    setPage(1);
  };
  const pick = (patch: Partial<typeof filter>) => {
    set(patch);
    setView("list");
  };
  const { data, message, refreshing, reload } = useAdminPage<Data>(`/api/admin/activity?${new URLSearchParams({ ...filter, page: String(page) })}`);
  if (!data) return message;
  const pages = Math.max(1, Math.ceil(data.total / SIZE));

  const { today } = data;
  const people = today.users + today.guests;
  const busiest = Math.max(1, ...today.hourly);
  // Dikelompokkan per tanggal, supaya jamnya cukup ditulis di tiap baris
  const days = new Map<string, ActivityEntry[]>();
  for (const e of data.entries) {
    const day = tanggal(e.at);
    days.set(day, [...(days.get(day) ?? []), e]);
  }

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <PageHeader title="Aktivitas" desc={people ? `${num(people)} orang aktif hari ini` : "Belum ada yang aktif hari ini"}>
        <ReloadButton busy={refreshing} stamp={data} onClick={reload} />
      </PageHeader>

      <StatCards items={[
        { label: "Peserta hari ini", value: num(today.users), note: "sudah login", icon: Users, tone: "blue", active: filter.who === "user", onClick: () => pick({ who: filter.who === "user" ? "" : "user" }) },
        { label: "Tamu hari ini", value: num(today.guests), note: "belum login", icon: User, tone: "violet", active: filter.who === "guest", onClick: () => pick({ who: filter.who === "guest" ? "" : "guest" }) },
        { label: "Tryout dimulai", value: num(today.started), note: "hari ini", icon: Play, tone: "amber", active: filter.kind === "exam_start", onClick: () => pick({ kind: filter.kind === "exam_start" ? "" : "exam_start" }) },
        { label: "Tryout selesai", value: num(today.finished), note: today.started ? `${Math.round((today.finished * 100) / today.started)}% dari dimulai` : "hari ini", icon: CircleCheck, tone: "green", active: filter.kind === "exam_submit", onClick: () => pick({ kind: filter.kind === "exam_submit" ? "" : "exam_submit" }) },
      ]} />

      <Panel>
        <div className="flex flex-wrap items-center gap-2 p-4 pb-3 sm:p-5 sm:pb-3">
          <Segmented label="Tampilan" value={view} onChange={setView} options={[{ value: "list", label: "Riwayat" }, { value: "stats", label: "Statistik hari ini" }]} />
          {view === "list" && (
            <>
              <SearchInput value={filter.q} onChange={(q) => set({ q })} placeholder="Cari nama, email, atau halaman" className="w-full sm:ml-auto sm:w-64" />
              <div className="grid w-full grid-cols-2 gap-2 pt-1 sm:flex sm:flex-wrap">
                <Select aria-label="Siapa" value={filter.who} onChange={(e) => set({ who: e.target.value })} className="sm:w-44">
                  <option value="">Peserta dan tamu</option>
                  <option value="user">Peserta saja</option>
                  <option value="guest">Tamu saja</option>
                </Select>
                <Select aria-label="Jenis aktivitas" value={filter.kind} onChange={(e) => set({ kind: e.target.value })} className="sm:w-52">
                  <option value="">Aktivitas penting</option>
                  <option value="all">Semua, termasuk halaman</option>
                  {Object.entries(ACTIVITY).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </Select>
                <Input type="date" aria-label="Dari tanggal" value={filter.from} max={filter.to || undefined} onChange={(e) => set({ from: e.target.value })} className="sm:w-40" />
                <Input type="date" aria-label="Sampai tanggal" value={filter.to} min={filter.from || undefined} onChange={(e) => set({ to: e.target.value })} className="sm:w-40" />
              </div>
            </>
          )}
        </div>

        {view === "stats" ? (
          <div className="grid gap-x-12 gap-y-8 px-5 pt-3 pb-7 sm:px-6 lg:grid-cols-2">
            <section>
              <h2 className="text-[13.5px] font-semibold text-slate-900">Jam ramai</h2>
              <p className="mt-0.5 text-[12.5px] text-slate-500">Jumlah aktivitas tiap jam (WIB)</p>
              <div className="mt-5 flex h-40 items-end gap-1 border-b border-slate-100">
                {today.hourly.map((n, h) => (
                  <span key={h} title={`${String(h).padStart(2, "0")}.00 · ${num(n)} aktivitas`} className="flex h-full min-w-0 flex-1 items-end">
                    <span className={`w-full rounded-t ${n ? "bg-maroon-600" : "bg-slate-200"}`} style={{ height: `${n ? Math.max(6, (n / busiest) * 100) : 1}%` }} />
                  </span>
                ))}
              </div>
              <div className="mt-2 flex justify-between text-[11.5px] text-slate-400"><span>00.00</span><span>06.00</span><span>12.00</span><span>18.00</span><span>23.00</span></div>
            </section>
            <section>
              <h2 className="text-[13.5px] font-semibold text-slate-900">Paling sering dibuka</h2>
              {today.top.length === 0 ? <Empty title="Belum ada halaman yang dibuka" /> : (
                <ul className="mt-2 divide-y divide-slate-100 text-[12.5px]">
                  {today.top.map((t) => (
                    <li key={t.path} className="flex justify-between gap-4 py-2.5">
                      <span className="min-w-0 truncate text-slate-700" title={t.path}>{t.label}</span><b className="shrink-0 font-semibold text-slate-900 tabular-nums">{num(t.n)}</b>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : <>
        <div className="admin-rows px-4 pb-3 sm:px-5" data-stale={refreshing}>{data.entries.length === 0 ? (
          <Empty title="Belum ada aktivitas yang cocok">Aktivitas disimpan 30 hari, tanpa alamat IP.</Empty>
        ) : [...days].map(([day, entries]) => (
          <section key={day}>
            <h2 className="rounded-lg bg-surface px-3 py-2.5 text-[12px] text-slate-500">{day}</h2>
            <ul className="divide-y divide-slate-100">
              {entries.map((e) => {
                const who = e.name || e.email;
                return (
                  <li key={e.id} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-3 px-3 py-3 text-[12.5px] lg:grid-cols-[2rem_minmax(0,1fr)_9rem_minmax(0,1.4fr)_3.5rem]">
                    {who ? <UserAvatar name={who} avatarUrl={e.email && data.avatars[e.email]} className="size-8!" />
                      : <span className="grid size-8 place-items-center rounded-full bg-slate-100 text-slate-400"><User aria-hidden className="size-4" /></span>}
                    <span className="min-w-0">
                      {who ? (
                        <button type="button" disabled={!e.userId} onClick={() => onUser(e.userId!)} className="block max-w-full truncate text-left text-[13px] text-slate-900 enabled:hover:underline">{who}</button>
                      ) : (
                        <button type="button" disabled={!e.guest} onClick={() => set({ q: e.guest!, kind: "all" })} title="Lihat semua aktivitas browser ini" className="text-[13px] text-slate-500 enabled:hover:underline">Tamu{e.guest ? ` ${e.guest}` : ""}</button>
                      )}
                      <span className="block truncate text-[12px] text-slate-400 lg:hidden">{ACTIVITY[e.kind] ?? e.kind} · {e.detail}</span>
                    </span>
                    <span className="hidden text-slate-500 lg:block">{ACTIVITY[e.kind] ?? e.kind}</span>
                    <span className="hidden truncate text-slate-700 lg:block" title={e.path ?? undefined}>{e.detail}</span>
                    <time className="text-right text-[12px] text-slate-400 tabular-nums" dateTime={e.at}>{jam(e.at)}</time>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}</div>
        <Pagination page={page} pages={pages} total={data.total} size={SIZE} unit="aktivitas" onPage={setPage} />
        </>}
      </Panel>
    </div>
  );
}
