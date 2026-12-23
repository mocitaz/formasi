"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  Flame,
  LineChart,
  Minus,
  Search,
  TrendingUp,
  X,
} from "lucide-react";
import { InstansiLogo } from "@/components/InstansiLogo";
import { useSlidingIndicator } from "@/components/SlidingPill";
import { fmtRasio, num } from "@/lib/format";

export type TrenSnapshotMeta = {
  date: string;
  shortLabel: string;
  updatedLabel: string;
  totalPelamar: number;
  totalSubmit: number;
};

export type TrenPoint = {
  date: string;
  pelamar: number | null;
  submit: number | null;
  rank: number | null;
  submitRank: number | null;
  submitRateRank: number | null;
  rasioRank: number | null;
  peluangRank: number | null;
  rasio: number | null;
  peluangPct: number | null;
  submitPct: number | null;
};

export type TrenInstansiSeries = {
  slug: string;
  nama: string;
  singkatan: string;
  logo: string | null;
  kuota: number;
  hasLiveFormasi: boolean;
  points: TrenPoint[];
  latestPelamar: number;
  latestSubmit: number;
  latestRank: number;
  firstRank: number;
  rankDelta: number;
  lastPelamarDelta: number;
  lastPelamarPct: number | null;
  totalGrowthPct: number | null;
};

type BumpMode = "peluang" | "ketat" | "pelamar" | "submit" | "submitRate";

const MODES: { id: BumpMode; label: string }[] = [
  { id: "peluang", label: "Peluang tertinggi (%)" },
  { id: "ketat", label: "Paling ketat" },
  { id: "pelamar", label: "Pelamar terbanyak" },
  { id: "submit", label: "Submit terbanyak" },
  { id: "submitRate", label: "% Submit tertinggi" },
];

function fmtDec(n: number, d = 1): string {
  return n.toFixed(d).replace(".", ",");
}

function getRankForMode(p: TrenPoint, mode: BumpMode): number | null {
  if (mode === "peluang") return p.peluangRank;
  if (mode === "ketat") return p.rasioRank;
  if (mode === "submit") return p.submitRank;
  if (mode === "submitRate") return p.submitRateRank;
  return p.rank;
}

function getValueLabelForMode(p: TrenPoint, mode: BumpMode): string {
  if (mode === "peluang") {
    if (p.peluangPct === null) return "–";
    return `${fmtDec(p.peluangPct, p.peluangPct >= 10 ? 1 : 2)}%`;
  }
  if (mode === "ketat") return p.rasio !== null ? fmtRasio(p.rasio) : "–";
  if (mode === "submit") return p.submit !== null ? num(p.submit) : "–";
  if (mode === "submitRate") return p.submitPct !== null ? `${fmtDec(p.submitPct)}%` : "–";
  return p.pelamar !== null ? num(p.pelamar) : "–";
}

