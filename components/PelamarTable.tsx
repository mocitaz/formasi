"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { InstansiLogo } from "./InstansiLogo";
import { Peluang, peluangOf } from "./Peluang";
import { StatistikToolbar, type RankMode } from "./StatistikToolbar";
import { fmtRasio, num } from "@/lib/format";

export type PelamarSortMode = RankMode;

export type PelamarRow = {
  nama: string;
  slug: string;
  singkatan: string;
  logo: string | null;
  hasLiveFormasi: boolean;
  kuota: number;
  pelamar: number;
  submit: number;
  /** Persentase peluang kasar terhadap yang sudah submit: min(100, (kuota / submit) * 100). */
  peluangSubmitPct: number | null;
  /** Persentase peluang kasar terhadap seluruh pelamar: min(100, (kuota / pelamar) * 100). */
  peluangPelamarPct: number | null;
  /** Rasio pelamar per 1 kursi kuota. */
  rasioPelamarKuota: number | null;
  /** Persentase pelamar yang sudah submit (submit / pelamar * 100). */
  submitRatePct: number;
  /** Peringkat pada snapshot BKN sebelumnya untuk tiap mode urutan. */
  prevRanks?: Record<PelamarSortMode, number>;
};

const pctFmt = (v: number) => `${v >= 10 ? v.toFixed(1) : v.toFixed(2)}%`.replace(".", ",");

/** Perubahan peringkat dibanding rilis sebelumnya; kosong bila tetap. */
function Delta({ value, prevLabel }: { value: number; prevLabel?: string }) {
  if (!prevLabel || value === 0) return null;
  const naik = value > 0;
  return (
    <span title={`${naik ? "Naik" : "Turun"} ${Math.abs(value)} peringkat dibanding ${prevLabel}`}
      className={`text-[11px] font-semibold tabular-nums ${naik ? "text-emerald-700" : "text-maroon-700"}`}>
      <span aria-hidden>{naik ? "▲" : "▼"}</span>{Math.abs(value)}
    </span>
  );
}

function Rasio({ value, className }: { value: number | null; className?: string }) {
  const tier = peluangOf(value);
  if (value === null || !tier) return <span className="text-slate-400">–</span>;
  return <Peluang tier={tier} className={className}>{fmtRasio(value)}</Peluang>;
}

