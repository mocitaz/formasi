"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ClipboardCheck, Timer, Trophy, Zap } from "lucide-react";
import type {
  AdminAttemptDetail,
  AdminAttemptRow,
  AdminLiveSessionItem,
} from "@/app/api/admin/sessions/route";
import { UserAvatar } from "@/components/UserAvatar";
import { num, relatif } from "@/lib/format";
import { ParticipantConfirm, type ParticipantAction } from "./ParticipantActions";
import { Button, callApi, Empty, Input, paginate, Pagination, Panel, SearchInput, Segmented, Select, type Notify } from "./ui";
import { ListLoading } from "./Loading";
import { AttemptDetail, fmtDuration } from "./AttemptDetail";
import { PageHeader, StatCards, StatusText, TabLabel } from "./page";
import { ReloadButton, useRefreshStatus } from "./Refresh";

type SessionsResponse = {
  summary: {
    liveCount: number;
    totalAttempts: number;
    passedCount: number;
    passRatePct: number;
    avgScore: number;
    avgDurationSec: number;
  };
  packages: { id: string; title: string; slug: string }[];
  liveSessions: AdminLiveSessionItem[];
  avatars: Record<string, string>;
  attempts: AdminAttemptRow[];
};

const PAGE_SIZE = 20;
const COLUMNS = "grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_100px_130px_90px]";

