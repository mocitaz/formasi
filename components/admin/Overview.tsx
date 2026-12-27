"use client";

import { useState } from "react";
import { Activity, BookOpen, ClipboardCheck, Copy, Flag, HeartPulse, Layers, PenLine, Receipt, RefreshCw, Timer, TriangleAlert, UserRound, Users, Wallet } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { num, relatif, rupiahRingkas, tanggal } from "@/lib/format";
import { ACTIVITY, type ActivityKind } from "@/lib/activity-types";
import type { OverviewData } from "@/lib/admin/overview";
import { nextMilestone } from "@/lib/jadwal";
import { ORDER_LABEL } from "./labels";
import { card, Dot, PageHeader, StatCards, type DotTone, type Stat } from "./page";
import { Button, Segmented } from "./ui";
import type { QuestionFilter } from "./QuestionList";
import type { TabId } from "./tabs";

const shortDay = (iso: string) => new Date(`${iso}T00:00:00+07:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });

type Props = {
  isAdmin: boolean;
  summary: OverviewData;
  go: (tab: TabId) => void;
  showQuestions: (f: Partial<QuestionFilter>) => void;
  onImport: () => void;
  onNewQuestion: () => void;
};

export function Overview({ isAdmin, summary, go, showQuestions, onImport, onNewQuestion }: Props) {
  const { business, openReports, reviewCount, returnedCount, brokenPackages, flagCount = 0, draftCount, duplicateCount = 0,
    syncFailed = 0, publishedCount, questionCount, publishedPackages, packageCount, categoryStats } = summary;
  const [now] = useState(() => Date.now());

  const todo = [
    { n: syncFailed, label: "Sinkron data BKN gagal", icon: RefreshCw, tone: "red" as DotTone, act: () => go("health") },
    { n: openReports, label: "Laporan soal belum ditinjau", icon: Flag, tone: "red" as DotTone, act: () => go("quality") },
    { n: isAdmin ? reviewCount : returnedCount, label: isAdmin ? "Kiriman editor menunggu persetujuan" : "Soal dikembalikan untuk revisi", icon: ClipboardCheck, tone: "blue" as DotTone, act: () => go("review") },
    { n: isAdmin ? (business?.totals.count.PENDING ?? 0) : 0, label: "Pesanan menunggu pembayaran", icon: Receipt, tone: "amber" as DotTone, act: () => go("orders") },
    { n: brokenPackages, label: "Paket tayang bermasalah", icon: TriangleAlert, tone: "red" as DotTone, act: () => go("packages") },
    { n: duplicateCount, label: "Soal kembar di bank soal", icon: Copy, tone: "violet" as DotTone, act: () => go("questions") },
    { n: flagCount, label: "Soal dengan hasil janggal", icon: Activity, tone: "blue" as DotTone, act: () => go("analysis") },
    { n: draftCount, label: "Soal masih draf", icon: PenLine, tone: "amber" as DotTone, act: () => showQuestions({ status: "DRAFT" }) },
  ].filter((t) => t.n > 0);
  // Peringatan sistem ikut di antrean, jadi tidak perlu kartu sendiri
  const alerts = (business?.problems ?? []).filter((p) => !(syncFailed && p.label === "Sinkron data BKN"));

  const milestone = nextMilestone(new Date(now));
  const daily = business?.totals.daily ?? [];
  const sum = (days: number) => daily.slice(-days).reduce((s, d) => s + d.revenueIdr, 0);
  const stats: Stat[] = business
    ? [
        { label: "Pendapatan", value: rupiahRingkas(sum(30)), note: "30 hari terakhir", onClick: () => go("orders"), icon: Wallet, tone: "green" },
        { label: "Peserta", value: num(business.regularUsers), note: `${num(business.paidUsers)} berbayar`, onClick: () => go("users"), icon: Users, tone: "blue" },
        { label: "Aktif hari ini", value: num(business.today.users + business.today.guests), note: `${num(business.today.users)} peserta, ${num(business.today.guests)} tamu`, onClick: () => go("activity"), icon: Activity, tone: "amber" },
        { label: "Tryout hari ini", value: num(business.today.finished), note: `selesai dari ${num(business.today.started)}`, onClick: () => go("sessions"), icon: Timer, tone: "red" },
      ]
    : [
        { label: "Soal tayang", value: num(publishedCount), note: `dari ${num(questionCount)} soal`, onClick: () => go("questions"), icon: BookOpen, tone: "blue" },
        { label: "Menunggu tinjauan", value: num(reviewCount), note: `${num(returnedCount)} perlu revisi`, onClick: () => go("review"), icon: ClipboardCheck, tone: "amber" },
        { label: "Paket tayang", value: num(publishedPackages), note: `dari ${num(packageCount)} paket`, onClick: () => go("packages"), icon: Layers, tone: "green" },
        { label: "Laporan terbuka", value: num(openReports), note: `${num(summary.completedReports)} selesai`, onClick: () => go("quality"), icon: Flag, tone: "red" },
      ];

  return (
    <div className="mx-auto max-w-[1080px] space-y-6">
      <PageHeader title="Ringkasan" desc={<>
        {tanggal(new Date(now).toISOString())}
        {milestone && ` · ${milestone.label} ${milestone.days ? `${num(milestone.days)} hari lagi` : "hari ini"}`}
      </>}>
        <Button variant="ghost" onClick={onImport}>Impor soal</Button>
        <Button variant="primary" onClick={onNewQuestion}>Tulis soal</Button>
      </PageHeader>
      <StatCards items={stats} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        {business ? <Trend business={business} go={go} /> : (
          <section className={`${card} p-4`}>
            <Head title="Bank soal" action="Kelola" onAction={() => go("questions")} />
            <ul className="mt-2 divide-y divide-slate-100">
              {categoryStats.map((c) => (
                <li key={c.category}>
                  <button type="button" onClick={() => showQuestions({ category: c.category })} className="flex w-full justify-between gap-4 py-2.5 text-left text-[12.5px] text-slate-700 hover:text-maroon-700">
                    {c.category} <span className="text-slate-400 tabular-nums">{num(c.pub)} tayang dari {num(c.total)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className={`${card} p-4`}>
          <h2 className={`${heading} leading-8`}>Perlu ditangani</h2>
          {todo.length + alerts.length === 0 ? <p className="mt-2 text-[12.5px] text-slate-500">Tidak ada antrean.</p> : (
            <ul className="mt-1 divide-y divide-slate-100">
              {todo.map((t) => (
                <li key={t.label}>
                  <button type="button" onClick={t.act} className="flex w-full items-center gap-3 py-2.5 text-left text-[12.5px] text-slate-700 hover:text-slate-950">
                    <Dot icon={t.icon} tone={t.tone} />
                    <span className="min-w-0 flex-1">{t.label}</span>
                    <span className="shrink-0 font-semibold text-slate-900 tabular-nums">{num(t.n)}</span>
                  </button>
                </li>
              ))}
              {alerts.map((p) => (
                <li key={p.label}>
                  <button type="button" onClick={() => go("health")} className="flex w-full items-center gap-3 py-2.5 text-left text-[12.5px] text-slate-700 hover:text-slate-950">
                    <Dot icon={HeartPulse} tone="amber" />
                    <span className="min-w-0">{p.label}<span className="block text-[11.5px] text-slate-500">{p.value}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {business && <Latest business={business} go={go} />}
    </div>
  );
}

const heading = "text-[13px] font-semibold tracking-[-0.01em] text-slate-900";
const link = "inline-flex h-8 shrink-0 items-center rounded-full border border-slate-200 px-3.5 text-[11.5px] text-slate-500 hover:border-slate-300 hover:text-slate-900";

function Head({ title, action, onAction }: { title: string; action: string; onAction: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className={`${heading} leading-8`}>{title}</h2>
      <button type="button" onClick={onAction} className={link}>{action}</button>
    </div>
  );
}

type Business = NonNullable<OverviewData["business"]>;

function Trend({ business, go }: { business: Business; go: (t: TabId) => void }) {
  const [metric, setMetric] = useState<"visitors" | "revenue">("visitors");
  const points = metric === "revenue"
    ? business.totals.daily.slice(-14).map((d) => ({ date: d.date, value: d.revenueIdr, text: `Rp${num(d.revenueIdr)}` }))
    : (business.analytics.daily ?? []).slice(-14).map((d) => ({ date: d.date, value: d.uniqueVisitors, text: `${num(d.uniqueVisitors)} pengunjung` }));
  const [picked, setPicked] = useState<number | null>(null);
  const max = Math.max(1, ...points.map((p) => p.value));
  const active = points[picked ?? points.length - 1];

  return (
    <section className={`${card} p-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Ukuran grafik" value={metric} onChange={(v) => { setMetric(v); setPicked(null); }} options={[{ value: "visitors", label: "Pengunjung" }, { value: "revenue", label: "Pendapatan" }]} />
        <button type="button" onClick={() => go(metric === "revenue" ? "orders" : "analytics")} className={link}>Rincian</button>
      </div>
      <p className="mt-3 text-[12px] text-slate-500">{active ? `${shortDay(active.date)} · ${active.text}` : "Belum ada data."}</p>
      <div className="mt-4 flex h-36 items-end gap-2 border-b border-slate-100 sm:gap-3">
        {points.map((p, i) => (
          <button key={p.date} type="button" aria-label={`${shortDay(p.date)}: ${p.text}`} onClick={() => setPicked(i)} onMouseEnter={() => setPicked(i)} className="flex h-full min-w-0 flex-1 items-end justify-center">
            <span className={`w-full max-w-6 rounded-t ${p === active ? "bg-maroon-600" : "bg-slate-200"}`} style={{ height: `${Math.max(p.value ? 4 : 1, (p.value / max) * 100)}%` }} />
          </button>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-slate-500">
        <span>{points[0] && shortDay(points[0].date)}</span>
        <span>{points.at(-1) && shortDay(points.at(-1)!.date)}</span>
      </div>
    </section>
  );
}

const STATUS = { green: "text-emerald-700", amber: "text-amber-700", slate: "text-slate-500" } as const;
type Row = { id: string; photo: string | null; member: boolean; name: string; what: string; value?: string; status?: [string, keyof typeof STATUS] };

/** Tiga daftar terbaru dalam satu tabel, supaya halaman tidak panjang. */
function Latest({ business, go }: { business: Business; go: (t: TabId) => void }) {
  const [view, setView] = useState<"activity" | "attempts" | "orders">("activity");
  const { to, columns, rows } = ({
    activity: () => ({
      to: "activity" as TabId, columns: ["Peserta", "Aktivitas", "Waktu"],
      rows: business.latest.map((e): Row => ({
        id: e.id, photo: e.avatarUrl, member: Boolean(e.who), name: e.who || `Tamu ${e.guest ?? ""}`,
        what: `${ACTIVITY[e.kind as ActivityKind] ?? e.kind}${e.detail ? ` · ${e.detail}` : ""}`, value: relatif(e.at),
      })),
    }),
    attempts: () => ({
      to: "sessions" as TabId, columns: ["Peserta", "Paket", "Skor", "Status"],
      rows: (business.attempts ?? []).map((a): Row => ({
        id: a.id, photo: a.avatarUrl, member: true, name: a.userName, what: a.packageTitle, value: num(a.scoreTotal),
        status: a.examType === "SKB" ? ["SKB", "slate"] : a.passedPg ? ["Lolos PG", "green"] : ["Belum PG", "amber"],
      })),
    }),
    orders: () => ({
      to: "orders" as TabId, columns: ["Peserta", "Paket", "Nominal", "Status"],
      rows: (business.orders ?? []).map((o): Row => ({
        id: o.id, photo: o.avatarUrl, member: true, name: o.userName, what: o.productName, value: `Rp${num(o.amountIdr)}`,
        status: [ORDER_LABEL[o.status], o.status === "PAID" ? "green" : o.status === "PENDING" ? "amber" : "slate"],
      })),
    }),
  })[view]();

  return (
    <section className={`${card} p-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Daftar terbaru" value={view} onChange={setView} options={[{ value: "activity", label: "Aktivitas" }, { value: "attempts", label: "Hasil tryout" }, { value: "orders", label: "Pesanan" }]} />
        <button type="button" onClick={() => go(to)} className={link}>Lihat semua</button>
      </div>
      {rows.length === 0 ? <p className="py-6 text-[12.5px] text-slate-500">Belum ada data.</p> : (
        <table className="mt-4 w-full table-fixed text-left text-[12.5px]">
          <thead className="bg-surface text-[11.5px] text-slate-500">
            <tr>
              {columns.map((c, i) => (
                <th key={c} scope="col" className={`px-3 py-2 font-normal first:rounded-l-lg last:rounded-r-lg ${i === 1 ? "hidden sm:table-cell sm:w-[42%]" : i === 2 && columns.length > 3 ? "hidden sm:table-cell sm:w-[15%]" : i ? "w-[38%] sm:w-[16%]" : ""}`}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.slice(0, 5).map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-2">
                  <span className="flex items-center gap-2.5">
                    {r.member ? <UserAvatar name={r.name} avatarUrl={r.photo} className="size-7!" />
                      : <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-400"><UserRound size={15} /></span>}
                    <span className="min-w-0">
                      <span className="block truncate text-slate-900">{r.name}</span>
                      <span className="block truncate text-[11.5px] text-slate-500 sm:hidden">{r.what}</span>
                    </span>
                  </span>
                </td>
                <td className="hidden truncate px-3 py-2 text-slate-600 sm:table-cell">{r.what}</td>
                <td className={`px-3 py-2 text-[12px] text-slate-600 tabular-nums ${r.status ? "hidden sm:table-cell" : ""}`} suppressHydrationWarning>{r.value}</td>
                {r.status && <td className={`px-3 py-2 text-[12px] whitespace-nowrap ${STATUS[r.status[1]]}`}><span aria-hidden className="mr-1.5 inline-block size-1.5 rounded-full bg-current align-middle" />{r.status[0]}<span className="block text-[11.5px] text-slate-500 tabular-nums sm:hidden">{r.value}</span></td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
