"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Building2, Check, ChevronDown, GraduationCap, Landmark, Lock, MapPin, RotateCcw, Search, ShieldCheck, Wallet, X } from "lucide-react";
import { InstansiLogo } from "./InstansiLogo";
import { EXCLUDE_SYARAT_OPTS, type ExcludeSyaratKey, type FacetOption, type Facets, type Filters } from "@/lib/search-engine";
import { jenjangLabel, num } from "@/lib/format";

export type InstansiMeta = {
  slug: string;
  nama: string;
  singkatan: string;
  logo: string | null;
};

export type ProdiMeta = {
  slug: string;
  label: string;
};

type GajiOpt = { value: string; label: string };

type Props = {
  facets: Facets;
  filters: Filters;
  instansiMap: Map<string, InstansiMeta>;
  prodiOptions: ProdiMeta[];
  gajiOpts: GajiOpt[];
  hasFilters: boolean;
  /** Jika user sudah memilih jurusan/prodi spesifik, jenjang otomatis terkunci mengikuti jurusan. */
  lockedJenjang?: string | null;
  onPick: (k: string, v: string) => void;
  onToggleJurusan: (slug: string) => void;
  onClear: (k: string) => void;
  onToggleBebas: (k: ExcludeSyaratKey) => void;
  onReset: () => void;
};

type MenuId = "jurusan" | "instansi" | "unit" | "lokasi" | "jenjang" | "gaji" | "bebas";

