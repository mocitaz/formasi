"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Building2, Check, ChevronDown, Gauge, GraduationCap, Landmark, Layers, Lock, MapPin, RotateCcw, Search, ShieldCheck, UserCheck, Wallet, X } from "lucide-react";
import { InstansiLogo } from "./InstansiLogo";
import { EXCLUDE_SYARAT_OPTS, PELUANG_OPTS, parseQuery, scoreProdi, type ExcludeSyaratKey, type FacetOption, type Facets, type Filters, type PeluangKey } from "@/lib/search-engine";
import { jenjangLabel, num } from "@/lib/format";
import { formatIpk } from "@/lib/syarat";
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
  onUsia: (v: string | null) => void;
  onIpk: (v: string | null) => void;
  onReset: () => void;
};

type MenuId = "jurusan" | "instansi" | "unit" | "lokasi" | "peluang" | "jenjang" | "jenis" | "profil" | "gaji" | "bebas";

const USIA_PRESETS = ["25", "30", "35"];
const IPK_PRESETS = ["2.75", "3.00", "3.25", "3.50"];

const PELUANG_BADGE_CLS: Record<PeluangKey, string> = {
  longgar: "bg-[#0D9488] text-white",
  sedang: "bg-[#936023] text-white",
  ketat: "bg-[#D97706] text-white",
  "sangat-ketat": "bg-maroon-600 text-white",
};

