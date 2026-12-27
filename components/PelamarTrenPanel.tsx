"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Facts } from "@/components/Facts";
import { InstansiLogo } from "@/components/InstansiLogo";
import { StatistikToolbar, type RankMode } from "@/components/StatistikToolbar";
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

function fmtDec(n: number, d = 1): string {
  return n.toFixed(d).replace(".", ",");
}

function getRankForMode(p: TrenPoint, mode: RankMode): number | null {
  if (mode === "peluang") return p.peluangRank;
  if (mode === "ketat") return p.rasioRank;
  if (mode === "submit") return p.submitRank;
  if (mode === "submitRate") return p.submitRateRank;
  return p.rank;
}

function getValueLabelForMode(p: TrenPoint, mode: RankMode): string {
  if (mode === "peluang") {
    if (p.peluangPct === null) return "–";
    return `${fmtDec(p.peluangPct, p.peluangPct >= 10 ? 1 : 2)}%`;
  }
  if (mode === "ketat") return p.rasio !== null ? fmtRasio(p.rasio) : "–";
  if (mode === "submit") return p.submit !== null ? num(p.submit) : "–";
  if (mode === "submitRate") return p.submitPct !== null ? `${fmtDec(p.submitPct)}%` : "–";
  return p.pelamar !== null ? num(p.pelamar) : "–";
}

// Ukuran grafik dalam satuan viewBox
const ROW_H = 36;
const HEADER_H = 34;
const X_START = 48;
const X_END = 744;
const LABEL_X = 774;
const TOTAL_W = 1000;

const deltaText = (d: number) => (d > 0 ? `▲${d}` : d < 0 ? `▼${-d}` : "–");

