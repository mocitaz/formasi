"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpDown, ChevronRight, Search, X } from "lucide-react";
import { InstansiLogo } from "./InstansiLogo";
import { useSlidingIndicator } from "./SlidingPill";
import { fmtRasio, num } from "@/lib/format";

export type PelamarSortMode = "peluang" | "ketat" | "pelamar" | "submit" | "submitRate";

export type PelamarRow = {
  nama: string;
  slug: string;
  singkatan: string;
  logo: string | null;
  hasLiveFormasi: boolean;
  kuota: number;
  formasi: number;
  pelamar: number;
  submit: number;
  /** Persentase peluang kasar terhadap yang sudah submit: min(100, (kuota / submit) * 100). */
  peluangSubmitPct: number | null;
  /** Persentase peluang kasar terhadap seluruh pelamar: min(100, (kuota / pelamar) * 100). */
  peluangPelamarPct: number | null;
  /** Rasio pelamar per 1 kursi kuota. */
  rasioPelamarKuota: number | null;
  /** Rasio submit per 1 kursi kuota. */
  rasioSubmitKuota: number | null;
  /** Persentase pelamar yang sudah submit (submit / pelamar * 100). */
  submitRatePct: number;
  /** Peringkat pada snapshot BKN sebelumnya untuk tiap mode urutan. */
  prevRanks?: Record<PelamarSortMode, number>;
};

type SortMode = PelamarSortMode;

const SORTS: { id: SortMode; label: string }[] = [
  { id: "peluang", label: "Peluang tertinggi (%)" },
  { id: "ketat", label: "Paling ketat" },
  { id: "pelamar", label: "Pelamar terbanyak" },
  { id: "submit", label: "Submit terbanyak" },
  { id: "submitRate", label: "% Submit tertinggi" },
];

const pctFmt = (v: number) => `${v >= 10 ? v.toFixed(1) : v.toFixed(2)}%`.replace(".", ",");

function badgeFor(rasio: number | null) {
  if (rasio === null) return { label: "Menunggu kuota", cls: "bg-slate-100 text-slate-500" };
  if (rasio < 15) return { label: "Longgar", cls: "bg-[#0D9488] text-white" };
  if (rasio < 40) return { label: "Sedang", cls: "bg-[#936023] text-white" };
  if (rasio < 80) return { label: "Ketat", cls: "bg-[#D97706] text-white" };
  return { label: "Sangat ketat", cls: "bg-maroon-600 text-white" };
}

