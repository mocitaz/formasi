"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  Compass,
  Eye,
  Globe,
  MessageCircle,
  Monitor,
  Radio,
  RefreshCw,
  Search,
  Share2,
  Smartphone,
  Sparkles,
  Tablet,
  TrendingUp,
  X,
} from "lucide-react";
import type { RecentVisitorEvent, VisitorAnalyticsSummary } from "@/lib/analytics/store";
import { num } from "@/lib/format";
import { Figures } from "./Figures";
import { Button, callApi, Empty, Panel, PanelHeader, Segmented, type Notify } from "./ui";

const RANGES = [
  { value: "7", label: "7 hari" },
  { value: "14", label: "14 hari" },
  { value: "30", label: "30 hari" },
] as const;

const DEVICES = [
  { key: "mobile", label: "Ponsel", color: "#DC2626", bg: "bg-[#FEF2F2] text-[#DC2626]", icon: Smartphone },
  { key: "desktop", label: "Komputer", color: "#0F172A", bg: "bg-[#F4F5F7] text-[#0F172A]", icon: Monitor },
  { key: "tablet", label: "Tablet", color: "#94A3B8", bg: "bg-[#F8F9FA] text-[#64748B]", icon: Tablet },
] as const;

function sourceMeta(source: string) {
  const s = source.toLowerCase();
  if (s === "internal") return { label: "Navigasi Web", icon: Compass, badge: "bg-[#F8FAFC] text-[#64748B]" };
  if (s === "direct") return { label: "Langsung", icon: Compass, badge: "bg-[#F4F5F7] text-[#0F172A]" };
  if (s.includes("google") || s.includes("bing") || s.includes("yahoo") || s.includes("duckduckgo"))
    return { label: source, icon: Search, badge: "bg-[#FEF2F2] text-[#DC2626]" };
  if (s.includes("chatgpt") || s.includes("perplexity"))
    return { label: source, icon: Sparkles, badge: "bg-[#0F172A] text-white" };
  if (s.includes("whatsapp") || s.includes("telegram") || s.includes("line"))
    return { label: source, icon: MessageCircle, badge: "bg-emerald-50 text-emerald-700" };
  if (s.includes("instagram") || s.includes("threads") || s.includes("tiktok") || s.includes("facebook") || s.includes("twitter") || s.includes("youtube"))
    return { label: source, icon: Share2, badge: "bg-[#FEF2F2] text-[#DC2626]" };
  return { label: source, icon: Globe, badge: "bg-[#F4F5F7] text-[#475569]" };
}

type FeedFilter = "all" | "active" | "core" | "social";

const FEED_FILTERS: { value: FeedFilter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "active", label: "Aktif < 5 mnt" },
  { value: "core", label: "Tryout & Formasi" },
  { value: "social", label: "Dari Medsos" },
];

const TAG_DOT_COLORS = [
  "bg-[#DC2626]",
  "bg-[#0F172A]",
  "bg-emerald-600",
  "bg-amber-600",
  "bg-sky-600",
  "bg-violet-600",
  "bg-rose-500",
  "bg-teal-600",
];

