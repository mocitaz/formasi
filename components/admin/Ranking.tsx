"use client";

import { useState } from "react";
import { CircleCheck, Trophy, Users, UserX } from "lucide-react";
import { num } from "@/lib/format";
import type { AdminRankRow, adminRanking } from "@/lib/admin/ranking";
import { ParticipantConfirm, type ParticipantAction } from "./ParticipantActions";
import { useAdminPage } from "./useAdminPage";
import { UserAvatar } from "@/components/UserAvatar";
import { PageHeader, StatCards, TabLabel } from "./page";
import { Button, buttonClass, callApi, Empty, Input, Panel, SearchInput, Segmented, type Notify } from "./ui";

const COLUMNS = "grid-cols-[24px_minmax(0,1fr)_auto] lg:grid-cols-[24px_minmax(0,1fr)_minmax(0,1fr)_110px_130px_92px]";
const MEDAL = ["bg-amber-100 font-semibold text-amber-800", "bg-slate-200 font-semibold text-slate-700", "bg-orange-100 font-semibold text-orange-800"];

export function Ranking({ notify }: { notify: Notify }) {
  const { data, message, reload } = useAdminPage<Awaited<ReturnType<typeof adminRanking>>>("/api/admin/ranking");
  const [tab, setTab] = useState<"board" | "out">("board");
  const [min, setMin] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [action, setAction] = useState<ParticipantAction | null>(null);
  const [query, setQuery] = useState("");
  if (!data) return message;

  const saveMin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const r = await callApi("/api/admin/ranking", "PATCH", { min: Number(min) });
    setSaving(false);
    if (!r.ok) return notify(r.error, "error");
    notify("Batas minimum disimpan.");
    setMin(null);
    reload();
  };
  const act = (row: AdminRankRow, excluded: boolean) =>
    setAction({ action: "rank", attemptId: row.attemptId, excluded, name: row.name, packageTitle: row.packageTitle });

  const term = query.trim().toLowerCase();
  const excluded = tab === "out";
  const rows = (excluded ? data.excluded : data.rows).filter((r) => !term || `${r.name} ${r.email}`.toLowerCase().includes(term));
  const passed = data.rows.filter((r) => r.passedPg).length;
  const visible = data.total >= data.min;
  const exportCsv = () => {
    const cell = (v: string | number) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const lines = [
      ["Peringkat", "Nama", "Email", "Paket", "Total", "TWK", "TIU", "TKP", "Lolos PG", "Durasi (dtk)"].join(","),
      ...data.rows.map((r) => [r.rank ?? "", r.name, r.email, r.packageTitle, r.scoreTotal, r.scoreTwk, r.scoreTiu, r.scoreTkp, r.passedPg ? "YA" : "TIDAK", r.durationSec].map(cell).join(",")),
    ];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `peringkat-skd-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <PageHeader title="Peringkat SKD" desc={visible ? "Papan publik sedang tampil dengan nama disensor." : `Butuh ${num(data.min - data.total)} peserta lagi supaya papan publik tampil.`}>
        <Button variant="ghost" disabled={!data.rows.length} onClick={exportCsv}>Unduh CSV</Button>
        <a className={buttonClass("outline")} href="/tryout#peringkat" target="_blank">Lihat papan publik</a>
      </PageHeader>

      <StatCards items={[
        { label: "Peserta di papan", value: num(data.total), note: `minimum ${num(data.min)}`, icon: Users, tone: "blue" },
        { label: "Skor tertinggi", value: data.rows.length ? num(Math.max(...data.rows.map((r) => r.scoreTotal))) : "–", note: "dari 550", icon: Trophy, tone: "amber" },
        { label: "Lolos PG", value: num(passed), note: data.rows.length ? `${Math.round((passed * 100) / data.rows.length)}% di papan` : "belum ada", icon: CircleCheck, tone: "green" },
        { label: "Dikeluarkan", value: num(data.excluded.length), note: "akun uji atau curang", icon: UserX, tone: "red" },
      ]} />

      <Panel>
        <div className="flex flex-wrap items-center gap-3 p-4 pb-3 sm:p-5 sm:pb-3">
          <Segmented label="Daftar peringkat" value={tab} onChange={setTab} options={[
            { value: "board", label: <TabLabel n={num(data.rows.length)}>Papan</TabLabel> },
            { value: "out", label: <TabLabel n={num(data.excluded.length)}>Dikeluarkan</TabLabel> },
          ]} />
          <form onSubmit={(e) => void saveMin(e)} className="flex items-center gap-2 text-[12.5px] text-slate-500 sm:ml-auto">
            Tampil mulai
            <Input type="number" aria-label="Batas minimum peserta" min={3} max={1000} required value={min ?? String(data.min)} onChange={(e) => setMin(e.target.value)} className="!w-18" />
            peserta
            {min !== null && Number(min) !== data.min && <Button type="submit" size="sm" variant="primary" disabled={saving}>Simpan</Button>}
          </form>
          <SearchInput value={query} onChange={setQuery} placeholder="Cari nama atau email" className="w-full sm:w-56" />
        </div>
        <div className="px-4 pb-3 sm:px-5">
          {rows.length === 0 ? <Empty title={term ? "Tidak ada yang cocok" : excluded ? "Tidak ada yang dikeluarkan" : "Belum ada hasil yang masuk peringkat"} /> : (
            <>
              <div className={`grid ${COLUMNS} min-h-10 items-center gap-x-4 rounded-lg bg-surface px-3 text-[12px] text-slate-500`}>
                <span>#</span>
                <span>Peserta</span>
                <span className="hidden lg:block">Paket</span>
                <span className="max-lg:text-right">Skor</span>
                <span className="hidden lg:block">Waktu</span>
                <span className="hidden lg:block" />
              </div>
              <ul className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <li key={r.attemptId} className={`grid ${COLUMNS} items-center gap-x-4 px-3 py-3 text-[12.5px] text-slate-500`}>
                    <span className={`grid size-6 place-items-center rounded-full text-[12px] tabular-nums ${MEDAL[(r.rank ?? 0) - 1] ?? ""}`}>{r.rank ?? "–"}</span>
                    <span className="flex min-w-0 items-center gap-2.5">
                      <UserAvatar name={r.name} avatarUrl={data.avatars[r.email.toLowerCase()]} className="size-8!" />
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] text-slate-900">{r.name}</span>
                        <span className="block truncate text-[12px] text-slate-400">{r.email}</span>
                      </span>
                    </span>
                    <span className="hidden truncate text-slate-700 lg:block">{r.packageTitle}</span>
                    <span className="tabular-nums max-lg:text-right">
                      <b className="block text-[14px] font-semibold text-slate-900">{r.scoreTotal}</b>
                      <span className="text-[12px] text-slate-400">{r.scoreTwk} · {r.scoreTiu} · {r.scoreTkp}</span>
                    </span>
                    <span className="tabular-nums max-lg:col-start-2 max-lg:mt-1">
                      {Math.round(r.durationSec / 60)} mnt{r.passedPg && <> · <span className="text-emerald-700">lolos PG</span></>}
                      {Boolean(r.tabSwitches) && <span className="block text-[12px] text-maroon-600">pindah tab {r.tabSwitches}×</span>}
                    </span>
                    <span className="text-right"><Button size="sm" variant="ghost" onClick={() => act(r, !excluded)}>{excluded ? "Kembalikan" : "Keluarkan"}</Button></span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </Panel>
      {action && (
        <ParticipantConfirm target={action} notify={notify} onClose={() => setAction(null)} onDone={() => { setAction(null); reload(); }} />
      )}
    </div>
  );
}
