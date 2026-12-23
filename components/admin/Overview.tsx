"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  ChartNoAxesColumn,
  ChevronRight,
  CircleCheck,
  ClipboardCheck,
  Flag,
  Layers,
  MessageSquareText,
  PenLine,
  Receipt,
  Search,
  Upload,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { num, relatif } from "@/lib/format";
import type { OverviewData } from "@/lib/admin/overview";
import { ORDER_LABEL } from "./labels";
import type { QuestionFilter } from "./QuestionList";
import type { TabId } from "./tabs";

function fmtShortDay(iso: string) {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const m = Number(parts[1]) - 1;
  return `${Number(parts[2])} ${months[m] ?? parts[1]}`;
}

function fmtCompactRp(val: number) {
  if (val >= 1_000_000) return `Rp${(val / 1_000_000).toFixed(1).replace(/\.0$/, "")}jt`;
  if (val >= 1_000) return `Rp${Math.round(val / 1_000)}rb`;
  return `Rp${num(val)}`;
}

const HATCH_STYLE = {
  backgroundImage:
    "repeating-linear-gradient(-45deg, rgba(15,23,42,0.06) 0px, rgba(15,23,42,0.06) 4px, transparent 4px, transparent 9px)",
};

const HATCH_ACTIVE_STYLE = {
  backgroundImage:
    "repeating-linear-gradient(-45deg, rgba(255,255,255,0.16) 0px, rgba(255,255,255,0.16) 4px, transparent 4px, transparent 9px)",
};

