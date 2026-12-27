"use client";

import { useMemo, useState, type ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Dropdown, DropdownOption } from "./Dropdown";
import { InstansiLogo } from "./InstansiLogo";
import { PELUANG } from "./Peluang";
import { PELUANG_OPTS, parseQuery, scoreProdi, type FacetOption, type Facets, type Filters, type PeluangKey } from "@/lib/search-engine";
import { jenjangLabel, num } from "@/lib/format";
import type { Jenjang } from "@/lib/types";

export type InstansiMeta = {
  slug: string;
  nama: string;
  singkatan: string;
  logo: string | null;
};

export type ProdiMeta = {
  slug: string;
  label: string;
  jenjang: Jenjang;
};

type MenuId = "jenjang" | "instansi" | "unit" | "lokasi" | "peluang";

type Props = {
  facets: Facets;
  filters: Filters;
  instansiMap: Map<string, InstansiMeta>;
  prodiOptions: ProdiMeta[];
  /** Jika jurusan sudah dipilih, jenjang otomatis mengikuti jurusan. */
  lockedJenjang?: string | null;
  /** Nama provinsi atau lokasi yang sedang dipilih. */
  lokasiLabel: string | null;
  onPick: (k: string, v: string) => void;
  onToggleJurusan: (slug: string) => void;
  onClear: (k: string) => void;
  /** Membuka panel berisi semua filter. */
  onOpenAll: () => void;
};

const PILL = "inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border text-[13px] font-medium transition-colors";
const PILL_OFF = "border-slate-200 bg-white text-ink hover:border-slate-300 hover:bg-slate-50";
const PILL_ON = "border-maroon-600/40 bg-maroon-50 text-maroon-700";

