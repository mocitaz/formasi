"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import type { AuditSummary } from "@/lib/admin/audit";
import { num, tanggal, tanggalJam } from "@/lib/format";
import { BarList, heroPrimary, PageHero } from "./PageHero";
import type { AdminAuditLog } from "@/lib/tryout/runtime";
import { AUDIT_LABEL, readableDetail } from "./labels";
import { Empty, Input, Pagination, Panel, PanelHeader, SearchInput, Select } from "./ui";
import { useAdminPage } from "./useAdminPage";

const jam = (iso: string) => new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(11, 16).replace(":", ".");

type Result = { summary: AuditSummary; logs: AdminAuditLog[]; avatars: Record<string, string>; total: number; page: number; pages: number; size: number };

export function AuditLog() {
  const [filter, setFilter] = useState({ q: "", action: "", from: "", to: "" });
  const [page, setPage] = useState(1);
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
    <div className="space-y-4 sm:space-y-5">
      <PageHero
        eyebrow="Riwayat tindakan"
        title={summary.today ? `${num(summary.today)} tindakan hari ini` : "Belum ada tindakan hari ini"}
        detail="Siapa mengubah apa. Catatan ini tidak bisa diubah."
        art="korpri-ngobrol"
        actions={<a href={`/api/admin/audit?${query}&format=csv`} className={heroPrimary}><Download aria-hidden className="size-4" /> Unduh CSV</a>}
        stats={[
          { label: "7 hari", value: num(summary.week), note: "tindakan" },
          { label: "Anggota tim", value: num(summary.actors.length), note: `aktif dalam ${summary.days} hari` },
          { label: "Tindakan penting", value: num(summary.sensitive), note: "uang, akses, atau akun" },
          { label: "Cocok saringan", value: num(data.total), note: "catatan" },
        ]}
      />

      <div className="grid items-stretch gap-4 sm:gap-5 xl:grid-cols-2">
        <Panel>
          <PanelHeader title="Paling sering dilakukan" desc={`${summary.days} hari terakhir.`} />
          {summary.actions.length === 0 ? <Empty title="Belum ada tindakan" /> : <BarList rows={summary.actions.map(([k, n]) => ({ key: k, size: n, value: num(n), label: <button type="button" className="hover:text-maroon-700 hover:underline" onClick={() => set({ action: k })}>{AUDIT_LABEL[k] ?? k}</button> }))} />}
        </Panel>
        <Panel>
          <PanelHeader title="Siapa yang bekerja" desc={`${summary.days} hari terakhir.`} />
          {summary.actors.length === 0 ? <Empty title="Belum ada tindakan" /> : <BarList rows={summary.actors.map(([k, n]) => ({ key: k, size: n, value: num(n), label: <button type="button" className="hover:text-maroon-700 hover:underline" onClick={() => set({ q: k })}>{k}</button> }))} />}
        </Panel>
      </div>

      <Panel>
        <div className="space-y-2.5 border-b border-black/[0.05] p-4 sm:px-5">
          <SearchInput value={filter.q} onChange={(q) => set({ q })} placeholder="Cari pelaku, sasaran, atau rincian…" />
          <div className="grid gap-2.5 sm:grid-cols-3">
            <Select aria-label="Jenis tindakan" value={filter.action} onChange={(e) => set({ action: e.target.value })}>
              <option value="">Semua tindakan</option>
              {Object.entries(AUDIT_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
            <Input type="date" aria-label="Dari tanggal" value={filter.from} max={filter.to || undefined} onChange={(e) => set({ from: e.target.value })} />
            <Input type="date" aria-label="Sampai tanggal" value={filter.to} min={filter.from || undefined} onChange={(e) => set({ to: e.target.value })} />
          </div>
        </div>
        <div className="admin-rows" data-stale={refreshing}>{data.logs.length === 0 ? <Empty title="Tidak ada tindakan yang cocok" /> : [...days].map(([day, logs]) => (
          <section key={day}>
            <h2 className="border-b border-black/[0.05] bg-surface px-5 py-2 text-[11.5px] font-semibold text-slate-500">{day}</h2>
            <ul className="divide-y divide-black/[0.05]">
              {logs.map((l) => (
                <li key={l.id} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-3.5 px-4 py-3 sm:px-5 lg:grid-cols-[2rem_minmax(0,.9fr)_11rem_minmax(0,1.6fr)_3rem]">
                  <UserAvatar name={l.actor} avatarUrl={data.avatars[l.actor.toLowerCase()]} size="sm" />
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold text-slate-900">{l.actor}</span>
                    <span className="line-clamp-2 text-[11.5px] text-slate-500 lg:hidden">{AUDIT_LABEL[l.action] ?? l.action} · {readableDetail(l.detail)}</span>
                  </span>
                  <span className="hidden truncate text-[12.5px] text-slate-600 lg:block">{AUDIT_LABEL[l.action] ?? l.action}</span>
                  <span className="hidden min-w-0 lg:block">
                    <span className="line-clamp-2 text-[12.5px] text-slate-900">{readableDetail(l.detail)}</span>
                    <span className="block truncate font-mono text-[11px] text-slate-400">{l.target}</span>
                  </span>
                  <time className="text-right text-[11.5px] text-slate-400 tabular-nums" dateTime={l.createdAt} title={tanggalJam(l.createdAt)}>{jam(l.createdAt)}</time>
                </li>
              ))}
            </ul>
          </section>
        ))}</div>
        <Pagination page={data.page} pages={data.pages} total={data.total} size={data.size} unit="tindakan" onPage={setPage} />
      </Panel>
    </div>
  );
}
