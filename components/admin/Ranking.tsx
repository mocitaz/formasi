"use client";

import { useState } from "react";
import { Download, ExternalLink } from "lucide-react";
import { num } from "@/lib/format";
import type { AdminRankRow, adminRanking } from "@/lib/admin/ranking";
import { ParticipantConfirm, type ParticipantAction } from "./ParticipantActions";
import { useAdminPage } from "./useAdminPage";
import { heroPrimary, heroSecondary, PageHero } from "./PageHero";
import { Button, callApi, Empty, Input, Panel, PanelHeader, SearchInput, TD, TH, type Notify } from "./ui";

export function Ranking({ notify }: { notify: Notify }) {
  const { data, message, reload } = useAdminPage<Awaited<ReturnType<typeof adminRanking>>>("/api/admin/ranking");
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

  const table = (rows: AdminRankRow[], excluded: boolean) => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-[13px]">
        <thead className="border-b border-black/[0.05] bg-slate-50">
          <tr>
            <th className={TH}>#</th>
            <th className={TH}>Peserta</th>
            <th className={TH}>Paket</th>
            <th className={TH}>Skor</th>
            <th className={TH}>Waktu</th>
            <th className={TH}><span className="sr-only">Aksi</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-black/[0.05]">
          {rows.map((r) => (
            <tr key={r.attemptId}>
              <td className={`${TD} tabular-nums`}>{r.rank ?? "–"}</td>
              <td className={TD}>
                <p className="font-medium text-slate-900">{r.name}</p>
                <p className="text-[11.5px] text-slate-500">{r.email}</p>
              </td>
              <td className={TD}>{r.packageTitle}</td>
              <td className={`${TD} tabular-nums`}>
                <b>{r.scoreTotal}</b>
                <p className="text-[11.5px] text-slate-500">{r.scoreTwk} · {r.scoreTiu} · {r.scoreTkp}{r.passedPg ? " · lolos PG" : ""}</p>
              </td>
              <td className={`${TD} tabular-nums`}>
                {Math.round(r.durationSec / 60)} mnt
                {Boolean(r.tabSwitches) && <p className="text-[11.5px] text-maroon-600">pindah tab {r.tabSwitches}×</p>}
              </td>
              <td className={`${TD} text-right`}>
                <Button size="sm" variant="ghost" onClick={() => act(r, !excluded)}>{excluded ? "Kembalikan" : "Keluarkan"}</Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const term = query.trim().toLowerCase();
  const rows = data.rows.filter((r) => !term || `${r.name} ${r.email}`.toLowerCase().includes(term));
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
    <div className="space-y-4 sm:space-y-5">
      <PageHero
        eyebrow="Peringkat SKD"
        title={visible ? `Papan tampil dengan ${num(data.total)} peserta` : `Butuh ${num(data.min - data.total)} peserta lagi untuk tampil`}
        detail={`Skor terbaik tiap peserta dari ${num(data.packages)} paket SKD penuh. Di halaman publik, nama peserta lain disensor.`}
        art="cpns-auth-group"
        actions={
          <>
            <a className={heroPrimary} href="/tryout#peringkat" target="_blank"><ExternalLink aria-hidden className="size-4" /> Lihat papan publik</a>
            <button type="button" className={heroSecondary} disabled={!data.rows.length} onClick={exportCsv}><Download aria-hidden className="size-4" /> Unduh CSV</button>
          </>
        }
        stats={[
          { label: "Peserta di papan", value: num(data.total), note: visible ? "papan publik tampil" : `minimum ${num(data.min)}` },
          { label: "Skor tertinggi", value: data.rows.length ? num(Math.max(...data.rows.map((r) => r.scoreTotal))) : "–", note: "dari 550" },
          { label: "Lolos PG", value: num(passed), note: data.rows.length ? `${Math.round((passed * 100) / data.rows.length)}% di papan` : "belum ada" },
          { label: "Dikeluarkan", value: num(data.excluded.length), note: "akun uji atau curang" },
        ]}
      />

      {/* Tiga teratas, sejajar */}
      <ol className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {[0, 1, 2].map((i) => {
          const r = data.rows[i];
          return (
            <li key={i} className="rounded-[20px] bg-white p-4 shadow-[0_3px_18px_#401a2008]">
              <div className="flex items-center gap-3">
                <span className={`grid size-10 shrink-0 place-items-center rounded-full text-[15px] font-bold ${["bg-amber-100 text-amber-800", "bg-slate-200 text-slate-700", "bg-orange-100 text-orange-800"][i]}`}>{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-semibold text-slate-900">{r?.name ?? "Belum terisi"}</span>
                  <span className="block truncate text-[11.5px] text-slate-500">{r?.email ?? "menunggu peserta"}</span>
                </span>
                <b className="text-[24px] font-semibold tracking-[-0.03em] text-slate-900 tabular-nums">{r?.scoreTotal ?? "–"}</b>
              </div>
            </li>
          );
        })}
      </ol>

      <Panel>
        <div className="flex flex-wrap items-center gap-2.5 border-b border-black/[0.05] p-4 sm:px-5">
          <SearchInput value={query} onChange={setQuery} placeholder="Cari nama atau email…" className="min-w-56 flex-1" />
          <form onSubmit={(e) => void saveMin(e)} className="flex items-center gap-2 text-[12.5px] text-slate-600">
            Tampil mulai
            <Input type="number" aria-label="Batas minimum peserta" min={3} max={1000} required value={min ?? String(data.min)} onChange={(e) => setMin(e.target.value)} className="!w-20" />
            peserta
            <Button type="submit" size="sm" disabled={saving || min === null || Number(min) === data.min}>Simpan</Button>
          </form>
        </div>
        {rows.length === 0 ? <Empty title={data.rows.length ? "Tidak ada yang cocok" : "Belum ada hasil yang masuk peringkat"} /> : table(rows, false)}
      </Panel>
      {data.excluded.length > 0 && (
        <Panel>
          <PanelHeader title="Dikeluarkan dari peringkat" />
          {table(data.excluded, true)}
        </Panel>
      )}
      {action && (
        <ParticipantConfirm target={action} notify={notify} onClose={() => setAction(null)} onDone={() => { setAction(null); reload(); }} />
      )}
    </div>
  );
}