export function PelamarTrenPanel({ snapshots, series }: { snapshots: TrenSnapshotMeta[]; series: TrenInstansiSeries[] }) {
  const [mode, setMode] = useState<RankMode>("peluang");
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const first = snapshots[0];
  const last = snapshots[snapshots.length - 1];
  const prev = snapshots[snapshots.length - 2] ?? first;

  const items = useMemo(
    () =>
      series
        .map((s) => {
          const ranks = s.points.map((p) => getRankForMode(p, mode));
          const valid = ranks.filter((r): r is number => r !== null);
          const start = valid[0] ?? series.length;
          const end = valid[valid.length - 1] ?? series.length;
          const lastPt = s.points[s.points.length - 1];
          return { ...s, ranks, start, end, delta: start - end, value: lastPt ? getValueLabelForMode(lastPt, mode) : "–" };
        })
        .sort((a, b) => a.end - b.end),
    [series, mode],
  );

  const climber = useMemo(() => [...items].sort((a, b) => b.delta - a.delta || a.end - b.end)[0], [items]);
  const fastest = useMemo(() => [...series].sort((a, b) => (b.lastPelamarPct ?? -1) - (a.lastPelamarPct ?? -1))[0], [series]);

  const matched = useMemo(() => {
    const key = q.trim().toLowerCase();
    if (!key) return null;
    return new Set(items.filter((s) => s.nama.toLowerCase().includes(key) || s.singkatan.toLowerCase().includes(key)).map((s) => s.slug));
  }, [items, q]);

  const focusSlug = hovered ?? pinned;
  const focus = items.find((s) => s.slug === focusSlug) ?? null;
  const isHi = (slug: string) => (focus ? slug === focus.slug : matched?.has(slug) ?? false);
  const anyFocus = focus !== null || matched !== null;

  const xAt = (i: number) => (snapshots.length <= 1 ? (X_START + X_END) / 2 : X_START + (i / (snapshots.length - 1)) * (X_END - X_START));
  const yAt = (rank: number) => HEADER_H + (rank - 0.5) * ROW_H;
  const height = HEADER_H + items.length * ROW_H;

  const pathOf = (ranks: (number | null)[]) => {
    let d = "";
    let last: { x: number; y: number } | null = null;
    ranks.forEach((rank, i) => {
      if (rank === null) return;
      const p = { x: xAt(i), y: yAt(rank) };
      const mid = last ? (last.x + p.x) / 2 : 0;
      d += last ? ` C ${mid} ${last.y}, ${mid} ${p.y}, ${p.x} ${p.y}` : `M ${p.x} ${p.y}`;
      last = p;
    });
    return d;
  };

  // Garis tersorot digambar terakhir supaya berada di atas
  const drawOrder = [...items].sort((a, b) => Number(isHi(a.slug)) - Number(isHi(b.slug)) || b.end - a.end);
  const handlers = (slug: string) => ({
    onMouseEnter: () => setHovered(slug),
    onClick: () => setPinned((p) => (p === slug ? null : slug)),
  });
  const mobileItems = matched ? items.filter((s) => matched.has(s.slug)) : items;

  return (
    <div className="space-y-8">
      <Facts items={[
        { label: `Pelamar sejak ${first.shortLabel}`, value: `${fmtDec(last.totalPelamar / first.totalPelamar)} kali lipat`, note: `Dari ${num(first.totalPelamar)}` },
        { label: "Rilis terakhir", value: `${last.totalPelamar >= prev.totalPelamar ? "+" : ""}${num(last.totalPelamar - prev.totalPelamar)}`, note: `${prev.shortLabel} ke ${last.shortLabel}` },
        ...(climber && climber.delta > 0 ? [{ label: "Naik paling jauh", value: climber.singkatan, note: `Peringkat ${climber.start} ke ${climber.end}` }] : []),
        ...(fastest ? [{ label: "Pelamar tumbuh tercepat", value: fastest.singkatan, note: `+${fmtDec(fastest.lastPelamarPct ?? 0)}% di rilis terakhir` }] : []),
      ]} />

      <div className="space-y-5">
        <StatistikToolbar q={q} onQ={(v) => { setQ(v); setPinned(null); }} mode={mode} onMode={setMode} note={`${snapshots.length} rilis BKN`} />

        {/* HP: daftar dengan garis kecil, tanpa geser ke samping */}
        <ul className="divide-y divide-slate-100 border-y border-slate-200 md:hidden">
          {mobileItems.map((s) => (
            <li key={s.slug}>
              <Link href={`/instansi/${s.slug}`} prefetch={false} className="flex items-center gap-3 py-3.5">
                <span className="w-5 shrink-0 text-center text-[13px] text-slate-500 tabular-nums">{s.end}</span>
                <InstansiLogo nama={s.nama} logo={s.logo} singkatan={s.singkatan} size={28} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-semibold text-ink">{s.singkatan}</span>
                  <span className="block text-[12px] text-slate-500 tabular-nums">{s.value}</span>
                </span>
                <svg viewBox={`${X_START - 20} ${HEADER_H} ${X_END - X_START + 40} ${items.length * ROW_H}`} preserveAspectRatio="none" aria-hidden className="h-8 w-20 shrink-0">
                  <path d={pathOf(s.ranks)} fill="none" vectorEffect="non-scaling-stroke" strokeWidth={1.75} className={s.end <= 3 ? "stroke-maroon-600" : "stroke-slate-400"} />
                </svg>
                <span className={`w-8 shrink-0 text-right text-[12px] font-semibold tabular-nums ${s.delta > 0 ? "text-emerald-700" : s.delta < 0 ? "text-maroon-700" : "text-slate-400"}`}>{deltaText(s.delta)}</span>
              </Link>
            </li>
          ))}
          {mobileItems.length === 0 && <li className="py-14 text-center text-[13.5px] text-slate-500">Instansi tidak ditemukan. Coba kata kunci lain.</li>}
        </ul>

        <div className="hidden md:block">
          <p className="min-h-5 text-[13px] text-slate-500 tabular-nums" aria-live="polite">
            {focus ? (
              <>
                <Link href={`/instansi/${focus.slug}`} prefetch={false} className="font-semibold text-ink hover:text-maroon-700">{focus.nama}</Link>
                {`, peringkat ${focus.start} ke ${focus.end} sejak ${first.shortLabel}`}
              </>
            ) : matched?.size === 0 ? "Instansi tidak ditemukan. Coba kata kunci lain." : "Arahkan kursor ke garis atau nama instansi. Klik untuk mengunci."}
          </p>
          <svg viewBox={`0 0 ${TOTAL_W} ${height}`} role="img" onMouseLeave={() => setHovered(null)}
            aria-label={`Grafik pergerakan peringkat ${items.length} instansi CPNS 2026 per tanggal rilis BKN`} className="mt-3 h-auto w-full select-none">
            {snapshots.map((s, i) => (
              <text key={s.date} x={xAt(i)} y={14} textAnchor="middle" className={`text-[10.5px] ${i === snapshots.length - 1 ? "fill-ink font-semibold" : "fill-slate-500"}`}>{s.shortLabel}</text>
            ))}
            {items.map((s) => (
              <g key={s.slug}>
                <line x1={X_START} x2={X_END} y1={yAt(s.end)} y2={yAt(s.end)} className="stroke-slate-100" />
                <text x={12} y={yAt(s.end) + 4} textAnchor="middle" className="fill-slate-500 text-[11.5px] tabular-nums">{s.end}</text>
              </g>
            ))}

            {drawOrder.map((s) => {
              const hi = isHi(s.slug);
              const strong = hi || (!anyFocus && s.end <= 3);
              const d = pathOf(s.ranks);
              return (
                <g key={s.slug} className="cursor-pointer transition-opacity" opacity={anyFocus && !hi ? 0.25 : 1} {...handlers(s.slug)}>
                  <path d={d} fill="none" stroke="transparent" strokeWidth={14} />
                  <path d={d} fill="none" strokeLinecap="round" strokeWidth={strong ? 2.25 : 1.5} className={strong ? "stroke-maroon-600" : "stroke-slate-300"} />
                  {s.ranks.map((rank, i) => rank !== null && (
                    <circle key={i} cx={xAt(i)} cy={yAt(rank)} r={strong ? 3.5 : 2.5} className={strong ? "fill-maroon-600" : "fill-slate-300"} />
                  ))}
                  {focus?.slug === s.slug && s.ranks.map((rank, i) => rank !== null && (
                    <text key={i} x={xAt(i)} y={yAt(rank) - 9} textAnchor="middle" strokeWidth={3} paintOrder="stroke" className="fill-ink stroke-white text-[9.5px] font-semibold tabular-nums">
                      {getValueLabelForMode(s.points[i], mode)}
                    </text>
                  ))}
                </g>
              );
            })}

            {items.map((s) => {
              const y = yAt(s.end);
              const hi = isHi(s.slug);
              return (
                <g key={s.slug} className="cursor-pointer transition-opacity" opacity={anyFocus && !hi ? 0.35 : 1} {...handlers(s.slug)}>
                  <rect x={LABEL_X - 10} y={y - ROW_H / 2} width={TOTAL_W - LABEL_X + 10} height={ROW_H} fill="transparent" />
                  {s.logo && <image href={s.logo} x={LABEL_X} y={y - 10} width={20} height={20} preserveAspectRatio="xMidYMid meet" />}
                  <text x={LABEL_X + 28} y={y + 4} className={`text-[12px] font-semibold ${hi ? "fill-maroon-700" : "fill-ink"}`}>{s.singkatan}</text>
                  <text x={TOTAL_W - 34} y={y + 4} textAnchor="end" className="fill-slate-500 text-[11.5px] tabular-nums">{s.value}</text>
                  <text x={TOTAL_W} y={y + 4} textAnchor="end" className={`text-[11px] font-semibold tabular-nums ${s.delta > 0 ? "fill-emerald-700" : s.delta < 0 ? "fill-maroon-700" : "fill-slate-400"}`}>{deltaText(s.delta)}</text>
                </g>
              );
            })}
          </svg>
        </div>

        <p className="max-w-3xl text-[12.5px] leading-relaxed text-slate-500">
          Rilis resmi BKN, {first.shortLabel} sampai {last.updatedLabel}. Tanda panah menunjukkan perubahan peringkat sejak instansi pertama tercatat. Kemdiktisaintek tercatat mulai 8 Desember 2026.
        </p>
      </div>
    </div>
  );
}
