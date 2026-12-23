"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  RefreshCw,
  Timer,
  XCircle,
} from "lucide-react";
import type {
  AdminAttemptDetail,
  AdminAttemptRow,
  AdminLiveSessionItem,
} from "@/app/api/admin/sessions/route";
import { QuestionContent } from "@/components/QuestionContent";
import { UserAvatar } from "@/components/UserAvatar";
import { num, relatif, tanggalJam } from "@/lib/format";
import { Figures } from "./Figures";
import { Badge, Button, callApi, Dialog, Empty, paginate, Pagination, Panel, SearchInput, Segmented, Select, TD, TH, type Notify } from "./ui";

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
  attempts: AdminAttemptRow[];
};

function fmtDuration(sec: number) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}m ${String(r).padStart(2, "0")}d`;
}

const PAGE_SIZE = 20;

export function TryoutMonitor({ notify }: { notify: Notify }) {
  const [data, setData] = useState<SessionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"finished" | "live">("finished");
  const [pkgId, setPkgId] = useState("ALL");
  const [pgFilter, setPgFilter] = useState<"ALL" | "PASSED" | "FAILED">("ALL");
  const [search, setSearch] = useState("");
  const [pageNo, setPageNo] = useState(1);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState<AdminAttemptDetail | null>(null);
  const [wrongFilter, setWrongFilter] = useState<"ALL" | "WRONG" | "UNANSWERED">("ALL");

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      const r = await callApi<SessionsResponse>("/api/admin/sessions");
      if (!silent) setLoading(false);
      if (!r.ok) {
        if (!silent) notify(r.error, "error");
        return;
      }
      setData(r.data);
    },
    [notify],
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
    setWrongFilter("ALL");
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
        (!q || a.userName.toLowerCase().includes(q) || a.userEmail.toLowerCase().includes(q) || a.packageTitle.toLowerCase().includes(q)),
    );
  }, [data, pkgId, pgFilter, search]);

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

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[108px] animate-pulse rounded-[18px] bg-white/80" />
          ))}
        </div>
        <div className="h-[320px] animate-pulse rounded-[20px] bg-white/80" />
      </div>
    );
  }

  if (!data) {
    return (
      <Panel>
        <Empty title="Gagal memuat data sesi tryout">
          <div className="mt-4">
            <Button variant="dark" onClick={() => void load(false)}>
              Muat Ulang
            </Button>
          </div>
        </Empty>
      </Panel>
    );
  }

  const filteredWrongItems = (detail?.wrongItems ?? []).filter((w) =>
    wrongFilter === "ALL" ? true : wrongFilter === "UNANSWERED" ? w.status === "UNANSWERED" : w.status !== "UNANSWERED",
  );

  return (
    <div className="space-y-4">
      <Figures
        items={[
          {
            label: "Sedang Ujian (Live)",
            value: num(data.summary.liveCount),
            note: data.summary.liveCount > 0 ? "aktif mengerjakan sekarang" : "tidak ada sesi aktif",
            icon: Activity,
            hero: true,
            onClick: () => setView("live"),
          },
          {
            label: "Tryout Selesai",
            value: num(data.summary.totalAttempts),
            note: `${num(data.summary.passedCount)} lolos passing grade`,
            tone: "emerald",
            icon: CheckCircle2,
            onClick: () => setView("finished"),
          },
          {
            label: "Tingkat Lolos PG",
            value: `${data.summary.passRatePct}%`,
            note: `rata-rata skor ${num(data.summary.avgScore)}`,
            tone: data.summary.passRatePct >= 40 ? "emerald" : "neutral",
            icon: Award,
          },
          {
            label: "Rata-rata Waktu",
            value: fmtDuration(data.summary.avgDurationSec),
            note: "durasi pengerjaan peserta",
            icon: Timer,
          },
        ]}
      />

      <Panel>
        <div className="space-y-3.5 border-b border-black/[0.05] p-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Segmented
              label="Status sesi"
              value={view}
              onChange={(v) => {
                setView(v);
                setPageNo(1);
              }}
              options={[
                { value: "finished", label: `Selesai (${num(data.attempts.length)})` },
                { value: "live", label: `Sedang Ujian (${num(data.liveSessions.length)})` },
              ]}
            />
            <div className="flex flex-wrap items-center gap-2">
              {view === "live" && (
                <button
                  type="button"
                  onClick={() => setAutoRefresh((v) => !v)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-[12px] font-medium transition-colors ${
                    autoRefresh
                      ? "bg-emerald-50 text-emerald-700"
                      : "border border-black/[0.08] bg-white text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  <span className={`size-1.5 rounded-full ${autoRefresh ? "animate-pulse bg-emerald-500" : "bg-slate-300"}`} />
                  Auto-refresh 30d
                </button>
              )}
              {view === "finished" && filteredAttempts.length > 0 && (
                <Button variant="outline" size="sm" onClick={exportCsv}>
                  <Download className="size-3.5" /> Unduh CSV
                </Button>
              )}
              <Button variant="outline" size="sm" disabled={loading} onClick={() => void load(false)}>
                <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} /> Muat Ulang
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPageNo(1);
              }}
              placeholder="Cari nama peserta, email, atau paket..."
              className="min-w-56 flex-1"
            />
            <Select
              aria-label="Filter paket"
              value={pkgId}
              onChange={(e) => {
                setPkgId(e.target.value);
                setPageNo(1);
              }}
              className="sm:w-52"
            >
              <option value="ALL">Semua paket tryout</option>
              {data.packages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </Select>
            {view === "finished" && (
              <Select
                aria-label="Status passing grade"
                value={pgFilter}
                onChange={(e) => {
                  setPgFilter(e.target.value as typeof pgFilter);
                  setPageNo(1);
                }}
                className="sm:w-44"
              >
                <option value="ALL">Semua hasil PG</option>
                <option value="PASSED">Lolos PG</option>
                <option value="FAILED">Belum PG</option>
              </Select>
            )}
          </div>
        </div>

        {view === "live" ? (
          filteredLive.length === 0 ? (
            <Empty title="Belum ada peserta yang sedang mengerjakan tryout">
              Sesi ujian aktif yang dimulai dalam 4 jam terakhir akan tampil secara real-time di sini.
            </Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-[13px]">
                <thead className="border-b border-black/[0.05] bg-slate-50">
                  <tr>
                    <th className={`${TH} !pl-6`}>Peserta</th>
                    <th className={TH}>Paket & Mode</th>
                    <th className={TH}>Progres Waktu</th>
                    <th className={TH}>Mulai</th>
                    <th className={`${TH} !pr-6 !text-right`}>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {filteredLive.map((s) => {
                    const pct = Math.min(100, Math.round((s.elapsedSec / Math.max(1, s.durationSec)) * 100));
                    return (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className={`${TD} !pl-6`}>
                          <div className="flex items-center gap-3">
                            <UserAvatar name={s.userName} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">{s.userName}</p>
                              <p className="truncate text-[11.5px] text-slate-500">{s.userEmail}</p>
                            </div>
                          </div>
                        </td>
                        <td className={TD}>
                          <p className="font-medium text-slate-900">{s.packageTitle}</p>
                          <p className="mt-0.5 text-[11.5px] text-slate-500">
                            {s.mode === "EXAM" ? "Mode Ujian" : "Mode Belajar"} · {s.totalQuestions} soal
                          </p>
                        </td>
                        <td className={`${TD} w-52 tabular-nums`}>
                          <div className="flex justify-between text-[11.5px] text-slate-600">
                            <span>Jalan {fmtDuration(s.elapsedSec)}</span>
                            <span className="font-semibold text-slate-900">Sisa {fmtDuration(s.remainingSec)}</span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/[0.06]">
                            <div
                              className={`h-full rounded-full ${s.overdue ? "bg-amber-500" : "bg-maroon-600"}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td className={`${TD} whitespace-nowrap text-[12px] text-slate-500`} suppressHydrationWarning>
                          {relatif(s.startedAt)}
                        </td>
                        <td className={`${TD} !pr-6 text-right`}>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                              s.overdue ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            <span className={`size-1.5 rounded-full ${s.overdue ? "bg-amber-500" : "animate-pulse bg-emerald-500"}`} />
                            {s.overdue ? "Waktu Habis" : "Sedang Ujian"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : rows.length === 0 ? (
          <Empty title="Belum ada hasil tryout yang cocok" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] table-fixed text-[13px]">
              <colgroup>
                <col className="w-[26%]" />
                <col className="w-[24%]" />
                <col className="w-[10%]" />
                <col className="w-[11%]" />
                <col className="w-[11%]" />
                <col className="w-[10%]" />
                <col className="w-[8%]" />
              </colgroup>
              <thead className="border-b border-black/[0.05] bg-slate-50">
                <tr>
                  <th className={`${TH} !pl-5`}>Peserta</th>
                  <th className={TH}>Paket Tryout</th>
                  <th className={`${TH} !text-center`}>Skor</th>
                  <th className={`${TH} !text-center`}>Salah / Kosong</th>
                  <th className={TH}>Waktu</th>
                  <th className={`${TH} !text-center`}>Status</th>
                  <th className={`${TH} !pr-5 !text-right`}>
                    <span className="sr-only">Detail</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {rows.map((a) => (
                  <tr key={a.id} className="transition-colors hover:bg-slate-50">
                    <td className={`${TD} !pl-6`}>
                      <div className="flex items-center gap-3">
                        <UserAvatar name={a.userName} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">{a.userName}</p>
                          <p className="truncate text-[11.5px] text-slate-500">{a.userEmail}</p>
                        </div>
                      </div>
                    </td>
                    <td className={TD}>
                      <p className="font-medium text-slate-900">{a.packageTitle}</p>
                      <p className="mt-0.5 text-[11.5px] text-slate-500 tabular-nums">
                        {a.examType === "SKB" ? "SKB CAT" : `TWK ${a.scoreTwk} · TIU ${a.scoreTiu} · TKP ${a.scoreTkp}`}
                      </p>
                    </td>
                    <td className={`${TD} text-center tabular-nums`}>
                      <span className="inline-flex min-w-12 items-center justify-center rounded-lg bg-slate-100 px-2.5 py-1 text-[13px] font-semibold text-slate-900">
                        {a.scoreTotal}
                      </span>
                    </td>
                    <td className={`${TD} text-center text-[12px] tabular-nums`}>
                      <span className="font-semibold text-maroon-600">{a.wrongCount}</span>
                      <span className="mx-1 text-slate-300">/</span>
                      <span className="text-slate-500">{a.unansweredCount}</span>
                    </td>
                    <td className={`${TD} whitespace-nowrap tabular-nums`}>
                      <p className="font-medium text-slate-900">{fmtDuration(a.durationSec)}</p>
                      <p className="text-[11px] text-slate-400" suppressHydrationWarning>
                        {relatif(a.submittedAt)}
                      </p>
                    </td>
                    <td className={TD}>
                      {a.examType === "SKB" ? (
                        <Badge tone="neutral">Selesai SKB</Badge>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            a.passedPg ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          <span className={`size-1.5 rounded-full ${a.passedPg ? "bg-emerald-500" : "bg-slate-400"}`} />
                          {a.passedPg ? "Lolos PG" : "Belum PG"}
                        </span>
                      )}
                    </td>
                    <td className={`${TD} !pr-6 text-right`}>
                      <Button size="sm" variant="outline" disabled={detailLoading} onClick={() => void openDetail(a.id)}>
                        <Eye className="size-3.5" /> Detail
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {view === "finished" && (
          <Pagination page={page} pages={pages} total={filteredAttempts.length} size={PAGE_SIZE} unit="pengerjaan" onPage={setPageNo} />
        )}
      </Panel>

      {/* Slide-over Show / Detail Drawer */}
      {detail && (
        <Dialog
          side
          width="max-w-3xl"
          title={`Detail Tryout · ${detail.attempt.userName}`}
          onClose={() => setDetail(null)}
          footer={
            <Button variant="dark" onClick={() => setDetail(null)}>
              Tutup
            </Button>
          }
        >
          <div className="space-y-5">
            {/* Header Info */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4">
              <div className="flex items-center gap-3">
                <UserAvatar name={detail.attempt.userName} size="md" />
                <div>
                  <p className="text-[14.5px] font-semibold text-slate-900">{detail.attempt.userName}</p>
                  <p className="text-[12px] text-slate-500">
                    {detail.attempt.packageTitle} · {tanggalJam(detail.attempt.submittedAt)}
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${
                  detail.attempt.passedPg ? "bg-emerald-50 text-emerald-700" : "bg-maroon-50 text-maroon-600"
                }`}
              >
                {detail.attempt.passedPg ? "Lolos Passing Grade" : "Belum Lolos PG"}
              </span>
            </div>

            {/* 4 Key Metrics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-black/[0.06] bg-white p-3.5">
                <p className="text-[11px] font-medium text-slate-500">Skor Total</p>
                <p className="mt-1 text-[22px] font-semibold text-slate-900 tabular-nums">{detail.attempt.scoreTotal}</p>
              </div>
              <div className="rounded-2xl border border-black/[0.06] bg-white p-3.5">
                <p className="text-[11px] font-medium text-slate-500">Waktu Pengerjaan</p>
                <p className="mt-1 text-[20px] font-semibold text-slate-900 tabular-nums">{fmtDuration(detail.attempt.durationSec)}</p>
              </div>
              <div className="rounded-2xl border border-black/[0.06] bg-white p-3.5">
                <p className="text-[11px] font-medium text-slate-500">Rata-rata / Soal</p>
                <p className={`mt-1 text-[20px] font-semibold tabular-nums ${detail.speedFlag === "FAST_SUSPECT" ? "text-maroon-600" : "text-slate-900"}`}>
                  {detail.avgSecPerQuestion} dtk
                </p>
              </div>
              <div className="rounded-2xl border border-black/[0.06] bg-white p-3.5">
                <p className="text-[11px] font-medium text-slate-500">Salah / Kosong</p>
                <p className="mt-1 text-[20px] font-semibold text-maroon-600 tabular-nums">
                  {detail.attempt.wrongCount} <span className="text-[13px] font-normal text-slate-500">/ {detail.attempt.unansweredCount}</span>
                </p>
              </div>
            </div>

            {detail.speedFlag === "FAST_SUSPECT" && (
              <p className="flex items-center gap-2 rounded-2xl bg-amber-50 px-4 py-2.5 text-[12.5px] font-medium text-amber-950">
                <AlertTriangle className="size-4 shrink-0 text-amber-600" />
                Kecepatan rata-rata di bawah 12 detik/soal — terindikasi mengerjakan terburu-buru atau asal klik.
              </p>
            )}

            {/* Category Breakdown */}
            <div>
              <h3 className="text-[13px] font-semibold text-slate-900">Rincian per Subtes</h3>
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {detail.categoryBreakdown.map((c) => {
                  const pct = c.total > 0 ? Math.round((c.correct / c.total) * 100) : 0;
                  return (
                    <div key={c.category} className="rounded-2xl bg-slate-50 p-3.5 tabular-nums">
                      <div className="flex items-center justify-between">
                        <span className="text-[12.5px] font-semibold text-slate-900">{c.category}</span>
                        <span className="text-[14px] font-semibold text-slate-900">Skor {c.score}</span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/[0.06]">
                        <div className="h-full rounded-full bg-slate-900" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-2 text-[11.5px] text-slate-500">
                        Benar {c.correct} · Salah {c.wrong} · Kosong {c.unanswered}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Wrong & Unanswered Questions */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[13px] font-semibold text-slate-900">
                  Daftar Soal Salah &amp; Kosong ({num(detail.wrongItems.length)})
                </h3>
                <Segmented
                  label="Filter soal salah"
                  value={wrongFilter}
                  onChange={setWrongFilter}
                  options={[
                    { value: "ALL", label: `Semua (${detail.wrongItems.length})` },
                    { value: "WRONG", label: `Salah (${detail.wrongItems.filter((w) => w.status !== "UNANSWERED").length})` },
                    { value: "UNANSWERED", label: `Kosong (${detail.wrongItems.filter((w) => w.status === "UNANSWERED").length})` },
                  ]}
                />
              </div>

              {filteredWrongItems.length === 0 ? (
                <div className="mt-3 rounded-2xl bg-emerald-50/70 px-4 py-6 text-center text-[13px] font-medium text-emerald-800">
                  Tidak ada soal pada filter ini — semua dijawab optimal!
                </div>
              ) : (
                <ul className="mt-3 space-y-3">
                  {filteredWrongItems.map((w) => (
                    <li key={w.questionId} className="rounded-2xl border border-black/[0.06] bg-white p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-6 min-w-8 items-center justify-center rounded-md bg-slate-900 px-2 text-[11px] font-semibold text-white tabular-nums">
                            No. {w.number}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-900">
                            {w.category}
                          </span>
                          <span className="text-[11.5px] text-slate-500">{w.subTopic}</span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            w.status === "UNANSWERED"
                              ? "bg-slate-100 text-slate-500"
                              : w.status === "SUBOPTIMAL_TKP"
                                ? "bg-amber-50 text-amber-800"
                                : "bg-maroon-50 text-maroon-600"
                          }`}
                        >
                          {w.status === "UNANSWERED" ? (
                            <>
                              <Clock3 className="size-3" /> Tidak dijawab
                            </>
                          ) : w.status === "SUBOPTIMAL_TKP" ? (
                            <>Poin {w.userScore}/5</>
                          ) : (
                            <>
                              <XCircle className="size-3" /> Salah
                            </>
                          )}
                        </span>
                      </div>

                      <QuestionContent text={w.stem} className="mt-2.5 text-[13px] leading-relaxed text-slate-900" />

                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <div className="rounded-xl bg-maroon-50/70 px-3 py-2 text-[12px]">
                          <p className="font-semibold text-maroon-600">
                            Jawaban Peserta: {w.userKey ? `${w.userKey} (${w.userScore} pt)` : "Kosong"}
                          </p>
                          {w.userText && <p className="mt-0.5 line-clamp-2 text-slate-600">{w.userText}</p>}
                        </div>
                        <div className="rounded-xl bg-emerald-50/70 px-3 py-2 text-[12px]">
                          <p className="font-semibold text-emerald-700">
                            Kunci Benar: {w.bestKey} ({w.bestScore} pt)
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-slate-600">{w.bestText}</p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
