"use client";

import { useState } from "react";
import { ArrowRight, ChevronRight, CircleCheck, TriangleAlert, Upload } from "lucide-react";
import { num, relatif, tanggal } from "@/lib/format";
import { ACTIVITY, type ActivityKind } from "@/lib/activity-types";
import type { OverviewData } from "@/lib/admin/overview";
import { momen } from "@/lib/momen";
import { nextMilestone } from "@/lib/jadwal";
import { ORDER_LABEL } from "./labels";
import type { QuestionFilter } from "./QuestionList";
import type { TabId } from "./tabs";

const panel = "rounded-[20px] bg-white shadow-[0_3px_18px_#401a2008]";
const rp = (v: number) => (v >= 1_000_000 ? `Rp${(v / 1_000_000).toFixed(1).replace(/\.0$/, "")}jt` : v >= 1_000 ? `Rp${Math.round(v / 1_000)}rb` : `Rp${num(v)}`);
const shortDay = (iso: string) => new Date(`${iso}T00:00:00+07:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });

type Props = {
  isAdmin: boolean;
  name: string;
  summary: OverviewData;
  go: (tab: TabId) => void;
  showQuestions: (f: Partial<QuestionFilter>) => void;
  onImport: () => void;
  onNewQuestion: () => void;
};

export function Overview({ isAdmin, name, summary, go, showQuestions, onImport, onNewQuestion }: Props) {
  const { business, openReports, reviewCount, returnedCount, brokenPackages, flagCount = 0, draftCount, duplicateCount = 0,
    syncFailed = 0, publishedCount, questionCount, publishedPackages, packageCount, categoryStats } = summary;
  const [now] = useState(() => Date.now());

  const todo = [
    { n: syncFailed, label: "Sinkron data BKN gagal", urgent: true, act: () => go("health") },
    { n: openReports, label: "Laporan soal belum ditinjau", urgent: true, act: () => go("quality") },
    { n: isAdmin ? reviewCount : returnedCount, label: isAdmin ? "Kiriman editor menunggu persetujuan" : "Soal dikembalikan untuk revisi", urgent: true, act: () => go("review") },
    { n: isAdmin ? (business?.totals.count.PENDING ?? 0) : 0, label: "Pesanan menunggu pembayaran", urgent: false, act: () => go("orders") },
    { n: brokenPackages, label: "Paket tayang bermasalah", urgent: true, act: () => go("packages") },
    { n: duplicateCount, label: "Soal kembar di bank soal", urgent: true, act: () => go("questions") },
    { n: flagCount, label: "Soal dengan hasil janggal", urgent: false, act: () => go("analysis") },
    { n: draftCount, label: "Soal masih draf", urgent: false, act: () => showQuestions({ status: "DRAFT" }) },
  ].filter((t) => t.n > 0);
  const urgent = todo.filter((t) => t.urgent);
  const first = urgent[0] ?? todo[0];

  const milestone = nextMilestone(new Date(now));
  const phase = momen(now);
  const daily = business?.totals.daily ?? [];
  const sum = (days: number) => daily.slice(-days).reduce((s, d) => s + d.revenueIdr, 0);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Sorotan dan jadwal, senada dengan beranda peserta */}
      <div className="grid gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="relative flex items-center sm:min-h-[264px] overflow-hidden rounded-[20px] bg-maroon-800 p-5 text-white sm:p-8">
          <div aria-hidden className="absolute inset-y-0 right-0 w-[48%] bg-maroon-600 [clip-path:polygon(26%_0,100%_0,100%_100%,0_100%)]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hero/korpri-duo.webp" alt="" className="pointer-events-none absolute right-1 bottom-0 hidden h-[96%] w-[44%] object-contain object-bottom sm:block" />
          <div className="relative sm:w-[56%]">
            <p className="text-sm font-medium text-maroon-100" suppressHydrationWarning>Halo, {name.split(" ")[0]} · {tanggal(new Date(now).toISOString())}</p>
            <h1 className="mt-1.5 text-[clamp(20px,3vw,28px)] leading-[1.15] font-bold tracking-[-0.035em] text-balance">
              {urgent.length ? `${num(urgent.length)} hal perlu kamu tangani` : "Semua antrean penting beres"}
            </h1>
            <p className="mt-1.5 text-sm leading-5 text-maroon-50">{first ? `${first.label}: ${num(first.n)}.` : "Waktu yang pas untuk menambah soal atau paket."}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={first ? first.act : onNewQuestion} className="group inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-[13px] font-semibold text-maroon-700 shadow-lg shadow-black/10">
                {first ? "Tangani sekarang" : "Tulis soal"} <ArrowRight aria-hidden size={16} className="transition-transform group-hover:translate-x-1" />
              </button>
              <button type="button" onClick={onImport} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/50 px-4 text-[13px] font-semibold hover:bg-white/10">
                <Upload aria-hidden size={15} /> Impor soal
              </button>
            </div>
          </div>
        </section>

        <section className={`${panel} flex flex-col justify-between p-5`}>
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">Jadwal terdekat</h2>
            {milestone ? (
              <div className="mt-3 flex items-center gap-4">
                <p className="text-[52px] leading-none font-bold tracking-[-0.05em] text-maroon-700 tabular-nums" suppressHydrationWarning>{milestone.days}</p>
                <div className="border-l border-slate-200 pl-4">
                  <p className="text-[13px] font-semibold text-slate-900">hari lagi</p>
                  <p className="text-[12px] text-slate-500">{milestone.label}</p>
                </div>
              </div>
            ) : <p className="mt-3 text-[13px] text-slate-500">Tidak ada tahapan yang dipantau.</p>}
          </div>
          <p className="mt-4 rounded-xl bg-surface px-3 py-2.5 text-[12px] text-slate-600">
            {phase ? <>Peserta sekarang melihat: <b className="font-semibold text-slate-900">{phase.title}</b></> : "Tidak ada ajakan musiman yang tampil."}
          </p>
        </section>
      </div>

      {/* Angka utama */}
      <section className="grid grid-cols-2 gap-px overflow-hidden rounded-[20px] bg-slate-100 shadow-[0_3px_18px_#401a2008] lg:grid-cols-4">
        {(business
          ? [
              { label: "Pendapatan 30 hari", value: rp(sum(30)), note: `7 hari ${rp(sum(7))} · total ${rp(business.totals.revenueIdr)}`, to: "orders" as TabId },
              { label: "Peserta", value: num(business.regularUsers), note: `${num(business.paidUsers)} berbayar`, to: "users" as TabId },
              { label: "Aktif hari ini", value: num(business.today.users + business.today.guests), note: `${num(business.today.users)} peserta · ${num(business.today.guests)} tamu`, to: "activity" as TabId },
              { label: "Tryout hari ini", value: num(business.today.finished), note: `selesai dari ${num(business.today.started)} dimulai`, to: "sessions" as TabId },
            ]
          : [
              { label: "Soal tayang", value: num(publishedCount), note: `dari ${num(questionCount)} soal`, to: "questions" as TabId },
              { label: "Menunggu tinjauan", value: num(reviewCount), note: `${num(returnedCount)} perlu revisi`, to: "review" as TabId },
              { label: "Paket tayang", value: num(publishedPackages), note: `dari ${num(packageCount)} paket`, to: "packages" as TabId },
              { label: "Laporan selesai", value: num(summary.completedReports), note: `${num(openReports)} terbuka`, to: "quality" as TabId },
            ]
        ).map((k) => (
          <button key={k.label} type="button" onClick={() => go(k.to)} className="group bg-white px-5 py-4 text-left transition-colors hover:bg-slate-50">
            <span className="flex items-center justify-between gap-2 text-[12px] text-slate-500">
              {k.label} <ChevronRight aria-hidden size={14} className="text-slate-300 group-hover:text-maroon-600" />
            </span>
            <span className="mt-1.5 block text-[26px] leading-none font-semibold tracking-[-0.03em] text-slate-900 tabular-nums">{k.value}</span>
            <span className="mt-1.5 block truncate text-[11.5px] text-slate-500">{k.note}</span>
          </button>
        ))}
      </section>

      <div className="grid items-start gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4 sm:space-y-5">
          {business && <Trend business={business} go={go} />}
          {business && <Latest business={business} go={go} />}
          <section className={`${panel} p-5`}>
            <Head title="Bank soal" action="Kelola" onAction={() => go("questions")} />
            <div className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {categoryStats.map((c) => (
                <button key={c.category} type="button" onClick={() => showQuestions({ category: c.category })} className="text-left">
                  <span className="flex justify-between text-[12.5px]">
                    <b className="font-semibold text-slate-900">{c.category}</b>
                    <span className="text-slate-500 tabular-nums">{num(c.pub)} tayang · {num(c.total)} total</span>
                  </span>
                  <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <span className="block h-full rounded-full bg-maroon-600" style={{ width: `${c.pct}%` }} />
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-4 sm:space-y-5">
          <section className={`${panel} p-4`}>
            <h2 className="px-1 text-[15px] font-semibold text-slate-900">Perlu ditangani</h2>
            {todo.length === 0 ? (
              <p className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-3 text-[13px] text-emerald-800">
                <CircleCheck aria-hidden size={16} /> Tidak ada antrean.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100">
                {todo.map((t) => (
                  <li key={t.label}>
                    <button type="button" onClick={t.act} className="group flex w-full items-center gap-3 px-1 py-2.5 text-left">
                      <span className={`grid h-7 min-w-10 place-items-center rounded-lg px-1.5 text-[12px] font-semibold tabular-nums ${t.urgent ? "bg-maroon-50 text-maroon-700" : "bg-slate-100 text-slate-600"}`}>{num(t.n)}</span>
                      <span className="flex-1 text-[12.5px] text-slate-700 group-hover:text-slate-900">{t.label}</span>
                      <ChevronRight aria-hidden size={14} className="text-slate-300 group-hover:text-maroon-600" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {business && (
            <section className={`${panel} p-5`}>
              <h2 className="text-[15px] font-semibold text-slate-900">Perjalanan peserta</h2>
              <ol className="mt-3 space-y-3">
                {[
                  ["Daftar", business.regularUsers],
                  ["Pernah tryout", business.triedUsers],
                  ["Berbayar", business.paidUsers],
                ].map(([label, value]) => {
                  const pct = business.regularUsers ? Math.round((Number(value) * 100) / business.regularUsers) : 0;
                  return (
                    <li key={label}>
                      <span className="flex justify-between text-[12.5px]">
                        <span className="text-slate-600">{label}</span>
                        <span className="tabular-nums"><b className="font-semibold text-slate-900">{num(Number(value))}</b> <span className="text-slate-400">{pct}%</span></span>
                      </span>
                      <span className="mt-1 block h-2 overflow-hidden rounded-full bg-slate-100">
                        <span className="block h-full rounded-full bg-maroon-600" style={{ width: `${pct}%` }} />
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          {business && (
            <section className={`${panel} p-5`}>
              <Head title="Kesehatan sistem" action="Rincian" onAction={() => go("health")} />
              {business.problems.length === 0 ? (
                <p className="mt-3 flex items-center gap-2 text-[13px] text-emerald-700"><CircleCheck aria-hidden size={16} /> Semua berjalan baik.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {business.problems.map((p) => (
                    <li key={p.label} className="flex items-start gap-2 text-[12.5px] text-slate-700">
                      <TriangleAlert aria-hidden size={15} className="mt-0.5 shrink-0 text-amber-600" />
                      <span><b className="font-semibold">{p.label}</b> · {p.value}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function Head({ title, action, onAction }: { title: string; action: string; onAction: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-[15px] font-semibold text-slate-900">{title}</h2>
      <button type="button" onClick={onAction} className="inline-flex items-center gap-0.5 text-[12.5px] font-medium text-maroon-700 hover:underline">
        {action} <ChevronRight aria-hidden size={14} />
      </button>
    </div>
  );
}

function Switcher<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: [T, string][]; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-full bg-surface p-1">
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}
          className={`rounded-full px-3 py-1 text-[12px] font-medium ${value === v ? "bg-white text-maroon-700 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>
          {text}
        </button>
      ))}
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
    <section className={`${panel} p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-slate-900">14 hari terakhir</h2>
          {active && <p className="mt-0.5 text-[12.5px] text-slate-500">{shortDay(active.date)} · <b className="font-semibold text-slate-900">{active.text}</b></p>}
        </div>
        <Switcher label="Ukuran grafik" value={metric} onChange={(v) => { setMetric(v); setPicked(null); }} options={[["visitors", "Pengunjung"], ["revenue", "Pendapatan"]]} />
      </div>
      <div className="mt-4 flex h-36 items-end gap-1.5 border-b border-slate-100 sm:gap-2">
        {points.map((p, i) => (
          <button key={p.date} type="button" aria-label={`${shortDay(p.date)}: ${p.text}`} onClick={() => setPicked(i)} onMouseEnter={() => setPicked(i)} className="flex h-full min-w-0 flex-1 items-end justify-center">
            <span className={`w-full max-w-8 rounded-t-md ${p === active ? "bg-maroon-600" : "bg-maroon-100"}`} style={{ height: `${Math.max(p.value ? 6 : 2, (p.value / max) * 100)}%` }} />
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
        <span>{points[0] && shortDay(points[0].date)}</span>
        <button type="button" onClick={() => go(metric === "revenue" ? "orders" : "analytics")} className="text-[12px] font-medium text-maroon-700 hover:underline">Lihat rincian</button>
        <span>{points.at(-1) && shortDay(points.at(-1)!.date)}</span>
      </div>
    </section>
  );
}

/** Tiga daftar terbaru dalam satu panel, supaya halaman tidak panjang. */
function Latest({ business, go }: { business: Business; go: (t: TabId) => void }) {
  const [view, setView] = useState<"activity" | "attempts" | "orders">("activity");
  const rows = view === "activity"
    ? business.latest.map((e) => ({ id: e.id, title: e.who || `Tamu ${e.guest ?? ""}`, note: `${ACTIVITY[e.kind as ActivityKind] ?? e.kind}${e.detail ? ` · ${e.detail}` : ""}`, value: "", meta: relatif(e.at) }))
    : view === "attempts"
      ? (business.attempts ?? []).map((a) => ({ id: a.id, title: a.userName, note: a.packageTitle, value: num(a.scoreTotal), meta: a.examType === "SKB" ? "SKB" : a.passedPg ? "Lolos PG" : "Belum PG" }))
      : (business.orders ?? []).map((o) => ({ id: o.id, title: o.userName, note: o.productName, value: `Rp${num(o.amountIdr)}`, meta: ORDER_LABEL[o.status] }));
  const to: TabId = view === "activity" ? "activity" : view === "attempts" ? "sessions" : "orders";

  return (
    <section className={`${panel} p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Switcher label="Daftar terbaru" value={view} onChange={setView} options={[["activity", "Aktivitas"], ["attempts", "Hasil tryout"], ["orders", "Pesanan"]]} />
        <button type="button" onClick={() => go(to)} className="inline-flex items-center gap-0.5 text-[12.5px] font-medium text-maroon-700 hover:underline">
          Semua <ChevronRight aria-hidden size={14} />
        </button>
      </div>
      {rows.length === 0 ? <p className="py-8 text-center text-[13px] text-slate-500">Belum ada data.</p> : (
        <ul className="mt-3 divide-y divide-slate-100">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-2.5">
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-maroon-50 text-[13px] font-semibold text-maroon-700">{r.title.slice(0, 1).toUpperCase()}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-slate-900">{r.title}</span>
                <span className="block truncate text-[12px] text-slate-500">{r.note}</span>
              </span>
              <span className="shrink-0 text-right" suppressHydrationWarning>
                {r.value && <span className="block text-[13px] font-semibold text-slate-900 tabular-nums">{r.value}</span>}
                <span className="block text-[11.5px] text-slate-400">{r.meta}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