export function CariQuickFilters({ facets, filters, instansiMap, prodiOptions, gajiOpts, hasFilters, lockedJenjang, onPick, onToggleJurusan, onClear, onToggleBebas, onUsia, onIpk, onReset }: Props) {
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
    const parsed = parseQuery(jurusanQ);
    const list = parsed.raw
      ? prodiOptions
          .map((p) => ({ p, s: scoreProdi(parsed, p) }))
          .filter((x) => x.s > 0)
          .sort((a, b) => b.s - a.s)
          .map((x) => x.p)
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
  const activePeluangOpt = useMemo(
    () => (filters.peluang ? PELUANG_OPTS.find((o) => o.key === filters.peluang) ?? null : null),
    [filters.peluang],
  );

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
  const jenisCount = (filters.jenis ? 1 : 0) + (filters.penempatan ? 1 : 0);
  const profilCount = (filters.usia ? 1 : 0) + (filters.ipk ? 1 : 0) + (filters.str ? 1 : 0);
  const activeProfilLabel = useMemo(() => {
    const parts: string[] = [];
    if (filters.usia) parts.push(`${filters.usia} th`);
    if (filters.ipk) parts.push(`IPK ${formatIpk(filters.ipk)}`);
    if (filters.str) parts.push(filters.str === "ya" ? "STR" : "Tanpa STR");
    return parts.length ? parts.join(" · ") : "Usia & IPK";
  }, [filters.usia, filters.ipk, filters.str]);
  const activeJenisLabel = useMemo(() => {
    const parts: string[] = [];
    if (filters.jenis) {
      parts.push(
        filters.jenis === filters.jenis.toUpperCase()
          ? filters.jenis.charAt(0) + filters.jenis.slice(1).toLowerCase().replace("/putri papua", "/Papua")
          : filters.jenis,
      );
    }
    if (filters.penempatan) {
      parts.push(filters.penempatan === "pusat" ? "Pusat" : filters.penempatan === "regional" ? "Regional" : "Daerah");
    }
    return parts.length ? parts.join(" · ") : "Jenis & Lokasi";
  }, [filters.jenis, filters.penempatan]);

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
      <div className="flex flex-nowrap items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-5 md:overflow-visible">
        {/* 0. Dropdown Multi-Jurusan (bisa pilih >1 prodi) */}
        <div className="relative order-1 shrink-0 md:min-w-0">
          <div className="inline-flex w-full items-center">
            <button
              type="button"
              aria-expanded={openMenu === "jurusan"}
              aria-haspopup="listbox"
              onClick={() => toggle("jurusan")}
              className={`inline-flex h-9 w-full max-w-[230px] items-center justify-between gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-all md:max-w-none ${
                selectedJurusanCount > 0
                  ? "border-maroon-600/30 bg-white pr-8 text-ink shadow-[0_2px_10px_-4px_rgba(166,51,60,0.28)] ring-1 ring-maroon-600/15"
                  : "border-transparent bg-white text-ink shadow-2xs hover:border-[#DCDCE0]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <GraduationCap aria-hidden className={`size-4 shrink-0 ${selectedJurusanCount > 0 ? "text-maroon-600" : "text-muted"}`} />
                <span className="min-w-0 truncate">{activeJurusanLabel}</span>
              </span>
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
                className="absolute right-2 inline-flex size-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-maroon-50 hover:text-maroon-600"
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
                          checked ? "bg-maroon-50/70 font-semibold text-maroon-700" : "text-ink hover:bg-[#F5F5F7]"
                        }`}
                      >
                        <span
                          className={`inline-flex size-4 shrink-0 items-center justify-center rounded border transition-colors ${
                            checked ? "border-maroon-600 bg-maroon-600 text-white" : "border-[#D1D1D6] bg-white"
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
                    className="text-[12px] font-medium text-muted hover:text-maroon-600"
                  >
                    Reset jurusan
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenMenu(null)}
                    className="rounded-lg bg-maroon-600 px-3 py-1 text-[12px] font-semibold text-white hover:bg-maroon-700"
                  >
                    Selesai
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 1. Dropdown Instansi dengan logo */}
        <div className="relative order-3 shrink-0 md:min-w-0">
          <div className="inline-flex w-full items-center">
            <button
              type="button"
              aria-expanded={openMenu === "instansi"}
              aria-haspopup="listbox"
              onClick={() => toggle("instansi")}
              className={`inline-flex h-9 w-full max-w-[240px] items-center justify-between gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-all md:max-w-none ${
                activeInstansi
                  ? "border-maroon-600/30 bg-white pr-8 text-ink shadow-[0_2px_10px_-4px_rgba(166,51,60,0.28)] ring-1 ring-maroon-600/15"
                  : "border-transparent bg-white text-ink shadow-2xs hover:border-[#DCDCE0]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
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
                className="absolute right-2 inline-flex size-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-maroon-50 hover:text-maroon-600"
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
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-maroon-600 transition-colors hover:bg-maroon-50"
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
                            on ? "bg-maroon-50/90 text-maroon-700" : "text-ink hover:bg-[#F5F5F7]"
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
                            <span className={`text-[12px] tabular-nums ${on ? "font-semibold text-maroon-700" : "text-muted"}`}>
                              {num(o.count)}
                            </span>
                            {on && <Check aria-hidden className="size-3.5 text-maroon-600" />}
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
        <div className="relative order-4 shrink-0 md:min-w-0">
          <div className="inline-flex w-full items-center">
            <button
              type="button"
              disabled={!unitEnabled}
              aria-expanded={openMenu === "unit"}
              aria-haspopup="listbox"
              title={activeInstansi ? "Filter direktorat, biro, kanwil, atau unit kerja" : "Pilih instansi terlebih dahulu"}
              onClick={() => unitEnabled && toggle("unit")}
              className={`inline-flex h-9 w-full max-w-[230px] items-center justify-between gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-all md:max-w-none ${
                !unitEnabled
                  ? "cursor-not-allowed border-transparent bg-white/55 text-muted/70"
                  : activeUnitLabel
                    ? "border-maroon-600/30 bg-white pr-8 text-ink shadow-[0_2px_10px_-4px_rgba(166,51,60,0.28)] ring-1 ring-maroon-600/15"
                    : "border-transparent bg-white text-ink shadow-2xs hover:border-[#DCDCE0]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <Landmark aria-hidden className={`size-4 shrink-0 ${activeUnitLabel ? "text-maroon-600" : "text-muted/80"}`} />
                <span className="min-w-0 truncate">
                  {activeUnitLabel ?? "Unit / Biro"}
                </span>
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
                className="absolute right-2 inline-flex size-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-maroon-50 hover:text-maroon-600"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            )}
          </div>

          {openMenu === "unit" && unitEnabled && (
            <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 max-h-[75dvh] overflow-hidden rounded-2xl border border-[#E5E5EA] bg-white shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28)] animate-fade md:absolute md:inset-x-auto md:bottom-auto md:right-0 md:top-full md:z-40 md:mt-2 md:max-h-none md:w-[min(370px,calc(100vw-2rem))]">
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
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-maroon-600 transition-colors hover:bg-maroon-50"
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
          <div className="relative order-5 shrink-0 md:min-w-0">
            <div className="inline-flex w-full items-center">
              <button
                type="button"
                aria-expanded={openMenu === "lokasi"}
                aria-haspopup="listbox"
                onClick={() => toggle("lokasi")}
                className={`inline-flex h-9 w-full max-w-[200px] items-center justify-between gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-all md:max-w-none ${
                  activeLokasiLabel
                    ? "border-maroon-600/30 bg-white pr-8 text-ink shadow-[0_2px_10px_-4px_rgba(166,51,60,0.28)] ring-1 ring-maroon-600/15"
                    : "border-transparent bg-white text-ink shadow-2xs hover:border-[#DCDCE0]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <MapPin aria-hidden className={`size-4 shrink-0 ${activeLokasiLabel ? "text-maroon-600" : "text-muted"}`} />
                  <span className="min-w-0 truncate">{activeLokasiLabel ?? "Provinsi"}</span>
                </span>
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
                  className="absolute right-2 inline-flex size-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-maroon-50 hover:text-maroon-600"
                >
                  <X aria-hidden className="size-3.5" />
                </button>
              )}
            </div>

            {openMenu === "lokasi" && (
              <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 max-h-[75dvh] overflow-hidden rounded-2xl border border-[#E5E5EA] bg-white shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28)] animate-fade md:absolute md:inset-x-auto md:bottom-auto md:right-0 md:top-full md:z-40 md:mt-2 md:max-h-none md:w-[min(300px,calc(100vw-2rem))]">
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
          <div className="relative order-2 shrink-0 md:min-w-0">
            {lockedJenjang ? (
              <button
                type="button"
                disabled
                title="Jenjang otomatis mengikuti jurusan yang dipilih"
                className="inline-flex h-9 w-full cursor-not-allowed items-center justify-between gap-2 rounded-xl border border-transparent bg-white/60 px-3 text-[12.5px] font-medium text-muted"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Lock aria-hidden className="size-3.5 shrink-0 text-muted/80" />
                  <span className="truncate">{jenjangLabel(lockedJenjang)}</span>
                </span>
              </button>
            ) : (
              <>
                <div className="inline-flex w-full items-center">
                  <button
                    type="button"
                    aria-expanded={openMenu === "jenjang"}
                    aria-haspopup="listbox"
                    onClick={() => toggle("jenjang")}
                    className={`inline-flex h-9 w-full items-center justify-between gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-all ${
                      filters.jenjang
                        ? "border-maroon-600/30 bg-white pr-8 text-ink shadow-[0_2px_10px_-4px_rgba(166,51,60,0.28)] ring-1 ring-maroon-600/15"
                        : "border-transparent bg-white text-ink shadow-2xs hover:border-[#DCDCE0]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <GraduationCap aria-hidden className={`size-4 shrink-0 ${filters.jenjang ? "text-maroon-600" : "text-muted"}`} />
                      <span className="truncate">{filters.jenjang ? jenjangLabel(filters.jenjang) : "Jenjang"}</span>
                    </span>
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
                      className="absolute right-2 inline-flex size-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-maroon-50 hover:text-maroon-600"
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
        <div className="relative order-9 shrink-0 md:min-w-0">
          <div className="inline-flex w-full items-center">
            <button
              type="button"
              aria-expanded={openMenu === "gaji"}
              aria-haspopup="listbox"
              onClick={() => toggle("gaji")}
              className={`inline-flex h-9 w-full items-center justify-between gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-all ${
                activeGajiLabel
                  ? "border-maroon-600/30 bg-white pr-8 text-ink shadow-[0_2px_10px_-4px_rgba(166,51,60,0.28)] ring-1 ring-maroon-600/15"
                  : "border-transparent bg-white text-ink shadow-2xs hover:border-[#DCDCE0]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <Wallet aria-hidden className={`size-4 shrink-0 ${activeGajiLabel ? "text-maroon-600" : "text-muted"}`} />
                <span className="truncate">{activeGajiLabel ?? "Gaji min."}</span>
              </span>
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
                className="absolute right-2 inline-flex size-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-maroon-50 hover:text-maroon-600"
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
                          on ? "bg-maroon-50/90 font-semibold text-maroon-700" : "text-ink hover:bg-[#F5F5F7]"
                        }`}
                      >
                        <span>{g.label}</span>
                        {on && <Check aria-hidden className="size-3.5 text-maroon-600" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* 6. Multi-select Bebas syarat */}
        <div className="relative order-7 shrink-0 md:min-w-0">
          <button
            type="button"
            aria-expanded={openMenu === "bebas"}
            aria-haspopup="menu"
            onClick={() => toggle("bebas")}
            className={`inline-flex h-9 w-full items-center justify-between gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-all ${
              bebasCount > 0
                ? "border-maroon-600/30 bg-white text-ink shadow-[0_2px_10px_-4px_rgba(166,51,60,0.28)] ring-1 ring-maroon-600/15"
                : "border-transparent bg-white text-ink shadow-2xs hover:border-[#DCDCE0]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <ShieldCheck aria-hidden className={`size-4 shrink-0 ${bebasCount > 0 ? "text-maroon-600" : "text-muted"}`} />
              <span className="truncate">Bebas syarat</span>
              {bebasCount > 0 && (
                <span className="inline-flex size-4.5 shrink-0 items-center justify-center rounded-full bg-maroon-600 text-[10.5px] font-semibold text-white tabular-nums">
                  {bebasCount}
                </span>
              )}
            </span>
            <ChevronDown aria-hidden className={`size-3.5 shrink-0 text-muted transition-transform ${openMenu === "bebas" ? "rotate-180" : ""}`} />
          </button>

          {openMenu === "bebas" && (
            <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 overflow-hidden rounded-2xl border border-[#E5E5EA] bg-white p-2 shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28)] animate-fade md:absolute md:inset-x-auto md:bottom-auto md:left-0 md:top-full md:z-40 md:mt-2 md:w-64">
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
                        on ? "bg-maroon-50/90 font-semibold text-maroon-700" : "text-ink hover:bg-[#F5F5F7]"
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span
                        aria-hidden
                        className={`inline-flex size-4 shrink-0 items-center justify-center rounded border ${
                          on ? "border-maroon-600 bg-maroon-600 text-white" : "border-[#D1D1D6] bg-white"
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
                      filters.disabilitas === "ya" ? "rounded-xl bg-maroon-50/90 font-semibold text-maroon-700" : "rounded-xl text-ink hover:bg-[#F5F5F7]"
                    }`}
                  >
                    <span>Ramah disabilitas</span>
                    <span
                      aria-hidden
                      className={`inline-flex size-4 shrink-0 items-center justify-center rounded border ${
                        filters.disabilitas === "ya" ? "border-maroon-600 bg-maroon-600 text-white" : "border-[#D1D1D6] bg-white"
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

        {/* Jenis Formasi & Tipe Penempatan */}
        <div className="relative order-10 shrink-0 md:min-w-0">
          <button
            type="button"
            aria-expanded={openMenu === "jenis"}
            aria-haspopup="menu"
            onClick={() => toggle("jenis")}
            className={`inline-flex h-9 w-full items-center justify-between gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-all ${
              jenisCount > 0
                ? "border-maroon-600/30 bg-white text-ink shadow-[0_2px_10px_-4px_rgba(166,51,60,0.28)] ring-1 ring-maroon-600/15"
                : "border-transparent bg-white text-ink shadow-2xs hover:border-[#DCDCE0]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <Layers aria-hidden className={`size-4 shrink-0 ${jenisCount > 0 ? "text-maroon-600" : "text-muted"}`} />
              <span className="truncate">{activeJenisLabel}</span>
            </span>
            <ChevronDown aria-hidden className={`size-3.5 shrink-0 text-muted transition-transform ${openMenu === "jenis" ? "rotate-180" : ""}`} />
          </button>

          {openMenu === "jenis" && (
            <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 max-h-[75dvh] overflow-y-auto rounded-2xl border border-[#E5E5EA] bg-white p-2.5 shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28)] animate-fade md:absolute md:inset-x-auto md:bottom-auto md:right-0 md:top-full md:z-40 md:mt-2 md:w-72">
              <p className="px-2 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                Jenis Formasi
              </p>
              <ul className="space-y-0.5">
                {facets.jenis.map((o) => (
                  <SimpleOptionRow
                    key={o.value}
                    option={{
                      ...o,
                      label:
                        o.label === o.label.toUpperCase()
                          ? o.label.charAt(0) + o.label.slice(1).toLowerCase().replace("/putri papua", "/Putri Papua")
                          : o.label,
                    }}
                    active={filters.jenis === o.value}
                    onSelect={() => onPick("jenis", o.value)}
                  />
                ))}
              </ul>
              {facets.penempatan.length > 0 && (
                <>
                  <p className="mt-2.5 border-t border-[#F0F0F3] px-2 pb-1.5 pt-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                    Tipe Penempatan
                  </p>
                  <ul className="space-y-0.5">
                    {facets.penempatan.map((o) => (
                      <SimpleOptionRow
                        key={o.value}
                        option={o}
                        active={filters.penempatan === o.value}
                        onSelect={() => onPick("penempatan", o.value)}
                      />
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </div>

        {/* Usia, IPK & STR (Zero-lag popover) */}
        <div className="relative order-8 shrink-0 md:min-w-0">
          <button
            type="button"
            aria-expanded={openMenu === "profil"}
            aria-haspopup="menu"
            onClick={() => toggle("profil")}
            className={`inline-flex h-9 w-full items-center justify-between gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-all ${
              profilCount > 0
                ? "border-maroon-600/30 bg-white text-ink shadow-[0_2px_10px_-4px_rgba(166,51,60,0.28)] ring-1 ring-maroon-600/15"
                : "border-transparent bg-white text-ink shadow-2xs hover:border-[#DCDCE0]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <UserCheck aria-hidden className={`size-4 shrink-0 ${profilCount > 0 ? "text-maroon-600" : "text-muted"}`} />
              <span className="truncate">{activeProfilLabel}</span>
            </span>
            <ChevronDown aria-hidden className={`size-3.5 shrink-0 text-muted transition-transform ${openMenu === "profil" ? "rotate-180" : ""}`} />
          </button>

          {openMenu === "profil" && (
            <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 overflow-hidden rounded-2xl border border-[#E5E5EA] bg-white p-3 shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28)] animate-fade md:absolute md:inset-x-auto md:bottom-auto md:left-0 md:top-full md:z-40 md:mt-2 md:w-72">
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Usia saya (tahun)</span>
                    {filters.usia && (
                      <button type="button" onClick={() => onUsia(null)} className="text-[11px] font-semibold text-maroon-600 hover:underline">
                        Hapus
                      </button>
                    )}
                  </div>
                  <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                    {USIA_PRESETS.map((u) => {
                      const on = String(filters.usia ?? "") === u;
                      return (
                        <button
                          key={u}
                          type="button"
                          onClick={() => onUsia(on ? null : u)}
                          className={`h-8 rounded-lg text-[12px] font-semibold transition-colors ${
                            on ? "bg-slate-900 text-white" : "bg-[#F5F5F7] text-ink hover:bg-[#EAEAEF]"
                          }`}
                        >
                          {u} th
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-[#F0F0F3] pt-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">IPK saya</span>
                    {filters.ipk && (
                      <button type="button" onClick={() => onIpk(null)} className="text-[11px] font-semibold text-maroon-600 hover:underline">
                        Hapus
                      </button>
                    )}
                  </div>
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                    {IPK_PRESETS.map((v) => {
                      const on = filters.ipk === Number(v);
                      return (
                        <button
                          key={v}
                          type="button"
                          onClick={() => onIpk(on ? null : v)}
                          className={`h-8 rounded-lg font-mono text-[11.5px] font-semibold transition-colors ${
                            on ? "bg-slate-900 text-white" : "bg-[#F5F5F7] text-ink hover:bg-[#EAEAEF]"
                          }`}
                        >
                          {formatIpk(Number(v))}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-[#F0F0F3] pt-2.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Syarat STR</span>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    {[
                      { value: "tidak", label: "Tanpa STR" },
                      { value: "ya", label: "Butuh STR" },
                    ].map((opt) => {
                      const on = filters.str === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => onPick("str", opt.value)}
                          className={`h-8 rounded-lg text-[12px] font-semibold transition-colors ${
                            on ? "bg-slate-900 text-white" : "bg-[#F5F5F7] text-ink hover:bg-[#EAEAEF]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Peluang Persaingan BKN */}
        <div className="relative order-6 shrink-0 md:min-w-0">
          <button
            type="button"
            aria-expanded={openMenu === "peluang"}
            aria-haspopup="listbox"
            onClick={() => toggle("peluang")}
            className={`inline-flex h-9 w-full items-center justify-between gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-all ${
              activePeluangOpt
                ? "border-maroon-600/30 bg-white text-ink shadow-[0_2px_10px_-4px_rgba(166,51,60,0.28)] ring-1 ring-maroon-600/15"
                : "border-transparent bg-white text-ink shadow-2xs hover:border-[#DCDCE0]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <Gauge aria-hidden className={`size-4 shrink-0 ${activePeluangOpt ? "text-maroon-600" : "text-muted"}`} />
              {activePeluangOpt ? (
                <span className={`truncate rounded-full px-2 py-0.5 text-[11px] font-bold ${PELUANG_BADGE_CLS[activePeluangOpt.key]}`}>
                  {activePeluangOpt.shortLabel}
                </span>
              ) : (
                <span>Peluang</span>
              )}
            </span>
            <ChevronDown aria-hidden className={`size-3.5 shrink-0 text-muted transition-transform ${openMenu === "peluang" ? "rotate-180" : ""}`} />
          </button>

          {openMenu === "peluang" && (
            <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 overflow-hidden rounded-2xl border border-[#E5E5EA] bg-white p-2 shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28)] animate-fade md:absolute md:inset-x-auto md:bottom-auto md:left-0 md:top-full md:z-40 md:mt-2 md:w-72">
              <div className="flex items-center justify-between px-2 pb-1.5 pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                  Tingkat peluang (Rasio BKN)
                </p>
                {activePeluangOpt && (
                  <button
                    type="button"
                    onClick={() => {
                      onClear("peluang");
                      setOpenMenu(null);
                    }}
                    className="text-[11px] font-semibold text-maroon-600 hover:underline"
                  >
                    Hapus
                  </button>
                )}
              </div>
              <ul role="listbox" className="space-y-1">
                {facets.peluang.map((opt) => {
                  const key = opt.value as PeluangKey;
                  const on = filters.peluang === key;
                  const meta = PELUANG_OPTS.find((o) => o.key === key);
                  return (
                    <li key={opt.value} role="option" aria-selected={on}>
                      <button
                        type="button"
                        onClick={() => {
                          onPick("peluang", opt.value);
                          setOpenMenu(null);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[13px] transition-colors ${
                          on ? "bg-slate-100 font-semibold text-ink" : "text-ink hover:bg-[#F5F5F7]"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${PELUANG_BADGE_CLS[key]}`}>
                            {meta?.shortLabel ?? opt.label}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          <span className="text-[12px] text-muted tabular-nums">{num(opt.count)}</span>
                          {on && <Check aria-hidden className="size-3.5 text-maroon-600" />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>

      {hasFilters && (
        <div className="mt-2 flex justify-end border-t border-slate-200/70 pt-2">
          <button
            type="button"
            onClick={() => {
              onReset();
              setOpenMenu(null);
            }}
            className="inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-semibold text-maroon-600 transition-colors hover:bg-maroon-50"
          >
            <RotateCcw aria-hidden className="size-3" />
            Reset semua filter
          </button>
        </div>
      )}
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
          active ? "bg-maroon-50/90 font-semibold text-maroon-700" : "text-ink hover:bg-[#F5F5F7]"
        }`}
      >
        <span className="min-w-0 truncate">{option.label}</span>
        <span className="flex shrink-0 items-center gap-1.5">
          <span className={`text-[12px] tabular-nums ${active ? "font-semibold text-maroon-700" : "text-muted"}`}>{num(option.count)}</span>
          {active && <Check aria-hidden className="size-3.5 text-maroon-600" />}
        </span>
      </button>
    </li>
  );
}
