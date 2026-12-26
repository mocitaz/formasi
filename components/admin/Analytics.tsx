"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, CalendarRange, Files, Monitor, Smartphone, Tablet, Users } from "lucide-react";
import type { RecentVisitorEvent, VisitorAnalyticsSummary } from "@/lib/analytics/store";
import { num } from "@/lib/format";
import { ConversionPanel } from "./ConversionPanel";
import { CountList, PageHeader, StatCards } from "./page";
import { ReloadButton, useRefreshStatus } from "./Refresh";
import { callApi, Empty, Panel, SearchInput, Segmented, Select, Switch, type Notify } from "./ui";

const RANGES = [
  { value: "24h", label: "24 jam" },
  { value: "7", label: "7 hari" },
  { value: "14", label: "14 hari" },
  { value: "30", label: "30 hari" },
] as const;

type RangeValue = (typeof RANGES)[number]["value"];

const DEVICES = [
  { key: "mobile", label: "Ponsel", icon: Smartphone },
  { key: "desktop", label: "Komputer", icon: Monitor },
  { key: "tablet", label: "Tablet", icon: Tablet },
] as const;

function formatDeltaNote(current: number, previous: number, compareLabel: string, views: number): string {
  if (previous <= 0) return `${num(views)} tayangan`;
  const diff = Math.round(((current - previous) / previous) * 100);
  return diff === 0 ? `sama ${compareLabel}` : `${diff > 0 ? "naik" : "turun"} ${Math.abs(diff)}% ${compareLabel}`;
}

function sourceMeta(source: string) {
  const s = source.toLowerCase();
  return { label: s === "internal" ? "Pindah halaman" : s === "direct" ? "Langsung" : source };
}

type FeedFilter = "all" | "active" | "core" | "social";

const FEED_FILTERS: { value: FeedFilter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "active", label: "Aktif < 5 mnt" },
  { value: "core", label: "Tryout & Formasi" },
  { value: "social", label: "Dari Medsos" },
];

function titleCaseSlug(slug: string): string {
  return decodeURIComponent(slug)
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .slice(0, 36);
}

function describePagePath(rawPath: string): { label: string; group: string } {
  const p = rawPath.split("?")[0] || "/";
  if (p === "/") return { label: "Membuka Beranda", group: "Beranda" };
  if (p.startsWith("/cari")) return { label: "Mencari Formasi CPNS", group: "Formasi" };
  if (p.startsWith("/formasi/")) return { label: "Melihat Detail Formasi", group: "Formasi" };
  if (p === "/instansi") return { label: "Membuka Direktori Instansi", group: "Formasi" };
  if (p.startsWith("/instansi/")) {
    const slug = p.slice("/instansi/".length).split("/")[0];
    return { label: `Cek Instansi · ${titleCaseSlug(slug)}`, group: "Formasi" };
  }
  if (p.startsWith("/jurusan")) return { label: "Cek Formasi per Jurusan", group: "Formasi" };
  if (p.startsWith("/jabatan")) return { label: "Cek Formasi per Jabatan", group: "Formasi" };
  if (p.startsWith("/lokasi")) return { label: "Cek Formasi per Lokasi", group: "Formasi" };
  if (p.startsWith("/bandingkan")) return { label: "Membandingkan Formasi", group: "Formasi" };
  if (p.startsWith("/rekomendasi")) return { label: "Cek Rekomendasi Formasi", group: "Formasi" };
  if (p.startsWith("/padanan")) return { label: "Cek Padanan Kualifikasi Pendidikan", group: "Formasi" };
  if (p.startsWith("/tryout")) return { label: "Membuka Tryout CAT", group: "Tryout" };
  if (p.startsWith("/latihan")) return { label: "Latihan Soal Harian", group: "Tryout" };
  if (p.startsWith("/statistik")) return { label: "Memantau Statistik BKN", group: "Statistik" };
  if (p.startsWith("/informasi") || p.startsWith("/timeline")) return { label: "Cek Jadwal & Surat Edaran", group: "Informasi" };
  if (p.startsWith("/panduan")) return { label: "Membaca Panduan CPNS", group: "Panduan" };
  if (p.startsWith("/paket") || p.startsWith("/checkout")) return { label: "Melihat Paket / Checkout", group: "Paket" };
  if (p.startsWith("/dashboard")) return { label: "Membuka Dashboard Peserta", group: "Akun" };
  if (p.startsWith("/masuk") || p.startsWith("/daftar")) return { label: "Halaman Masuk / Daftar", group: "Akun" };
  if (p.startsWith("/sanggah")) return { label: "Buka Panduan Sanggah", group: "Informasi" };
  if (p.startsWith("/faq")) return { label: "Membuka Pusat Bantuan", group: "Informasi" };
  return { label: "Mengunjungi Halaman", group: "Lainnya" };
}

