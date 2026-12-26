"use client";

import { useState } from "react";
import { CalendarDays, Clock, ShieldAlert, Users } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import type { AuditSummary } from "@/lib/admin/audit";
import { num, tanggal, tanggalJam } from "@/lib/format";
import { CountList, PageHeader, StatCards } from "./page";
import type { AdminAuditLog } from "@/lib/tryout/runtime";
import { AUDIT_LABEL, readableDetail } from "./labels";
import { buttonClass, Empty, Input, Pagination, Panel, SearchInput, Segmented, Select } from "./ui";
import { useAdminPage } from "./useAdminPage";

const jam = (iso: string) => new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(11, 16).replace(":", ".");

type Result = { summary: AuditSummary; logs: AdminAuditLog[]; avatars: Record<string, string>; total: number; page: number; pages: number; size: number };

export function AuditLog() {
  const [filter, setFilter] = useState({ q: "", action: "", from: "", to: "" });
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"list" | "stats">("list");
  const set = (patch: Partial<typeof filter>) => {
    setFilter((f) => ({ ...f, ...patch }));
    setPage(1);
  };
  const query = new URLSearchParams(filter);
  const { data, message, refreshing } = useAdminPage<Result>(`/api/admin/audit?${query}&page=${page}`);

  if (!data) return message;
  const { summary } = data;
  const days = new Map<string, AdminAuditLog[]>();
  for (const l of data.logs) days.set(tanggal(l.createdAt), [...(days.get(tanggal(l.createdAt)) ?? []), l]);

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <PageHeader title="Riwayat tindakan" desc="Siapa mengubah apa. Catatan ini tidak bisa diubah.">
        <a href={`/api/admin/audit?${query}&format=csv`} className={buttonClass("outline")}>Unduh CSV</a>
      </PageHeader>

      <StatCards items={[
        { label: "Hari ini", value: num(summary.today), note: "tindakan", icon: Clock, tone: "blue" },
        { label: "7 hari", value: num(summary.week), note: "tindakan", icon: CalendarDays, tone: "green" },
        { label: "Penting", value: num(summary.sensitive), note: "uang, akses, atau akun", icon: ShieldAlert, tone: "red" },
        { label: "Anggota tim", value: num(summary.actors.length), note: `aktif dalam ${summary.days} hari`, icon: Users, tone: "violet" },
      ]} />

      <Panel>
        <div className="flex flex-wrap items-center gap-2 p-4 pb-3 sm:p-5 sm:pb-3">
          <Segmented label="Tampilan" value={view} onChange={setView} options={[{ value: "list", label: "Riwayat" }, { value: "stats", label: "Statistik" }]} />
          {view === "list" && (
            <>
              <SearchInput value={filter.q} onChange={(q) => set({ q })} placeholder="Cari pelaku, sasaran, atau rincian" className="w-full sm:ml-auto sm:w-64" />
              <div className="grid w-full grid-cols-2 gap-2 pt-1 sm:flex">
                <Select aria-label="Jenis tindakan" value={filter.action} onChange={(e) => set({ action: e.target.value })} className="max-sm:col-span-2 sm:w-56">
                  <option value="">Semua tindakan</option>
                  {Object.entries(AUDIT_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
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
              <h2 className="text-[13.5px] font-semibold text-slate-900">Paling sering dilakukan</h2>
              <p className="mt-0.5 text-[12.5px] text-slate-500">{summary.days} hari terakhir</p>
              {summary.actions.length === 0 ? <Empty title="Belum ada tindakan" /> : <CountList className="mt-2" rows={summary.actions.map(([k, n]) => ({ key: k, value: num(n), label: <button type="button" className="hover:text-maroon-700 hover:underline" onClick={() => { set({ action: k }); setView("list"); }}>{AUDIT_LABEL[k] ?? k}</button> }))} />}
            </section>
            <section>
              <h2 className="text-[13.5px] font-semibold text-slate-900">Siapa yang bekerja</h2>
              <p className="mt-0.5 text-[12.5px] text-slate-500">{summary.days} hari terakhir</p>
              {summary.actors.length === 0 ? <Empty title="Belum ada tindakan" /> : <CountList className="mt-2" rows={summary.actors.map(([k, n]) => ({ key: k, value: num(n), label: <button type="button" className="hover:text-maroon-700 hover:underline" onClick={() => { set({ q: k }); setView("list"); }}>{k}</button> }))} />}
            </section>
          </div>
        ) : <>
        <div className="admin-rows px-4 pb-3 sm:px-5" data-stale={refreshing}>{data.logs.length === 0 ? <Empty title="Tidak ada tindakan yang cocok" /> : [...days].map(([day, logs]) => (
          <section key={day}>
            <h2 className="rounded-lg bg-surface px-3 py-2.5 text-[12px] text-slate-500">{day}</h2>
            <ul className="divide-y divide-slate-100">
              {logs.map((l) => (
                <li key={l.id} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-3 px-3 py-3 text-[12.5px] lg:grid-cols-[2rem_minmax(0,.9fr)_11rem_minmax(0,1.6fr)_3rem]">
                  <UserAvatar name={l.actor} avatarUrl={data.avatars[l.actor.toLowerCase()]} className="size-8!" />
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] text-slate-900">{l.actor}</span>
                    <span className="line-clamp-2 text-[12px] text-slate-400 lg:hidden">{AUDIT_LABEL[l.action] ?? l.action} · {readableDetail(l.detail)}</span>
                  </span>
                  <span className="hidden truncate text-slate-500 lg:block">{AUDIT_LABEL[l.action] ?? l.action}</span>
                  <span className="hidden min-w-0 lg:block">
                    <span className="line-clamp-2 text-slate-700">{readableDetail(l.detail)}</span>
                    <span className="block truncate text-[12px] text-slate-400">{l.target}</span>
                  </span>
                  <time className="text-right text-[12px] text-slate-400 tabular-nums" dateTime={l.createdAt} title={tanggalJam(l.createdAt)}>{jam(l.createdAt)}</time>
                </li>
              ))}
            </ul>
          </section>
        ))}</div>
        <Pagination page={data.page} pages={data.pages} total={data.total} size={data.size} unit="tindakan" onPage={setPage} />
        </>}
      </Panel>
    </div>
  );
}