export function PelamarTable({ rows, prevLabel, updatedLabel }: { rows: PelamarRow[]; prevLabel?: string; updatedLabel: string }) {
  const [sort, setSort] = useState<PelamarSortMode>("peluang");
  const [q, setQ] = useState("");

  const ranked = useMemo(() => {
    const sorted = [...rows].sort((a, b) => {
      if (sort === "peluang") {
        return (b.peluangSubmitPct ?? -1) - (a.peluangSubmitPct ?? -1) || (b.peluangPelamarPct ?? -1) - (a.peluangPelamarPct ?? -1) || b.kuota - a.kuota;
      }
      if (sort === "ketat") return (b.rasioPelamarKuota ?? -1) - (a.rasioPelamarKuota ?? -1) || b.pelamar - a.pelamar;
      if (sort === "pelamar") return b.pelamar - a.pelamar;
      if (sort === "submit") return b.submit - a.submit;
      return b.submitRatePct - a.submitRatePct || b.submit - a.submit;
    });
    const query = q.trim().toLowerCase();
    return sorted
      .map((row, i) => ({ row, rank: i + 1, delta: row.prevRanks ? row.prevRanks[sort] - (i + 1) : 0 }))
      .filter(({ row }) => !query || row.nama.toLowerCase().includes(query) || row.singkatan.toLowerCase().includes(query));
  }, [rows, sort, q]);

  const nama = (r: PelamarRow, className: string) =>
    r.hasLiveFormasi ? (
      <Link href={`/instansi/${r.slug}`} prefetch={false} className={`${className} after:absolute after:inset-0 group-hover:text-maroon-700`}>{r.nama}</Link>
    ) : (
      <span className={className}>{r.nama}</span>
    );

  return (
    <div className="space-y-5">
      <StatistikToolbar q={q} onQ={setQ} mode={sort} onMode={setSort} note={`Data BKN ${updatedLabel}`} />

      {ranked.length === 0 ? (
        <p className="py-14 text-center text-[13.5px] text-slate-500">Instansi tidak ditemukan. Coba kata kunci lain.</p>
      ) : (
        <>
          {/* HP: satu baris per instansi, tanpa geser ke samping */}
          <ul className="divide-y divide-slate-100 border-y border-slate-200 md:hidden">
            {ranked.map(({ row: r, rank, delta }) => (
              <li key={r.nama} className="group relative flex items-center gap-3 py-4">
                <span className="w-6 shrink-0 text-center text-[13px] text-slate-500 tabular-nums">
                  <span className="block">{rank}</span>
                  <Delta value={delta} prevLabel={prevLabel} />
                </span>
                <InstansiLogo nama={r.nama} logo={r.logo} singkatan={r.singkatan} size={30} />
                <div className="min-w-0 flex-1">
                  {nama(r, "line-clamp-2 text-[13.5px] leading-snug font-semibold text-ink")}
                  <p className="mt-1 text-[12px] leading-relaxed text-slate-500 tabular-nums">
                    {r.kuota > 0 && <>{num(r.kuota)} kuota<br /></>}
                    {num(r.pelamar)} pelamar, {pctFmt(r.submitRatePct)} submit
                  </p>
                </div>
                <div className="shrink-0 text-right text-[13px] tabular-nums">
                  <Rasio value={r.rasioPelamarKuota} />
                  {r.peluangSubmitPct !== null && <p className="mt-1 text-[12px] text-slate-500">{pctFmt(r.peluangSubmitPct)}</p>}
                </div>
              </li>
            ))}
          </ul>

          <table className="hidden w-full text-left text-[13.5px] tabular-nums md:table">
            <thead className="border-b border-slate-200 text-[12.5px] text-slate-500">
              <tr>
                <th className="w-16 py-3 font-medium"><span className="sr-only">Peringkat</span></th>
                <th className="py-3 pr-4 font-medium">Instansi</th>
                <th className="px-4 py-3 text-right font-medium">Kuota</th>
                <th className="px-4 py-3 text-right font-medium">Pelamar</th>
                <th className="px-4 py-3 text-right font-medium">Submit</th>
                <th className="px-4 py-3 text-right font-medium">Persaingan</th>
                <th className="py-3 pl-4 text-right font-medium">Peluang</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ranked.map(({ row: r, rank, delta }) => (
                <tr key={r.nama} className="group relative hover:bg-slate-50/60">
                  <td className="py-3.5 whitespace-nowrap text-slate-500">
                    <span className="inline-block w-7">{rank}</span>
                    <Delta value={delta} prevLabel={prevLabel} />
                  </td>
                  <td className="py-3.5 pr-4">
                    <span className="flex items-center gap-3">
                      <InstansiLogo nama={r.nama} logo={r.logo} singkatan={r.singkatan} size={28} />
                      {nama(r, "line-clamp-2 leading-snug font-medium text-ink")}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">{r.kuota > 0 ? num(r.kuota) : "–"}</td>
                  <td className="px-4 py-3.5 text-right">{num(r.pelamar)}</td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    {num(r.submit)} <span className="ml-1.5 inline-block w-11 text-[12px] text-slate-500 max-lg:hidden">{pctFmt(r.submitRatePct)}</span>
                  </td>
                  <td className="px-4 py-3.5 text-right"><Rasio value={r.rasioPelamarKuota} /></td>
                  <td className="py-3.5 pl-4 text-right font-semibold text-ink">{r.peluangSubmitPct !== null ? pctFmt(r.peluangSubmitPct) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <p className="max-w-3xl text-[12.5px] leading-relaxed text-slate-500">
        Persaingan adalah jumlah pelamar per kursi. Peluang adalah kuota dibagi jumlah submit, jadi hanya perkiraan kasar.
        {prevLabel && ` Tanda panah menunjukkan perubahan peringkat dibanding ${prevLabel}.`}
      </p>
    </div>
  );
}
