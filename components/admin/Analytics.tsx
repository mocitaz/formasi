"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import type { VisitorAnalyticsSummary } from "@/lib/analytics/store";
import { num } from "@/lib/format";
import { Button, callApi, Empty, Panel, PanelHeader, Segmented, type Notify } from "./ui";
import { Figures } from "./Figures";

const RANGES = [
  { value: "7", label: "7 hari" },
  { value: "14", label: "14 hari" },
  { value: "30", label: "30 hari" },
] as const;
const DEVICES = [
  { key: "mobile", label: "Ponsel" },
  { key: "desktop", label: "Komputer" },
  { key: "tablet", label: "Tablet" },
] as const;

export function Analytics({ initial, notify }: { initial: VisitorAnalyticsSummary; notify: Notify }) {
  const [data, setData] = useState(initial);
  const [metric, setMetric] = useState<"unique" | "views">("unique");
  const [loading, setLoading] = useState(false);

  const load = async (days: number) => {
    setLoading(true);
    const r = await callApi<VisitorAnalyticsSummary>(`/api/admin/analytics?days=${days}`);
    setLoading(false);
    if (!r.ok) return notify(r.error, "error");
    setData(r.data);
  };

  const deviceTotal = data.devices.mobile + data.devices.desktop + data.devices.tablet;
  const topViews = Math.max(1, ...data.topPages.map((p) => p.views));

  return (
    <div className="space-y-6">
      <Figures
        items={[
          { label: "Sedang aktif", value: num(data.activeNow5m), note: "5 menit terakhir" },
          { label: "Hari ini", value: num(data.todayUnique), note: `${num(data.todayViews)} tayangan` },
          { label: "7 hari", value: num(data.last7dUnique), note: `${num(data.last7dViews)} tayangan` },
          { label: "30 hari", value: num(data.last30dUnique), note: `${num(data.last30dViews)} tayangan` },
        ]}
      />

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
          <h2 className="text-[15px] font-semibold text-ink">Kunjungan harian</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              label="Ukuran"
              value={metric}
              onChange={setMetric}
              options={[
                { value: "unique", label: "Pengunjung" },
                { value: "views", label: "Tayangan" },
              ]}
            />
            <Segmented label="Rentang" value={String(data.days) as "7" | "14" | "30"} disabled={loading} onChange={(v) => void load(Number(v))} options={RANGES} />
            <Button disabled={loading} onClick={() => void load(data.days)}>
              <RefreshCw aria-hidden className={`size-4 ${loading ? "animate-spin" : ""}`} /> Muat ulang
            </Button>
          </div>
        </div>
        <DailyChart data={data} metric={metric} />
      </Panel>

      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel>
          <PanelHeader title="Halaman teramai" desc={`${data.days} hari terakhir`} />
          {data.topPages.length === 0 ? (
            <Empty title="Belum ada kunjungan di rentang ini" />
          ) : (
            <table className="w-full table-fixed text-[13.5px]">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="py-2.5 pl-5 text-left font-medium">Halaman</th>
                  <th className="w-24 py-2.5 text-right font-medium">Pengunjung</th>
                  <th className="w-24 py-2.5 pr-5 text-right font-medium">Tayangan</th>
                </tr>
              </thead>
              <tbody>
                {data.topPages.map((p) => (
                  <tr key={p.path} className="border-t border-line">
                    <td className="py-2 pl-5">
                      <a href={p.path} target="_blank" rel="noopener noreferrer" className="block truncate text-ink hover:underline">
                        {p.path}
                      </a>
                      <span aria-hidden className="mt-1 block h-1 rounded-full bg-[#CBD5E1]" style={{ width: `${Math.max(2, (p.views / topViews) * 100)}%` }} />
                    </td>
                    <td className="text-right text-ink tabular-nums">{num(p.uniqueVisitors)}</td>
                    <td className="pr-5 text-right text-muted tabular-nums">{num(p.views)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
        <div className="space-y-6">
          <Panel>
            <PanelHeader title="Sumber kunjungan" />
            {data.topReferrers.length === 0 ? (
              <Empty title="Belum ada data" />
            ) : (
              <ul className="divide-y divide-line text-[13.5px]">
                {data.topReferrers.map((r) => (
                  <li key={r.source} className="flex justify-between gap-3 px-5 py-2.5">
                    <span className="truncate text-ink">{r.source === "Direct" ? "Langsung" : r.source}</span>
                    <span className="text-ink tabular-nums">{num(r.uniqueVisitors)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel>
            <PanelHeader title="Perangkat" />
            {deviceTotal === 0 ? (
              <Empty title="Belum ada data" />
            ) : (
              <ul className="space-y-3 px-5 py-4 text-[13.5px]">
                {DEVICES.map((d) => {
                  const pct = Math.round((data.devices[d.key] / deviceTotal) * 100);
                  return (
                    <li key={d.key}>
                      <div className="flex justify-between text-ink">
                        <span>{d.label}</span>
                        <span className="tabular-nums">
                          {pct}% <span className="text-muted">({num(data.devices[d.key])})</span>
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-[#F1F3F7]">
                        <div className="h-full rounded-full bg-[#0F172A]" style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>
      <p className="text-[13px] text-muted">Jam mengikuti WIB. Bot dan halaman admin tidak dihitung.</p>
    </div>
  );
}

export function DailyChart({ data, metric }: { data: VisitorAnalyticsSummary; metric: "unique" | "views" }) {
  const [active, setActive] = useState<number | null>(null);
  const values = data.daily.map((d) => (metric === "unique" ? d.uniqueVisitors : d.pageViews));
  const max = Math.max(...values, 0);
  if (max === 0) return <Empty title="Belum ada kunjungan di rentang ini" />;
  const shown = data.daily[active ?? data.daily.length - 1];
  const step = data.daily.length > 14 ? 5 : data.daily.length > 7 ? 2 : 1;

  return (
    <div className="px-5 pt-4 pb-3">
      <p className="text-[13.5px] text-muted tabular-nums" aria-live="polite">
        <span className="font-medium text-ink">{active === null ? `Hari ini, ${shown.label}` : shown.label}</span>: {num(shown.uniqueVisitors)} pengunjung, {num(shown.pageViews)} tayangan
      </p>
      <div className="mt-3 flex h-48 items-end gap-[3px] border-b border-slate-300 sm:gap-1.5" onMouseLeave={() => setActive(null)}>
        {data.daily.map((d, i) => (
          <button
            key={d.date}
            type="button"
            aria-label={`${d.label}: ${num(d.uniqueVisitors)} pengunjung, ${num(d.pageViews)} tayangan`}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            className="flex h-full flex-1 items-end justify-center"
          >
            <span
              className={`w-full max-w-6 rounded-t-[4px] ${active === i ? "bg-[#DC2626]" : "bg-[#0F172A]"}`}
              style={{ height: values[i] > 0 ? `${Math.max(2, (values[i] / max) * 100)}%` : 0 }}
            />
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex gap-[3px] text-[11px] text-muted sm:gap-1.5" aria-hidden>
        {data.daily.map((d, i) => (
          <span key={d.date} className="flex-1 text-center whitespace-nowrap">
            {(data.daily.length - 1 - i) % step === 0 ? d.label : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