export function CariQuickFilters({ facets, filters, instansiMap, prodiOptions, gajiOpts, hasFilters, lockedJenjang, onPick, onToggleJurusan, onClear, onToggleBebas, onReset }: Props) {
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [jurusanQ, setJurusanQ] = useState("");
  const [instansiQ, setInstansiQ] = useState("");
  const [unitQ, setUnitQ] = useState("");
  const [lokasiQ, setLokasiQ] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Tutup dropdown saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  // Auto-focus kolom pencarian di dalam dropdown
  useEffect(() => {
    if (openMenu === "jurusan" || openMenu === "instansi" || openMenu === "unit" || openMenu === "lokasi") {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [openMenu]);

  const toggle = (id: MenuId) => {
    setOpenMenu((cur) => {
      const next = cur === id ? null : id;
      if (next === "jurusan") setJurusanQ("");
      if (next === "instansi") setInstansiQ("");
      if (next === "unit") setUnitQ("");
      if (next === "lokasi") setLokasiQ("");
      return next;
    });
  };

  const selectedJurusanSet = useMemo(() => new Set(filters.jurusan ?? []), [filters.jurusan]);
  const selectedJurusanCount = selectedJurusanSet.size;
  const activeJurusanLabel = useMemo(() => {
    if (selectedJurusanCount === 0) return "Pilih jurusan";
    if (selectedJurusanCount === 1) {
      const slug = filters.jurusan![0];
      return prodiOptions.find((p) => p.slug === slug)?.label ?? slug;
    }
    return `${selectedJurusanCount} jurusan dipilih`;
  }, [selectedJurusanCount, filters.jurusan, prodiOptions]);

  const filteredProdi = useMemo(() => {
    const q = jurusanQ.trim().toLowerCase();
    const list = q
      ? prodiOptions.filter((p) => p.label.toLowerCase().includes(q) || p.slug.includes(q))
      : prodiOptions;
    // Prioritaskan jurusan yang sedang terpilih di bagian atas
    const selected: ProdiMeta[] = [];
    const rest: ProdiMeta[] = [];
    for (const p of list) {
      if (selectedJurusanSet.has(p.slug)) selected.push(p);
      else if (rest.length < 60) rest.push(p);
    }
    return [...selected, ...rest];
  }, [prodiOptions, jurusanQ, selectedJurusanSet]);

  const activeInstansi = filters.instansi ? instansiMap.get(filters.instansi) : undefined;
  const activeUnitLabel = useMemo(() => {
    if (!filters.unit) return null;
    return facets.unit.find((o) => o.value === filters.unit)?.label ?? filters.unit;
  }, [filters.unit, facets.unit]);
  const activeLokasiLabel = useMemo(() => {
    if (!filters.lokasi) return null;
    return facets.lokasi.find((o) => o.value === filters.lokasi)?.label ?? filters.lokasi;
  }, [filters.lokasi, facets.lokasi]);
  const activeGajiLabel = useMemo(() => {
    if (!filters.gaji) return null;
    return gajiOpts.find((g) => g.value === String(filters.gaji))?.label ?? `≥ Rp ${num(Math.round(filters.gaji / 1_000_000))} jt`;
  }, [filters.gaji, gajiOpts]);

  const filteredInstansi = useMemo(() => {
    const q = instansiQ.trim().toLowerCase();
    if (!q) return facets.instansi;
    return facets.instansi.filter((o) => {
      const meta = instansiMap.get(o.value);
      return (
        o.label.toLowerCase().includes(q) ||
        (meta?.singkatan && meta.singkatan.toLowerCase().includes(q)) ||
        o.value.includes(q)
      );
    });
  }, [facets.instansi, instansiQ, instansiMap]);

  const filteredUnit = useMemo(() => {
    const q = unitQ.trim().toLowerCase();
    if (!q) return facets.unit;
    return facets.unit.filter((o) => o.label.toLowerCase().includes(q) || o.value.includes(q));
  }, [facets.unit, unitQ]);

  const filteredLokasi = useMemo(() => {
    const q = lokasiQ.trim().toLowerCase();
    if (!q) return facets.lokasi;
    return facets.lokasi.filter((o) => o.label.toLowerCase().includes(q) || o.value.includes(q));
  }, [facets.lokasi, lokasiQ]);

  const unitEnabled = Boolean(activeInstansi) && facets.unit.length > 0;

  const bebasCount = (filters.bebas?.length ?? 0) + (filters.disabilitas === "ya" ? 1 : 0);

  return (
    <div ref={wrapRef} className="relative z-20 rounded-[18px] bg-[#F5F5F7] p-2 md:rounded-[22px] md:p-2.5">
      {openMenu && (
        <button
          type="button"
          aria-label="Tutup menu filter"
          onClick={() => setOpenMenu(null)}
          className="fixed inset-0 z-40 bg-ink/35 backdrop-blur-[1px] md:hidden"
        />
      )}
      <div className="flex flex-nowrap items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex-wrap md:overflow-visible">
        {/* 0. Dropdown Multi-Jurusan (bisa pilih >1 prodi) */}
        <div className="relative shrink-0">
          <div className="inline-flex items-center">
            <button
              type="button"
              aria-expanded={openMenu === "jurusan"}
              aria-haspopup="listbox"
              onClick={() => toggle("jurusan")}
              className={`inline-flex h-9 max-w-[230px] items-center gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-all sm:max-w-[260px] ${
                selectedJurusanCount > 0
                  ? "border-[#DC2626]/30 bg-white pr-8 text-ink shadow-[0_2px_10px_-4px_rgba(220,38,38,0.28)] ring-1 ring-[#DC2626]/15"
                  : "border-transparent bg-white text-ink shadow-2xs hover:border-[#DCDCE0]"
              }`}
            >
              <GraduationCap aria-hidden className={`size-4 shrink-0 ${selectedJurusanCount > 0 ? "text-[#DC2626]" : "text-muted"}`} />
              <span className="min-w-0 truncate">{activeJurusanLabel}</span>
              {selectedJurusanCount === 0 && (
                <ChevronDown aria-hidden className={`size-3.5 shrink-0 text-muted transition-transform ${openMenu === "jurusan" ? "rotate-180" : ""}`} />
              )}
            </button>
            {selectedJurusanCount > 0 && (
              <button
                type="button"
                aria-label="Hapus semua filter jurusan"
                onClick={() => {
                  onClear("jurusan");
                  setOpenMenu(null);
                }}
                className="absolute right-2 inline-flex size-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-red-50 hover:text-[#DC2626]"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            )}
          </div>

          {openMenu === "jurusan" && (
            <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 max-h-[75dvh] overflow-hidden rounded-2xl border border-[#E5E5EA] bg-white shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28)] animate-fade md:absolute md:inset-x-auto md:bottom-auto md:left-0 md:top-full md:z-40 md:mt-2 md:max-h-none md:w-[min(360px,calc(100vw-2rem))]">
              <div className="border-b border-[#F0F0F3] p-2.5">
                <div className="flex items-center gap-2 rounded-xl bg-[#F5F5F7] px-3 py-2">
                  <Search aria-hidden className="size-4 shrink-0 text-muted" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={jurusanQ}
                    onChange={(e) => setJurusanQ(e.target.value)}
                    placeholder="Cari & centang lebih dari 1 jurusan…"
                    className="min-w-0 flex-1 bg-transparent text-[13px] text-ink placeholder:text-muted focus:outline-none"
                  />
                  {jurusanQ && (
                    <button type="button" onClick={() => setJurusanQ("")} className="text-muted hover:text-ink" aria-label="Bersihkan pencarian">
                      <X aria-hidden className="size-3.5" />
                    </button>
                  )}
                </div>
                <p className="mt-1.5 px-1 text-[11px] text-muted">
                  Bisa pilih lebih dari satu jurusan sekaligus ({selectedJurusanCount} terpilih).
                </p>
              </div>
              <ul role="listbox" aria-multiselectable="true" aria-label="Daftar jurusan" className="max-h-64 overflow-y-auto p-1.5 [scrollbar-width:thin]">
                {filteredProdi.map((p) => {
                  const checked = selectedJurusanSet.has(p.slug);
                  return (
                    <li key={p.slug}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={checked}
                        onClick={() => onToggleJurusan(p.slug)}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] transition-colors ${
                          checked ? "bg-red-50/70 font-semibold text-[#B91C1C]" : "text-ink hover:bg-[#F5F5F7]"
                        }`}
                      >
                        <span
                          className={`inline-flex size-4 shrink-0 items-center justify-center rounded border transition-colors ${
                            checked ? "border-[#DC2626] bg-[#DC2626] text-white" : "border-[#D1D1D6] bg-white"
                          }`}
                        >
                          {checked && <Check aria-hidden className="size-3" />}
                        </span>
                        <span className="min-w-0 flex-1 truncate">{p.label}</span>
                      </button>
                    </li>
                  );
                })}
                {filteredProdi.length === 0 && (
                  <li className="px-3 py-6 text-center text-[12.5px] text-muted">Jurusan tidak ditemukan.</li>
                )}
              </ul>
              {selectedJurusanCount > 0 && (
                <div className="flex items-center justify-between border-t border-[#F0F0F3] bg-[#FAFAFB] px-3 py-2">
                  <button
                    type="button"
                    onClick={() => onClear("jurusan")}
                    className="text-[12px] font-medium text-muted hover:text-[#DC2626]"
                  >
                    Reset jurusan
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenMenu(null)}
                    className="rounded-lg bg-[#DC2626] px-3 py-1 text-[12px] font-semibold text-white hover:bg-[#B91C1C]"
                  >
                    Selesai
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 1. Dropdown Instansi dengan logo */}
        <div className="relative shrink-0">
          <div className="inline-flex items-center">
            <button
              type="button"
              aria-expanded={openMenu === "instansi"}
              aria-haspopup="listbox"
              onClick={() => toggle("instansi")}
              className={`inline-flex h-9 max-w-[240px] items-center gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-all sm:max-w-[280px] ${
                activeInstansi
                  ? "border-[#DC2626]/30 bg-white pr-8 text-ink shadow-[0_2px_10px_-4px_rgba(220,38,38,0.28)] ring-1 ring-[#DC2626]/15"
                  : "border-transparent bg-white text-ink shadow-2xs hover:border-[#DCDCE0]"
              }`}
            >
              {activeInstansi ? (
                <InstansiLogo
                  nama={activeInstansi.nama}
                  logo={activeInstansi.logo}
                  singkatan={activeInstansi.singkatan}
                  size={20}
                />
              ) : (
                <Building2 aria-hidden className="size-4 shrink-0 text-muted" />
              )}
              <span className="min-w-0 truncate">
                {activeInstansi ? activeInstansi.singkatan || activeInstansi.nama : "Pilih instansi"}
              </span>
              {!activeInstansi && (
                <ChevronDown aria-hidden className={`size-3.5 shrink-0 text-muted transition-transform ${openMenu === "instansi" ? "rotate-180" : ""}`} />
              )}
            </button>
            {activeInstansi && (
              <button
                type="button"
                aria-label="Hapus filter instansi"
                onClick={() => {
                  onClear("instansi");
                  setOpenMenu(null);
                }}
                className="absolute right-2 inline-flex size-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-red-50 hover:text-[#DC2626]"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            )}
          </div>

          {openMenu === "instansi" && (
            <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 max-h-[75dvh] overflow-hidden rounded-2xl border border-[#E5E5EA] bg-white shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28)] animate-fade md:absolute md:inset-x-auto md:bottom-auto md:left-0 md:top-full md:z-40 md:mt-2 md:max-h-none md:w-[min(370px,calc(100vw-2rem))]">
              <div className="border-b border-[#F0F0F3] p-2.5">
                <div className="flex items-center gap-2 rounded-xl bg-[#F5F5F7] px-3 py-2">
                  <Search aria-hidden className="size-4 shrink-0 text-muted" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={instansiQ}
                    onChange={(e) => setInstansiQ(e.target.value)}
                    placeholder="Cari instansi atau singkatan (mis. BPS, Kemenkeu)…"
                    className="min-w-0 flex-1 bg-transparent text-[13px] text-ink placeholder:text-muted focus:outline-none"
                  />
                  {instansiQ && (
                    <button type="button" onClick={() => setInstansiQ("")} className="text-muted hover:text-ink" aria-label="Bersihkan pencarian">
                      <X aria-hidden className="size-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <ul role="listbox" aria-label="Daftar instansi" className="max-h-72 overflow-y-auto p-1.5 [scrollbar-width:thin]">
                {filters.instansi && !instansiQ && (
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        onClear("instansi");
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-[#DC2626] transition-colors hover:bg-red-50"
                    >
                      <RotateCcw aria-hidden className="size-4 shrink-0" />
                      Semua instansi
                    </button>
                  </li>
                )}
                {filteredInstansi.length === 0 ? (
                  <li className="px-3 py-6 text-center text-[13px] text-muted">Instansi tidak ditemukan.</li>
                ) : (
                  filteredInstansi.map((o) => {
                    const meta = instansiMap.get(o.value);
                    const on = filters.instansi === o.value;
                    return (
                      <li key={o.value} role="option" aria-selected={on}>
                        <button
                          type="button"
                          onClick={() => {
                            onPick("instansi", o.value);
                            setOpenMenu(null);
                          }}
                          className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                            on ? "bg-red-50/90 text-[#B91C1C]" : "text-ink hover:bg-[#F5F5F7]"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <InstansiLogo
                              nama={meta?.nama ?? o.label}
                              logo={meta?.logo ?? null}
                              singkatan={meta?.singkatan ?? o.label.slice(0, 3).toUpperCase()}
                              size={26}
                            />
                            <span className="min-w-0">
                              <span className={`block truncate text-[13px] leading-snug ${on ? "font-semibold" : "font-medium"}`}>
                                {o.label}
                              </span>
                              {meta?.singkatan && meta.singkatan.toLowerCase() !== o.label.toLowerCase() && (
                                <span className="block truncate text-[11px] text-muted">{meta.singkatan}</span>
                              )}
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1.5">
                            <span className={`text-[12px] tabular-nums ${on ? "font-semibold text-[#B91C1C]" : "text-muted"}`}>
                              {num(o.count)}
                            </span>
                            {on && <Check aria-hidden className="size-3.5 text-[#DC2626]" />}
                          </span>
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          )}
        </div>

        {/* 2. Dropdown Unit / Biro / Ditjen (cascading — aktif setelah pilih instansi) */}
        <div className="relative shrink-0">
          <div className="inline-flex items-center">
            <button
              type="button"
              disabled={!unitEnabled}
              aria-expanded={openMenu === "unit"}
              aria-haspopup="listbox"
              title={activeInstansi ? "Filter direktorat, biro, kanwil, atau unit kerja" : "Pilih instansi terlebih dahulu"}
              onClick={() => unitEnabled && toggle("unit")}
              className={`inline-flex h-9 max-w-[230px] items-center gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-all sm:max-w-[270px] ${
                !unitEnabled
                  ? "cursor-not-allowed border-transparent bg-white/55 text-muted/70"
                  : activeUnitLabel
                    ? "border-[#DC2626]/30 bg-white pr-8 text-ink shadow-[0_2px_10px_-4px_rgba(220,38,38,0.28)] ring-1 ring-[#DC2626]/15"
                    : "border-transparent bg-white text-ink shadow-2xs hover:border-[#DCDCE0]"
              }`}
            >
              <Landmark aria-hidden className={`size-4 shrink-0 ${activeUnitLabel ? "text-[#DC2626]" : "text-muted/80"}`} />
              <span className="min-w-0 truncate">
                {activeUnitLabel ?? (activeInstansi ? "Unit / Biro" : "Unit / Biro")}
              </span>
              {!activeUnitLabel && (
                <ChevronDown
                  aria-hidden
                  className={`size-3.5 shrink-0 text-muted/75 transition-transform ${openMenu === "unit" ? "rotate-180" : ""}`}
                />
              )}
            </button>
            {activeUnitLabel && unitEnabled && (
              <button
                type="button"
                aria-label="Hapus filter unit kerja"
                onClick={() => {
                  onClear("unit");
                  setOpenMenu(null);
                }}
                className="absolute right-2 inline-flex size-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-red-50 hover:text-[#DC2626]"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            )}
          </div>

          {openMenu === "unit" && unitEnabled && (
            <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 max-h-[75dvh] overflow-hidden rounded-2xl border border-[#E5E5EA] bg-white shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28)] animate-fade md:absolute md:inset-x-auto md:bottom-auto md:left-0 md:top-full md:z-40 md:mt-2 md:max-h-none md:w-[min(370px,calc(100vw-2rem))]">
              <div className="border-b border-[#F0F0F3] p-2.5">
                <div className="flex items-center gap-2 rounded-xl bg-[#F5F5F7] px-3 py-2">
                  <Search aria-hidden className="size-4 shrink-0 text-muted" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={unitQ}
                    onChange={(e) => setUnitQ(e.target.value)}
                    placeholder={`Cari unit / biro / ditjen di ${activeInstansi?.singkatan || activeInstansi?.nama}…`}
                    className="min-w-0 flex-1 bg-transparent text-[13px] text-ink placeholder:text-muted focus:outline-none"
                  />
                  {unitQ && (
                    <button type="button" onClick={() => setUnitQ("")} className="text-muted hover:text-ink" aria-label="Bersihkan pencarian">
                      <X aria-hidden className="size-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <ul role="listbox" aria-label="Daftar unit kerja" className="max-h-72 overflow-y-auto p-1.5 [scrollbar-width:thin]">
                {filters.unit && !unitQ && (
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        onClear("unit");
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-[#DC2626] transition-colors hover:bg-red-50"
                    >
                      <RotateCcw aria-hidden className="size-4 shrink-0" />
                      Semua unit kerja
                    </button>
                  </li>
                )}
                {filteredUnit.length === 0 ? (
                  <li className="px-3 py-6 text-center text-[13px] text-muted">Unit kerja tidak ditemukan.</li>
                ) : (
                  filteredUnit.map((o) => (
                    <SimpleOptionRow
                      key={o.value}
                      option={o}
                      active={filters.unit === o.value}
                      onSelect={() => {
                        onPick("unit", o.value);
                        setOpenMenu(null);
                      }}
                    />
                  ))
                )}
              </ul>
            </div>
          )}
        </div>

        {/* 3. Dropdown Provinsi */}
        {facets.lokasi.length > 0 && (
          <div className="relative shrink-0">
            <div className="inline-flex items-center">
              <button
                type="button"
                aria-expanded={openMenu === "lokasi"}
                aria-haspopup="listbox"
                onClick={() => toggle("lokasi")}
                className={`inline-flex h-9 max-w-[200px] items-center gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-all ${
                  activeLokasiLabel
                    ? "border-[#DC2626]/30 bg-white pr-8 text-ink shadow-[0_2px_10px_-4px_rgba(220,38,38,0.28)] ring-1 ring-[#DC2626]/15"
                    : "border-transparent bg-white text-ink shadow-2xs hover:border-[#DCDCE0]"
                }`}
              >
                <MapPin aria-hidden className={`size-4 shrink-0 ${activeLokasiLabel ? "text-[#DC2626]" : "text-muted"}`} />
                <span className="min-w-0 truncate">{activeLokasiLabel ?? "Provinsi"}</span>
                {!activeLokasiLabel && (
                  <ChevronDown aria-hidden className={`size-3.5 shrink-0 text-muted transition-transform ${openMenu === "lokasi" ? "rotate-180" : ""}`} />
                )}
              </button>
              {activeLokasiLabel && (
                <button
                  type="button"
                  aria-label="Hapus filter provinsi"
                  onClick={() => {
                    onClear("lokasi");
                    setOpenMenu(null);
                  }}
                  className="absolute right-2 inline-flex size-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-red-50 hover:text-[#DC2626]"
                >
                  <X aria-hidden className="size-3.5" />
                </button>
              )}
            </div>

            {openMenu === "lokasi" && (
              <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 max-h-[75dvh] overflow-hidden rounded-2xl border border-[#E5E5EA] bg-white shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28)] animate-fade md:absolute md:inset-x-auto md:bottom-auto md:left-0 md:top-full md:z-40 md:mt-2 md:max-h-none md:w-[min(300px,calc(100vw-2rem))]">
                <div className="border-b border-[#F0F0F3] p-2.5">
                  <div className="flex items-center gap-2 rounded-xl bg-[#F5F5F7] px-3 py-2">
                    <Search aria-hidden className="size-4 shrink-0 text-muted" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={lokasiQ}
                      onChange={(e) => setLokasiQ(e.target.value)}
                      placeholder="Cari provinsi…"
                      className="min-w-0 flex-1 bg-transparent text-[13px] text-ink placeholder:text-muted focus:outline-none"
                    />
                    {lokasiQ && (
                      <button type="button" onClick={() => setLokasiQ("")} className="text-muted hover:text-ink" aria-label="Bersihkan pencarian">
                        <X aria-hidden className="size-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <ul role="listbox" aria-label="Daftar provinsi" className="max-h-64 overflow-y-auto p-1.5 [scrollbar-width:thin]">
                  {filteredLokasi.length === 0 ? (
                    <li className="px-3 py-6 text-center text-[13px] text-muted">Provinsi tidak ditemukan.</li>
                  ) : (
                    filteredLokasi.map((o) => (
                      <SimpleOptionRow
                        key={o.value}
                        option={o}
                        active={filters.lokasi === o.value}
                        onSelect={() => {
                          onPick("lokasi", o.value);
                          setOpenMenu(null);
                        }}
                      />
                    ))
                  )}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* 4. Dropdown Jenjang (otomatis terkunci jika jurusan sudah terdeteksi) */}
        {(facets.jenjang.length > 0 || lockedJenjang) && (
          <div className="relative shrink-0">
            {lockedJenjang ? (
              <button
                type="button"
                disabled
                title="Jenjang otomatis mengikuti jurusan yang dipilih"
                className="inline-flex h-9 cursor-not-allowed items-center gap-1.5 rounded-xl border border-transparent bg-white/60 px-3 text-[12.5px] font-medium text-muted"
              >
                <Lock aria-hidden className="size-3.5 shrink-0 text-muted/80" />
                <span>{jenjangLabel(lockedJenjang)}</span>
              </button>
            ) : (
              <>
                <div className="inline-flex items-center">
                  <button
                    type="button"
                    aria-expanded={openMenu === "jenjang"}
                    aria-haspopup="listbox"
                    onClick={() => toggle("jenjang")}
                    className={`inline-flex h-9 items-center gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-all ${
                      filters.jenjang
                        ? "border-[#DC2626]/30 bg-white pr-8 text-ink shadow-[0_2px_10px_-4px_rgba(220,38,38,0.28)] ring-1 ring-[#DC2626]/15"
                        : "border-transparent bg-white text-ink shadow-2xs hover:border-[#DCDCE0]"
                    }`}
                  >
                    <GraduationCap aria-hidden className={`size-4 shrink-0 ${filters.jenjang ? "text-[#DC2626]" : "text-muted"}`} />
                    <span>{filters.jenjang ? jenjangLabel(filters.jenjang) : "Jenjang"}</span>
                    {!filters.jenjang && (
                      <ChevronDown aria-hidden className={`size-3.5 shrink-0 text-muted transition-transform ${openMenu === "jenjang" ? "rotate-180" : ""}`} />
                    )}
                  </button>
                  {filters.jenjang && (
                    <button
                      type="button"
                      aria-label="Hapus filter jenjang"
                      onClick={() => {
                        onClear("jenjang");
                        setOpenMenu(null);
                      }}
                      className="absolute right-2 inline-flex size-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-red-50 hover:text-[#DC2626]"
                    >
                      <X aria-hidden className="size-3.5" />
                    </button>
                  )}
                </div>

                {openMenu === "jenjang" && (
                  <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 overflow-hidden rounded-2xl border border-[#E5E5EA] bg-white p-1.5 shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28)] animate-fade md:absolute md:inset-x-auto md:bottom-auto md:left-0 md:top-full md:z-40 md:mt-2 md:w-56">
                    <ul role="listbox" aria-label="Daftar jenjang" className="max-h-64 overflow-y-auto [scrollbar-width:thin]">
                      {facets.jenjang.map((o) => (
                        <SimpleOptionRow
                          key={o.value}
                          option={{ ...o, label: jenjangLabel(o.label) }}
                          active={filters.jenjang === o.value}
                          onSelect={() => {
                            onPick("jenjang", o.value);
                            setOpenMenu(null);
                          }}
                        />
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* 5. Dropdown Gaji minimal */}
        <div className="relative shrink-0">
          <div className="inline-flex items-center">
            <button
              type="button"
              aria-expanded={openMenu === "gaji"}
              aria-haspopup="listbox"
              onClick={() => toggle("gaji")}
              className={`inline-flex h-9 items-center gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-all ${
                activeGajiLabel
                  ? "border-[#DC2626]/30 bg-white pr-8 text-ink shadow-[0_2px_10px_-4px_rgba(220,38,38,0.28)] ring-1 ring-[#DC2626]/15"
                  : "border-transparent bg-white text-ink shadow-2xs hover:border-[#DCDCE0]"
              }`}
            >
              <Wallet aria-hidden className={`size-4 shrink-0 ${activeGajiLabel ? "text-[#DC2626]" : "text-muted"}`} />
              <span>{activeGajiLabel ?? "Gaji min."}</span>
              {!activeGajiLabel && (
                <ChevronDown aria-hidden className={`size-3.5 shrink-0 text-muted transition-transform ${openMenu === "gaji" ? "rotate-180" : ""}`} />
              )}
            </button>
            {activeGajiLabel && (
              <button
                type="button"
                aria-label="Hapus filter gaji"
                onClick={() => {
                  onClear("gaji");
                  setOpenMenu(null);
                }}
                className="absolute right-2 inline-flex size-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-red-50 hover:text-[#DC2626]"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            )}
          </div>

          {openMenu === "gaji" && (
            <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 overflow-hidden rounded-2xl border border-[#E5E5EA] bg-white p-1.5 shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28)] animate-fade md:absolute md:inset-x-auto md:bottom-auto md:left-0 md:top-full md:z-40 md:mt-2 md:w-48">
              <ul role="listbox" aria-label="Penghasilan minimal">
                {gajiOpts.map((g) => {
                  const on = String(filters.gaji ?? "") === g.value;
                  return (
                    <li key={g.value} role="option" aria-selected={on}>
                      <button
                        type="button"
                        onClick={() => {
                          onPick("gaji", g.value);
                          setOpenMenu(null);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] transition-colors ${
                          on ? "bg-red-50/90 font-semibold text-[#B91C1C]" : "text-ink hover:bg-[#F5F5F7]"
                        }`}
                      >
                        <span>{g.label}</span>
                        {on && <Check aria-hidden className="size-3.5 text-[#DC2626]" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* 6. Multi-select Bebas syarat */}
        <div className="relative shrink-0">
          <button
            type="button"
            aria-expanded={openMenu === "bebas"}
            aria-haspopup="menu"
            onClick={() => toggle("bebas")}
            className={`inline-flex h-9 items-center gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-all ${
              bebasCount > 0
                ? "border-[#DC2626]/30 bg-white text-ink shadow-[0_2px_10px_-4px_rgba(220,38,38,0.28)] ring-1 ring-[#DC2626]/15"
                : "border-transparent bg-white text-ink shadow-2xs hover:border-[#DCDCE0]"
            }`}
          >
            <ShieldCheck aria-hidden className={`size-4 shrink-0 ${bebasCount > 0 ? "text-[#DC2626]" : "text-muted"}`} />
            <span>Bebas syarat</span>
            {bebasCount > 0 && (
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#DC2626] text-[11px] font-semibold text-white tabular-nums">
                {bebasCount}
              </span>
            )}
            <ChevronDown aria-hidden className={`size-3.5 shrink-0 text-muted transition-transform ${openMenu === "bebas" ? "rotate-180" : ""}`} />
          </button>

          {openMenu === "bebas" && (
            <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 overflow-hidden rounded-2xl border border-[#E5E5EA] bg-white p-2 shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28)] animate-fade md:absolute md:inset-x-auto md:bottom-auto md:left-auto md:right-0 md:top-full md:z-40 md:mt-2 md:w-64">
              <p className="px-2 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                Kecualikan syarat khusus
              </p>
              <div className="space-y-1">
                {EXCLUDE_SYARAT_OPTS.map((opt) => {
                  const on = Boolean(filters.bebas?.includes(opt.key));
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => onToggleBebas(opt.key)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[13px] transition-colors ${
                        on ? "bg-red-50/90 font-semibold text-[#B91C1C]" : "text-ink hover:bg-[#F5F5F7]"
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span
                        aria-hidden
                        className={`inline-flex size-4 shrink-0 items-center justify-center rounded border ${
                          on ? "border-[#DC2626] bg-[#DC2626] text-white" : "border-[#D1D1D6] bg-white"
                        }`}
                      >
                        {on && <Check className="size-3" />}
                      </span>
                    </button>
                  );
                })}
                {facets.disabilitas.length > 0 && (
                  <button
                    type="button"
                    aria-pressed={filters.disabilitas === "ya"}
                    onClick={() => onPick("disabilitas", "ya")}
                    className={`mt-1 flex w-full items-center justify-between gap-2 border-t border-[#F0F0F3] px-2.5 pb-2 pt-2.5 text-left text-[13px] transition-colors ${
                      filters.disabilitas === "ya" ? "rounded-xl bg-red-50/90 font-semibold text-[#B91C1C]" : "rounded-xl text-ink hover:bg-[#F5F5F7]"
                    }`}
                  >
                    <span>Ramah disabilitas</span>
                    <span
                      aria-hidden
                      className={`inline-flex size-4 shrink-0 items-center justify-center rounded border ${
                        filters.disabilitas === "ya" ? "border-[#DC2626] bg-[#DC2626] text-white" : "border-[#D1D1D6] bg-white"
                      }`}
                    >
                      {filters.disabilitas === "ya" && <Check className="size-3" />}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Reset cepat */}
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              onReset();
              setOpenMenu(null);
            }}
            className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[12.5px] font-medium text-[#DC2626] transition-colors hover:bg-red-50"
          >
            <RotateCcw aria-hidden className="size-3.5" />
            Reset
          </button>
        )}
      </div>
    </div>
  );
}

function SimpleOptionRow({ option, active, onSelect }: { option: FacetOption; active: boolean; onSelect: () => void }) {
  return (
    <li role="option" aria-selected={active}>
      <button
        type="button"
        onClick={onSelect}
        className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13px] transition-colors ${
          active ? "bg-red-50/90 font-semibold text-[#B91C1C]" : "text-ink hover:bg-[#F5F5F7]"
        }`}
      >
        <span className="min-w-0 truncate">{option.label}</span>
        <span className="flex shrink-0 items-center gap-1.5">
          <span className={`text-[12px] tabular-nums ${active ? "font-semibold text-[#B91C1C]" : "text-muted"}`}>{num(option.count)}</span>
          {active && <Check aria-hidden className="size-3.5 text-[#DC2626]" />}
        </span>
      </button>
    </li>
  );
}
