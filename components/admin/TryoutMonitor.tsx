"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronRight, Download } from "lucide-react";
import type {
  AdminAttemptDetail,
  AdminAttemptRow,
  AdminLiveSessionItem,
} from "@/app/api/admin/sessions/route";
import { UserAvatar } from "@/components/UserAvatar";
import { num, relatif } from "@/lib/format";
import { ParticipantConfirm, type ParticipantAction } from "./ParticipantActions";
import { Button, callApi, Empty, Input, paginate, Pagination, Panel, PanelHeader, SearchInput, Segmented, Select, type Notify } from "./ui";
import { PageLoading } from "./Loading";
import { AttemptDetail, fmtDuration } from "./AttemptDetail";
import { heroSecondary, PageHero } from "./PageHero";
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

export function TryoutMonitor({ notify }: { notify: Notify }) {
  const [data, setData] = useState<SessionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  useRefreshStatus(loading && Boolean(data));
  const [view, setView] = useState<"finished" | "live">("finished");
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
    if (loading) return <PageLoading />;
    return (
      <Panel>
        <Empty title="Gagal memuat data sesi tryout">
          <div className="mt-4"><Button variant="dark" onClick={() => void load(false)}>Muat ulang</Button></div>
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
    <div className="space-y-4 sm:space-y-5">
      <PageHero
        eyebrow="Pantau tryout"
        title={data.summary.liveCount ? `${num(data.summary.liveCount)} peserta sedang ujian` : "Tidak ada yang sedang ujian"}
        detail="Hasil, waktu, dan soal yang keliru dari tiap pengerjaan."
        art="cpns-duo-banner"
        actions={
          <>
            <ReloadButton busy={loading} stamp={data} onClick={() => void load(false)} />
            <button type="button" className={heroSecondary} disabled={!filteredAttempts.length} onClick={exportCsv}><Download aria-hidden className="size-4" /> Unduh CSV</button>
          </>
        }
        stats={[
          { label: "Selesai", value: num(data.summary.totalAttempts), note: `${num(data.summary.passedCount)} lolos PG` },
          { label: "Lolos PG", value: `${data.summary.passRatePct}%`, note: `rata-rata skor ${num(data.summary.avgScore)}` },
          { label: "Rata-rata waktu", value: fmtDuration(data.summary.avgDurationSec), note: "per pengerjaan" },
          { label: "Terlalu cepat", value: num(fast), note: onlyFast ? "klik untuk lihat semua" : "klik untuk menyaring", warn: fast > 0, active: onlyFast, onClick: () => { setOnlyFast(!onlyFast); setView("finished"); setPageNo(1); } },
        ]}
      />

      <div className="grid items-stretch gap-4 sm:gap-5 xl:grid-cols-2">
        <Panel className="flex flex-col">
          <PanelHeader title="Sebaran skor SKD" desc="Mengikuti saringan di bawah." />
          {skd.length === 0 ? <Empty title="Belum ada hasil SKD" /> : (
            <div className="flex flex-1 items-end gap-3 px-5 pt-4 pb-4">
              {bins.map((b) => (
                <div key={b.label} className="flex h-40 min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                  <b className="text-[12px] text-slate-900 tabular-nums">{num(b.n)}</b>
                  <span className="w-full rounded-t-lg bg-maroon-600" style={{ height: `${Math.max(3, (b.n / binMax) * 100)}%` }} />
                  <span className="text-[10.5px] text-slate-500">{b.label}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>
        <Panel className="flex flex-col">
          <PanelHeader title="Rata-rata per paket" desc="Paling sering dikerjakan." />
          {perPackage.length === 0 ? <Empty title="Belum ada pengerjaan" /> : (
            <ul className="max-h-[230px] flex-1 divide-y divide-black/[0.05] overflow-y-auto">
              {perPackage.map((g) => (
                <li key={g.title} className="flex items-center gap-3 px-5 py-2.5 text-[12.5px]">
                  <span className="min-w-0 flex-1 truncate font-medium text-slate-900">{g.title}</span>
                  <span className="shrink-0 text-slate-500 tabular-nums">{num(g.n)}×</span>
                  <b className="w-12 shrink-0 text-right text-slate-900 tabular-nums">{num(Math.round(g.score / g.n))}</b>
                  <span className="w-12 shrink-0 text-right text-slate-500 tabular-nums">{g.skb ? "SKB" : `${Math.round((g.passed * 100) / g.n)}%`}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel>
        <div className="space-y-2.5 border-b border-black/[0.05] p-4 sm:px-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Segmented label="Status sesi" value={view} onChange={(v) => { setView(v); setPageNo(1); }}
              options={[{ value: "finished", label: `Selesai ${num(data.attempts.length)}` }, { value: "live", label: `Sedang ujian ${num(data.liveSessions.length)}` }]} />
            <SearchInput value={search} onChange={(v) => { setSearch(v); setPageNo(1); }} placeholder="Cari nama, email, atau paket…" className="min-w-56 flex-1" />
            {view === "live" && (
              <label className="flex items-center gap-2 text-[12.5px] text-slate-600">
                <input type="checkbox" checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} /> Segarkan tiap 30 detik
              </label>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            <Select aria-label="Filter paket" value={pkgId} onChange={(e) => { setPkgId(e.target.value); setPageNo(1); }} className="!w-full">
              <option value="ALL">Semua paket</option>
              {data.packages.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </Select>
            <Select aria-label="Status passing grade" value={pgFilter} onChange={(e) => { setPgFilter(e.target.value as typeof pgFilter); setPageNo(1); }} className="!w-full">
              <option value="ALL">Semua hasil PG</option>
              <option value="PASSED">Lolos PG</option>
              <option value="FAILED">Belum PG</option>
            </Select>
            <Input type="date" aria-label="Dari tanggal" value={range.from} max={range.to || undefined} onChange={(e) => { setRange((r) => ({ ...r, from: e.target.value })); setPageNo(1); }} className="!w-full" />
            <Input type="date" aria-label="Sampai tanggal" value={range.to} min={range.from || undefined} onChange={(e) => { setRange((r) => ({ ...r, to: e.target.value })); setPageNo(1); }} className="!w-full" />
          </div>
        </div>

        {view === "live" ? (
          live.length === 0 ? <Empty title="Belum ada yang sedang mengerjakan">Sesi aktif 4 jam terakhir tampil di sini.</Empty> : (
            <ul className="divide-y divide-black/[0.05]">
              {live.map((s) => {
                const pct = Math.min(100, Math.round((s.elapsedSec / Math.max(1, s.durationSec)) * 100));
                return (
                  <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 text-[13px]">
                    <UserAvatar name={s.userName} avatarUrl={data.avatars[s.userEmail.toLowerCase()]} size="sm" />
                    <div className="min-w-0 flex-1 basis-48">
                      <p className="truncate font-semibold text-slate-900">{s.userName}</p>
                      <p className="truncate text-[11.5px] text-slate-500">{s.packageTitle} · mulai {relatif(s.startedAt)}</p>
                    </div>
                    <div className="w-44">
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${s.overdue ? "bg-amber-500" : "bg-maroon-600"}`} style={{ width: `${pct}%` }} /></div>
                      <p className="mt-1 text-[11px] text-slate-500">{s.overdue ? "Waktu habis" : `Sisa ${fmtDuration(s.remainingSec)}`}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )
        ) : rows.length === 0 ? (
          <Empty title="Belum ada hasil tryout yang cocok" />
        ) : (
          <ul className="divide-y divide-black/[0.05]">
            {rows.map((a) => (
              <li key={a.id}>
                <button type="button" disabled={detailLoading} onClick={() => void openDetail(a.id)}
                  className="group grid w-full grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-3 text-left hover:bg-slate-50 sm:px-5 lg:grid-cols-[3.5rem_minmax(0,1.1fr)_minmax(0,1.3fr)_7rem_6rem_1rem]">
                  <b className={`grid h-11 place-items-center rounded-xl text-[15px] tabular-nums ${a.passedPg ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-900"}`}>{a.scoreTotal}</b>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold text-slate-900">{a.userName}</span>
                    <span className="block truncate text-[11.5px] text-slate-500">{a.userEmail}</span>
                  </span>
                  <span className="hidden min-w-0 lg:block">
                    <span className="block truncate text-[12.5px] text-slate-900">{a.packageTitle}</span>
                    <span className="block truncate text-[11.5px] text-slate-500 tabular-nums">{a.examType === "SKB" ? "SKB CAT" : `TWK ${a.scoreTwk} · TIU ${a.scoreTiu} · TKP ${a.scoreTkp}`}</span>
                  </span>
                  <span className="hidden text-[12px] tabular-nums lg:block">
                    <span className="block text-slate-900">{fmtDuration(a.durationSec)}</span>
                    <span className={`block text-[11px] ${a.tooFast ? "font-semibold text-maroon-600" : "text-slate-400"}`}>{a.tooFast ? "Terlalu cepat" : `${a.wrongCount} salah · ${a.unansweredCount} kosong`}</span>
                  </span>
                  <span className="text-right text-[11.5px] text-slate-400" suppressHydrationWarning>{relatif(a.submittedAt)}</span>
                  <ChevronRight aria-hidden className="hidden size-4 text-slate-300 group-hover:text-maroon-600 lg:block" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {view === "finished" && <Pagination page={page} pages={pages} total={filteredAttempts.length} size={PAGE_SIZE} unit="pengerjaan" onPage={setPageNo} />}
      </Panel>

      {detail && <AttemptDetail key={detail.attempt.id} detail={detail} onClose={() => setDetail(null)} onAction={setAction} />}
      {action && (
        <ParticipantConfirm target={action} notify={notify} onClose={() => setAction(null)} onDone={() => { setAction(null); setDetail(null); void load(true); }} />
      )}
    </div>
  );
}
