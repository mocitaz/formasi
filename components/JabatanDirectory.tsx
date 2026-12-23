"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { gajiRange, num } from "@/lib/format";
import { prettyJabatan } from "@/lib/normalize";

export type JabatanDirItem = {
  slug: string;
  nama: string;
  kode: string[];
  instansi: string[];
  totalFormasi: number;
  totalKuota: number;
  lokasiCount: number;
  gajiMin: number | null;
  gajiMax: number | null;
};

export function JabatanDirectory({ items, instansiList }: { items: JabatanDirItem[]; instansiList: string[] }) {
  const [q, setQ] = useState("");
  const [inst, setInst] = useState("");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((j) => {
      if (inst && !j.instansi.includes(inst)) return false;
      if (!needle) return true;
      return (
        j.nama.toLowerCase().includes(needle) ||
        j.kode.some((k) => k.toLowerCase().includes(needle)) ||
        j.instansi.some((i) => i.toLowerCase().includes(needle))
      );
    });
  }, [items, q, inst]);

  const maxKuota = filtered[0]?.totalKuota ?? 1;

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            aria-label="Cari nama atau kode jabatan"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama atau kode jabatan"
            className="h-10 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm focus:border-maroon-700 focus:outline-none"
          />
        </div>
        <select
          value={inst}
          onChange={(e) => setInst(e.target.value)}
          aria-label="Filter instansi"
          className="h-10 w-full min-w-0 rounded-lg border border-line sm:max-w-xs bg-white px-3 text-sm text-ink focus:border-maroon-700 focus:outline-none"
        >
          <option value="">Semua instansi ({instansiList.length})</option>
          {instansiList.map((i) => (
            <option key={i} value={i}>
              {i}
            </option>
          ))}
        </select>
      </div>

      <p className="mt-3 text-xs text-muted">
        Menampilkan <span className="num font-medium text-ink">{num(filtered.length)}</span> dari <span className="num">{num(items.length)}</span> jabatan
      </p>

      <ol className="mt-4 divide-y divide-line border-t border-line">
        {filtered.map((j) => (
          <li key={j.slug}>
            <Link href={`/jabatan/${j.slug}`} className="group grid grid-cols-[1fr_auto] items-center gap-x-4 py-3.5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-sm font-semibold text-ink group-hover:text-maroon-700">{prettyJabatan(j.nama)}</span>
                  <span className="num text-xs text-muted">{j.kode[0]}</span>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-muted sm:truncate">
                  <span className="sm:hidden">{j.instansi.length > 1 ? `${j.instansi.length} instansi` : j.instansi[0]}</span>
                  <span className="hidden sm:inline">{j.instansi.join(" · ")}</span>
                  {" · "}
                  {num(j.totalFormasi)} formasi · {num(j.lokasiCount)} lokasi
                  {gajiRange(j.gajiMin, j.gajiMax) ? ` · ${gajiRange(j.gajiMin, j.gajiMax)}` : ""}
                </p>
                <span aria-hidden className="mt-1.5 block h-1 w-48 max-w-full overflow-hidden rounded-full bg-surface">
                  <span className="block h-full rounded-full bg-maroon-700" style={{ width: `${Math.max(2, (j.totalKuota / maxKuota) * 100)}%` }} />
                </span>
              </div>
              <div className="text-right">
                <div className="num text-base font-semibold text-ink">{num(j.totalKuota)}</div>
                <div className="text-[11px] text-muted">kuota</div>
              </div>
            </Link>
          </li>
        ))}
        {filtered.length === 0 && <li className="py-8 text-center text-sm text-muted">Tidak ada jabatan yang cocok.</li>}
      </ol>
    </div>
  );
}