export function PelamarTable({ rows, prevLabel }: { rows: PelamarRow[]; prevLabel?: string }) {
  const [sort, setSort] = useState<SortMode>("peluang");
  const [q, setQ] = useState("");
  const sortIndicator = useSlidingIndicator(sort);

  const ranked = useMemo(() => {
    const fullSorted = [...rows].sort((a, b) => {
      if (sort === "peluang") {
        // Prioritaskan yang punya data kuota live, lalu peluang % tertinggi (submit & pelamar)
        const ap = a.peluangSubmitPct ?? -1;
        const bp = b.peluangSubmitPct ?? -1;
        return bp - ap || (b.peluangPelamarPct ?? -1) - (a.peluangPelamarPct ?? -1) || b.kuota - a.kuota;
      }
      if (sort === "ketat") {
        const ar = a.rasioPelamarKuota ?? -1;
        const br = b.rasioPelamarKuota ?? -1;
        return br - ar || b.pelamar - a.pelamar;
      }
      if (sort === "pelamar") return b.pelamar - a.pelamar;
      if (sort === "submit") return b.submit - a.submit;
      return b.submitRatePct - a.submitRatePct || b.submit - a.submit;
    });

    const withRank = fullSorted.map((row, idx) => {
      const rank = idx + 1;
      const prev = row.prevRanks?.[sort];
      const delta = prev !== undefined ? prev - rank : 0;
      return { row, rank, delta };
    });

    const query = q.trim().toLowerCase();
    return query
      ? withRank.filter(
          ({ row }) => row.nama.toLowerCase().includes(query) || row.singkatan.toLowerCase().includes(query),
        )
      : withRank;
  }, [rows, sort, q]);

  return (
    <div className="space-y-3 sm:space-y-0 sm:overflow-hidden sm:rounded-[20px] sm:border sm:border-slate-200/85 sm:bg-white sm:shadow-[0_2px_12px_-6px_rgba(15,23,42,0.05)]">
      {/* Toolbar */}
      <div className="rounded-2xl border border-slate-200/85 bg-[#FAFBFD] p-3 sm:rounded-none sm:border-0 sm:border-b sm:border-slate-100 sm:px-4 sm:py-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <select
            aria-label="Urutkan peringkat"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortMode)}
            className="h-10 min-w-0 rounded-xl border border-line bg-white px-3 text-sm font-medium text-maroon-700 sm:hidden"
          >
            {SORTS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select>
          <div
            role="tablist"
            aria-label="Urutkan peringkat"
            ref={sortIndicator.containerRef}
            className="relative -mx-1 hidden gap-1 overflow-x-auto sm:flex px-1 pb-0.5 [scrollbar-width:none]"
          >
            {sortIndicator.style.ready && (
              <span
                aria-hidden
                className="sliding-pill pointer-events-none absolute left-0 top-0 rounded-lg bg-maroon-600 shadow-[0_6px_14px_-6px_rgba(15,23,42,0.5)]"
                style={{
                  width: sortIndicator.style.width,
                  height: sortIndicator.style.height,
                  transform: `translate3d(${sortIndicator.style.x}px, ${sortIndicator.style.top}px, 0)`,
                }}
              />
            )}
            {SORTS.map((s) => {
              const on = sort === s.id;
              return (
                <button
                  key={s.id}
                  role="tab"
                  ref={sortIndicator.registerItem(s.id)}
                  aria-selected={on}
                  type="button"
                  onClick={() => setSort(s.id)}
                  className={`relative z-10 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-medium transition-colors duration-150 ${
                    on ? "text-white" : "bg-[#F5F5F7]/80 text-ink/75 hover:bg-[#EDEDF0] hover:text-ink"
                  }`}
                >
                  {on && <ArrowUpDown aria-hidden className="size-3" />}
                  {s.label}
                </button>
              );
            })}
          </div>

          <label className="flex h-9 items-center gap-2 rounded-xl bg-[#F5F5F7] px-3 sm:w-60 focus-within:bg-white focus-within:ring-2 focus-within:ring-maroon-600/25">
            <Search aria-hidden className="size-3.5 text-muted" />
            <span className="sr-only">Cari instansi</span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari instansi…"
              className="min-w-0 flex-1 bg-transparent text-[12.5px] text-ink placeholder:text-muted focus:outline-none"
            />
            {q && (
              <button type="button" onClick={() => setQ("")} aria-label="Hapus pencarian" className="text-muted hover:text-ink">
                <X className="size-3.5" />
              </button>
            )}
          </label>
        </div>
      </div>

      {/* Daftar Kartu Khusus Mobile (Tanpa Geser Horizontal) */}
      <div className="space-y-2.5 sm:hidden">
        {ranked.map(({ row: r, rank, delta }) => {
          const badge = badgeFor(r.rasioPelamarKuota);
          const rankTop = rank <= 3;
          const cardBody = (
            <div className="rounded-2xl border border-slate-200/85 bg-white p-3.5">
              <div className="flex items-start gap-2.5">
                <div className="flex flex-col items-center gap-0.5 pt-0.5">
                  <span
                    className={`inline-flex size-6 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${
                      rankTop ? "bg-maroon-600 text-white" : "bg-[#F5F5F7] text-muted"
                    }`}
                  >
                    {rank}
                  </span>
                  {prevLabel && delta !== 0 && (
                    <span
                      className={`text-[9.5px] font-bold tabular-nums ${
                        delta > 0 ? "text-emerald-600" : "text-maroon-600"
                      }`}
                    >
                      {delta > 0 ? `▲${delta}` : `▼${Math.abs(delta)}`}
                    </span>
                  )}
                </div>
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#F5F5F7]">
                  <InstansiLogo nama={r.nama} logo={r.logo} singkatan={r.singkatan} size={24} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink">{r.nama}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                    <span className={`rounded px-1.5 py-0.5 font-semibold ${badge.cls}`}>{badge.label}</span>
                    {r.peluangSubmitPct !== null && r.rasioPelamarKuota !== null && (
                      <span className="font-semibold text-ink tabular-nums">
                        {fmtRasio(r.rasioPelamarKuota)} · peluang {pctFmt(r.peluangSubmitPct)}
                      </span>
                    )}
                  </div>
                </div>
                {r.hasLiveFormasi && <ChevronRight aria-hidden className="mt-1 size-4 shrink-0 text-[#C7C7CC]" />}
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] tabular-nums">
                <div>
                  <span className="block text-[10px] text-muted">Kuota</span>
                  <span className="font-semibold text-ink">{r.kuota > 0 ? num(r.kuota) : "–"}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-muted">Pelamar</span>
                  <span className="font-semibold text-ink">{num(r.pelamar)}</span>
                </div>
                <div className="text-right">
                  <span className="block text-[10px] text-muted">Submit</span>
                  <span className="font-semibold text-ink">{pctFmt(r.submitRatePct)}</span>
                </div>
              </div>
            </div>
          );

          return r.hasLiveFormasi ? (
            <Link key={r.nama} href={`/instansi/${r.slug}`} prefetch={false} className="block">
              {cardBody}
            </Link>
          ) : (
            <div key={r.nama}>{cardBody}</div>
          );
        })}
        {!ranked.length && (
          <div className="rounded-2xl bg-white px-4 py-8 text-center text-[13px] text-muted">
            Instansi tidak ditemukan.
          </div>
        )}
      </div>

      {/* Tabel (Desktop & Tablet) */}
      <div className="overflow-hidden bg-white">
        <div className="hidden overflow-x-auto sm:block">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-slate-100 bg-[#FAFBFD] text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-500">
              <tr>
                <th className="py-3 pl-4 pr-2 font-semibold">#</th>
                <th className="px-3 py-3 font-semibold">Instansi</th>
                <th className="px-3 py-3 text-right font-semibold">Kuota</th>
                <th className="px-3 py-3 text-right font-semibold">Formasi</th>
                <th className="px-3 py-3 text-right font-semibold">Pelamar</th>
                <th className="px-3 py-3 text-right font-semibold">Submit</th>
                <th className="py-3 pl-3 pr-4 text-right font-semibold">Rasio &amp; Peluang</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5F5F7]">
              {ranked.map(({ row: r, rank, delta }) => {
                const badge = badgeFor(r.rasioPelamarKuota);
                const rankTop = rank <= 3;
                return (
                  <tr key={r.nama} className="group transition-colors hover:bg-[#FAFAFB]">
                    <td className="whitespace-nowrap py-3 pl-4 pr-2 align-middle">
                      <div className="inline-flex items-center gap-1.5">
                        <span
                          className={`inline-flex size-[26px] items-center justify-center rounded-full text-[11px] font-semibold tabular-nums ${
                            rankTop ? "bg-maroon-600 text-white" : "bg-[#F5F5F7] text-muted"
                          }`}
                        >
                          {rank}
                        </span>
                        {prevLabel && (
                          <span
                            title={
                              delta > 0
                                ? `Naik ${delta} peringkat dibanding ${prevLabel}`
                                : delta < 0
                                  ? `Turun ${Math.abs(delta)} peringkat dibanding ${prevLabel}`
                                  : `Tetap di peringkat #${rank} dibanding ${prevLabel}`
                            }
                            className={`inline-flex min-w-[22px] items-center text-[10.5px] font-bold tabular-nums ${
                              delta > 0
                                ? "text-emerald-600"
                                : delta < 0
                                  ? "text-maroon-600"
                                  : "text-slate-300"
                            }`}
                          >
                            {delta > 0 ? `▲${delta}` : delta < 0 ? `▼${Math.abs(delta)}` : "–"}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="min-w-[175px] max-w-[260px] px-3 py-3 align-middle sm:min-w-[220px] sm:max-w-[320px]">
                      {r.hasLiveFormasi ? (
                        <Link href={`/instansi/${r.slug}`} prefetch={false} className="flex items-center gap-2.5">
                          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#F5F5F7]">
                            <InstansiLogo nama={r.nama} logo={r.logo} singkatan={r.singkatan} size={24} />
                          </span>
                          <span className="min-w-0">
                            <span className="line-clamp-1 font-medium text-ink transition-colors group-hover:text-maroon-600">{r.nama}</span>
                            <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
                              <span className={`rounded px-1.5 py-px font-semibold ${badge.cls}`}>{badge.label}</span>
                              <span>{r.singkatan}</span>
                            </span>
                          </span>
                          <ChevronRight aria-hidden className="ml-auto hidden size-3.5 shrink-0 text-[#C7C7CC] transition-transform group-hover:translate-x-0.5 group-hover:text-ink lg:block" />
                        </Link>
                      ) : (
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#F5F5F7]">
                            <InstansiLogo nama={r.nama} logo={r.logo} singkatan={r.singkatan} size={24} />
                          </span>
                          <span className="min-w-0">
                            <span className="line-clamp-1 font-medium text-ink">{r.nama}</span>
                            <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
                              <span className={`rounded px-1.5 py-px font-semibold ${badge.cls}`}>{badge.label}</span>
                            </span>
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums text-ink">
                      {r.kuota > 0 ? num(r.kuota) : "–"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-muted">
                      {r.formasi > 0 ? num(r.formasi) : "–"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-medium tabular-nums text-ink">
                      {num(r.pelamar)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right align-middle tabular-nums">
                      <span className="block font-semibold text-ink">{num(r.submit)}</span>
                      <span className="block text-[11px] text-muted">{pctFmt(r.submitRatePct)} submit</span>
                    </td>
                    <td className="whitespace-nowrap py-3 pl-3 pr-4 text-right align-middle tabular-nums">
                      {r.peluangSubmitPct !== null && r.rasioPelamarKuota !== null ? (
                        <>
                          <span className="block text-[13.5px] font-semibold text-ink">{pctFmt(r.peluangSubmitPct)}</span>
                          <span className="block text-[11px] text-muted">
                            {fmtRasio(r.rasioPelamarKuota)} pelamar · {fmtRasio(r.rasioSubmitKuota ?? 0)} submit
                          </span>
                        </>
                      ) : (
                        <span className="text-[12px] text-muted">–</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!ranked.length && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[13px] text-muted">
                    Instansi tidak ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-[#F0F0F3] bg-[#FAFAFB] px-4 py-3 text-[11.5px] leading-relaxed text-muted">
          <strong className="font-semibold text-ink">Cara membaca rasio &amp; peluang:</strong> Persentase peluang dihitung dari{" "}
          <code className="rounded bg-white px-1 py-0.5 text-[11px] text-ink">min(100%, Kuota ÷ Submit × 100%)</code>, sementara rasio{" "}
          <span className="font-medium text-ink">pelamar</span> &amp; <span className="font-medium text-ink">submit</span> menunjukkan rata-rata pesaing per 1 kursi kuota di instansi tersebut.
          {prevLabel && (
            <>
              {" "}Tanda <span className="font-semibold text-emerald-600">▲</span>/<span className="font-semibold text-maroon-600">▼</span> menunjukkan perubahan peringkat dibanding data BKN{" "}
              <span className="font-medium text-ink">{prevLabel}</span>.
            </>
          )}
        </div>
      </div>
    </div>
  );
}
