"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { LayoutGrid, List, Search, TrendingUp, Users, X } from "lucide-react";
import { SortDropdown } from "@/components/Dropdown";
import { InfoTip } from "@/components/InfoTip";
import { InstansiLogo } from "@/components/InstansiLogo";
import { PELUANG, Peluang } from "@/components/Peluang";
import { angkaRasio, fmtRasio, gajiRange, num } from "@/lib/format";
import type { PeluangKey } from "@/lib/search-engine";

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
  tier: PeluangKey | null;
};

type SortKey = "kuota" | "longgar" | "pelamar" | "gaji" | "nama";
type ViewMode = "card" | "row";

const SORTS: { value: SortKey; label: string }[] = [
  { value: "kuota", label: "Kuota terbanyak" },
  { value: "longgar", label: "Paling longgar" },
  { value: "pelamar", label: "Pelamar terbanyak" },
  { value: "gaji", label: "Gaji tertinggi" },
  { value: "nama", label: "Nama A–Z" },
];
const COLS = "lg:grid-cols-[1fr_100px_120px_130px_90px]";

export function InstansiDirectoryClient({ rows }: { rows: InstansiDirectoryRow[] }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("kuota");
  const [view, setView] = useState<ViewMode>("card");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const list = rows.filter((r) => {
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
  }, [rows, q, sort]);

  const totalKuota = useMemo(() => filtered.reduce((acc, r) => acc + r.totalKuota, 0), [filtered]);
  const totalFormasi = useMemo(() => filtered.reduce((acc, r) => acc + r.totalFormasi, 0), [filtered]);

  return (
    <section className="space-y-5">
      <div className="relative z-20 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <label className="flex h-11 min-w-0 items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4 focus-within:border-slate-400 md:w-[320px]">
          <Search aria-hidden className="size-4 shrink-0 text-slate-400" />
          <span className="sr-only">Cari instansi</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari instansi"
            className="min-w-0 flex-1 bg-transparent text-[13.5px] placeholder:text-slate-400 focus:outline-none" />
          {q && (
            <button type="button" onClick={() => setQ("")} aria-label="Hapus pencarian" className="text-slate-400 hover:text-ink">
              <X aria-hidden className="size-4" />
            </button>
          )}
        </label>
        <div className="flex min-w-0 items-center justify-between gap-3 md:gap-5">
        <p className="min-w-0 truncate text-[13px] text-slate-500 tabular-nums" aria-live="polite">
          <strong className="font-semibold text-ink">{num(filtered.length)}</strong> instansi
          <span className="max-sm:hidden">, {num(totalKuota)} kuota di {num(totalFormasi)} formasi</span>
        </p>
        <div className="flex shrink-0 items-center gap-1.5 text-[13px]">
          <div role="group" aria-label="Mode tampilan" className="flex gap-0.5 max-sm:hidden">
            {([["card", "Tampilan kartu", LayoutGrid], ["row", "Tampilan daftar", List]] as const).map(([mode, label, Icon]) => (
              <button key={mode} type="button" onClick={() => setView(mode)} aria-pressed={view === mode} aria-label={label} title={label}
                className={`grid size-9 place-items-center rounded-full transition-colors ${view === mode ? "bg-slate-100 text-ink" : "text-slate-400 hover:text-ink"}`}>
                <Icon aria-hidden className="size-3.5" />
              </button>
            ))}
          </div>
          <SortDropdown value={sort} options={SORTS} onChange={setSort} />
        </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-[15px] font-semibold">Tidak ada instansi yang cocok</p>
          <p className="mt-1 text-[13px] text-slate-500">Coba kata kunci lain.</p>
          <button type="button" onClick={() => setQ("")}
            className="mt-5 h-10 rounded-full border border-slate-300 px-5 text-[13px] font-semibold hover:bg-slate-50">
            Hapus pencarian
          </button>
        </div>
      ) : view === "card" ? (
        <div className="isolate grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => (
            <article key={r.slug} className="group relative flex flex-col rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:z-30 hover:border-slate-300 has-[[aria-expanded=true]]:z-30">
              <div className="flex items-center gap-3.5">
                <InstansiLogo nama={r.nama} logo={r.logo} singkatan={r.singkatan} size={36} />
                <div className="min-w-0">
                  <h2 className="line-clamp-2 text-[15px] leading-snug font-semibold tracking-tight group-hover:text-maroon-700">
                    <Link href={`/instansi/${r.slug}`} prefetch={false} className="after:absolute after:inset-0">{r.nama}</Link>
                  </h2>
                  <p className="mt-0.5 truncate text-[12.5px] text-slate-500">{r.singkatan || "Instansi pusat"}</p>
                </div>
              </div>
              <p className="mt-4 text-[12.5px] text-slate-500 tabular-nums">
                {[`${num(r.jabatanCount)} jabatan`, `${num(r.prodiCount)} prodi`, gajiRange(r.gajiMin, r.gajiMax)].filter(Boolean).join("  ·  ")}
              </p>
              <div className="mt-auto pt-4">
                <div className="grid grid-cols-3 gap-3 border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-[11.5px] text-slate-500">Kuota</p>
                    <p className="mt-1 text-[14px] font-semibold tabular-nums">{num(r.totalKuota)}</p>
                  </div>
                  {r.pelamar != null && r.ratio != null && r.tier ? (
                    <>
                      <InfoTip icon={Users} label="Pelamar" value={num(r.pelamar)} align="center">
                        <p className="text-[12px] leading-relaxed text-slate-600 tabular-nums">
                          Pelamar yang memilih {r.singkatan || r.nama} menurut BKN
                          {r.submit != null && `, ${num(r.submit)} (${Math.round((r.submit / Math.max(1, r.pelamar)) * 100)}%) sudah submit`}.
                        </p>
                      </InfoTip>
                      <InfoTip icon={TrendingUp} label="Persaingan" value={fmtRasio(r.ratio)} valueClass={PELUANG[r.tier].text} dot={PELUANG[r.tier].dot} align="right">
                        <p className="text-[12px] leading-relaxed text-slate-600 tabular-nums">
                          <strong className="font-semibold text-ink">{PELUANG[r.tier].label}.</strong> Rata-rata {angkaRasio(r.ratio)} pelamar per kursi
                          {r.submit != null && `, atau ${fmtRasio(r.submit / Math.max(1, r.totalKuota))} dari yang sudah submit`}.
                        </p>
                      </InfoTip>
                    </>
                  ) : (
                    <p className="col-span-2 self-end text-[12.5px] text-slate-500">Data pelamar belum rilis</p>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div>
          <div className={`hidden gap-x-4 border-b border-slate-200 pb-2.5 text-[12px] text-slate-500 lg:grid ${COLS}`}>
            <span>Instansi</span>
            <span className="text-right">Pelamar</span>
            <span className="text-right">Gaji</span>
            <span className="text-right">Persaingan</span>
            <span className="text-right">Kuota</span>
          </div>
          <ul className="divide-y divide-slate-100">
            {filtered.map((r) => (
              <li key={r.slug} className={`group relative grid grid-cols-[1fr_auto] items-center gap-x-4 py-3.5 text-[13px] tabular-nums ${COLS}`}>
                <Link href={`/instansi/${r.slug}`} prefetch={false} className="flex min-w-0 items-center gap-3 after:absolute after:inset-0">
                  <InstansiLogo nama={r.nama} logo={r.logo} singkatan={r.singkatan} size={28} />
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold group-hover:text-maroon-700">{r.nama}</span>
                    <span className="mt-0.5 block truncate text-[12.5px] text-slate-500">{num(r.jabatanCount)} jabatan, {num(r.prodiCount)} prodi</span>
                  </span>
                </Link>
                <span className="hidden text-right text-slate-600 lg:block">{r.pelamar != null ? num(r.pelamar) : "–"}</span>
                <span className="hidden text-right text-slate-600 lg:block">{gajiRange(r.gajiMin, r.gajiMax) ?? "–"}</span>
                <span className="hidden justify-end lg:flex">{r.tier && r.ratio != null ? <Peluang tier={r.tier}>{fmtRasio(r.ratio)}</Peluang> : "–"}</span>
                <span className="text-right text-[14px] font-semibold">{num(r.totalKuota)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
