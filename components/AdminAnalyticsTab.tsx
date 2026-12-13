"use client";

import { useState } from "react";
import {
  Activity,
  ExternalLink,
  Eye,
  Globe,
  Monitor,
  RefreshCw,
  Smartphone,
  Tablet,
  TrendingUp,
  Users,
} from "lucide-react";
import type { VisitorAnalyticsSummary } from "@/lib/analytics/store";
import { num } from "@/lib/format";

type Props = {
  initialData: VisitorAnalyticsSummary;
};

const RANGE_OPTIONS = [
  { days: 7, label: "7 Hari" },
  { days: 14, label: "14 Hari" },
  { days: 30, label: "30 Hari" },
] as const;

export function AdminAnalyticsTab({ initialData }: Props) {
  const [data, setData] = useState<VisitorAnalyticsSummary>(initialData);
  const [days, setDays] = useState<number>(initialData.days || 14);
  const [metric, setMetric] = useState<"unique" | "views">("unique");
  const [loading, setLoading] = useState(false);

  async function refresh(nextDays = days) {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/analytics?days=${nextDays}`, { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as VisitorAnalyticsSummary;
        setData(json);
        setDays(nextDays);
      }
    } finally {
      setLoading(false);
    }
  }

  const maxDaily = Math.max(
    1,
    ...data.daily.map((d) => (metric === "unique" ? d.uniqueVisitors : d.pageViews)),
  );
  const maxPageViews = Math.max(1, ...data.topPages.map((p) => p.views));
  const totalDeviceUsers = data.devices.mobile + data.devices.desktop + data.devices.tablet;
  const pct = (n: number) => (totalDeviceUsers > 0 ? Math.round((n / totalDeviceUsers) * 100) : 0);

  return (
    <div className="space-y-5">
      {/* Toolbar Rentang Waktu & Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] font-semibold text-slate-500">Rentang Data:</span>
          <div className="inline-flex rounded-xl bg-slate-100 p-0.5">
            {RANGE_OPTIONS.map((opt) => {
              const active = days === opt.days;
              return (
                <button
                  key={opt.days}
                  type="button"
                  disabled={loading}
                  onClick={() => void refresh(opt.days)}
                  className={`h-7 rounded-lg px-3 text-[12px] font-semibold transition-colors ${
                    active ? "bg-white text-ink shadow-2xs" : "text-slate-500 hover:text-ink"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <span className="hidden text-[11.5px] text-slate-400 sm:inline">
            · Zona waktu WIB (bot &amp; halaman admin otomatis dikecualikan)
          </span>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void refresh(days)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw aria-hidden className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>{loading ? "Memuat..." : "Muat Ulang"}</span>
        </button>
      </div>

      {/* 4 KPI Utama */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-500">Aktif (5 Menit)</span>
            <span className="inline-flex size-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Activity aria-hidden className="size-4" />
            </span>
          </div>
          <p className="mt-3 text-[28px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums">
            {num(data.activeNow5m)}
          </p>
          <p className="mt-2 text-[12px] text-slate-500">Pengunjung unik aktif</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-500">Hari Ini (WIB)</span>
            <span className="inline-flex size-8 items-center justify-center rounded-xl bg-red-50 text-[#DC2626]">
              <Users aria-hidden className="size-4" />
            </span>
          </div>
          <p className="mt-3 text-[28px] font-bold leading-none tracking-[-0.03em] text-[#DC2626] tabular-nums">
            {num(data.todayUnique)}
          </p>
          <p className="mt-2 text-[12px] text-slate-500 tabular-nums">
            {num(data.todayViews)} tayangan halaman
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-500">7 Hari Terakhir</span>
            <span className="inline-flex size-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <TrendingUp aria-hidden className="size-4" />
            </span>
          </div>
          <p className="mt-3 text-[28px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums">
            {num(data.last7dUnique)}
          </p>
          <p className="mt-2 text-[12px] text-slate-500 tabular-nums">
            {num(data.last7dViews)} tayangan halaman
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-500">30 Hari Terakhir</span>
            <span className="inline-flex size-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Eye aria-hidden className="size-4" />
            </span>
          </div>
          <p className="mt-3 text-[28px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums">
            {num(data.last30dUnique)}
          </p>
          <p className="mt-2 text-[12px] text-slate-500 tabular-nums">
            {num(data.allTimeViews)} total tayangan tercatat
          </p>
        </div>
      </div>

      {/* Grafik Tren Harian */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-ink">Tren Kunjungan Harian ({days} Hari)</h2>
            <p className="text-[12px] text-slate-500">
              Arahkan kursor ke batang grafik untuk melihat rincian pengunjung unik dan tayangan halaman.
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 p-0.5">
            <button
              type="button"
              onClick={() => setMetric("unique")}
              className={`h-7 rounded-lg px-3 text-[12px] font-semibold transition-colors ${
                metric === "unique" ? "bg-white text-ink shadow-2xs" : "text-slate-500 hover:text-ink"
              }`}
            >
              Pengunjung Unik
            </button>
            <button
              type="button"
              onClick={() => setMetric("views")}
              className={`h-7 rounded-lg px-3 text-[12px] font-semibold transition-colors ${
                metric === "views" ? "bg-white text-ink shadow-2xs" : "text-slate-500 hover:text-ink"
              }`}
            >
              Tayangan (Views)
            </button>
          </div>
        </div>

        <div className="mt-6">
          <div className="flex h-[210px] items-end gap-1.5 sm:gap-2">
            {data.daily.map((pt, idx) => {
              const val = metric === "unique" ? pt.uniqueVisitors : pt.pageViews;
              const pctHeight = val > 0 ? Math.max(6, Math.round((val / maxDaily) * 100)) : 2;
              const isToday = idx === data.daily.length - 1;
              const showLabel =
                days <= 14 || idx === 0 || idx === data.daily.length - 1 || idx % 5 === 0;

              return (
                <div
                  key={pt.date}
                  className="group relative flex h-full flex-1 flex-col items-center justify-end"
                >
                  {/* Hover Tooltip */}
                  <div className="pointer-events-none absolute -top-12 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#0F172A] px-2.5 py-1.5 text-[11px] text-white shadow-lg group-hover:block">
                    <p className="font-semibold">{pt.label}</p>
                    <p className="text-slate-300 tabular-nums">
                      {num(pt.uniqueVisitors)} unik · {num(pt.pageViews)} views
                    </p>
                  </div>

                  <div className="flex h-[175px] w-full items-end">
                    <div
                      style={{ height: `${pctHeight}%` }}
                      className={`w-full rounded-t-md transition-colors ${
                        val === 0
                          ? "bg-slate-100"
                          : isToday
                            ? "bg-[#DC2626] group-hover:bg-[#B91C1C]"
                            : "bg-[#0F172A]/80 group-hover:bg-[#DC2626]"
                      }`}
                    />
                  </div>
                  <span
                    className={`mt-2 truncate text-[10px] tabular-nums ${
                      isToday ? "font-semibold text-[#DC2626]" : "text-slate-400"
                    }`}
                  >
                    {showLabel ? pt.label : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Grid Bawah: Halaman Populer + Sumber Trafik & Perangkat */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Top Pages */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-ink">Halaman Paling Ramai</h2>
              <p className="text-[12px] text-slate-500">Top 10 halaman dalam {days} hari terakhir</p>
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Unik / Tayangan
            </span>
          </div>

          {data.topPages.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-[13px] text-slate-500">
              Belum ada data kunjungan pada rentang ini. Kunjungan halaman publik akan otomatis tercatat secara real-time.
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {data.topPages.map((pg, idx) => {
                const widthPct = Math.max(4, Math.round((pg.views / maxPageViews) * 100));
                return (
                  <div key={pg.path} className="space-y-1">
                    <div className="flex items-center justify-between gap-3 text-[12.5px]">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="w-4 shrink-0 font-mono text-[11px] text-slate-400">
                          {idx + 1}.
                        </span>
                        <a
                          href={pg.path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-w-0 items-center gap-1 truncate font-medium text-ink hover:text-[#DC2626]"
                        >
                          <span className="truncate font-mono text-[12px]">{pg.path}</span>
                          <ExternalLink aria-hidden className="size-3 shrink-0 text-slate-400" />
                        </a>
                      </div>
                      <span className="shrink-0 text-[12px] tabular-nums text-slate-600">
                        <strong className="font-semibold text-ink">{num(pg.uniqueVisitors)}</strong>
                        <span className="mx-1 text-slate-300">/</span>
                        {num(pg.views)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full rounded-full bg-[#0F172A]/75"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Referrers & Devices */}
        <div className="space-y-5 lg:col-span-5">
          {/* Referrer */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Globe aria-hidden className="size-4 text-slate-500" />
              <h2 className="text-[15px] font-semibold text-ink">Sumber Trafik</h2>
            </div>
            <p className="mt-0.5 text-[12px] text-slate-500">Asal kunjungan eksternal ({days} hari)</p>

            {data.topReferrers.length === 0 ? (
              <p className="mt-5 text-[12.5px] text-slate-400">Belum ada data referrer tercatat.</p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {data.topReferrers.map((ref) => (
                  <li key={ref.source} className="flex items-center justify-between py-2.5 text-[13px]">
                    <span className="truncate font-medium text-ink">{ref.source}</span>
                    <span className="shrink-0 text-[12px] tabular-nums text-slate-500">
                      <strong className="font-semibold text-ink">{num(ref.uniqueVisitors)}</strong> unik ·{" "}
                      {num(ref.views)} views
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Device Breakdown */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
            <h2 className="text-[15px] font-semibold text-ink">Perangkat Pengunjung</h2>
            <p className="mt-0.5 text-[12px] text-slate-500">Distribusi pengunjung unik ({days} hari)</p>

            {totalDeviceUsers === 0 ? (
              <p className="mt-5 text-[12.5px] text-slate-400">Belum ada data perangkat tercatat.</p>
            ) : (
              <>
                <div className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  {data.devices.mobile > 0 && (
                    <div
                      style={{ width: `${pct(data.devices.mobile)}%` }}
                      className="h-full bg-[#DC2626]"
                      title={`Mobile: ${pct(data.devices.mobile)}%`}
                    />
                  )}
                  {data.devices.desktop > 0 && (
                    <div
                      style={{ width: `${pct(data.devices.desktop)}%` }}
                      className="h-full bg-[#0F172A]"
                      title={`Desktop: ${pct(data.devices.desktop)}%`}
                    />
                  )}
                  {data.devices.tablet > 0 && (
                    <div
                      style={{ width: `${pct(data.devices.tablet)}%` }}
                      className="h-full bg-slate-400"
                      title={`Tablet: ${pct(data.devices.tablet)}%`}
                    />
                  )}
                </div>

                <div className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2">
                  <div className="rounded-xl bg-slate-50 px-2.5 py-2 sm:px-3 sm:py-2.5">
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 sm:gap-1.5">
                      <Smartphone aria-hidden className="size-3.5 shrink-0 text-[#DC2626]" />
                      <span className="truncate">Mobile</span>
                    </div>
                    <p className="mt-1 text-[15px] font-bold text-ink tabular-nums sm:text-[16px]">
                      {pct(data.devices.mobile)}%
                    </p>
                    <p className="text-[11px] text-slate-400 tabular-nums">{num(data.devices.mobile)} unik</p>
                  </div>

                  <div className="rounded-xl bg-slate-50 px-2.5 py-2 sm:px-3 sm:py-2.5">
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 sm:gap-1.5">
                      <Monitor aria-hidden className="size-3.5 shrink-0 text-[#0F172A]" />
                      <span className="truncate">Desktop</span>
                    </div>
                    <p className="mt-1 text-[15px] font-bold text-ink tabular-nums sm:text-[16px]">
                      {pct(data.devices.desktop)}%
                    </p>
                    <p className="text-[11px] text-slate-400 tabular-nums">{num(data.devices.desktop)} unik</p>
                  </div>

                  <div className="rounded-xl bg-slate-50 px-2.5 py-2 sm:px-3 sm:py-2.5">
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 sm:gap-1.5">
                      <Tablet aria-hidden className="size-3.5 shrink-0 text-slate-500" />
                      <span className="truncate">Tablet</span>
                    </div>
                    <p className="mt-1 text-[15px] font-bold text-ink tabular-nums sm:text-[16px]">
                      {pct(data.devices.tablet)}%
                    </p>
                    <p className="text-[11px] text-slate-400 tabular-nums">{num(data.devices.tablet)} unik</p>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