export function Overview({
  isAdmin,
  summary,
  go,
  showQuestions,
  onImport,
  onNewQuestion,
}: {
  isAdmin: boolean;
  summary: OverviewData;
  go: (tab: TabId) => void;
  showQuestions: (f: Partial<QuestionFilter>) => void;
  onImport: () => void;
  onNewQuestion: () => void;
}) {
  const [chartMetric, setChartMetric] = useState<"visitors" | "revenue">("visitors");
  const [selectedBarIdx, setSelectedBarIdx] = useState<number | null>(null);

  const { publishedCount, draftCount, publishedPackages, openReports, brokenPackages, categoryStats,
    reviewCount, returnedCount, flagCount = 0, questionCount, packageCount, business } = summary;
  const { regularUsers = 0, paidUsers = 0, orders = [], totals, attempts = [], analytics } = business ?? {};

  const todo = useMemo(
    () =>
      [
        { n: openReports, label: "Laporan soal peserta belum ditinjau", urgent: true, act: () => go("quality") },
        ...(isAdmin
          ? [
              { n: reviewCount, label: "Kiriman editor menunggu persetujuan", urgent: true, act: () => go("review") },
              { n: totals?.count.PENDING ?? 0, label: "Pesanan menunggu pembayaran", urgent: false, act: () => go("orders") },
            ]
          : [{ n: returnedCount, label: "Soal dikembalikan admin untuk revisi", urgent: true, act: () => go("review") }]),
        { n: brokenPackages, label: "Paket tayang perlu diperiksa isinya", urgent: true, act: () => go("packages") },
        { n: flagCount, label: "Soal dengan hasil pengerjaan janggal", urgent: false, act: () => go("analysis") },
        { n: draftCount, label: "Soal masih berstatus draf", urgent: false, act: () => showQuestions({ status: "DRAFT" }) },
      ].filter((t) => t.n > 0),
    [openReports, isAdmin, reviewCount, totals, returnedCount, brokenPackages, flagCount, draftCount, go, showQuestions],
  );

  const actions: { label: string; icon: LucideIcon; act: () => void }[] = isAdmin
    ? [
        { label: "Tulis Soal", icon: PenLine, act: onNewQuestion },
        { label: "Pantau Tryout", icon: Activity, act: () => go("sessions") },
        { label: "Pesanan", icon: Receipt, act: () => go("orders") },
        { label: "Pantau SEO", icon: Search, act: () => go("seo") },
        { label: "Insight AI", icon: MessageSquareText, act: () => go("chatInsights") },
        { label: "Paket", icon: Layers, act: () => go("packages") },
      ]
    : [
        { label: "Tulis Soal", icon: PenLine, act: onNewQuestion },
        { label: "Impor Soal", icon: Upload, act: onImport },
        { label: "Tinjauan", icon: ClipboardCheck, act: () => go("review") },
        { label: "Paket", icon: Layers, act: () => go("packages") },
        { label: "Laporan", icon: Flag, act: () => go("quality") },
        { label: "Analisis", icon: ChartNoAxesColumn, act: () => go("analysis") },
      ];

  // Admin 14-day series for Invowise/Finexy column chart
  const chartPoints = useMemo(() => {
    if (chartMetric === "revenue") {
      const days = totals?.daily ?? [];
      return days.slice(-10).map((d) => ({
        key: d.date,
        label: fmtShortDay(d.date),
        value: d.revenueIdr,
        display: `Rp${num(d.revenueIdr)}`,
      }));
    }
    const days = analytics?.daily ?? [];
    return days.slice(-10).map((d) => ({
      key: d.date,
      label: fmtShortDay(d.date),
      value: d.uniqueVisitors,
      display: `${num(d.uniqueVisitors)} pengunjung`,
    }));
  }, [chartMetric, totals, analytics]);

  const maxChartVal = useMemo(() => Math.max(1, ...chartPoints.map((p) => p.value)), [chartPoints]);
  const avgChartVal = useMemo(() => {
    if (!chartPoints.length) return 0;
    return Math.round(chartPoints.reduce((s, p) => s + p.value, 0) / chartPoints.length);
  }, [chartPoints]);
  const activeIdx = selectedBarIdx !== null && chartPoints[selectedBarIdx] ? selectedBarIdx : chartPoints.length - 1;
  const activePoint = chartPoints[activeIdx] ?? null;

  const maxCatTotal = useMemo(() => Math.max(1, ...categoryStats.map((c) => c.total)), [categoryStats]);

  const kpiCards: {
    label: string;
    value: string;
    badge: string;
    badgeTone: "hero" | "emerald" | "neutral" | "crimson";
    icon: LucideIcon;
    hero?: boolean;
    onClick: () => void;
  }[] = isAdmin
    ? [
        {
          label: "Total Pendapatan",
          value: `Rp${num(totals?.revenueIdr ?? 0)}`,
          badge: `${num(totals?.count.PAID ?? 0)} pesanan lunas`,
          badgeTone: "hero",
          icon: Wallet,
          hero: true,
          onClick: () => go("orders"),
        },
        {
          label: "Peserta Terdaftar",
          value: num(regularUsers),
          badge: `${num(paidUsers)} akun berbayar`,
          badgeTone: "emerald",
          icon: Users,
          onClick: () => go("users"),
        },
        {
          label: "Pengunjung Hari Ini",
          value: num(analytics?.todayUnique ?? 0),
          badge: `${num(analytics?.last7dUnique ?? 0)} dalam 7 hari`,
          badgeTone: "neutral",
          icon: ChartNoAxesColumn,
          onClick: () => go("analytics"),
        },
        {
          label: "Bank Soal Tayang",
          value: num(publishedCount),
          badge: `dari ${num(questionCount)} soal`,
          badgeTone: "neutral",
          icon: BookOpen,
          onClick: () => go("questions"),
        },
      ]
    : [
        {
          label: "Bank Soal Tayang",
          value: num(publishedCount),
          badge: `dari ${num(questionCount)} soal`,
          badgeTone: "hero",
          icon: BookOpen,
          hero: true,
          onClick: () => go("questions"),
        },
        {
          label: "Menunggu Tinjauan",
          value: num(reviewCount),
          badge: returnedCount > 0 ? `${num(returnedCount)} perlu revisi` : "antrean bersih",
          badgeTone: returnedCount > 0 ? "crimson" : "emerald",
          icon: ClipboardCheck,
          onClick: () => go("review"),
        },
        {
          label: "Paket Tryout Aktif",
          value: num(publishedPackages),
          badge: `dari ${num(packageCount)} paket`,
          badgeTone: "neutral",
          icon: Layers,
          onClick: () => go("packages"),
        },
        {
          label: "Laporan Selesai",
          value: num(summary.completedReports),
          badge: openReports > 0 ? `${num(openReports)} masih terbuka` : "semua beres",
          badgeTone: openReports > 0 ? "crimson" : "emerald",
          icon: Flag,
          onClick: () => go("quality"),
        },
      ];

  return (
    <div className="space-y-4">
      {/* Row 1: Finexy-inspired Compact 4-Card Bento KPI Strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          if (card.hero) {
            return (
              <button
                key={card.label}
                type="button"
                onClick={card.onClick}
                className="group relative overflow-hidden rounded-[18px] bg-gradient-to-br from-maroon-600 via-maroon-700 to-maroon-700 p-4 text-left text-white shadow-[0_14px_28px_-16px_rgba(166,51,60,0.5)] transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div
                  aria-hidden
                  className="pointer-events-none absolute -top-8 -right-8 size-28 rounded-full bg-white/15 blur-2xl"
                />
                <div className="relative flex items-center justify-between gap-2">
                  <span className="text-[12px] font-medium text-white/90">{card.label}</span>
                  <span className="inline-flex size-8 items-center justify-center rounded-lg bg-white/15 text-white backdrop-blur-sm">
                    <Icon aria-hidden className="size-3.5" />
                  </span>
                </div>
                <p className="relative mt-2.5 text-[22px] font-semibold leading-tight tracking-[-0.025em] tabular-nums">
                  {card.value}
                </p>
                <div className="relative mt-2.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium text-white">
                    {card.badge}
                  </span>
                  <ArrowUpRight
                    aria-hidden
                    className="size-3.5 text-white/75 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </div>
              </button>
            );
          }

          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="group rounded-[18px] border border-black/[0.05] bg-white p-4 text-left shadow-[0_6px_20px_-16px_rgba(15,23,42,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:border-black/[0.1]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-slate-500">{card.label}</span>
                <span className="inline-flex size-8 items-center justify-center rounded-lg bg-surface text-slate-900 transition-colors group-hover:bg-maroon-600 group-hover:text-white">
                  <Icon aria-hidden className="size-3.5" />
                </span>
              </div>
              <p className="mt-2.5 text-[22px] font-semibold leading-tight tracking-[-0.025em] text-slate-900 tabular-nums">
                {card.value}
              </p>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    card.badgeTone === "emerald"
                      ? "bg-emerald-50 text-emerald-700"
                      : card.badgeTone === "crimson"
                        ? "bg-maroon-50 text-maroon-600"
                        : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {card.badge}
                </span>
                <ArrowUpRight
                  aria-hidden
                  className="size-3.5 text-slate-400 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-slate-900"
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Row 2: Main Interactive Chart (Invowise/Finexy Style) + Priority Queue & Quick Actions */}
      <div className="grid items-stretch gap-4 xl:grid-cols-[1.65fr_1fr]">
        {/* Left: Interactive Rounded Column Chart */}
        {isAdmin ? (
          <section className="flex flex-col justify-between rounded-[20px] border border-black/[0.05] bg-white p-5 shadow-[0_6px_20px_-16px_rgba(15,23,42,0.12)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-slate-900">
                  {chartMetric === "visitors" ? "Tren Pengunjung Harian" : "Tren Pendapatan Harian"}
                </h2>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="text-[22px] font-semibold tracking-[-0.025em] text-slate-900 tabular-nums">
                    {chartMetric === "visitors"
                      ? num(analytics?.last7dUnique ?? 0)
                      : `Rp${num(totals?.revenueIdr ?? 0)}`}
                  </span>
                  <span className="text-[12.5px] font-medium text-slate-500">
                    {chartMetric === "visitors" ? "unik 7 hari terakhir" : "akumulasi lunas"}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 rounded-full bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setChartMetric("visitors");
                    setSelectedBarIdx(null);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-all ${
                    chartMetric === "visitors"
                      ? "bg-maroon-600 text-white shadow-sm"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  Pengunjung
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChartMetric("revenue");
                    setSelectedBarIdx(null);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-all ${
                    chartMetric === "revenue"
                      ? "bg-maroon-600 text-white shadow-sm"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  Pendapatan
                </button>
              </div>
            </div>

            {chartPoints.length === 0 ? (
              <div className="mt-6 flex h-[220px] items-center justify-center rounded-2xl bg-slate-50 text-[13px] text-slate-500">
                Belum ada data harian untuk ditampilkan.
              </div>
            ) : (
              <div className="mt-6">
                <div className="relative h-[220px] pt-8">
                  {/* Dashed average reference line */}
                  {avgChartVal > 0 && (
                    <div
                      aria-hidden
                      className="pointer-events-none absolute right-0 left-0 border-t border-dashed border-maroon-600/35"
                      style={{
                        bottom: `${Math.max(18, Math.min(88, Math.round((avgChartVal / maxChartVal) * 78) + 12))}%`,
                      }}
                    />
                  )}

                  <div className="grid h-full grid-cols-10 items-end gap-1 sm:gap-3">
                    {chartPoints.map((pt, idx) => {
                      const active = idx === activeIdx;
                      const heightPct = Math.max(12, Math.round((pt.value / maxChartVal) * 100));
                      return (
                        <button
                          key={pt.key}
                          aria-label={`${pt.label}, ${pt.display}`}
                          aria-pressed={active}
                          type="button"
                          onMouseEnter={() => setSelectedBarIdx(idx)}
                          onFocus={() => setSelectedBarIdx(idx)}
                          onClick={() => setSelectedBarIdx(idx)}
                          className="group relative flex h-full flex-col items-center justify-end gap-2 focus:outline-none"
                        >
                          {active && (
                            <span className="pointer-events-none absolute -top-1 z-10 hidden whitespace-nowrap sm:block rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white shadow-md tabular-nums">
                              {chartMetric === "revenue" ? fmtCompactRp(pt.value) : num(pt.value)}
                            </span>
                          )}
                          <div className="flex h-[155px] w-full items-end">
                            <div
                              style={{
                                height: `${heightPct}%`,
                                ...(active ? HATCH_ACTIVE_STYLE : HATCH_STYLE),
                              }}
                              className={`w-full rounded-t-[12px] rounded-b-[6px] transition-all duration-200 ${
                                active
                                  ? "bg-maroon-600 shadow-[0_10px_22px_-8px_rgba(166,51,60,0.55)]"
                                  : "bg-slate-200 group-hover:bg-[#DCE1E8]"
                              }`}
                            />
                          </div>
                          <span
                            className={`text-[10.5px] font-medium tabular-nums ${
                              active ? "rounded-md bg-maroon-50 px-0.5 py-0.5 text-maroon-600 sm:px-1.5" : "text-slate-400"
                            }`}
                          >
                            <span className="sm:hidden">{pt.label.split(" ")[0]}</span>
                            <span className="hidden sm:inline">{pt.label}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Crisp Detail Footer */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.05] pt-3.5 text-[12.5px]">
                  <div className="flex items-center gap-2 text-slate-600">
                    <span className="size-2 rounded-full bg-maroon-600" />
                    <span>
                      {activePoint ? (
                        <>
                          <strong className="font-semibold text-slate-900">{activePoint.label}</strong> ·{" "}
                          <span className="tabular-nums">{activePoint.display}</span>
                        </>
                      ) : (
                        "Pilih batang untuk detail"
                      )}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => go(chartMetric === "visitors" ? "analytics" : "orders")}
                    className="inline-flex items-center gap-1 font-medium text-slate-900 transition-colors hover:text-maroon-600"
                  >
                    Lihat rincian <ChevronRight aria-hidden className="size-3.5" />
                  </button>
                </div>
              </div>
            )}
          </section>
        ) : (
          /* Editor Primary Visual: Bank Soal Composition Column Chart */
          <section className="flex flex-col justify-between rounded-[20px] border border-black/[0.05] bg-white p-5 shadow-[0_6px_20px_-16px_rgba(15,23,42,0.12)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-slate-900">
                  Komposisi Bank Soal
                </h2>
                <p className="mt-0.5 text-[12.5px] text-slate-500">
                  Klik kategori untuk langsung memfilter daftar soal.
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11.5px] font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm bg-slate-900" /> Tayang
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm bg-slate-200" style={HATCH_STYLE} /> Draf / Tinjauan
                </span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-4 items-end gap-4 pt-4">
              {categoryStats.map((c, idx) => {
                const pubHeight = Math.max(8, Math.round((c.pub / maxCatTotal) * 165));
                const draftHeight = c.draft > 0 ? Math.max(8, Math.round((c.draft / maxCatTotal) * 165)) : 0;
                const isHighlight = idx === 0;
                return (
                  <button
                    key={c.category}
                    type="button"
                    onClick={() => showQuestions({ category: c.category })}
                    className="group flex flex-col items-center gap-2.5 focus:outline-none"
                  >
                    <span className="text-[12px] font-semibold text-slate-900 tabular-nums">
                      {num(c.pub)}
                      <span className="font-normal text-slate-400">/{num(c.total)}</span>
                    </span>
                    <div className="flex h-[175px] w-full max-w-[84px] flex-col justify-end gap-1">
                      {draftHeight > 0 && (
                        <div
                          style={{ height: `${draftHeight}px`, ...HATCH_STYLE }}
                          className="w-full rounded-t-[12px] rounded-b-[4px] bg-[#E5E7EB] transition-colors group-hover:bg-[#D1D5DB]"
                        />
                      )}
                      <div
                        style={{ height: `${pubHeight}px`, ...(isHighlight ? HATCH_ACTIVE_STYLE : {}) }}
                        className={`w-full rounded-[12px] transition-all ${
                          isHighlight
                            ? "bg-maroon-600 shadow-[0_10px_22px_-8px_rgba(166,51,60,0.45)]"
                            : "bg-slate-900 group-hover:bg-maroon-600"
                        }`}
                      />
                    </div>
                    <span className="rounded-lg bg-surface px-2.5 py-1 text-[12px] font-semibold text-slate-900 transition-colors group-hover:bg-maroon-600 group-hover:text-white">
                      {c.category}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Right Column: Priority Queue + Quick Actions */}
        <div className="flex flex-col gap-4">
          <section className="flex-1 rounded-[20px] border border-black/[0.05] bg-white p-4.5 shadow-[0_6px_20px_-16px_rgba(15,23,42,0.12)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-slate-900">Perlu Ditangani</h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                  todo.length > 0 ? "bg-maroon-50 text-maroon-600" : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {todo.length > 0 ? `${todo.length} item` : "Beres"}
              </span>
            </div>

            {summary.flagCount === undefined && (
              <button className="mt-3 text-xs text-slate-600 underline" onClick={() => go("analysis")}>
                Buka analisis soal untuk melihat hasil terbaru
              </button>
            )}
            {todo.length === 0 ? (
              <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-emerald-50/70 px-4 py-3.5 text-[13px] font-medium text-emerald-800">
                <CircleCheck aria-hidden className="size-4.5 shrink-0 text-emerald-600" />
                Semua antrean operasional sudah selesai.
              </div>
            ) : (
              <ul className="mt-3.5 space-y-1.5">
                {todo.map((t) => (
                  <li key={t.label}>
                    <button
                      type="button"
                      onClick={t.act}
                      className="group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-surface"
                    >
                      <span
                        className={`inline-flex h-7 min-w-8 shrink-0 items-center justify-center rounded-lg px-2 text-[12px] font-semibold tabular-nums ${
                          t.urgent ? "bg-maroon-50 text-maroon-600" : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {num(t.n)}
                      </span>
                      <span className="flex-1 text-[13px] font-medium text-slate-700 group-hover:text-slate-900">
                        {t.label}
                      </span>
                      <ChevronRight
                        aria-hidden
                        className="size-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-900"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-[20px] border border-black/[0.05] bg-white p-4.5 shadow-[0_6px_20px_-16px_rgba(15,23,42,0.12)]">
            <h2 className="text-[14.5px] font-semibold tracking-[-0.015em] text-slate-900">Aksi Cepat</h2>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {actions.map(({ label, icon: Icon, act }) => (
                <button
                  key={label}
                  type="button"
                  onClick={act}
                  className="group flex flex-col items-center gap-1.5 rounded-xl bg-slate-50 px-2 py-3 transition-all hover:bg-slate-900"
                >
                  <span className="inline-flex size-8 items-center justify-center rounded-lg bg-white text-slate-900 shadow-xs transition-colors group-hover:bg-white/15 group-hover:text-white">
                    <Icon aria-hidden className="size-3.5" />
                  </span>
                  <span className="text-[11px] font-medium text-slate-700 group-hover:text-white">{label}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Row 3: Recent Activities Tables (Admin) or Category Progress Breakdown (Editor) */}
      {isAdmin ? (
        <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-2">
          {/* Pesanan Terbaru */}
          <section className="rounded-[20px] border border-black/[0.05] bg-white p-4 sm:p-5 shadow-[0_6px_20px_-16px_rgba(15,23,42,0.12)]">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <div>
                <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-slate-900">Pesanan Terbaru</h2>
                <p className="text-[12px] text-slate-500">Transaksi pembelian paket terakhir</p>
              </div>
              <button
                type="button"
                onClick={() => go("orders")}
                className="inline-flex items-center gap-1 rounded-xl bg-surface px-3 py-1.5 text-[12px] font-medium text-slate-900 transition-colors hover:bg-slate-200"
              >
                Semua <ChevronRight aria-hidden className="size-3.5" />
              </button>
            </div>

            {orders.length === 0 ? (
              <p className="rounded-2xl bg-slate-50 px-4 py-8 text-center text-[13px] text-slate-500">
                Belum ada pesanan masuk.
              </p>
            ) : (
              <div className="divide-y divide-black/[0.05]">
                {orders.slice(0, 6).map((o) => (
                  <div key={o.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                      <UserAvatar name={o.userName} size="sm" />
                      <div className="min-w-0">
                        <p className="[overflow-wrap:anywhere] sm:truncate text-[13.5px] font-medium text-slate-900">{o.userName}</p>
                        <p className="[overflow-wrap:anywhere] sm:truncate text-[12px] text-slate-500" suppressHydrationWarning>
                          {o.productName} · {relatif(o.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-0.5">
                      <span className="text-[13px] font-semibold text-slate-900 tabular-nums">
                        Rp{num(o.amountIdr)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                          o.status === "PAID"
                            ? "text-emerald-700"
                            : o.status === "PENDING"
                              ? "text-amber-700"
                              : "text-slate-500"
                        }`}
                      >
                        <span
                          className={`size-1.5 rounded-full ${
                            o.status === "PAID"
                              ? "bg-emerald-500"
                              : o.status === "PENDING"
                                ? "bg-amber-500"
                                : "bg-slate-400"
                          }`}
                        />
                        {ORDER_LABEL[o.status]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Hasil Tryout Terbaru */}
          <section className="rounded-[20px] border border-black/[0.05] bg-white p-4 sm:p-5 shadow-[0_6px_20px_-16px_rgba(15,23,42,0.12)]">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <div>
                <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-slate-900">Hasil Tryout Terbaru</h2>
                <p className="text-[12px] text-slate-500">Simulasi CAT yang baru diselesaikan peserta</p>
              </div>
              <button
                type="button"
                onClick={() => go("sessions")}
                className="inline-flex items-center gap-1 rounded-xl bg-surface px-3 py-1.5 text-[12px] font-medium text-slate-900 transition-colors hover:bg-slate-200"
              >
                Pantau Tryout <ChevronRight aria-hidden className="size-3.5" />
              </button>
            </div>

            {attempts.length === 0 ? (
              <p className="rounded-2xl bg-slate-50 px-4 py-8 text-center text-[13px] text-slate-500">
                Belum ada tryout yang selesai.
              </p>
            ) : (
              <div className="divide-y divide-black/[0.05]">
                {attempts.slice(0, 6).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => go("sessions")}
                    className="group flex w-full items-center justify-between gap-2 rounded-xl sm:gap-3 sm:px-2 py-3 text-left transition-colors hover:bg-slate-50"
                  >
                    <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                      <UserAvatar name={a.userName} size="sm" />
                      <div className="min-w-0">
                        <p className="[overflow-wrap:anywhere] sm:truncate text-[13.5px] font-medium text-slate-900 group-hover:text-maroon-600">{a.userName}</p>
                        <p className="[overflow-wrap:anywhere] sm:truncate text-[12px] text-slate-500 tabular-nums">
                          {a.examType === "SKB"
                            ? a.packageTitle
                            : `TWK ${a.scoreTwk} · TIU ${a.scoreTiu} · TKP ${a.scoreTkp}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <div className="flex flex-col items-end gap-0.5">
                        <span className="text-[14px] font-semibold text-slate-900 tabular-nums">{a.scoreTotal}</span>
                        {a.examType !== "SKB" && (
                          <span
                            className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                              a.passedPg ? "text-emerald-700" : "text-slate-500"
                            }`}
                          >
                            <span
                              className={`size-1.5 rounded-full ${a.passedPg ? "bg-emerald-500" : "bg-slate-400"}`}
                            />
                            {a.passedPg ? "Lolos PG" : "Belum PG"}
                          </span>
                        )}
                      </div>
                      <ChevronRight aria-hidden className="hidden size-4 text-slate-300 sm:block transition-transform group-hover:translate-x-0.5 group-hover:text-slate-900" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Editor Bottom Row: Caleido-style Category Progress Cards */
        <section className="rounded-[20px] border border-black/[0.05] bg-white p-5 shadow-[0_6px_20px_-16px_rgba(15,23,42,0.12)]">
          <div className="flex items-center justify-between gap-2 pb-4">
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-slate-900">
                Kesiapan Bank Soal per Kategori
              </h2>
              <p className="text-[12px] text-slate-500">Rasio soal tayang dibandingkan total bank soal</p>
            </div>
            <button
              type="button"
              onClick={() => go("questions")}
              className="inline-flex items-center gap-1 rounded-xl bg-surface px-3 py-1.5 text-[12px] font-medium text-slate-900 transition-colors hover:bg-slate-200"
            >
              Kelola Soal <ChevronRight aria-hidden className="size-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            {categoryStats.map((c) => (
              <button
                key={c.category}
                type="button"
                onClick={() => showQuestions({ category: c.category })}
                className="group rounded-2xl bg-slate-50 p-4 text-left transition-colors hover:bg-[#F1F3F6]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[13.5px] font-semibold text-slate-900">{c.category}</span>
                  <span className="text-[12px] font-semibold text-maroon-600 tabular-nums">{c.pct}%</span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-black/[0.06]">
                  <div
                    className="h-full rounded-full bg-maroon-600 transition-all duration-300"
                    style={{ width: `${c.pct}%` }}
                  />
                </div>
                <p className="mt-2.5 text-[12px] text-slate-500 tabular-nums">
                  <strong className="font-semibold text-slate-900">{num(c.pub)}</strong> tayang · {num(c.draft)} draf
                </p>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
