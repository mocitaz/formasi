"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Info, LayoutGrid, List, Search, X } from "lucide-react";
import { InstansiLogo } from "@/components/InstansiLogo";
import { gajiRange, num } from "@/lib/format";

export type PeluangTier = "longgar" | "sedang" | "ketat" | "sangat-ketat";

export type InstansiDirectoryRow = {
  slug: string;
  nama: string;
  singkatan: string;
  logo: string | null;
  totalKuota: number;
  totalFormasi: number;
  jabatanCount: number;
  prodiCount: number;
  gajiMin: number | null;
  gajiMax: number | null;
  pelamar: number | null;
  submit: number | null;
  ratio: number | null;
  tier: PeluangTier | null;
  portalUrl: string | null;
};

type SortKey = "kuota" | "longgar" | "pelamar" | "gaji" | "nama";
type ViewMode = "card" | "row";

const TIER_META: Record<PeluangTier, { label: string; pill: string; accent: string }> = {
  longgar: { label: "Longgar", pill: "bg-[#0D9488] text-white", accent: "text-[#0F766E]" },
  sedang: { label: "Sedang", pill: "bg-[#2563EB] text-white", accent: "text-[#1D4ED8]" },
  ketat: { label: "Ketat", pill: "bg-[#D97706] text-white", accent: "text-[#B45309]" },
  "sangat-ketat": { label: "Sangat Ketat", pill: "bg-[#DC2626] text-white", accent: "text-[#DC2626]" },
};

const TIER_FILTER_OPTIONS: { value: "all" | PeluangTier; label: string; activeCls: string }[] = [
  { value: "all", label: "Semua", activeCls: "bg-ink text-white" },
  { value: "longgar", label: "Longgar", activeCls: "bg-[#0D9488] text-white" },
  { value: "sedang", label: "Sedang", activeCls: "bg-[#2563EB] text-white" },
  { value: "ketat", label: "Ketat", activeCls: "bg-[#D97706] text-white" },
  { value: "sangat-ketat", label: "Sangat Ketat", activeCls: "bg-[#DC2626] text-white" },
];

function fmtRatio(ratio: number): string {
  if (ratio >= 10) return `1:${num(Math.round(ratio))}`;
  return `1:${ratio.toFixed(1).replace(".", ",")}`;
}