export function PelamarTrenPanel({
  snapshots,
  series,
}: {
  snapshots: TrenSnapshotMeta[];
  series: TrenInstansiSeries[];
}) {
  const [mode, setMode] = useState<BumpMode>("peluang");
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [pinnedSlug, setPinnedSlug] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const modeIndicator = useSlidingIndicator(mode);

  const firstSnap = snapshots[0];
  const prevSnap = snapshots[snapshots.length - 2] ?? snapshots[0];
  const lastSnap = snapshots[snapshots.length - 1];
  const lastNationalDelta = lastSnap.totalPelamar - prevSnap.totalPelamar;

  // Compute mode-specific rank stats per instansi
  const computed = useMemo(() => {
    return series.map((s) => {
      const ranks = s.points.map((p) => getRankForMode(p, mode));
      const validRanks = ranks.filter((r): r is number => r !== null);
      const startRank = validRanks[0] ?? 23;
      const endRank = validRanks[validRanks.length - 1] ?? 23;
      const delta = startRank - endRank; // >0 means climbed up
      const lastPt = s.points[s.points.length - 1];
      return {
        ...s,
        modeRanks: ranks,
        modeStartRank: startRank,
        modeEndRank: endRank,
        modeDelta: delta,
        modeLastVal: lastPt ? getValueLabelForMode(lastPt, mode) : "–",
      };
    });
  }, [series, mode]);

  const orderedByLatest = useMemo(
    () => [...computed].sort((a, b) => a.modeEndRank - b.modeEndRank),
    [computed]
  );

  const biggestClimber = useMemo(
    () => [...computed].sort((a, b) => b.modeDelta - a.modeDelta || a.modeEndRank - b.modeEndRank)[0],
    [computed]
  );
  const fastestLast = useMemo(
    () => [...series].sort((a, b) => (b.lastPelamarPct ?? -1) - (a.lastPelamarPct ?? -1))[0],
    [series]
  );

  const matchedSlugs = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return null;
    return new Set(
      computed
        .filter((s) => s.nama.toLowerCase().includes(query) || s.singkatan.toLowerCase().includes(query))
        .map((s) => s.slug)
    );
  }, [computed, q]);

  const focusedSlug = hoveredSlug ?? pinnedSlug;
  const focusedItem = useMemo(
    () => (focusedSlug ? computed.find((s) => s.slug === focusedSlug) ?? null : null),
    [computed, focusedSlug]
  );

  // SVG Bump Chart geometry (responsive viewBox, clean compact spacing)
  const ROW_COUNT = Math.max(23, computed.length);
  const ROW_H = 44;
  const HEADER_H = 42;
  const PAD_BOTTOM = 18;
  const LEFT_RANK_W = 46;
  const RIGHT_LABEL_W = 240;
  const CHART_W = 680;
  const TOTAL_W = LEFT_RANK_W + CHART_W + RIGHT_LABEL_W;
  const TOTAL_H = HEADER_H + ROW_COUNT * ROW_H + PAD_BOTTOM;

  const colCount = snapshots.length;
  const xStart = LEFT_RANK_W + 32;
  const xEnd = LEFT_RANK_W + CHART_W - 28;
  const xAt = (colIdx: number) =>
    colCount <= 1 ? (xStart + xEnd) / 2 : xStart + (colIdx / (colCount - 1)) * (xEnd - xStart);
  const yAt = (rank: number) => HEADER_H + (rank - 0.5) * ROW_H;

  const isHighlighted = (slug: string) => {
    if (focusedSlug) return slug === focusedSlug;
    if (matchedSlugs) return matchedSlugs.has(slug);
    return false;
  };

  const hasAnyFocus = Boolean(focusedSlug || matchedSlugs);

  // Draw highlighted paths on top
  const renderOrder = useMemo(() => {
    return [...computed].sort((a, b) => {
      const ha = isHighlighted(a.slug) ? 1 : 0;
      const hb = isHighlighted(b.slug) ? 1 : 0;
      if (ha !== hb) return ha - hb;
      // Top 3 slightly above normal lines
      const ta = a.modeEndRank <= 3 ? 1 : 0;
      const tb = b.modeEndRank <= 3 ? 1 : 0;
      return ta - tb;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [computed, focusedSlug, matchedSlugs]);

  const strokeFor = (item: (typeof computed)[number], hi: boolean) => {
    if (hi) return "#a6333c";
    if (item.modeEndRank <= 3) return "#a6333c";
    if (item.modeDelta >= 4) return "#059669";
    return "#CBD5E1";
  };

  return (
    <div className="space-y-5">
      {/* 4 Kartu Metrik Ringkas (Selaras dengan /instansi/[slug] & /formasi/[id]) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        <div className="rounded-[18px] border border-slate-200/85 bg-white p-3.5 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.05)] sm:p-4">
          <div className="flex items-center justify-between gap-1 text-[11px] font-medium text-slate-500 sm:text-[11.5px]">
            <span className="truncate">Pertumbuhan ({firstSnap.shortLabel} → {lastSnap.shortLabel})</span>
            <TrendingUp aria-hidden className="size-3.5 shrink-0 text-maroon-600" />
          </div>
          <p className="mt-1.5 text-[18px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums sm:mt-2 sm:text-[22px]">
            {(lastSnap.totalPelamar / firstSnap.totalPelamar).toFixed(1).replace(".", ",")}× lipat
          </p>
          <p className="mt-1.5 truncate text-[11px] text-slate-500 tabular-nums">
            {num(firstSnap.totalPelamar)} → {num(lastSnap.totalPelamar)}
          </p>
        </div>

        <div className="rounded-[18px] border border-slate-200/85 bg-white p-3.5 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.05)] sm:p-4">
          <div className="flex items-center justify-between gap-1 text-[11px] font-medium text-slate-500 sm:text-[11.5px]">
            <span className="truncate">Lonjakan Terakhir</span>
            <LineChart aria-hidden className="size-3.5 shrink-0 text-slate-400" />
          </div>
          <p className="mt-1.5 text-[18px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums sm:mt-2 sm:text-[22px]">
            +{num(lastNationalDelta)}
          </p>
          <p className="mt-1.5 truncate text-[11px] text-slate-500">
            {prevSnap.shortLabel} → {lastSnap.shortLabel} ({snapshots.length} rilis)
          </p>
        </div>

        {biggestClimber && (
          <div className="rounded-[18px] border border-slate-200/85 bg-white p-3.5 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.05)] sm:p-4">
            <div className="flex items-center justify-between gap-1 text-[11px] font-medium text-slate-500 sm:text-[11.5px]">
              <span className="truncate">Naik Tertinggi</span>
              <ArrowUpRight aria-hidden className="size-3.5 shrink-0 text-[#0D9488]" />
            </div>
            <div className="mt-1.5 flex items-center gap-2 sm:mt-2">
              <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-white sm:size-8">
                <InstansiLogo
                  nama={biggestClimber.nama}
                  logo={biggestClimber.logo}
                  singkatan={biggestClimber.singkatan}
                  size={20}
                />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-bold leading-tight text-ink sm:text-[15px]">
                  {biggestClimber.singkatan}
                </p>
                <p className="mt-0.5 truncate text-[11px] font-semibold text-[#0F766E] tabular-nums">
                  #{biggestClimber.modeStartRank} → #{biggestClimber.modeEndRank} (+{biggestClimber.modeDelta})
                </p>
              </div>
            </div>
          </div>
        )}

        {fastestLast && (
          <div className="rounded-[18px] border border-slate-200/85 bg-white p-3.5 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.05)] sm:p-4">
            <div className="flex items-center justify-between gap-1 text-[11px] font-medium text-slate-500 sm:text-[11.5px]">
              <span className="truncate">Lonjakan Tercepat</span>
              <Flame aria-hidden className="size-3.5 shrink-0 text-maroon-600" />
            </div>
            <div className="mt-1.5 flex items-center gap-2 sm:mt-2">
              <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-white sm:size-8">
                <InstansiLogo
                  nama={fastestLast.nama}
                  logo={fastestLast.logo}
                  singkatan={fastestLast.singkatan}
                  size={20}
                />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-bold leading-tight text-ink sm:text-[15px]">
                  {fastestLast.singkatan}
                </p>
                <p className="mt-0.5 truncate text-[11px] font-semibold text-maroon-600 tabular-nums">
                  +{fmtDec(fastestLast.lastPelamarPct ?? 0)}% (+{num(fastestLast.lastPelamarDelta)})
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Satu Komponen Utama — Portal CPNS Bump Flow Chart */}
      <div className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white shadow-[0_2px_12px_-6px_rgba(15,23,42,0.05)]">
        {/* Toolbar */}
        <div className="border-b border-slate-100 bg-[#FAFBFD] p-3 sm:px-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="tablist"
              aria-label="Mode peringkat"
              ref={modeIndicator.containerRef}
              className="relative -mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]"
            >
              {modeIndicator.style.ready && (
                <span
                  aria-hidden
                  className="sliding-pill pointer-events-none absolute left-0 top-0 rounded-lg bg-ink shadow-[0_6px_14px_-6px_rgba(15,23,42,0.5)]"
                  style={{
                    width: modeIndicator.style.width,
                    height: modeIndicator.style.height,
                    transform: `translate3d(${modeIndicator.style.x}px, ${modeIndicator.style.top}px, 0)`,
                  }}
                />
              )}
              {MODES.map((m) => {
                const on = mode === m.id;
                return (
                  <button
                    key={m.id}
                    role="tab"
                    ref={modeIndicator.registerItem(m.id)}
                    aria-selected={on}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`relative z-10 inline-flex h-8 shrink-0 items-center rounded-lg px-3 text-[12px] font-medium transition-colors duration-150 ${
                      on
                        ? "text-white"
                        : "bg-[#F5F5F7]/80 text-ink/75 hover:bg-[#EDEDF0] hover:text-ink"
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            <label className="flex h-9 items-center gap-2 rounded-xl bg-[#F5F5F7] px-3 sm:w-60 focus-within:bg-white focus-within:ring-2 focus-within:ring-maroon-600/25">
              <Search aria-hidden className="size-3.5 text-muted" />
              <span className="sr-only">Sorot instansi</span>
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPinnedSlug(null);
                }}
                placeholder="Sorot instansi…"
                className="min-w-0 flex-1 bg-transparent text-[12.5px] text-ink placeholder:text-muted focus:outline-none"
              />
              {q && (
                <button
                  type="button"
                  onClick={() => setQ("")}
                  aria-label="Hapus pencarian"
                  className="text-muted hover:text-ink"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </label>
          </div>
        </div>

        {/* Sticky Info Bar untuk Instansi yang Disorot / Diklik */}
        <div className="mt-2 rounded-2xl bg-white px-4 py-3">
          {focusedItem ? (
            <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#F5F5F7]">
                  <InstansiLogo
                    nama={focusedItem.nama}
                    logo={focusedItem.logo}
                    singkatan={focusedItem.singkatan}
                    size={24}
                  />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/instansi/${focusedItem.slug}`}
                      prefetch={false}
                      className="truncate text-[13.5px] font-semibold text-ink hover:text-maroon-600"
                    >
                      {focusedItem.nama}
                    </Link>
                    {focusedItem.modeDelta > 0 ? (
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 tabular-nums">
                        <ArrowUpRight className="size-3" />+{focusedItem.modeDelta} posisi
                      </span>
                    ) : focusedItem.modeDelta < 0 ? (
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-maroon-50 px-1.5 py-0.5 text-[11px] font-semibold text-maroon-700 tabular-nums">
                        <ArrowDownRight className="size-3" />
                        {focusedItem.modeDelta} posisi
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-[#F5F5F7] px-1.5 py-0.5 text-[11px] font-semibold text-muted">
                        <Minus className="size-3" /> Stabil
                      </span>
                    )}
                    {pinnedSlug === focusedItem.slug && (
                      <button
                        type="button"
                        onClick={() => setPinnedSlug(null)}
                        className="text-[11px] font-medium text-muted underline hover:text-ink"
                      >
                        Lepas kunci
                      </button>
                    )}
                  </div>
                  <p className="text-[11.5px] text-muted">
                    Jejak per tanggal ({MODES.find((m) => m.id === mode)?.label}):
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {snapshots.map((snap, idx) => {
                  const pt = focusedItem.points[idx];
                  const rk = pt ? getRankForMode(pt, mode) : null;
                  return (
                    <div
                      key={snap.date}
                      className="rounded-lg bg-[#F5F5F7] px-2.5 py-1 text-center tabular-nums"
                    >
                      <span className="block text-[10px] font-medium text-muted">{snap.shortLabel}</span>
                      <span className="block font-mono text-[11.5px] font-bold text-ink">
                        {rk ? `#${rk}` : "–"}
                      </span>
                      <span className="block font-mono text-[10px] text-muted">
                        {pt ? getValueLabelForMode(pt, mode) : "–"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
              <span>
                Arahkan kursor atau klik logo instansi untuk menyorot jalur pergerakan peringkatnya.
              </span>
              <div className="flex items-center gap-3 text-[11.5px]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-4 rounded-full bg-maroon-600" /> Top 3 / Disorot
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-4 rounded-full bg-[#059669]" /> Naik ≥4 peringkat
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-4 rounded-full bg-slate-300" /> Lainnya
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Bump Chart SVG Canvas */}
        <p className="mt-2 px-1 text-[11.5px] text-muted sm:hidden">
          Geser grafik ke samping untuk melihat seluruh tanggal &rarr;
        </p>
        <div className="mt-1.5 overflow-hidden rounded-2xl bg-white sm:mt-2">
          <div className="overflow-x-auto px-2 py-3 sm:px-4">
            <svg
              viewBox={`0 0 ${TOTAL_W} ${TOTAL_H}`}
              className="h-auto w-full min-w-[820px] select-none"
              role="img"
              aria-label="Grafik pergerakan peringkat 23 instansi CPNS 2026 per tanggal rilis BKN"
              onMouseLeave={() => setHoveredSlug(null)}
            >
              {/* Subtle horizontal rank guide tracks */}
              {Array.from({ length: ROW_COUNT }, (_, i) => {
                const rank = i + 1;
                const y = yAt(rank);
                const isTop3 = rank <= 3;
                return (
                  <g key={rank}>
                    <line
                      x1={LEFT_RANK_W}
                      y1={y}
                      x2={LEFT_RANK_W + CHART_W}
                      y2={y}
                      stroke="#F3F4F6"
                      strokeWidth={1}
                    />
                    {/* Left Rank Pill */}
                    <rect
                      x={10}
                      y={y - 11}
                      width={24}
                      height={22}
                      rx={11}
                      fill={isTop3 ? "#a6333c" : "#F5F5F7"}
                    />
                    <text
                      x={22}
                      y={y + 4}
                      textAnchor="middle"
                      className={`font-mono text-[10.5px] font-bold tabular-nums ${
                        isTop3 ? "fill-white" : "fill-slate-500"
                      }`}
                    >
                      {rank}
                    </text>
                  </g>
                );
              })}

              {/* Date Column Headers + subtle vertical guide */}
              {snapshots.map((snap, idx) => {
                const x = xAt(idx);
                const isLast = idx === snapshots.length - 1;
                return (
                  <g key={snap.date}>
                    <line
                      x1={x}
                      y1={HEADER_H - 6}
                      x2={x}
                      y2={TOTAL_H - PAD_BOTTOM}
                      stroke={isLast ? "#E2E8F0" : "#F5F5F7"}
                      strokeDasharray={isLast ? undefined : "3 3"}
                      strokeWidth={1}
                    />
                    <text
                      x={x}
                      y={22}
                      textAnchor="middle"
                      className={`font-mono text-[11px] font-bold uppercase tracking-wider ${
                        isLast ? "fill-maroon-600" : "fill-slate-600"
                      }`}
                    >
                      {snap.shortLabel}
                    </text>
                  </g>
                );
              })}

              {/* Right Column Header */}
              <text
                x={LEFT_RANK_W + CHART_W + 10}
                y={22}
                className="fill-slate-500 font-mono text-[10.5px] font-bold uppercase tracking-wider"
              >
                Instansi ({lastSnap.shortLabel})
              </text>

              {/* Smooth Cubic Bezier Curves & Logo Tiles */}
              {renderOrder.map((item) => {
                const hi = isHighlighted(item.slug);
                const dimmed = hasAnyFocus && !hi;
                const stroke = strokeFor(item, hi);
                const strokeW = hi ? 3.4 : item.modeEndRank <= 3 || item.modeDelta >= 4 ? 2.2 : 1.65;
                const opacity = dimmed ? 0.14 : hi ? 1 : item.modeEndRank <= 3 || item.modeDelta >= 4 ? 0.9 : 0.72;

                const coords = item.modeRanks
                  .map((rk, colIdx) => (rk !== null ? { colIdx, rank: rk, x: xAt(colIdx), y: yAt(rk) } : null))
                  .filter((x): x is { colIdx: number; rank: number; x: number; y: number } => Boolean(x));

                // Build smooth cubic Bezier S-curve path
                let d = "";
                for (let i = 0; i < coords.length; i++) {
                  const cur = coords[i];
                  if (i === 0) {
                    d += `M ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`;
                  } else {
                    const prev = coords[i - 1];
                    const midX = ((prev.x + cur.x) / 2).toFixed(1);
                    d += ` C ${midX} ${prev.y.toFixed(1)}, ${midX} ${cur.y.toFixed(1)}, ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`;
                  }
                }

                return (
                  <g
                    key={item.slug}
                    style={{ opacity, transition: "opacity 220ms ease" }}
                  >
                    {d && (
                      <path
                        d={d}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={strokeW}
                        strokeLinecap="round"
                        className="pointer-events-none"
                      />
                    )}

                    {/* Rounded-square Logo Nodes — Ukuran Tetap (Tidak Nge-Zoom) & Hover Presisi di Logo Saja */}
                    {coords.map((pt) => {
                      const tileSize = 26;
                      const half = tileSize / 2;
                      return (
                        <g
                          key={pt.colIdx}
                          transform={`translate(${pt.x}, ${pt.y})`}
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredSlug(item.slug)}
                          onClick={() => setPinnedSlug((prev) => (prev === item.slug ? null : item.slug))}
                        >
                          <rect
                            x={-half}
                            y={-half}
                            width={tileSize}
                            height={tileSize}
                            rx={8}
                            fill="#FFFFFF"
                            stroke={hi ? "#a6333c" : item.modeEndRank <= 3 ? "#FCA5A5" : "#E5E7EB"}
                            strokeWidth={hi ? 2 : 1.25}
                          />
                          {item.logo ? (
                            <image
                              href={item.logo}
                              x={-(half - 4)}
                              y={-(half - 4)}
                              width={tileSize - 8}
                              height={tileSize - 8}
                              preserveAspectRatio="xMidYMid meet"
                            />
                          ) : (
                            <text
                              x={0}
                              y={3.5}
                              textAnchor="middle"
                              className="fill-slate-900 font-mono text-[8px] font-bold"
                            >
                              {item.singkatan.slice(0, 3)}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </g>
                );
              })}

              {/* Right-Side Aligned Instansi Labels (Sorted by Latest Rank) */}
              {orderedByLatest.map((item) => {
                const y = yAt(item.modeEndRank);
                const hi = isHighlighted(item.slug);
                const dimmed = hasAnyFocus && !hi;
                const labelX = LEFT_RANK_W + CHART_W + 10;

                return (
                  <g
                    key={`lbl-${item.slug}`}
                    style={{ opacity: dimmed ? 0.22 : 1, transition: "opacity 160ms ease" }}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredSlug(item.slug)}
                    onClick={() => setPinnedSlug((prev) => (prev === item.slug ? null : item.slug))}
                  >
                    <rect
                      x={labelX - 6}
                      y={y - 16}
                      width={RIGHT_LABEL_W - 6}
                      height={32}
                      rx={8}
                      fill={hi ? "#FEF2F2" : "transparent"}
                    />
                    <text
                      x={labelX}
                      y={y - 1}
                      className={`text-[11.5px] ${
                        hi ? "fill-maroon-600 font-bold" : "fill-slate-900 font-semibold"
                      }`}
                    >
                      {item.singkatan}
                    </text>
                    <text
                      x={labelX}
                      y={y + 11.5}
                      className="fill-slate-500 font-mono text-[10px] tabular-nums"
                    >
                      {item.modeLastVal}
                    </text>

                    {/* Right Delta Pill */}
                    <text
                      x={TOTAL_W - 12}
                      y={y + 4}
                      textAnchor="end"
                      className={`font-mono text-[10.5px] font-bold tabular-nums ${
                        item.modeDelta > 0
                          ? "fill-[#059669]"
                          : item.modeDelta < 0
                            ? "fill-maroon-600"
                            : "fill-slate-400"
                      }`}
                    >
                      {item.modeDelta > 0
                        ? `▲ +${item.modeDelta}`
                        : item.modeDelta < 0
                          ? `▼ ${item.modeDelta}`
                          : "—"}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <p className="border-t border-[#F0F0F3] px-5 py-3 text-[11.5px] leading-relaxed text-muted">
            Sumber: rilis resmi BKN ({snapshots.map((s) => s.shortLabel).join(", ")} 2026). Kemdiktisaintek mulai tercatat sejak rilis 8 Desember 2026. Klik logo atau nama instansi untuk mengunci sorotan.
          </p>
        </div>
      </div>
    </div>
  );
}