function tagDotClass(tag: string): string {
  let hash = 0;
  for (let i = 0; i < tag.length; i += 1) hash = (hash * 31 + tag.charCodeAt(i)) >>> 0;
  return TAG_DOT_COLORS[hash % TAG_DOT_COLORS.length];
}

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
  return /^\/(tryout|latihan|cari|formasi|instansi|jurusan|jabatan|lokasi|bandingkan|rekomendasi)/i.test(p);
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
  const [metric, setMetric] = useState<"both" | "unique" | "views">("both");
  const [loading, setLoading] = useState(false);
  const [hoverDevice, setHoverDevice] = useState<string | null>(null);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>("all");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [liveRefresh, setLiveRefresh] = useState(false);

  const load = async (days: number, silent = false) => {
    if (!silent) setLoading(true);
    const r = await callApi<VisitorAnalyticsSummary>(`/api/admin/analytics?days=${days}`);
    if (!silent) setLoading(false);
    if (!r.ok) {
      if (!silent) notify(r.error, "error");
      return;
    }
    setData(r.data);
  };

  useEffect(() => {
    if (!liveRefresh) return;
    const id = window.setInterval(() => {
      void load(data.days, true);
    }, 15_000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveRefresh, data.days]);

  const recentFeed: RecentVisitorEvent[] = useMemo(() => data.recentActivity ?? [], [data.recentActivity]);
  const filteredFeed = useMemo(() => {
    return recentFeed.filter((ev) => {
      if (selectedTag && ev.visitorTag !== selectedTag) return false;
      if (feedFilter === "active") return ev.isActive5m;
      if (feedFilter === "core") return isCorePath(ev.path);
      if (feedFilter === "social") return isSocialReferrer(ev.referrer);
      return true;
    });
  }, [recentFeed, feedFilter, selectedTag]);
  const refTimeMs = useMemo(() => new Date(data.generatedAt).getTime() || Date.now(), [data.generatedAt]);

  const deviceTotal = data.devices.mobile + data.devices.desktop + data.devices.tablet;
  const totalPageViews = useMemo(() => Math.max(1, data.topPages.reduce((s, p) => s + p.views, 0)), [data.topPages]);
  const topViews = useMemo(() => Math.max(1, ...data.topPages.map((p) => p.views)), [data.topPages]);
  const totalRefVisitors = useMemo(() => Math.max(1, data.topReferrers.reduce((s, r) => s + r.uniqueVisitors, 0)), [data.topReferrers]);

  // SVG Donut geometry
  const donutSegments = useMemo(() => {
    if (deviceTotal === 0) return [];
    const r = 46;
    const circ = 2 * Math.PI * r;
    let offset = 0;
    return DEVICES.map((d) => {
      const val = data.devices[d.key];
      const frac = val / deviceTotal;
      const len = frac * circ;
      const seg = { ...d, value: val, pct: Math.round(frac * 100), len, offset, circ };
      offset += len;
      return seg;
    });
  }, [data.devices, deviceTotal]);

  const activeDeviceSeg = donutSegments.find((s) => s.key === hoverDevice) ?? null;

  return (
    <div className="space-y-4">
      <Figures
        items={[
          {
            label: "Sedang Aktif",
            value: num(data.activeNow5m),
            note: "5 menit terakhir",
            icon: Activity,
            hero: true,
          },
          {
            label: "Hari Ini",
            value: num(data.todayUnique),
            note: `${num(data.todayViews)} tayangan`,
            tone: "emerald",
            icon: Eye,
          },
          {
            label: "7 Hari Terakhir",
            value: num(data.last7dUnique),
            note: `${num(data.last7dViews)} tayangan`,
            icon: TrendingUp,
          },
          {
            label: "30 Hari Terakhir",
            value: num(data.last30dUnique),
            note: `${num(data.last30dViews)} tayangan`,
            icon: CalendarDays,
          },
        ]}
      />

      {/* Interactive Smooth Area + Dual-Line Chart */}
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.05] px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[#0F172A]">Tren Kunjungan Harian</h2>
            <p className="mt-0.5 text-[12px] text-[#64748B]">Geser kursor di area grafik untuk melihat detail per tanggal</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              label="Ukuran"
              value={metric}
              onChange={setMetric}
              options={[
                { value: "both", label: "Keduanya" },
                { value: "unique", label: "Pengunjung" },
                { value: "views", label: "Tayangan" },
              ]}
            />
            <Segmented
              label="Rentang"
              value={String(data.days) as "7" | "14" | "30"}
              disabled={loading}
              onChange={(v) => void load(Number(v))}
              options={RANGES}
            />
            <Button variant="outline" size="sm" disabled={loading} onClick={() => void load(data.days)}>
              <RefreshCw aria-hidden className={`size-3.5 ${loading ? "animate-spin" : ""}`} /> Muat Ulang
            </Button>
          </div>
        </div>
        <DailyChart data={data} metric={metric} />
      </Panel>

      {/* Bottom Bento Row: Top Pages + Referrers + Device Donut */}
      <div className="grid items-stretch gap-4 xl:grid-cols-[1.4fr_1fr]">
        {/* Halaman Teramai */}
        <Panel>
          <PanelHeader
            title="Halaman Teramai"
            desc={`Distribusi kunjungan ${data.days} hari terakhir`}
            action={
              <span className="rounded-full bg-[#F4F5F7] px-2.5 py-1 text-[11px] font-semibold text-[#475569] tabular-nums">
                {num(data.topPages.length)} rute teratas
              </span>
            }
          />
          {data.topPages.length === 0 ? (
            <Empty title="Belum ada kunjungan di rentang ini" />
          ) : (
            <ul className="divide-y divide-black/[0.05]">
              {data.topPages.map((p, idx) => {
                const sharePct = Math.max(1, Math.round((p.views / totalPageViews) * 100));
                const barPct = Math.max(4, Math.round((p.views / topViews) * 100));
                return (
                  <li
                    key={p.path}
                    className="group flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-[#F8F9FA] sm:px-6"
                  >
                    <span
                      className={`inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-[11.5px] font-semibold tabular-nums ${
                        idx === 0
                          ? "bg-[#DC2626] text-white"
                          : idx < 3
                            ? "bg-[#0F172A] text-white"
                            : "bg-[#F4F5F7] text-[#64748B]"
                      }`}
                    >
                      {idx + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <a
                          href={p.path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="truncate text-[13px] font-semibold text-[#0F172A] transition-colors group-hover:text-[#DC2626]"
                        >
                          {p.path}
                        </a>
                        <ArrowUpRight
                          aria-hidden
                          className="size-3.5 shrink-0 text-[#CBD5E1] transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#DC2626]"
                        />
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.05]">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            idx === 0 ? "bg-[#DC2626]" : "bg-[#0F172A]/80"
                          }`}
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3 text-right tabular-nums">
                      <div>
                        <p className="text-[13px] font-semibold text-[#0F172A]">{num(p.uniqueVisitors)}</p>
                        <p className="text-[11px] text-[#94A3B8]">{num(p.views)} view</p>
                      </div>
                      <span className="hidden w-11 rounded-md bg-[#F4F5F7] py-1 text-center text-[11px] font-semibold text-[#475569] sm:inline-block">
                        {sharePct}%
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <div className="flex flex-col gap-4">
          {/* Sumber Kunjungan */}
          <Panel>
            <PanelHeader
              title="Sumber Kunjungan"
              desc="Mencakup UTM, referrer & in-app browser"
            />
            {data.topReferrers.length === 0 ? (
              <Empty title="Belum ada data sumber" />
            ) : (
              <ul className="divide-y divide-black/[0.05]">
                {data.topReferrers.map((r) => {
                  const meta = sourceMeta(r.source);
                  const Icon = meta.icon;
                  const pct = Math.max(1, Math.round((r.uniqueVisitors / totalRefVisitors) * 100));
                  return (
                    <li
                      key={r.source}
                      className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-[#F8F9FA] sm:px-6"
                    >
                      <span className={`inline-flex size-8.5 shrink-0 items-center justify-center rounded-xl ${meta.badge}`}>
                        <Icon aria-hidden className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[13px] font-semibold text-[#0F172A]">{meta.label}</span>
                          <span className="shrink-0 text-[12.5px] font-semibold text-[#0F172A] tabular-nums">
                            {num(r.uniqueVisitors)}{" "}
                            <span className="font-normal text-[#94A3B8]">({pct}%)</span>
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.05]">
                          <div className="h-full rounded-full bg-[#0F172A]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          {/* Perangkat (Interactive SVG Donut) */}
          <Panel>
            <PanelHeader title="Perangkat Pengunjung" desc="Deteksi UA, Client Hints & iPadOS touch" />
            {deviceTotal === 0 ? (
              <Empty title="Belum ada data perangkat" />
            ) : (
              <div className="flex flex-col items-center gap-5 px-5 py-5 sm:flex-row sm:px-6">
                {/* Donut Ring */}
                <div className="relative flex size-32 shrink-0 items-center justify-center">
                  <svg viewBox="0 0 120 120" className="size-32 -rotate-90">
                    <circle cx="60" cy="60" r="46" fill="none" stroke="#F1F5F9" strokeWidth="14" />
                    {donutSegments.map((seg) => (
                      <circle
                        key={seg.key}
                        cx="60"
                        cy="60"
                        r="46"
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={hoverDevice === seg.key ? "16" : "14"}
                        strokeDasharray={`${Math.max(0, seg.len - 2)} ${seg.circ}`}
                        strokeDashoffset={-seg.offset}
                        strokeLinecap="round"
                        className="cursor-pointer transition-all duration-200"
                        onMouseEnter={() => setHoverDevice(seg.key)}
                        onMouseLeave={() => setHoverDevice(null)}
                      />
                    ))}
                  </svg>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[18px] leading-none font-semibold tracking-[-0.02em] text-[#0F172A] tabular-nums">
                      {activeDeviceSeg ? `${activeDeviceSeg.pct}%` : num(deviceTotal)}
                    </span>
                    <span className="mt-1 text-[10.5px] font-medium text-[#64748B]">
                      {activeDeviceSeg ? activeDeviceSeg.label : "Total sesi"}
                    </span>
                  </div>
                </div>

                {/* Legend Rows */}
                <ul className="w-full flex-1 space-y-2.5">
                  {donutSegments.map((seg) => {
                    const Icon = seg.icon;
                    const active = hoverDevice === seg.key;
                    return (
                      <li
                        key={seg.key}
                        onMouseEnter={() => setHoverDevice(seg.key)}
                        onMouseLeave={() => setHoverDevice(null)}
                        className={`flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 transition-colors ${
                          active ? "bg-[#F4F5F7]" : "hover:bg-[#F8F9FA]"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className={`inline-flex size-7 items-center justify-center rounded-lg ${seg.bg}`}>
                            <Icon aria-hidden className="size-3.5" />
                          </span>
                          <span className="text-[13px] font-medium text-[#0F172A]">{seg.label}</span>
                        </div>
                        <div className="text-right tabular-nums">
                          <span className="text-[13px] font-semibold text-[#0F172A]">{seg.pct}%</span>
                          <span className="ml-1.5 text-[11.5px] text-[#94A3B8]">({num(seg.value)})</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </Panel>
        </div>
      </div>

      {/* Log Aktivitas Pengunjung Terbaru (50 Terbaru, Tanpa IP Mentah) */}
      <Panel>
        <PanelHeader
          title={
            <span className="inline-flex items-center gap-2">
              <span>Log Aktivitas Pengunjung</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 tabular-nums">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                {num(data.activeNow5m)} aktif &lt; 5 mnt
              </span>
            </span>
          }
          desc="50 kunjungan halaman terbaru secara anonim (tanpa IP). Klik ID tamu untuk melacak jejak halamannya."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setLiveRefresh((v) => !v)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-3 text-[12px] font-medium transition-all ${
                  liveRefresh
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-black/[0.08] bg-white text-[#475569] hover:bg-[#F5F6F8] hover:text-[#0F172A]"
                }`}
              >
                <Radio aria-hidden className={`size-3.5 ${liveRefresh ? "animate-pulse text-emerald-600" : ""}`} />
                {liveRefresh ? "Live 15 dtk" : "Auto-refresh"}
              </button>
              <Button size="sm" variant="outline" onClick={() => void load(data.days)} disabled={loading}>
                <RefreshCw aria-hidden className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
                Muat ulang
              </Button>
            </div>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-black/[0.05] px-5 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {FEED_FILTERS.map((f) => {
              const active = feedFilter === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setFeedFilter(f.value)}
                  className={`rounded-lg px-2.5 py-1 text-[12px] font-medium transition-colors ${
                    active
                      ? "bg-[#0F172A] text-white"
                      : "bg-[#F4F5F7] text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0F172A]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
            {selectedTag && (
              <button
                type="button"
                onClick={() => setSelectedTag(null)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#FEF2F2] px-2.5 py-1 text-[12px] font-semibold text-[#DC2626] hover:bg-[#FEE2E2]"
              >
                <span>Filter: Tamu #{selectedTag}</span>
                <X className="size-3" />
              </button>
            )}
          </div>
          <span className="text-[11.5px] font-medium text-[#64748B] tabular-nums">
            Menampilkan {filteredFeed.length} dari {recentFeed.length} log terbaru
          </span>
        </div>

        {filteredFeed.length === 0 ? (
          <div className="p-6">
            <Empty title="Belum ada aktivitas yang cocok dengan filter ini" />
          </div>
        ) : (
          <div className="max-h-[460px] overflow-x-auto overflow-y-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-[12.5px]">
              <thead className="sticky top-0 z-10 border-b border-black/[0.06] bg-[#FAFBFD] text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                <tr>
                  <th className="w-[128px] px-5 py-2.5">Waktu</th>
                  <th className="w-[138px] px-3 py-2.5">Pengunjung</th>
                  <th className="px-3 py-2.5">Aktivitas &amp; Halaman</th>
                  <th className="w-[140px] px-3 py-2.5">Sumber</th>
                  <th className="w-[116px] px-5 py-2.5 text-right">Perangkat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.045]">
                {filteredFeed.map((ev, idx) => {
                  const pageInfo = describePagePath(ev.path);
                  const src = sourceMeta(ev.referrer);
                  const SrcIcon = src.icon;
                  const DevIcon = ev.device === "mobile" ? Smartphone : ev.device === "tablet" ? Tablet : Monitor;
                  const devLabel = ev.device === "mobile" ? "Ponsel" : ev.device === "tablet" ? "Tablet" : "Komputer";
                  const isPicked = selectedTag === ev.visitorTag;

                  return (
                    <tr
                      key={`${ev.visitorTag}-${ev.createdAt}-${idx}`}
                      className={`transition-colors hover:bg-[#F8FAFC] ${isPicked ? "bg-[#FFF7F7]" : ""}`}
                    >
                      <td className="px-5 py-2.5 align-middle whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-medium text-[#0F172A] tabular-nums">
                          <span
                            className={`size-1.5 shrink-0 rounded-full ${
                              ev.isActive5m ? "bg-emerald-500" : "bg-[#CBD5E1]"
                            }`}
                          />
                          <span>{formatRelativeId(ev.createdAt, refTimeMs)}</span>
                        </div>
                        <div className="mt-0.5 pl-3 text-[10.5px] text-[#94A3B8] tabular-nums">
                          {formatWibClock(ev.createdAt)}
                        </div>
                      </td>

                      <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedTag((prev) => (prev === ev.visitorTag ? null : ev.visitorTag))}
                          title="Klik untuk filter aktivitas tamu ini"
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-[11.5px] font-semibold transition-colors ${
                            isPicked
                              ? "border-[#DC2626]/30 bg-[#FEF2F2] text-[#DC2626]"
                              : "border-black/[0.07] bg-white text-[#334155] hover:border-black/[0.15] hover:text-[#0F172A]"
                          }`}
                        >
                          <span className={`size-2 rounded-full ${tagDotClass(ev.visitorTag)}`} />
                          Tamu #{ev.visitorTag}
                        </button>
                      </td>

                      <td className="max-w-[320px] px-3 py-2.5 align-middle">
                        <div className="truncate font-semibold text-[#0F172A]">{pageInfo.label}</div>
                        <a
                          href={ev.path}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate font-mono text-[11px] text-[#64748B] hover:text-[#DC2626]"
                        >
                          <span className="truncate">{ev.path}</span>
                          <ArrowUpRight className="size-3 shrink-0 opacity-60" />
                        </a>
                      </td>

                      <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11.5px] font-medium ${src.badge}`}>
                          <SrcIcon aria-hidden className="size-3 shrink-0" />
                          <span className="max-w-[100px] truncate">{src.label}</span>
                        </span>
                      </td>

                      <td className="px-5 py-2.5 text-right align-middle whitespace-nowrap">
                        <span className="inline-flex items-center justify-end gap-1.5 text-[12px] font-medium text-[#475569]">
                          <DevIcon aria-hidden className="size-3.5 text-[#64748B]" />
                          {devLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <p className="px-1 text-[12px] text-[#64748B]">
        Zona waktu mengikuti WIB. Bot, crawler, dan akses halaman admin tidak dihitung. IP asli pengunjung hanya di-hash secara anonim untuk menghitung pengunjung unik.
      </p>
    </div>
  );
}

export function DailyChart({ data, metric }: { data: VisitorAnalyticsSummary; metric: "both" | "unique" | "views" }) {
  const [active, setActive] = useState<number | null>(null);

  const hasData = data.daily.some((d) => d.uniqueVisitors > 0 || d.pageViews > 0);
  if (!hasData || data.daily.length === 0) return <Empty title="Belum ada kunjungan di rentang ini" />;

  const W = 760;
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
    ...data.daily.map((d) => Math.max(showUnique ? d.uniqueVisitors : 0, showViews ? d.pageViews : 0)),
  );
  const niceMax = Math.ceil(maxVal / 5) * 5;

  const xAt = (i: number) =>
    data.daily.length === 1 ? PAD_L + chartW / 2 : PAD_L + (i / (data.daily.length - 1)) * chartW;
  const yAt = (v: number) => PAD_T + chartH - (v / niceMax) * chartH;

  const uniquePts = data.daily.map((d, i) => ({ x: xAt(i), y: yAt(d.uniqueVisitors) }));
  const viewsPts = data.daily.map((d, i) => ({ x: xAt(i), y: yAt(d.pageViews) }));

  const uniqueLine = buildSmoothPath(uniquePts);
  const viewsLine = buildSmoothPath(viewsPts);
  const baselineY = PAD_T + chartH;

  const primaryPts = showUnique ? uniquePts : viewsPts;
  const primaryLine = showUnique ? uniqueLine : viewsLine;
  const primaryArea = `${primaryLine} L ${primaryPts[primaryPts.length - 1].x.toFixed(1)} ${baselineY} L ${primaryPts[0].x.toFixed(1)} ${baselineY} Z`;

  const activeIdx = active ?? data.daily.length - 1;
  const shown = data.daily[activeIdx];
  const activeX = xAt(activeIdx);
  const activeYPct = Math.min(100, Math.max(0, (activeX / W) * 100));

  const totalUnique = data.daily.reduce((s, d) => s + d.uniqueVisitors, 0);
  const totalViews = data.daily.reduce((s, d) => s + d.pageViews, 0);
  const avgUnique = Math.round(totalUnique / data.daily.length);
  const peakDay = data.daily.reduce((best, d) => (d.uniqueVisitors > best.uniqueVisitors ? d : best), data.daily[0]);
  const pagesPerVisitor = shown.uniqueVisitors > 0 ? (shown.pageViews / shown.uniqueVisitors).toFixed(1) : "0.0";
  const step = data.daily.length > 14 ? 5 : data.daily.length > 7 ? 2 : 1;

  return (
    <div className="px-5 pt-5 pb-5 sm:px-6">
      {/* Legend + Live Active Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[12.5px]">
        <div className="flex flex-wrap items-center gap-4">
          {showUnique && (
            <span className="inline-flex items-center gap-2 font-medium text-[#0F172A]">
              <span className="size-2.5 rounded-full bg-[#DC2626]" />
              Pengunjung Unik: <strong className="tabular-nums">{num(shown.uniqueVisitors)}</strong>
            </span>
          )}
          {showViews && (
            <span className="inline-flex items-center gap-2 font-medium text-[#475569]">
              <span className="size-2.5 rounded-full bg-[#0F172A]" />
              Tayangan: <strong className="text-[#0F172A] tabular-nums">{num(shown.pageViews)}</strong>
            </span>
          )}
        </div>
        <span className="rounded-full bg-[#F4F5F7] px-2.5 py-0.5 text-[11.5px] font-medium text-[#475569] tabular-nums">
          {active === null ? `Terbaru · ${shown.label}` : shown.label} · {pagesPerVisitor} hal/pengunjung
        </span>
      </div>

      {/* Smooth Interactive SVG Area / Line Chart */}
      <div className="relative mt-4 select-none" onMouseLeave={() => setActive(null)}>
        {/* Floating Tooltip */}
        {active !== null && (
          <div
            style={{
              left: `${Math.min(82, Math.max(18, activeYPct))}%`,
            }}
            className="pointer-events-none absolute -top-2 z-20 -translate-x-1/2 rounded-xl bg-[#0F172A] px-3 py-2 text-[11.5px] text-white shadow-[0_12px_28px_-8px_rgba(15,23,42,0.5)] tabular-nums"
          >
            <p className="font-semibold text-white">{shown.label}</p>
            <p className="mt-0.5 text-white/80">
              {num(shown.uniqueVisitors)} unik · {num(shown.pageViews)} tayangan
            </p>
          </div>
        )}

        <svg viewBox={`0 0 ${W} ${H}`} className="h-[230px] w-full overflow-visible">
          <defs>
            <linearGradient id="analyticsAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={showUnique ? "#DC2626" : "#0F172A"} stopOpacity="0.22" />
              <stop offset="100%" stopColor={showUnique ? "#DC2626" : "#0F172A"} stopOpacity="0.01" />
            </linearGradient>
          </defs>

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
                <text x={PAD_L - 8} y={y + 3.5} textAnchor="end" className="fill-[#94A3B8] text-[10.5px] font-medium">
                  {num(labelVal)}
                </text>
              </g>
            );
          })}

          {/* Area fill */}
          <path d={primaryArea} fill="url(#analyticsAreaGrad)" />

          {/* Secondary line (Views when Both is active) */}
          {metric === "both" && (
            <path d={viewsLine} fill="none" stroke="#0F172A" strokeWidth="2" strokeDasharray="4 4" strokeOpacity="0.45" strokeLinecap="round" />
          )}

          {/* Primary smooth line */}
          <path
            d={primaryLine}
            fill="none"
            stroke={showUnique ? "#DC2626" : "#0F172A"}
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Vertical active crosshair */}
          <line
            x1={activeX}
            y1={PAD_T}
            x2={activeX}
            y2={baselineY}
            stroke="#DC2626"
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
            fill={showUnique ? "#DC2626" : "#0F172A"}
            stroke="#FFFFFF"
            strokeWidth="2.5"
          />

          {/* X-axis labels */}
          {data.daily.map((d, i) => {
            const showLabel = (data.daily.length - 1 - i) % step === 0 || i === activeIdx;
            if (!showLabel) return null;
            return (
              <text
                key={d.date}
                x={xAt(i)}
                y={H - 4}
                textAnchor="middle"
                className={`text-[10.5px] font-medium ${i === activeIdx ? "fill-[#DC2626] font-semibold" : "fill-[#94A3B8]"}`}
              >
                {d.label}
              </text>
            );
          })}

          {/* Invisible wide hit columns for effortless scrub */}
          {data.daily.map((d, i) => {
            const colW = chartW / Math.max(1, data.daily.length);
            return (
              <rect
                key={`hit-${d.date}`}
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

      {/* Bottom Insight Summary Strip */}
      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-black/[0.05] pt-4 text-[12px]">
        <div className="rounded-xl bg-[#F8F9FA] px-3.5 py-2.5">
          <p className="text-[#64748B]">Total Rentang ({data.days}h)</p>
          <p className="mt-0.5 text-[14px] font-semibold text-[#0F172A] tabular-nums">
            {num(totalUnique)} <span className="text-[11.5px] font-normal text-[#64748B]">unik · {num(totalViews)} view</span>
          </p>
        </div>
        <div className="rounded-xl bg-[#F8F9FA] px-3.5 py-2.5">
          <p className="text-[#64748B]">Rata-rata Harian</p>
          <p className="mt-0.5 text-[14px] font-semibold text-[#0F172A] tabular-nums">
            {num(avgUnique)} <span className="text-[11.5px] font-normal text-[#64748B]">pengunjung/hari</span>
          </p>
        </div>
        <div className="rounded-xl bg-[#F8F9FA] px-3.5 py-2.5">
          <p className="text-[#64748B]">Puncak Tertinggi</p>
          <p className="mt-0.5 text-[14px] font-semibold text-[#DC2626] tabular-nums">
            {num(peakDay.uniqueVisitors)} <span className="text-[11.5px] font-normal text-[#64748B]">({peakDay.label})</span>
          </p>
        </div>
      </div>
    </div>
  );
}
