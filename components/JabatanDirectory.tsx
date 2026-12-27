"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { Dropdown, DropdownOption, SortDropdown } from "@/components/Dropdown";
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

type SortKey = "kuota" | "gaji" | "nama";
const SORTS: { value: SortKey; label: string }[] = [
  { value: "kuota", label: "Kuota terbanyak" },
  { value: "gaji", label: "Gaji tertinggi" },
  { value: "nama", label: "Nama A–Z" },
];
const COLS = "md:grid-cols-[minmax(0,1fr)_90px_90px_130px_90px]";
const SHOWN = 30;

export function JabatanDirectory({ items, instansiList }: { items: JabatanDirItem[]; instansiList: string[] }) {
  const [q, setQ] = useState("");
  const [inst, setInst] = useState<string | null>(null);
  const [cariInst, setCariInst] = useState("");
  const [sort, setSort] = useState<SortKey>("kuota");
  const [semua, setSemua] = useState(false);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items
      .filter((j) => (!inst || j.instansi.includes(inst)) && (!needle
        || j.nama.toLowerCase().includes(needle)
        || j.kode.some((k) => k.toLowerCase().includes(needle))
        || j.instansi.some((i) => i.toLowerCase().includes(needle))))
      .sort((a, b) => sort === "nama" ? a.nama.localeCompare(b.nama, "id")
        : sort === "gaji" ? (b.gajiMax ?? 0) - (a.gajiMax ?? 0) || b.totalKuota - a.totalKuota
          : b.totalKuota - a.totalKuota);
  }, [items, q, inst, sort]);

  return (
    <section aria-label="Daftar jabatan" className="mt-8">
      <div className="relative z-20 flex flex-col gap-3 md:flex-row md:items-center">
        <label className="flex h-11 min-w-0 items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4 focus-within:border-slate-400 md:w-[320px]">
          <Search aria-hidden className="size-4 shrink-0 text-slate-400" />
          <span className="sr-only">Cari nama atau kode jabatan</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari jabatan"
            className="min-w-0 flex-1 bg-transparent text-[13.5px] placeholder:text-slate-400 focus:outline-none" />
          {q && (
            <button type="button" onClick={() => setQ("")} aria-label="Hapus pencarian" className="text-slate-400 hover:text-ink">
              <X aria-hidden className="size-4" />
            </button>
          )}
        </label>
        <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
          <Dropdown title="Instansi" value={inst} onClear={() => setInst(null)}
            search={{ value: cariInst, onChange: setCariInst, placeholder: "Cari instansi" }}>
            {(close) => (
              <ul role="listbox" aria-label="Instansi">
                {instansiList.filter((i) => i.toLowerCase().includes(cariInst.trim().toLowerCase())).map((i) => (
                  <DropdownOption key={i} selected={i === inst} onSelect={() => { setInst(i); close(); }}>{i}</DropdownOption>
                ))}
              </ul>
            )}
          </Dropdown>
          <SortDropdown value={sort} options={SORTS} onChange={setSort} />
        </div>
      </div>

      <p className="mt-5 text-[13px] text-slate-500 tabular-nums" aria-live="polite">
        <strong className="font-semibold text-ink">{num(filtered.length)}</strong> jabatan
      </p>

      {filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-[15px] font-semibold">Tidak ada jabatan yang cocok</p>
          <button type="button" onClick={() => { setQ(""); setInst(null); }}
            className="mt-5 h-10 rounded-full border border-slate-300 px-5 text-[13px] font-semibold hover:bg-slate-50">
            Hapus pencarian
          </button>
        </div>
      ) : (
        <>
          <div className={`mt-4 hidden gap-x-6 border-b border-slate-200 pb-2.5 text-[12px] text-slate-500 md:grid ${COLS}`}>
            <span>Jabatan</span>
            <span className="text-right">Formasi</span>
            <span className="text-right">Lokasi</span>
            <span className="text-right">Gaji</span>
            <span className="text-right">Kuota</span>
          </div>
          <ol className="divide-y divide-slate-100 max-md:mt-2">
            {filtered.map((j, i) => (
              <li key={j.slug} className={!semua && i >= SHOWN ? "hidden" : ""}>
                <Link href={`/jabatan/${j.slug}`} prefetch={false}
                  className={`group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 py-3.5 text-[13px] tabular-nums ${COLS}`}>
                  <span className="min-w-0">
                    <span className="block text-[14px] leading-snug font-semibold text-ink group-hover:text-maroon-700">{prettyJabatan(j.nama)}</span>
                    <span className="mt-0.5 block truncate text-[12.5px] text-slate-500">
                      {j.instansi.length > 1 ? `${j.instansi.length} instansi` : j.instansi[0]}
                      <span className="md:hidden">, {num(j.lokasiCount)} lokasi</span>
                    </span>
                  </span>
                  <span className="hidden text-right text-slate-600 md:block">{num(j.totalFormasi)}</span>
                  <span className="hidden text-right text-slate-600 md:block">{num(j.lokasiCount)}</span>
                  <span className="hidden text-right text-slate-600 md:block">{gajiRange(j.gajiMin, j.gajiMax) || "–"}</span>
                  <span className="text-right text-[14px] font-semibold text-ink">
                    {num(j.totalKuota)}
                    <span className="block text-[11.5px] font-normal text-slate-500 md:hidden">kuota</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          {!semua && filtered.length > SHOWN && (
            <div className="mt-6 text-center">
              <button type="button" onClick={() => setSemua(true)} className="h-11 rounded-full border border-slate-300 px-6 text-[13.5px] font-medium hover:bg-slate-50">
                Tampilkan {num(filtered.length - SHOWN)} jabatan lainnya
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