/** Filter yang paling sering dipakai. Sisanya ada di panel "Semua filter". */
export function CariQuickFilters({ facets, filters, instansiMap, prodiOptions, lockedJenjang, lokasiLabel, onPick, onToggleJurusan, onClear, onOpenAll }: Props) {
  // Kata kunci dipakai bergantian; dikosongkan setiap dropdown dibuka
  const [q, setQ] = useState("");

  const jurusan = useMemo(() => new Set(filters.jurusan ?? []), [filters.jurusan]);
  const prodi = useMemo(() => {
    const parsed = parseQuery(q);
    const list = parsed.raw
      ? prodiOptions
          .map((p) => ({ p, s: scoreProdi(parsed, p) }))
          .filter((x) => x.s > 0)
          .sort((a, b) => b.s - a.s)
          .map((x) => x.p)
      : prodiOptions;
    // Yang sudah dipilih selalu di atas
    return [...list.filter((p) => jurusan.has(p.slug)), ...list.filter((p) => !jurusan.has(p.slug)).slice(0, 60)];
  }, [prodiOptions, q, jurusan]);

  const labelOf = (options: FacetOption[], value?: string) => (value ? (options.find((o) => o.value === value)?.label ?? value) : null);
  const search = (options: FacetOption[]) => {
    const needle = q.trim().toLowerCase();
    if (!needle) return options;
    return options.filter((o) => `${o.label} ${o.value} ${instansiMap.get(o.value)?.singkatan ?? ""}`.toLowerCase().includes(needle));
  };

  const instansi = filters.instansi ? instansiMap.get(filters.instansi) : undefined;
  const others = (filters.bebas?.length ?? 0) + [filters.disabilitas, filters.jenis, filters.penempatan, filters.pengadaan, filters.str, filters.gaji, filters.usia, filters.ipk].filter(Boolean).length;

  const menu = (id: MenuId, title: string, value: string | null, options: FacetOption[], placeholder?: string, render?: (o: FacetOption) => ReactNode) => {
    const list = placeholder ? search(options) : options;
    return (
      <Dropdown title={title} value={value} onClear={() => onClear(id)} search={placeholder ? { value: q, onChange: setQ, placeholder } : undefined}>
        {(close) => (
          <ul role="listbox" aria-label={title}>
            {list.length === 0 && <li className="px-3 py-8 text-center text-[13px] text-slate-500">Tidak ditemukan.</li>}
            {list.map((o) => (
              <DropdownOption key={o.value} selected={filters[id] === o.value} count={num(o.count)} onSelect={() => { onPick(id, o.value); close(); }}>
                {render?.(o) ?? <span className="truncate">{o.label}</span>}
              </DropdownOption>
            ))}
          </ul>
        )}
      </Dropdown>
    );
  };

  return (
    <div className="relative z-[25] flex items-center gap-2 overflow-x-auto [scrollbar-width:none] max-md:-mx-4 max-md:px-4 md:flex-wrap md:overflow-visible [&::-webkit-scrollbar]:hidden">
      <button type="button" onClick={onOpenAll} aria-haspopup="dialog" className={`${PILL} shrink-0 px-4 md:order-last ${others ? PILL_ON : PILL_OFF}`}>
        <SlidersHorizontal aria-hidden className="size-3.5" />
        <span className="max-md:hidden">Semua filter</span>
        <span className="md:hidden">Filter</span>
        {others > 0 && <span className="tabular-nums">({others})</span>}
      </button>

      <Dropdown title="Jurusan" onClear={() => onClear("jurusan")}
        value={jurusan.size > 1 ? `${jurusan.size} jurusan` : jurusan.size ? (prodiOptions.find((p) => jurusan.has(p.slug))?.label ?? filters.jurusan![0]) : null}
        search={{ value: q, onChange: setQ, placeholder: "Cari jurusan, bisa pilih beberapa" }}
        footer={jurusan.size ? (close) => (
          <button type="button" onClick={close} className="h-11 w-full rounded-full bg-maroon-600 text-[13.5px] font-semibold text-white hover:bg-maroon-700 md:h-9">Selesai</button>
        ) : undefined}>
        {() => (
          <ul role="listbox" aria-multiselectable="true" aria-label="Jurusan">
            {prodi.length === 0 && <li className="px-3 py-8 text-center text-[13px] text-slate-500">Jurusan tidak ditemukan.</li>}
            {prodi.map((p) => (
              <DropdownOption key={p.slug} multi selected={jurusan.has(p.slug)} onSelect={() => onToggleJurusan(p.slug)}>
                <span className="truncate">{p.label}</span>
              </DropdownOption>
            ))}
          </ul>
        )}
      </Dropdown>

      {lockedJenjang ? (
        <span title="Jenjang mengikuti jurusan yang dipilih" className={`${PILL} shrink-0 border-slate-200 px-4 text-slate-400`}>{jenjangLabel(lockedJenjang)}</span>
      ) : (
        menu("jenjang", "Jenjang", filters.jenjang ? jenjangLabel(filters.jenjang) : null, facets.jenjang.map((o) => ({ ...o, label: jenjangLabel(o.label) })))
      )}

      {menu("instansi", "Instansi", filters.instansi ? instansi?.singkatan || instansi?.nama || filters.instansi : null, facets.instansi, "Cari instansi atau singkatan", (o) => {
        const meta = instansiMap.get(o.value);
        return (
          <>
            <InstansiLogo nama={meta?.nama ?? o.label} logo={meta?.logo ?? null} singkatan={meta?.singkatan ?? o.label.slice(0, 3).toUpperCase()} size={22} />
            <span className="truncate">{o.label}</span>
          </>
        );
      })}

      {filters.instansi && facets.unit.length > 0 && menu("unit", "Unit kerja", labelOf(facets.unit, filters.unit), facets.unit, "Cari unit, biro, atau ditjen")}

      {menu("lokasi", "Provinsi", lokasiLabel, facets.lokasi, "Cari provinsi")}

      {menu("peluang", "Persaingan", filters.peluang ? PELUANG[filters.peluang].label : null, facets.peluang, undefined, (o) => (
        <>
          <span aria-hidden className={`size-2 shrink-0 rounded-full ${PELUANG[o.value as PeluangKey]?.dot ?? "bg-slate-300"}`} />
          <span className="truncate">{PELUANG_OPTS.find((p) => p.key === o.value)?.label ?? o.label}</span>
        </>
      ))}
    </div>
  );
}