function isSocialReferrer(source: string): boolean {
  const s = source.toLowerCase();
  return /threads|instagram|tiktok|facebook|twitter|youtube|whatsapp|telegram|line/i.test(s);
}

function isCorePath(p: string): boolean {
  return /^\/(tryout|latihan|cari|formasi|instansi|jurusan|jabatan|lokasi|bandingkan|rekomendasi|padanan|statistik)/i.test(p);
}

function formatRelativeId(iso: string, refMs: number): string {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return "-";
  const diffSec = Math.max(0, Math.floor((refMs - ts) / 1000));
  if (diffSec < 45) return "Baru saja";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} mnt lalu`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} jam lalu`;
  const days = Math.floor(hrs / 24);
  return `${days} hr lalu`;
}

function formatWibClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return (
    new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }).format(d) + " WIB"
  );
}

/** Smooth cubic bezier SVG path through (x, y) points. */
function buildSmoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export function Analytics({ initial, notify }: { initial: VisitorAnalyticsSummary; notify: Notify }) {
  const [data, setData] = useState(initial);
  const [range, setRange] = useState<RangeValue>(String(initial.days) as RangeValue);
  const [metric, setMetric] = useState<"both" | "unique" | "views">("both");
  const [pageViewMode, setPageViewMode] = useState<"groups" | "urls">("groups");
  const [tab, setTab] = useState<"pages" | "sources" | "habits" | "conversion" | "feed">("pages");
  const [loading, setLoading] = useState(false);
  useRefreshStatus(loading);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>("all");
  const [pathQuery, setPathQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [liveRefresh, setLiveRefresh] = useState(false);

  const load = async (days: number, opts?: { silent?: boolean; forceRefresh?: boolean }) => {
    const silent = opts?.silent ?? false;
    const force = opts?.forceRefresh ? "&refresh=1" : "";
    if (!silent) setLoading(true);
    const r = await callApi<VisitorAnalyticsSummary>(`/api/admin/analytics?days=${days}${force}`);
    if (!silent) setLoading(false);
    if (!r.ok) {
      if (!silent) notify(r.error, "error");
      return;
    }
    setData(r.data);
  };

  const handleRangeChange = (next: RangeValue) => {
    setRange(next);
    if (next === "24h") return;
    const nextDays = Number(next);
    if (nextDays !== data.days) {
      void load(nextDays);
    }
  };

  useEffect(() => {
    if (!liveRefresh) return;
    const id = window.setInterval(() => {
      if (!document.hidden) void load(data.days, { silent: true });
    }, 60_000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveRefresh, data.days]);

  const recentFeed: RecentVisitorEvent[] = useMemo(() => data.recentActivity ?? [], [data.recentActivity]);
  const normalizedPathQuery = pathQuery.trim().toLowerCase();

  const filteredFeed = useMemo(() => {
    return recentFeed.filter((ev) => {
      if (selectedTag && ev.visitorTag !== selectedTag) return false;
      if (normalizedPathQuery && !ev.path.toLowerCase().includes(normalizedPathQuery)) return false;
      if (feedFilter === "active") return ev.isActive5m;
      if (feedFilter === "core") return isCorePath(ev.path);
      if (feedFilter === "social") return isSocialReferrer(ev.referrer);
      return true;
    });
  }, [recentFeed, feedFilter, selectedTag, normalizedPathQuery]);

  const refTimeMs = useMemo(() => new Date(data.generatedAt).getTime() || Date.now(), [data.generatedAt]);

  const deviceTotal = data.devices.mobile + data.devices.desktop + data.devices.tablet;
  const trueRangeViews = useMemo(
    () => Math.max(1, data.rangeViews || data.topPages.reduce((s, p) => s + p.views, 0)),
    [data.rangeViews, data.topPages],
  );
  const topGroups = useMemo(() => data.topPageGroups ?? [], [data.topPageGroups]);
  const totalRefVisitors = useMemo(
    () => Math.max(1, data.topReferrers.reduce((s, r) => s + r.uniqueVisitors, 0)),
    [data.topReferrers],
  );

  const today = formatDeltaNote(data.todayUnique, data.yesterdayUnique ?? 0, "vs kemarin", data.todayViews);
  const week = formatDeltaNote(data.last7dUnique, data.prev7dUnique ?? 0, "vs minggu lalu", data.last7dViews);
  const hourly = data.hourly ?? [];
  const busiest = Math.max(1, ...hourly.map((h) => h.uniqueVisitors));
  const share = (views: number) => `${Math.max(1, Math.round((views / trueRangeViews) * 100))}%`;
  const pageRows = pageViewMode === "groups"
    ? topGroups.map((g) => ({ key: g.group, label: <a href={g.samplePath} target="_blank" rel="noopener noreferrer" className="hover:text-maroon-700">{g.label}</a>, value: share(g.views), note: `${num(g.uniqueVisitors)} orang` }))
    : data.topPages.map((p) => ({ key: p.path, label: <a href={p.path} target="_blank" rel="noopener noreferrer" className="hover:text-maroon-700">{p.path}</a>, value: share(p.views), note: `${num(p.uniqueVisitors)} orang` }));

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <PageHeader title="Pengunjung" desc={data.activeNow5m ? `${num(data.activeNow5m)} orang sedang membuka situs` : "Tidak ada yang membuka situs dalam 5 menit terakhir"}>
        <ReloadButton busy={loading} stamp={data} onClick={() => void load(data.days, { forceRefresh: true })} />
        <label className="flex items-center gap-2 pl-2 text-[12.5px] text-slate-500">
          <Switch label="Segarkan otomatis tiap menit" checked={liveRefresh} onChange={setLiveRefresh} /> Otomatis
        </label>
      </PageHeader>

      <StatCards items={[
        { label: "Hari ini", value: num(data.todayUnique), note: today, icon: Users, tone: "blue" },
        { label: "7 hari", value: num(data.last7dUnique), note: week, icon: CalendarDays, tone: "green" },
        { label: "30 hari", value: num(data.last30dUnique), note: `${num(data.last30dViews)} tayangan`, icon: CalendarRange, tone: "violet" },
        { label: "Rata-rata", value: data.last30dUnique ? (data.last30dViews / data.last30dUnique).toFixed(1).replace(".", ",") : "–", note: "halaman per orang", icon: Files, tone: "amber" },
      ]} />

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 sm:px-6">
          <h2 className="text-[13.5px] font-semibold text-slate-900">Tren kunjungan</h2>
          <div className="flex gap-2">
            <Select aria-label="Yang dihitung" value={metric} onChange={(e) => setMetric(e.target.value as typeof metric)} className="w-32">
              <option value="both">Keduanya</option>
              <option value="unique">Orang</option>
              <option value="views">Tayangan</option>
            </Select>
            <Select aria-label="Rentang" value={range} disabled={loading} onChange={(e) => handleRangeChange(e.target.value as RangeValue)} className="w-28">
              {RANGES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </Select>
          </div>
        </div>
        <DailyChart data={data} metric={metric} mode={range === "24h" ? "hourly" : "daily"} />
      </Panel>

      <Panel>
        <div className="flex flex-wrap items-center gap-2 p-4 pb-3 sm:p-5 sm:pb-3">
          <Segmented label="Rincian kunjungan" value={tab} onChange={setTab} options={[
            { value: "pages", label: "Halaman" },
            { value: "sources", label: "Sumber" },
            { value: "habits", label: "Jam dan perangkat" },
            { value: "conversion", label: "Konversi" },
            { value: "feed", label: "Terbaru" },
          ]} />
          {tab === "pages" && (
            <div className="sm:ml-auto">
              <Select aria-label="Tampilan halaman" value={pageViewMode} onChange={(e) => setPageViewMode(e.target.value as typeof pageViewMode)} className="w-40">
                <option value="groups">Per fitur</option>
                <option value="urls">Per alamat</option>
              </Select>
            </div>
          )}
          {tab === "feed" && (
            <>
              <SearchInput value={pathQuery} onChange={setPathQuery} placeholder="Cari alamat halaman" className="w-full sm:ml-auto sm:w-56" />
              <Select aria-label="Saring kunjungan" value={feedFilter} onChange={(e) => setFeedFilter(e.target.value as FeedFilter)} className="w-44">
                {FEED_FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </Select>
            </>
          )}
        </div>

        {tab === "pages" && (pageRows.length === 0 ? <Empty title="Belum ada kunjungan" /> : (
          <div className="px-5 pb-5 sm:px-6">
            <p className="pb-1 text-[12.5px] text-slate-400">{num(trueRangeViews)} tayangan dalam {data.days} hari</p>
            <CountList rows={pageRows} />
          </div>
        ))}

        {tab === "sources" && (data.topReferrers.length === 0 ? <Empty title="Belum ada data sumber" /> : (
          <div className="px-5 pb-5 sm:px-6">
            <p className="pb-1 text-[12.5px] text-slate-400">Dari mana orang datang pertama kali</p>
            <CountList rows={data.topReferrers.map((r) => ({
              key: r.source, label: sourceMeta(r.source).label, note: `${num(r.uniqueVisitors)} orang`,
              value: `${Math.max(1, Math.round((r.uniqueVisitors / totalRefVisitors) * 100))}%`,
            }))} />
          </div>
        ))}

        {tab === "habits" && (
          <div className="grid gap-x-12 gap-y-8 px-5 pt-3 pb-7 sm:px-6 lg:grid-cols-2">
            <section>
              <h2 className="text-[13.5px] font-semibold text-slate-900">Jam ramai</h2>
              <p className="mt-0.5 text-[12.5px] text-slate-500">Orang per jam, 24 jam terakhir (WIB)</p>
              {hourly.length === 0 ? <Empty title="Belum ada data per jam" /> : (
                <>
                  <div className="mt-5 flex h-40 items-end gap-1 border-b border-slate-100">
                    {hourly.map((h) => (
                      <span key={h.hourKey} title={`${h.label} · ${num(h.uniqueVisitors)} orang`} className="flex h-full min-w-0 flex-1 items-end">
                        <span className={`w-full rounded-t ${h.uniqueVisitors ? "bg-maroon-600" : "bg-slate-200"}`} style={{ height: `${h.uniqueVisitors ? Math.max(6, (h.uniqueVisitors / busiest) * 100) : 1}%` }} />
                      </span>
                    ))}
                  </div>
                  <div className="mt-2 flex justify-between text-[11.5px] text-slate-400">
                    {[0, 6, 12, 18, hourly.length - 1].map((i) => <span key={i}>{hourly[i]?.label}</span>)}
                  </div>
                </>
              )}
            </section>
            <section>
              <h2 className="text-[13.5px] font-semibold text-slate-900">Perangkat</h2>
              <p className="mt-0.5 text-[12.5px] text-slate-500">{num(deviceTotal)} kunjungan dalam {data.days} hari</p>
              {deviceTotal === 0 ? <Empty title="Belum ada data perangkat" /> : (
                <CountList className="mt-2" rows={DEVICES.map(({ key, label, icon: Icon }) => ({
                  key, label: <span className="inline-flex items-center gap-2"><Icon aria-hidden size={15} className="text-slate-400" />{label}</span>,
                  note: num(data.devices[key]), value: `${Math.round((data.devices[key] / deviceTotal) * 100)}%`,
                }))} />
              )}
            </section>
          </div>
        )}

        {tab === "conversion" && <ConversionPanel data={data.conversion} days={data.days} local={data.storageMode === "local"} />}

        {tab === "feed" && (
          <div className="px-4 pb-4 sm:px-5">
            {selectedTag && (
              <p className="mb-2 flex items-center justify-between gap-3 rounded-lg bg-surface px-3 py-2.5 text-[12.5px] text-slate-600">
                <span>Jejak <b className="font-semibold text-slate-900">Tamu {selectedTag}</b> · {num(filteredFeed.length)} halaman</span>
                <button type="button" onClick={() => setSelectedTag(null)} className="font-medium text-maroon-600 hover:underline">Tampilkan semua</button>
              </p>
            )}
            {filteredFeed.length === 0 ? <Empty title="Tidak ada kunjungan yang cocok" /> : (
              <ul className="max-h-[560px] divide-y divide-slate-100 overflow-y-auto">
                {filteredFeed.map((ev, i) => (
                  <li key={`${ev.visitorTag}-${ev.createdAt}-${i}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-3 py-3 text-[12.5px] text-slate-500 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,.8fr)_8rem_6rem_6.5rem]">
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] text-slate-900">{describePagePath(ev.path).label}</span>
                      <a href={ev.path} target="_blank" rel="noreferrer" className="block truncate text-[12px] text-slate-400 hover:text-maroon-700">{ev.path}</a>
                    </span>
                    <span className="hidden truncate lg:block">{sourceMeta(ev.referrer).label}</span>
                    <button type="button" title="Lihat jejak tamu ini" onClick={() => setSelectedTag((t) => (t === ev.visitorTag ? null : ev.visitorTag))} className="hidden truncate text-left hover:text-maroon-700 hover:underline lg:block">Tamu {ev.visitorTag}</button>
                    <span className="hidden lg:block">{DEVICES.find((d) => d.key === ev.device)?.label ?? "Komputer"}</span>
                    <time dateTime={ev.createdAt} title={formatWibClock(ev.createdAt)} className={`text-right text-[12px] ${ev.isActive5m ? "text-emerald-700" : "text-slate-400"}`}>{formatRelativeId(ev.createdAt, refTimeMs)}</time>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Panel>
    </div>
  );
}

export function DailyChart({
  data,
  metric,
  mode = "daily",
}: {
  data: VisitorAnalyticsSummary;
  metric: "both" | "unique" | "views";
  mode?: "daily" | "hourly";
}) {
  const [active, setActive] = useState<number | null>(null);
  // Lebar gambar mengikuti panel, jadi grafik penuh di layar lebar dan teksnya tidak mengecil di HP
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(760);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new ResizeObserver(([entry]) => setW(Math.max(280, Math.round(entry.contentRect.width))));
    watch.observe(el);
    return () => watch.disconnect();
    // Kotaknya baru ada setelah rentang yang dipilih berisi data
  }, [data, mode]);

  const series = useMemo(() => {
    if (mode === "hourly") {
      return (data.hourly ?? []).map((h) => ({
        key: h.hourKey,
        label: h.label,
        uniqueVisitors: h.uniqueVisitors,
        pageViews: h.pageViews,
      }));
    }
    return data.daily.map((d) => ({
      key: d.date,
      label: d.label,
      uniqueVisitors: d.uniqueVisitors,
      pageViews: d.pageViews,
    }));
  }, [data.daily, data.hourly, mode]);

  const hasData = series.some((d) => d.uniqueVisitors > 0 || d.pageViews > 0);
  if (!hasData || series.length === 0) return <Empty title="Belum ada kunjungan di rentang ini" />;

  const H = 220;
  const PAD_L = 42;
  const PAD_R = 16;
  const PAD_T = 18;
  const PAD_B = 26;
  const chartW = W - PAD_L - PAD_R;
  const chartH = H - PAD_T - PAD_B;

  const showUnique = metric === "both" || metric === "unique";
  const showViews = metric === "both" || metric === "views";

  const maxVal = Math.max(
    4,
    ...series.map((d) => Math.max(showUnique ? d.uniqueVisitors : 0, showViews ? d.pageViews : 0)),
  );
  const niceMax = Math.ceil(maxVal / 5) * 5;

  const xAt = (i: number) =>
    series.length === 1 ? PAD_L + chartW / 2 : PAD_L + (i / (series.length - 1)) * chartW;
  const yAt = (v: number) => PAD_T + chartH - (v / niceMax) * chartH;

  const uniquePts = series.map((d, i) => ({ x: xAt(i), y: yAt(d.uniqueVisitors) }));
  const viewsPts = series.map((d, i) => ({ x: xAt(i), y: yAt(d.pageViews) }));

  const uniqueLine = buildSmoothPath(uniquePts);
  const viewsLine = buildSmoothPath(viewsPts);
  const baselineY = PAD_T + chartH;

  const primaryPts = showUnique ? uniquePts : viewsPts;
  const primaryLine = showUnique ? uniqueLine : viewsLine;
  const primaryArea = `${primaryLine} L ${primaryPts[primaryPts.length - 1].x.toFixed(1)} ${baselineY} L ${primaryPts[0].x.toFixed(1)} ${baselineY} Z`;

  const safeActive = active !== null && active < series.length ? active : null;
  const activeIdx = safeActive ?? series.length - 1;
  const shown = series[activeIdx];
  const activeX = xAt(activeIdx);
  const activeYPct = Math.min(100, Math.max(0, (activeX / W) * 100));

  const totalUnique = series.reduce((s, d) => s + d.uniqueVisitors, 0);
  const totalViews = series.reduce((s, d) => s + d.pageViews, 0);
  const avgUnique = Math.round(totalUnique / series.length);
  const peakPoint = series.reduce((best, d) => (d.uniqueVisitors > best.uniqueVisitors ? d : best), series[0]);
  const pagesPerVisitor = shown.uniqueVisitors > 0 ? (shown.pageViews / shown.uniqueVisitors).toFixed(1) : "0.0";
  const step = Math.max(1, Math.ceil(series.length / Math.max(2, Math.floor(chartW / 64))));

  return (
    <div className="px-5 pt-4 pb-5 sm:px-6">
      {/* Legend + Live Active Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[12.5px]">
        <div className="flex flex-wrap items-center gap-4">
          {showUnique && (
            <span className="inline-flex items-center gap-2 font-medium text-slate-900">
              <span className="size-2.5 rounded-full bg-maroon-600" />
              Orang: <strong className="tabular-nums">{num(shown.uniqueVisitors)}</strong>
            </span>
          )}
          {showViews && (
            <span className="inline-flex items-center gap-2 font-medium text-slate-600">
              <span className="size-2.5 rounded-full bg-slate-900" />
              Tayangan: <strong className="text-slate-900 tabular-nums">{num(shown.pageViews)}</strong>
            </span>
          )}
        </div>
        <span className="text-[12px] text-slate-400 tabular-nums">
          {safeActive === null ? `Terbaru · ${shown.label}${mode === "hourly" ? " WIB" : ""}` : `${shown.label}${mode === "hourly" ? " WIB" : ""}`} · {pagesPerVisitor} halaman per orang
        </span>
      </div>

      {/* Smooth Interactive SVG Area / Line Chart */}
      <div ref={box} className="relative mt-4 select-none" onMouseLeave={() => setActive(null)}>
        {/* Floating Tooltip */}
        {safeActive !== null && (
          <div
            style={{
              left: `${Math.min(82, Math.max(18, activeYPct))}%`,
            }}
            className="pointer-events-none absolute -top-2 z-20 -translate-x-1/2 rounded-xl bg-slate-900 px-3 py-2 text-[11.5px] text-white shadow-[0_12px_28px_-8px_rgba(15,23,42,0.5)] tabular-nums"
          >
            <p className="font-semibold text-white">
              {shown.label}
              {mode === "hourly" ? " WIB" : ""}
            </p>
            <p className="mt-0.5 text-white/80">
              {num(shown.uniqueVisitors)} orang · {num(shown.pageViews)} tayangan
            </p>
          </div>
        )}

        <svg viewBox={`0 0 ${W} ${H}`} className="h-[220px] w-full overflow-visible">
          {/* Horizontal Gridlines & Y Labels */}
          {[0, 0.5, 1].map((frac) => {
            const y = PAD_T + chartH * (1 - frac);
            const labelVal = Math.round(niceMax * frac);
            return (
              <g key={frac}>
                <line
                  x1={PAD_L}
                  y1={y}
                  x2={W - PAD_R}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={frac === 0 ? undefined : "3 4"}
                  strokeWidth="1"
                />
                <text x={PAD_L - 8} y={y + 3.5} textAnchor="end" className="fill-slate-400 text-[10.5px] font-medium">
                  {num(labelVal)}
                </text>
              </g>
            );
          })}

          {/* Area fill */}
          <path d={primaryArea} fill={showUnique ? "#a6333c" : "#0F172A"} fillOpacity="0.07" />

          {/* Secondary line (Views when Both is active) */}
          {metric === "both" && (
            <path d={viewsLine} fill="none" stroke="#0F172A" strokeWidth="2" strokeDasharray="4 4" strokeOpacity="0.45" strokeLinecap="round" />
          )}

          {/* Primary smooth line */}
          <path
            d={primaryLine}
            fill="none"
            stroke={showUnique ? "#a6333c" : "#0F172A"}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Vertical active crosshair */}
          <line
            x1={activeX}
            y1={PAD_T}
            x2={activeX}
            y2={baselineY}
            stroke="#a6333c"
            strokeOpacity="0.28"
            strokeDasharray="3 3"
            strokeWidth="1.5"
          />

          {/* Active Nodes */}
          {metric === "both" && (
            <circle cx={viewsPts[activeIdx].x} cy={viewsPts[activeIdx].y} r="4.5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
          )}
          <circle
            cx={primaryPts[activeIdx].x}
            cy={primaryPts[activeIdx].y}
            r="6"
            fill={showUnique ? "#a6333c" : "#0F172A"}
            stroke="#FFFFFF"
            strokeWidth="2.5"
          />

          {/* X-axis labels */}
          {series.map((d, i) => {
            const showLabel = (series.length - 1 - i) % step === 0 || i === activeIdx;
            if (!showLabel) return null;
            return (
              <text
                key={d.key}
                x={xAt(i)}
                y={H - 4}
                textAnchor="middle"
                className={`text-[10.5px] font-medium ${i === activeIdx ? "fill-maroon-600 font-semibold" : "fill-slate-400"}`}
              >
                {d.label}
              </text>
            );
          })}

          {/* Invisible wide hit columns for effortless scrub */}
          {series.map((d, i) => {
            const colW = chartW / Math.max(1, series.length);
            return (
              <rect
                key={`hit-${d.key}`}
                x={xAt(i) - colW / 2}
                y={PAD_T}
                width={colW}
                height={chartH + PAD_B}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setActive(i)}
                onClick={() => setActive(i)}
              />
            );
          })}
        </svg>
      </div>

      <dl className="mt-5 grid gap-x-8 gap-y-3 border-t border-slate-100 pt-4 text-[12.5px] text-slate-500 tabular-nums sm:grid-cols-3">
        {[
          [mode === "hourly" ? "Total 24 jam" : `Total ${data.days} hari`, `${num(mode === "hourly" ? totalUnique : data.rangeUnique || totalUnique)} orang`, `${num(totalViews)} tayangan`],
          [mode === "hourly" ? "Rata-rata per jam" : "Rata-rata per hari", `${num(avgUnique)} orang`, ""],
          [mode === "hourly" ? "Jam paling ramai" : "Hari paling ramai", `${num(peakPoint.uniqueVisitors)} orang`, `${peakPoint.label}${mode === "hourly" ? " WIB" : ""}`],
        ].map(([label, value, note]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="mt-0.5"><b className="text-[14px] font-semibold text-slate-900">{value}</b>{note && ` · ${note}`}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