export function InstansiDirectoryClient({ rows }: { rows: InstansiDirectoryRow[] }) {
  const [q, setQ] = useState("");
  const [peluang, setPeluang] = useState<"all" | PeluangTier>("all");
  const [sort, setSort] = useState<SortKey>("kuota");
  const [view, setView] = useState<ViewMode>("card");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (peluang !== "all" && r.tier !== peluang) return false;
      if (query) {
        const hay = `${r.nama} ${r.singkatan}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sort === "longgar") {
        const ra = a.ratio ?? Number.POSITIVE_INFINITY;
        const rb = b.ratio ?? Number.POSITIVE_INFINITY;
        return ra - rb || b.totalKuota - a.totalKuota;
      }
      if (sort === "pelamar") {
        return (b.pelamar ?? 0) - (a.pelamar ?? 0) || b.totalKuota - a.totalKuota;
      }
      if (sort === "gaji") {
        return (b.gajiMax ?? 0) - (a.gajiMax ?? 0) || b.totalKuota - a.totalKuota;
      }
      if (sort === "nama") {
        return a.nama.localeCompare(b.nama, "id");
      }
      return b.totalKuota - a.totalKuota;
    });
  }, [rows, q, peluang, sort]);

  const totalKuota = useMemo(() => filtered.reduce((acc, r) => acc + r.totalKuota, 0), [filtered]);
  const totalFormasi = useMemo(() => filtered.reduce((acc, r) => acc + r.totalFormasi, 0), [filtered]);

  return (
    <section className="space-y-4">
      {/* Filter & Search Bar (selaras dengan /cari) */}
      <div className="rounded-2xl border border-slate-200/90 bg-[#F8FAFC] p-3 sm:p-3.5">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <label className="flex h-10 flex-1 items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-3.5 transition-colors focus-within:border-slate-400">
            <Search aria-hidden className="size-4 shrink-0 text-slate-400" />
            <span className="sr-only">Cari instansi</span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari kementerian atau lembaga, mis. Kemenkeu, Kemenhut…"
              className="min-w-0 flex-1 bg-transparent text-[13px] text-ink placeholder:text-slate-400 focus:outline-none"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label="Hapus pencarian"
                className="text-slate-400 transition-colors hover:text-ink"
              >
                <X className="size-4" />
              </button>
            )}
          </label>

          <div
            className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-wrap lg:overflow-visible lg:pb-0"
            role="group"
            aria-label="Filter peluang persaingan"
          >
            {TIER_FILTER_OPTIONS.map((opt) => {
              const active = peluang === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPeluang(opt.value)}
                  className={`inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-xl px-3 text-[12px] font-semibold transition-colors ${
                    active
                      ? opt.activeCls
                      : "border border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:bg-[#FAFAFB] hover:text-ink"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Toolbar Ringkasan + Sort + View Switcher (selaras dengan /cari) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <p className="text-[12.5px] text-slate-500 tabular-nums" aria-live="polite">
          <strong className="font-semibold text-ink">{num(filtered.length)}</strong> instansi
          <span aria-hidden className="mx-1.5 text-slate-300">·</span>
          <strong className="font-semibold text-ink">{num(totalKuota)}</strong> total kuota
          <span aria-hidden className="mx-1.5 text-slate-300">·</span>
          <strong className="font-semibold text-ink">{num(totalFormasi)}</strong> formasi
        </p>

        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-[12px] text-slate-500">
            <span className="hidden sm:inline">Urutkan</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="h-9 rounded-xl border border-slate-200/90 bg-white px-2.5 text-[12.5px] font-medium text-ink focus:border-slate-400 focus:outline-none"
            >
              <option value="kuota">Kuota terbanyak</option>
              <option value="longgar">Peluang terlonggar</option>
              <option value="pelamar">Pelamar terbanyak</option>
              <option value="gaji">Gaji tertinggi</option>
              <option value="nama">Nama A–Z</option>
            </select>
          </label>

          <div
            role="group"
            aria-label="Mode tampilan"
            className="hidden items-center rounded-xl border border-slate-200/90 bg-white p-0.5 sm:inline-flex"
          >
            <button
              type="button"
              onClick={() => setView("card")}
              aria-pressed={view === "card"}
              title="Tampilan kartu"
              className={`inline-flex size-8 items-center justify-center rounded-lg transition-colors ${
                view === "card" ? "bg-ink text-white" : "text-slate-500 hover:bg-slate-100 hover:text-ink"
              }`}
            >
              <LayoutGrid className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setView("row")}
              aria-pressed={view === "row"}
              title="Tampilan daftar ringkas"
              className={`inline-flex size-8 items-center justify-center rounded-lg transition-colors ${
                view === "row" ? "bg-ink text-white" : "text-slate-500 hover:bg-slate-100 hover:text-ink"
              }`}
            >
              <List className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Hasil */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/90 bg-white px-6 py-12 text-center">
          <p className="text-[14px] font-semibold text-ink">Tidak ada instansi yang cocok</p>
          <p className="mt-1 text-[12.5px] text-slate-500">Coba ubah kata kunci atau pilih filter peluang lain.</p>
          <button
            type="button"
            onClick={() => {
              setQ("");
              setPeluang("all");
            }}
            className="mt-3 inline-flex h-9 items-center rounded-xl border border-slate-200 bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-slate-50"
          >
            Reset filter
          </button>
        </div>
      ) : view === "card" ? (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => {
            const tm = r.tier ? TIER_META[r.tier] : null;
            return (
              <article
                key={r.slug}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-3.5 transition-colors duration-150 hover:z-30 hover:border-slate-300 hover:bg-[#FAFAFB] sm:p-4"
              >
                <div>
                  {/* Baris Atas: Logo + Singkatan (Kiri) · Badge Peluang + Kuota Besar (Kanan) */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white p-1">
                        <InstansiLogo nama={r.nama} logo={r.logo} singkatan={r.singkatan} size={28} />
                      </span>
                      <span className="truncate text-[12px] font-semibold text-slate-500">
                        {r.singkatan || "Instansi Pusat"}
                      </span>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {tm && (
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${tm.pill}`}>
                          {tm.label}
                        </span>
                      )}
                      <div className="text-right">
                        <span className="block text-[20px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums">
                          {num(r.totalKuota)}
                        </span>
                        <span className="mt-0.5 block text-[10.5px] font-medium text-slate-400">kuota</span>
                      </div>
                    </div>
                  </div>

                  {/* Nama Instansi */}
                  <h2 className="mt-2.5 line-clamp-2 text-[15px] font-bold leading-snug tracking-[-0.015em] text-ink">
                    <Link
                      href={`/instansi/${r.slug}`}
                      prefetch={false}
                      className="after:absolute after:inset-0 after:content-['']"
                    >
                      {r.nama}
                    </Link>
                  </h2>

                  {/* Pill Ringkasan */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-[#F5F5F7] px-2 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
                      {num(r.totalFormasi)} formasi
                    </span>
                    <span className="rounded-md bg-[#F5F5F7] px-2 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums">
                      {num(r.jabatanCount)} jabatan
                    </span>
                    <span className="rounded-md bg-[#F5F5F7] px-2 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums">
                      {num(r.prodiCount)} prodi
                    </span>
                  </div>
                </div>

                {/* Footer 3 Kolom (Selaras dengan FormasiCard di /cari) */}
                <div className="mt-3.5 grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 pt-2.5">
                  <div className="min-w-0 pr-2">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.05em] text-slate-400 sm:text-[9.5px]">Gaji</p>
                    <p className="mt-0.5 truncate text-[11.5px] font-bold text-ink tabular-nums sm:text-[12px]">
                      {gajiRange(r.gajiMin, r.gajiMax) ?? "—"}
                    </p>
                  </div>
                  <div className={`min-w-0 px-2 ${r.pelamar != null ? "group/pel relative z-10 sm:cursor-help" : ""}`}>
                    <p className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.05em] text-slate-400 sm:text-[9.5px]">
                      <span className="truncate">Pelamar BKN</span>
                      {r.pelamar != null && <Info aria-hidden className="hidden size-2.5 shrink-0 text-slate-400 transition-colors group-hover/pel:text-ink sm:inline" />}
                    </p>
                    <p className="mt-0.5 truncate text-[11.5px] font-bold text-ink tabular-nums sm:text-[12px]">
                      {r.pelamar != null ? num(r.pelamar) : "—"}
                    </p>
                    {r.pelamar != null && (
                      <div
                        role="tooltip"
                        className="pointer-events-none invisible absolute top-full left-1/2 z-50 mt-2.5 hidden w-[240px] -translate-x-1/2 -translate-y-1 rounded-xl border border-slate-200/95 bg-white p-3 text-left opacity-0 shadow-[0_14px_34px_-12px_rgba(15,23,42,0.22)] transition-all duration-150 group-hover/pel:visible group-hover/pel:translate-y-0 group-hover/pel:opacity-100 sm:block"
                      >
                        <span aria-hidden className="absolute -top-1.5 left-1/2 size-2.5 -translate-x-1/2 rotate-45 border-l border-t border-slate-200/95 bg-white" />
                        <p className="text-[11px] font-bold text-ink">Data Pelamar Resmi BKN</p>
                        <p className="mt-1 text-[11px] leading-snug text-slate-600 tabular-nums">
                          Total <strong className="font-semibold text-ink">{num(r.pelamar)}</strong> pendaftar tercatat di {r.singkatan || r.nama}
                          {r.submit != null ? (
                            <>
                              , dengan <strong className="font-semibold text-ink">{num(r.submit)}</strong> ({Math.round((r.submit / Math.max(1, r.pelamar)) * 100)}%) sudah submit final.
                            </>
                          ) : (
                            "."
                          )}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className={`min-w-0 pl-2 ${r.ratio != null ? "group/ras relative z-10 sm:cursor-help" : ""}`}>
                    <p className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.05em] text-slate-400 sm:text-[9.5px]">
                      <span className="truncate">Rasio BKN</span>
                      {r.ratio != null && <Info aria-hidden className="hidden size-2.5 shrink-0 text-slate-400 transition-colors group-hover/ras:text-ink sm:inline" />}
                    </p>
                    <p className={`mt-0.5 truncate text-[11.5px] font-extrabold tabular-nums sm:text-[12px] ${tm ? tm.accent : "text-ink"}`}>
                      {r.ratio != null ? fmtRatio(r.ratio) : "—"}
                    </p>
                    {r.ratio != null && r.pelamar != null && (
                      <div
                        role="tooltip"
                        className="pointer-events-none invisible absolute top-full right-0 z-50 mt-2.5 hidden w-[244px] -translate-y-1 rounded-xl border border-slate-200/95 bg-white p-3 text-left opacity-0 shadow-[0_14px_34px_-12px_rgba(15,23,42,0.22)] transition-all duration-150 group-hover/ras:visible group-hover/ras:translate-y-0 group-hover/ras:opacity-100 sm:block"
                      >
                        <span aria-hidden className="absolute -top-1.5 right-5 size-2.5 rotate-45 border-l border-t border-slate-200/95 bg-white" />
                        <p className="text-[11px] font-bold text-ink">Kenapa rasionya {fmtRatio(r.ratio)}?</p>
                        <p className="mt-1 text-[11px] leading-snug text-slate-600 tabular-nums">
                          <strong className="font-semibold text-ink">{num(r.pelamar)} pelamar</strong> ÷{" "}
                          <strong className="font-semibold text-ink">{num(r.totalKuota)} kuota</strong> = rata-rata{" "}
                          <strong className="font-semibold text-ink">
                            {r.ratio >= 10 ? num(Math.round(r.ratio)) : r.ratio.toFixed(1).replace(".", ",")} orang/kursi
                          </strong>.
                        </p>
                        {r.submit != null && (
                          <p className="mt-1.5 border-t border-slate-100 pt-1.5 text-[11px] leading-snug text-slate-600 tabular-nums">
                            Rasio efektif dari yang sudah submit final:{" "}
                            <strong className="font-semibold text-ink">{fmtRatio(r.submit / Math.max(1, r.totalKuota))}</strong>.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white">
          <div className="hidden grid-cols-[1fr_110px_130px_90px_110px_48px] gap-x-4 border-b border-slate-100 bg-[#FAFAFB] px-4 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-500 lg:grid">
            <span>Instansi</span>
            <span className="text-right">Pelamar</span>
            <span className="text-right">Gaji</span>
            <span className="text-right">Rasio</span>
            <span className="text-right">Kuota</span>
            <span className="text-right">Portal</span>
          </div>
          <ul className="divide-y divide-slate-100">
            {filtered.map((r) => {
              const tm = r.tier ? TIER_META[r.tier] : null;
              return (
                <li
                  key={r.slug}
                  className="group relative grid grid-cols-[1fr_auto] items-center gap-x-4 px-4 py-3 transition-colors hover:bg-[#FAFAFB] lg:grid-cols-[1fr_110px_130px_90px_110px_48px]"
                >
                  <Link
                    href={`/instansi/${r.slug}`}
                    prefetch={false}
                    className="flex min-w-0 items-center gap-3 after:absolute after:inset-0 after:content-['']"
                  >
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white p-1">
                      <InstansiLogo nama={r.nama} logo={r.logo} singkatan={r.singkatan} size={24} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-[13.5px] font-bold text-ink">{r.nama}</span>
                        {tm && (
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${tm.pill}`}>
                            {tm.label}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block truncate text-[11.5px] text-slate-500 tabular-nums">
                        {num(r.totalFormasi)} formasi · {num(r.jabatanCount)} jabatan · {num(r.prodiCount)} prodi
                      </span>
                    </span>
                  </Link>
                  <span className="hidden text-right text-[12.5px] font-semibold text-ink tabular-nums lg:block">
                    {r.pelamar != null ? num(r.pelamar) : "—"}
                  </span>
                  <span className="hidden text-right text-[12.5px] text-slate-600 tabular-nums lg:block">
                    {gajiRange(r.gajiMin, r.gajiMax) ?? "—"}
                  </span>
                  <span className={`hidden text-right text-[12.5px] font-extrabold tabular-nums lg:block ${tm ? tm.accent : "text-ink"}`}>
                    {r.ratio != null ? fmtRatio(r.ratio) : "—"}
                  </span>
                  <span className="text-right">
                    <span className="block text-[16px] font-extrabold leading-none text-ink tabular-nums">{num(r.totalKuota)}</span>
                    <span className="mt-0.5 block text-[10.5px] text-slate-400">kuota</span>
                  </span>
                  <span className="relative z-10 hidden text-right lg:block">
                    {r.portalUrl ? (
                      <a
                        href={r.portalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Portal resmi ${r.nama}`}
                        className="inline-flex size-8 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-ink"
                      >
                        <ArrowUpRight className="size-3.5" />
                      </a>
                    ) : (
                      <span className="text-[12px] text-slate-300">—</span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