export function TryoutMonitor({ notify }: { notify: Notify }) {
  const [data, setData] = useState<SessionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  useRefreshStatus(loading && Boolean(data));
  const [view, setView] = useState<"finished" | "live" | "stats">("finished");
  const [pkgId, setPkgId] = useState("ALL");
  const [pgFilter, setPgFilter] = useState<"ALL" | "PASSED" | "FAILED">("ALL");
  const [search, setSearch] = useState("");
  const [pageNo, setPageNo] = useState(1);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const [range, setRange] = useState({ from: "", to: "" });
  const [onlyFast, setOnlyFast] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState<AdminAttemptDetail | null>(null);
  const [action, setAction] = useState<ParticipantAction | null>(null);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      const r = await callApi<SessionsResponse>(`/api/admin/sessions?from=${range.from}&to=${range.to}`);
      if (!silent) setLoading(false);
      if (!r.ok) {
        if (!silent) notify(r.error, "error");
        return;
      }
      setData(r.data);
    },
    [notify, range],
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  // Auto-refresh setiap 30 detik saat mode live aktif
  useEffect(() => {
    if (!autoRefresh || view !== "live") return;
    const id = setInterval(() => void load(true), 30_000);
    return () => clearInterval(id);
  }, [autoRefresh, view, load]);

  const openDetail = async (attemptId: string) => {
    setDetailLoading(true);
    const r = await callApi<{ detail: AdminAttemptDetail }>(`/api/admin/sessions?attemptId=${encodeURIComponent(attemptId)}`);
    setDetailLoading(false);
    if (!r.ok) return notify(r.error, "error");
    setDetail(r.data.detail);
  };

  const filteredAttempts = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.attempts.filter(
      (a) =>
        (pkgId === "ALL" || a.packageId === pkgId) &&
        (pgFilter === "ALL" || (pgFilter === "PASSED" ? a.passedPg : !a.passedPg)) &&
        (!onlyFast || a.tooFast) &&
        (!q || a.userName.toLowerCase().includes(q) || a.userEmail.toLowerCase().includes(q) || a.packageTitle.toLowerCase().includes(q)),
    );
  }, [data, pkgId, pgFilter, search, onlyFast]);

  const perPackage = useMemo(() => {
    const groups = new Map<string, { title: string; n: number; score: number; passed: number; skb: boolean }>();
    for (const a of filteredAttempts) {
      const g = groups.get(a.packageId) ?? { title: a.packageTitle, n: 0, score: 0, passed: 0, skb: a.examType === "SKB" };
      g.n += 1;
      g.score += a.scoreTotal;
      g.passed += a.passedPg ? 1 : 0;
      groups.set(a.packageId, g);
    }
    return [...groups.values()].sort((a, b) => b.n - a.n);
  }, [filteredAttempts]);

  const filteredLive = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.liveSessions.filter(
      (s) =>
        (pkgId === "ALL" || s.packageId === pkgId) &&
        (!q || s.userName.toLowerCase().includes(q) || s.userEmail.toLowerCase().includes(q) || s.packageTitle.toLowerCase().includes(q)),
    );
  }, [data, pkgId, search]);

  const { rows, page, pages } = paginate(filteredAttempts, pageNo, PAGE_SIZE);

  const exportCsv = () => {
    const header = ["Nama", "Email", "Paket", "TWK", "TIU", "TKP", "Total", "Lolos PG", "Salah", "Kosong", "Durasi (dtk)", "Selesai"];
    const lines = [
      header.join(","),
      ...filteredAttempts.map((a) =>
        [
          `"${a.userName.replace(/"/g, '""')}"`,
          `"${a.userEmail}"`,
          `"${a.packageTitle.replace(/"/g, '""')}"`,
          a.scoreTwk,
          a.scoreTiu,
          a.scoreTkp,
          a.scoreTotal,
          a.passedPg ? "YA" : "TIDAK",
          a.wrongCount,
          a.unansweredCount,
          a.durationSec,
          `"${a.submittedAt}"`,
        ].join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sesi-tryout-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!data) {
    if (loading) return <ListLoading />;
    return (
      <Panel>
        <Empty title="Gagal memuat data sesi tryout">
          <div className="mt-4"><Button variant="primary" onClick={() => void load(false)}>Muat ulang</Button></div>
        </Empty>
      </Panel>
    );
  }

  const fast = data.attempts.filter((a) => a.tooFast).length;
  const skd = filteredAttempts.filter((a) => a.examType !== "SKB");
  const bins = [0, 100, 200, 300, 400].map((from) => ({
    label: from === 400 ? "400+" : `${from}–${from + 99}`,
    n: skd.filter((a) => a.scoreTotal >= from && (from === 400 || a.scoreTotal < from + 100)).length,
  }));
  const binMax = Math.max(1, ...bins.map((b) => b.n));
  const live = filteredLive;

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <PageHeader title="Pantau tryout" desc={data.summary.liveCount ? `${num(data.summary.liveCount)} peserta sedang ujian` : "Tidak ada yang sedang ujian"}>
        <ReloadButton busy={loading} stamp={data} onClick={() => void load(false)} />
        <Button disabled={!filteredAttempts.length} onClick={exportCsv}>Unduh CSV</Button>
      </PageHeader>

      <StatCards items={[
        { label: "Selesai", value: num(data.summary.totalAttempts), note: `rata-rata skor ${num(data.summary.avgScore)}`, icon: ClipboardCheck, tone: "blue" },
        { label: "Lolos PG", value: `${data.summary.passRatePct}%`, note: `${num(data.summary.passedCount)} pengerjaan SKD`, icon: Trophy, tone: "green" },
        { label: "Rata-rata waktu", value: fmtDuration(data.summary.avgDurationSec), note: "per pengerjaan", icon: Timer, tone: "amber" },
        { label: "Terlalu cepat", value: num(fast), note: onlyFast ? "sedang disaring" : "kemungkinan asal klik", icon: Zap, tone: "red", active: onlyFast, onClick: () => { setOnlyFast(!onlyFast); setView("finished"); setPageNo(1); } },
      ]} />

      <Panel>
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Segmented label="Tampilan" value={view} onChange={(v) => { setView(v); setPageNo(1); }}
              options={[
                { value: "finished", label: <TabLabel n={num(data.attempts.length)}>Selesai</TabLabel> },
                { value: "live", label: <TabLabel n={num(data.liveSessions.length)}>Sedang ujian</TabLabel> },
                { value: "stats", label: "Statistik" },
              ]} />
            <SearchInput value={search} onChange={(v) => { setSearch(v); setPageNo(1); }} placeholder="Cari nama, email, atau paket" className="w-full sm:w-64" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <Select aria-label="Filter paket" value={pkgId} onChange={(e) => { setPkgId(e.target.value); setPageNo(1); }} className="sm:w-40">
              <option value="ALL">Paket</option>
              {data.packages.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </Select>
            <Select aria-label="Status passing grade" value={pgFilter} onChange={(e) => { setPgFilter(e.target.value as typeof pgFilter); setPageNo(1); }} className="sm:w-40">
              <option value="ALL">Hasil PG</option>
              <option value="PASSED">Lolos PG</option>
              <option value="FAILED">Belum PG</option>
            </Select>
            <Input type="date" aria-label="Dari tanggal" value={range.from} max={range.to || undefined} onChange={(e) => { setRange((r) => ({ ...r, from: e.target.value })); setPageNo(1); }} className="sm:w-40" />
            <Input type="date" aria-label="Sampai tanggal" value={range.to} min={range.from || undefined} onChange={(e) => { setRange((r) => ({ ...r, to: e.target.value })); setPageNo(1); }} className="sm:w-40" />
            {view === "live" && (
              <label className="flex items-center gap-2 text-[12.5px] text-slate-500 max-sm:col-span-2">
                <input type="checkbox" checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} /> Segarkan tiap 30 detik
              </label>
            )}
          </div>
        </div>

        <div className="px-4 pb-3 sm:px-5">
          {view === "stats" ? (
            <div className="grid gap-x-12 gap-y-8 px-1 pt-3 pb-4 lg:grid-cols-2">
              <section>
                <h2 className="text-[13.5px] font-semibold text-slate-900">Sebaran skor SKD</h2>
                {skd.length === 0 ? <Empty title="Belum ada hasil SKD" /> : (
                  <div className="mt-4 flex items-end gap-3">
                    {bins.map((b) => (
                      <div key={b.label} className="flex h-44 min-w-0 flex-1 flex-col items-center justify-end gap-2">
                        <span className="text-[12px] text-slate-700 tabular-nums">{num(b.n)}</span>
                        <span className={`w-full max-w-10 rounded-t ${b.n === binMax ? "bg-maroon-600" : "bg-slate-200"}`} style={{ height: `${Math.max(2, (b.n / binMax) * 100)}%` }} />
                        <span className="text-[11.5px] text-slate-400">{b.label}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
              <section>
                <h2 className="text-[13.5px] font-semibold text-slate-900">Rata-rata per paket</h2>
                {perPackage.length === 0 ? <Empty title="Belum ada pengerjaan" /> : (
                  <ul className="mt-2 max-h-72 divide-y divide-slate-100 overflow-y-auto">
                    {perPackage.map((g) => (
                      <li key={g.title} className="flex items-center gap-4 py-2.5 text-[12.5px]">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-slate-900">{g.title}</span>
                          <span className="text-[12px] text-slate-400 tabular-nums">{num(g.n)} pengerjaan{g.skb ? "" : ` · ${Math.round((g.passed * 100) / g.n)}% lolos PG`}</span>
                        </span>
                        <b className="shrink-0 font-semibold text-slate-900 tabular-nums">{num(Math.round(g.score / g.n))}</b>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          ) : view === "live" ? (
            live.length === 0 ? <Empty title="Belum ada yang sedang mengerjakan">Sesi aktif 4 jam terakhir tampil di sini.</Empty> : (
              <ul className="divide-y divide-slate-100">
                {live.map((s) => {
                  const pct = Math.min(100, Math.round((s.elapsedSec / Math.max(1, s.durationSec)) * 100));
                  return (
                    <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-3 text-[13px]">
                      <UserAvatar name={s.userName} avatarUrl={data.avatars[s.userEmail.toLowerCase()]} className="size-8!" />
                      <div className="min-w-0 flex-1 basis-48">
                        <p className="truncate text-slate-900">{s.userName}</p>
                        <p className="truncate text-[12px] text-slate-500">{s.packageTitle} · mulai {relatif(s.startedAt)}</p>
                      </div>
                      <div className="w-44">
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${s.overdue ? "bg-amber-500" : "bg-maroon-600"}`} style={{ width: `${pct}%` }} /></div>
                        <p className="mt-1 text-[12px] text-slate-500">{s.overdue ? "Waktu habis" : `Sisa ${fmtDuration(s.remainingSec)}`}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )
          ) : rows.length === 0 ? (
            <Empty title="Belum ada hasil tryout yang cocok" />
          ) : (
            <>
              <div className={`grid ${COLUMNS} min-h-10 items-center gap-x-4 rounded-lg bg-surface px-3 text-[12px] text-slate-500`}>
                <span>Peserta</span>
                <span className="hidden lg:block">Paket</span>
                <span className="max-lg:text-right">Skor</span>
                <span className="hidden lg:block">Waktu</span>
                <span className="hidden text-right lg:block">Selesai</span>
              </div>
              <ul className="divide-y divide-slate-100">
                {rows.map((a) => (
                  <li key={a.id}>
                    <button type="button" disabled={detailLoading} onClick={() => void openDetail(a.id)} className={`grid w-full ${COLUMNS} items-center gap-x-4 rounded-lg px-3 py-3 text-left text-[12.5px] text-slate-500 hover:bg-surface`}>
                      <span className="flex min-w-0 items-center gap-2.5">
                        <UserAvatar name={a.userName} avatarUrl={data.avatars[a.userEmail.toLowerCase()]} className="size-8!" />
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] text-slate-900">{a.userName}</span>
                          <span className="block truncate text-[12px] text-slate-400 max-lg:hidden">{a.userEmail}</span>
                          <span className="block truncate text-[12px] text-slate-400 lg:hidden">{a.packageTitle}</span>
                        </span>
                      </span>
                      <span className="hidden min-w-0 lg:block">
                        <span className="block truncate text-slate-700">{a.packageTitle}</span>
                        <span className="block truncate text-[12px] text-slate-400 tabular-nums">{a.examType === "SKB" ? "SKB" : `TWK ${a.scoreTwk} · TIU ${a.scoreTiu} · TKP ${a.scoreTkp}`}</span>
                      </span>
                      <span className="tabular-nums max-lg:text-right">
                        <b className="block text-[14px] font-semibold text-slate-900">{a.scoreTotal}</b>
                        {a.examType !== "SKB" && <span className="text-[12px]"><StatusText tone={a.passedPg ? "green" : "amber"}>{a.passedPg ? "Lolos PG" : "Belum PG"}</StatusText></span>}
                      </span>
                      <span className="hidden tabular-nums lg:block">
                        <span className="block text-slate-700">{fmtDuration(a.durationSec)}</span>
                        <span className={`block text-[12px] ${a.tooFast ? "text-maroon-600" : "text-slate-400"}`}>{a.tooFast ? "Terlalu cepat" : `${a.wrongCount} salah, ${a.unansweredCount} kosong`}</span>
                      </span>
                      <span className="hidden text-right text-[12px] text-slate-400 lg:block" suppressHydrationWarning>{relatif(a.submittedAt)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        {view === "finished" && <Pagination page={page} pages={pages} total={filteredAttempts.length} size={PAGE_SIZE} unit="pengerjaan" onPage={setPageNo} />}
      </Panel>

      {detail && <AttemptDetail key={detail.attempt.id} detail={detail} onClose={() => setDetail(null)} onAction={setAction} />}
      {action && (
        <ParticipantConfirm target={action} notify={notify} onClose={() => setAction(null)} onDone={() => { setAction(null); setDetail(null); void load(true); }} />
      )}
    </div>
  );
}
