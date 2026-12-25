"use client";

import { sendInteraction } from "@/lib/analytics/browser";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowUpDown, Check, CheckCircle2, ChevronDown, LayoutGrid, Link2, List, Lock, RotateCcw, Plus, Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import { SearchBox } from "./SearchBox";
import { PageBanner } from "./PageBanner";
import { FormasiCard } from "./FormasiCard";
import { InstansiLogo } from "./InstansiLogo";
import { CariQuickFilters, type InstansiMeta, type ProdiMeta } from "./CariQuickFilters";
import { FormasiHubTabs } from "./FormasiHubTabs";
import { rememberSearchUrl } from "@/lib/nav-back";
import { isEngineLoaded, loadEngine } from "@/lib/search-client";
import { FILTER_KEYS, SORTS, parseFilters, parseSort } from "@/lib/search-params";
import type { FirstResults } from "@/lib/search-server";
import { EXCLUDE_SYARAT_OPTS, PELUANG_OPTS, type Engine, type ExcludeSyaratKey, type FacetOption, type Facets, type Filters } from "@/lib/search-engine";
import { liteToCard } from "@/lib/card";
import { jenjangLabel, num } from "@/lib/format";
import { formatIpk } from "@/lib/syarat";

type Lib = typeof import("@/lib/search-engine");

const GAJI_OPTS = [
  { value: "5000000", label: "≥ Rp 5 jt" },
  { value: "8000000", label: "≥ Rp 8 jt" },
  { value: "10000000", label: "≥ Rp 10 jt" },
  { value: "15000000", label: "≥ Rp 15 jt" },
];
const FACET_TITLES: { key: keyof Facets; title: string; fmt?: (v: string) => string; searchable?: string }[] = [
  { key: "peluang", title: "Tingkat peluang (BKN)" },
  { key: "jenjang", title: "Jenjang", fmt: jenjangLabel },
  { key: "instansi", title: "Instansi", searchable: "Cari instansi…" },
  { key: "unit", title: "Unit / Biro", searchable: "Cari unit / biro / ditjen…" },
  { key: "lokasi", title: "Provinsi", searchable: "Cari provinsi…" },
  { key: "penempatan", title: "Tipe penempatan" },
  { key: "pengadaan", title: "Jenis pengadaan" },
  { key: "jenis", title: "Jenis formasi", fmt: (v) => (v === v.toUpperCase() ? v.charAt(0) + v.slice(1).toLowerCase().replace("/putri papua", "/Putri Papua") : v) },
  { key: "str", title: "Syarat STR" },
];
const USIA_PRESETS = ["25", "30", "35"];
const IPK_PRESETS = ["2.75", "3.00", "3.25", "3.50"];
const PAGE = 30;

export function SearchPage({ version, totalRows }: { version: string | null; totalRows: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [eng, setEng] = useState<{ engine: Engine; lib: Lib } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [limit, setLimit] = useState(PAGE);
  const [resultTab, setResultTab] = useState<"direct" | "wild">("direct");
  const [viewMode, setViewModeState] = useState<"card" | "row">("card");
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem("pcpns_cari_view_mode");
      if (saved === "row" || saved === "card") setViewModeState(saved);
    } catch {
      /* abaikan */
    }
  }, []);
  const setViewMode = useCallback((mode: "card" | "row") => {
    setViewModeState(mode);
    try {
      window.sessionStorage.setItem("pcpns_cari_view_mode", mode);
    } catch {
      /* abaikan */
    }
  }, []);
  const [sheet, setSheet] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheet(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [sheet]);

  const q = sp.get("q") ?? "";
  const filters: Filters = useMemo(() => parseFilters(sp), [sp]);
  const sort = parseSort(sp, q);
  const query = sp.toString();

  // Selagi indeks lengkap diunduh, tampilkan 20 hasil pertama dari server
  const [first, setFirst] = useState<{ query: string; data: FirstResults } | null>(null);
  const ready = eng !== null;
  useEffect(() => {
    if (ready || isEngineLoaded(version)) return;
    const controller = new AbortController();
    const qs = new URLSearchParams(query);
    if (version) qs.set("v", version);
    fetch(`/api/cari?${qs.toString()}`, { signal: controller.signal })
      .then((r) => (r.ok ? (r.json() as Promise<FirstResults>) : null))
      .then((data) => {
        if (data && !controller.signal.aborted) setFirst({ query, data });
      })
      .catch(() => {
        /* indeks lengkap tetap menyusul */
      });
    return () => controller.abort();
  }, [ready, query, version]);

  useEffect(() => {
    let active = true;
    setErr(null);
    setEng(null);
    loadEngine(version).then(
      (loaded) => {
        if (active) setEng(loaded);
      },
      (e: Error) => {
        if (active) setErr(e.message);
      },
    );
    return () => {
      active = false;
    };
  }, [version, retryKey]);

  useEffect(() => {
    setLimit(PAGE);
    setResultTab("direct");
  }, [sp]);

  const setParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(sp.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v === null || v === "") next.delete(k);
        else next.set(k, v);
      }
      const s = next.toString();
      // Tiap perubahan masuk riwayat, supaya tombol Back membatalkan filter terakhir dan bukan keluar dari pencarian
      if (s !== sp.toString()) router.push(s ? `${pathname}?${s}` : pathname, { scroll: false });
    },
    [sp, router, pathname],
  );

  useEffect(() => {
    if (!eng || (!q.trim() && !Object.keys(filters).length)) return;
    const timer = setTimeout(() => sendInteraction("formasi_search"), 300);
    return () => clearTimeout(timer);
  }, [eng, q, filters]);

  useEffect(() => rememberSearchUrl(query ? `/cari?${query}` : "/cari"), [query]);

  // Simpan jurusan/kueri terakhir agar di halaman detail /formasi/[id] prodi yang dicari selalu tampil paling depan
  useEffect(() => {
    try {
      const slugs = filters.jurusan ?? [];
      const query = q.trim();
      if (slugs.length > 0 || query) {
        window.sessionStorage.setItem("pcpns_last_search_prodi", JSON.stringify({ slugs, q: query }));
      } else {
        window.sessionStorage.removeItem("pcpns_last_search_prodi");
      }
    } catch {
      /* abaikan bila sessionStorage tidak tersedia */
    }
  }, [filters.jurusan, q]);

  const result = useMemo(() => {
    if (!eng) return null;
    return eng.lib.runSearch(eng.engine, q, filters, sort);
  }, [eng, q, filters, sort]);

  const highlight = useMemo(() => {
    const s = new Set<string>();
    if (eng && result) for (const m of result.direct.slice(0, limit)) for (const p of m.matchedProdi) s.add(eng.engine.data.prodi[p][0]);
    if (filters.jurusan?.length) for (const slug of filters.jurusan) s.add(slug);
    return s;
  }, [eng, result, filters.jurusan, limit]);

  const similar = useMemo(
    () => (eng && result ? eng.lib.similarProdi(eng.engine, result.outcome, filters.jurusan) : null),
    [eng, result, filters.jurusan],
  );

  const instansiMap = useMemo(() => {
    const m = new Map<string, InstansiMeta>();
    if (!eng) return m;
    for (const [slug, nama, singkatan, logo] of eng.engine.data.instansi) {
      m.set(slug, { slug, nama, singkatan, logo });
    }
    return m;
  }, [eng]);

  const prodiOptions = useMemo<ProdiMeta[]>(() => {
    if (!eng) return [];
    return eng.engine.data.prodi.map(([slug, label, jenjang]) => ({ slug, label, jenjang }));
  }, [eng]);

  const activeChips = useMemo(() => {
    if (!eng) return [];
    const { data, prodiBySlug, provinsiBySlug } = eng.engine;
    const chips: { key: string; label: string; instansi?: InstansiMeta }[] = [];
    if (filters.instansi) {
      const meta = instansiMap.get(filters.instansi);
      chips.push({ key: "instansi", label: meta?.singkatan || meta?.nama || filters.instansi, instansi: meta });
      if (filters.unit) {
        const uLabel = eng.engine.formasiUnit.find((u) => u.slug === filters.unit)?.label ?? filters.unit;
        chips.push({ key: "unit", label: `Unit: ${uLabel}` });
      }
    }
    if (filters.peluang) {
      const pOpt = PELUANG_OPTS.find((o) => o.key === filters.peluang);
      chips.push({ key: "peluang", label: `Peluang: ${pOpt?.shortLabel ?? filters.peluang}` });
    }
    if (filters.jenjang && !result?.lockedJenjang) chips.push({ key: "jenjang", label: `Jenjang: ${jenjangLabel(filters.jenjang)}` });
    if (filters.jurusan?.length) {
      for (const slug of filters.jurusan) {
        const pi = prodiBySlug.get(slug);
        chips.push({ key: `jurusan:${slug}`, label: `Jurusan: ${pi !== undefined ? data.prodi[pi][1] : slug}` });
      }
    }
    if (filters.jabatan) chips.push({ key: "jabatan", label: `Jabatan: ${data.formasi.find((f) => f.js === filters.jabatan)?.j ?? filters.jabatan}` });
    if (filters.lokasi) {
      const pvi = provinsiBySlug.get(filters.lokasi);
      if (pvi !== undefined) chips.push({ key: "lokasi", label: `Provinsi: ${data.provinsi[pvi][1]}` });
      else chips.push({ key: "lokasi", label: `Lokasi: ${data.formasi.find((f) => f.ls === filters.lokasi)?.l ?? filters.lokasi}` });
    }
    if (filters.penempatan) {
      const pLabel = filters.penempatan === "pusat" ? "Pusat" : filters.penempatan === "regional" ? "Regional / Kanwil" : "Daerah";
      chips.push({ key: "penempatan", label: `Penempatan: ${pLabel}` });
    }
    if (filters.pengadaan) chips.push({ key: "pengadaan", label: `Pengadaan: ${filters.pengadaan}` });
    if (filters.jenis) {
      const jFmt =
        filters.jenis === filters.jenis.toUpperCase()
          ? filters.jenis.charAt(0) + filters.jenis.slice(1).toLowerCase().replace("/putri papua", "/Putri Papua")
          : filters.jenis;
      chips.push({ key: "jenis", label: `Formasi: ${jFmt}` });
    }
    if (filters.str) chips.push({ key: "str", label: filters.str === "ya" ? "Butuh STR" : "Tanpa STR" });
    if (filters.disabilitas === "ya") chips.push({ key: "disabilitas", label: "Ramah disabilitas" });
    if (filters.bebas?.length) {
      for (const b of filters.bebas) {
        const opt = EXCLUDE_SYARAT_OPTS.find((o) => o.key === b);
        if (opt) chips.push({ key: `bebas:${b}`, label: opt.label });
      }
    }
    if (filters.gaji) chips.push({ key: "gaji", label: `Gaji ≥ Rp ${num(Math.round(filters.gaji / 1_000_000))} jt` });
    if (filters.usia) chips.push({ key: "usia", label: `Umur saya: ${filters.usia}` });
    if (filters.ipk) chips.push({ key: "ipk", label: `IPK saya: ${formatIpk(filters.ipk)}` });
    return chips;
  }, [eng, filters, instansiMap, result?.lockedJenjang]);

  const hasFilters = FILTER_KEYS.some((k) => {
    const v = filters[k];
    return Array.isArray(v) ? v.length > 0 : v !== undefined;
  });
  const resetAllFilters = useCallback(() => setParams(Object.fromEntries(FILTER_KEYS.map((k) => [k, null]))), [setParams]);

  const toggleJurusan = useCallback(
    (slug: string) => {
      const cur = filters.jurusan ?? [];
      const next = cur.includes(slug) ? cur.filter((x) => x !== slug) : [...cur, slug];
      setParams({ jurusan: next.length ? next.join(",") : null, ...(next.length ? { jenjang: null } : {}) });
    },
    [filters.jurusan, setParams],
  );

  const addJurusan = useCallback(
    (slug: string) => {
      const cur = filters.jurusan ?? [];
      const next = cur.includes(slug) ? cur : [...cur, slug];
      setParams({ jurusan: next.join(","), jenjang: null, q: null, sort: null });
    },
    [filters.jurusan, setParams],
  );

  // Saran pintar saat hasil 0: cari filter tunggal yang jika dilepas menghasilkan formasi terbanyak
  const relaxSuggestions = useMemo(() => {
    if (!eng || !result || result.total > 0 || activeChips.length === 0) return [];
    const { engine, lib } = eng;
    const out: { key: string; label: string; count: number }[] = [];
    for (const chip of activeChips) {
      let relaxed: Filters;
      if (chip.key.startsWith("jurusan:")) {
        const target = chip.key.slice(8);
        const rem = (result.effectiveFilters.jurusan ?? []).filter((s) => s !== target);
        relaxed = { ...result.effectiveFilters, jurusan: rem.length ? rem : undefined };
      } else if (chip.key.startsWith("bebas:")) {
        const target = chip.key.slice(6) as ExcludeSyaratKey;
        const rem = (result.effectiveFilters.bebas ?? []).filter((b) => b !== target);
        relaxed = { ...result.effectiveFilters, bebas: rem.length ? rem : undefined };
      } else if (chip.key === "instansi") {
        relaxed = { ...result.effectiveFilters, instansi: undefined, unit: undefined };
      } else {
        relaxed = { ...result.effectiveFilters, [chip.key]: undefined };
      }
      let count = 0;
      for (const m of result.all) {
        if (lib.matchesFilter(engine, engine.data.formasi[m.idx], m.idx, relaxed)) count += 1;
      }
      if (count > 0) out.push({ key: chip.key, label: chip.label, count });
    }
    return out.sort((a, b) => b.count - a.count).slice(0, 3);
  }, [eng, result, activeChips]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* abaikan */
    }
  };

  const toggleBebas = useCallback(
    (k: ExcludeSyaratKey) => {
      const cur = filters.bebas ?? [];
      const next = cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k];
      setParams({ bebas: next.length ? next.join(",") : null });
    },
    [filters.bebas, setParams],
  );

  const handlePick = useCallback(
    (k: string, v: string) => {
      const nextVal = filters[k as keyof Filters] === v ? null : v;
      if (k === "instansi") {
        setParams({ instansi: nextVal, unit: null });
      } else {
        setParams({ [k]: nextVal });
      }
    },
    [filters, setParams],
  );

  const handleClear = useCallback(
    (k: string) => {
      if (k === "instansi") setParams({ instansi: null, unit: null });
      else setParams({ [k]: null });
    },
    [setParams],
  );

  const facetPanel = result && (
    <FacetPanel
      facets={result.facets}
      filters={filters}
      instansiMap={instansiMap}
      lockedJenjang={result.lockedJenjang}
      onPick={handlePick}
      onToggleBebas={toggleBebas}
      onUsia={(v) => setParams({ usia: v })}
      onIpk={(v) => setParams({ ipk: v })}
      onReset={resetAllFilters}
      hasFilters={hasFilters}
    />
  );

  const activeList = result
    ? resultTab === "wild" && result.wild.length > 0
      ? result.wild
      : result.direct.length > 0
        ? result.direct
        : result.wild
    : [];
  const showingWildTab = result ? (resultTab === "wild" && result.wild.length > 0) || (result.direct.length === 0 && result.wild.length > 0) : false;

  const preview = !result && first?.query === query ? first.data : null;
  const summary = result ?? preview;
  const listCount = result ? activeList.length : (preview?.count ?? 0);
  const ignored = (result ? result.outcome.ignored : preview?.ignored) ?? [];
  const cards =
    result && eng
      ? activeList.slice(0, limit).map((m) => {
          const row = eng.engine.data.formasi[m.idx];
          return { f: liteToCard(eng.engine.data, row, eng.engine.instansiRasio[row.i]), viaJobdesc: m.viaJobdesc };
        })
      : (preview?.cards ?? []);
  const cardsWild = result ? showingWildTab : Boolean(preview?.wild);
  const cardsHighlight = cardsWild ? undefined : result ? highlight : new Set([...(preview?.highlight ?? []), ...(filters.jurusan ?? [])]);

  return (
    <div className="bg-white">
      <PageBanner
        fullBleed
        photo="korpriNgobrol"
        titleId="hasil"
        eyebrow="Cari Formasi · CASN 2026"
        title={
          q ? (
            <>
              Hasil <span className="text-maroon-600">&ldquo;{q}&rdquo;</span>
            </>
          ) : (
            "Cari Formasi 2026."
          )
        }
        desc="Cocokkan jurusan, instansi, lokasi, dan syarat langsung dari data SSCASN BKN."
        card={{
          icon: <CheckCircle2 aria-hidden className="size-5" />,
          iconClass: "bg-emerald-500",
          title: (
            <>
              <span className="tabular-nums">{num(summary?.total ?? totalRows)}</span> formasi cocok
            </>
          ),
          tag: "Data SSCASN BKN",
          tagClass: "text-emerald-700",
          foot: [
            <>
              <span className="font-semibold text-ink tabular-nums">{summary ? num(summary.kuota) : "–"}</span> kuota
            </>,
            <>
              <span className="font-semibold text-ink tabular-nums">{summary ? num(summary.instansi) : "–"}</span> instansi
            </>,
          ],
        }}
        card2={{ icon: <SlidersHorizontal aria-hidden className="size-4" />, iconClass: "bg-ink", title: "Prodi 1-to-1", tag: "Anti-TMS", tagClass: "text-maroon-600" }}
        mobileStats={
          <>
            <span className="font-semibold text-ink tabular-nums">{num(summary?.total ?? totalRows)}</span> formasi ·{" "}
            <span className="font-semibold text-ink tabular-nums">{summary ? num(summary.kuota) : "–"}</span> kuota ·{" "}
            <span className="font-semibold text-ink tabular-nums">{summary ? num(summary.instansi) : "–"}</span> instansi
          </>
        }
      >
        <div className="relative z-30 mt-4 rounded-[20px] bg-white/75 p-1.5 shadow-[0_16px_36px_-20px_rgba(15,23,42,0.28)] ring-1 ring-white backdrop-blur-md">
          <SearchBox
            size="lg"
            defaultValue={q}
            version={version}
            onSubmitQuery={(v) => setParams({ q: v || null, sort: null })}
            onSelectHit={(hit) => {
              if (hit.t === "jurusan") {
                addJurusan(hit.slug);
              } else {
                setParams({
                  [hit.t]: hit.slug,
                  ...(hit.t === "instansi" ? { unit: null } : {}),
                  q: null,
                  sort: null,
                });
              }
            }}
          />
        </div>
      </PageBanner>

      <div className="container-page space-y-6 pb-24 pt-6">
        <FormasiHubTabs active="cari" />
      {result && eng ? (
        <CariQuickFilters
          facets={result.facets}
          filters={filters}
          instansiMap={instansiMap}
          prodiOptions={prodiOptions}
          gajiOpts={GAJI_OPTS}
          hasFilters={hasFilters}
          lockedJenjang={result.lockedJenjang}
          onPick={handlePick}
          onToggleJurusan={toggleJurusan}
          onClear={handleClear}
          onToggleBebas={toggleBebas}
          onUsia={(v) => setParams({ usia: v })}
          onIpk={(v) => setParams({ ipk: v })}
          onReset={resetAllFilters}
        />
      ) : (
        <div className="flex flex-wrap gap-2 rounded-[22px] bg-[#F5F5F7] p-2.5">
          <div className="skeleton h-9 w-40 rounded-xl" />
          <div className="skeleton h-9 w-28 rounded-xl" />
          <div className="skeleton h-9 w-24 rounded-xl" />
          <div className="skeleton h-9 w-28 rounded-xl" />
          <div className="skeleton h-9 w-32 rounded-xl" />
        </div>
      )}

      <section aria-labelledby="hasil" className="min-w-0">
          {/* Mobile: jumlah hasil satu baris di atas toolbar, tidak ikut menempel saat digulir */}
          <p className="truncate pb-1 text-[13px] text-muted tabular-nums sm:hidden">
            {summary ? (
              <>
                <strong className="font-semibold text-ink">{num(listCount)}</strong> formasi ·{" "}
                <strong className="font-semibold text-ink">{num(summary.kuota)}</strong> kuota
              </>
            ) : (
              <>Memuat {totalRows ? `${num(totalRows)} formasi` : "data"}…</>
            )}
          </p>
          {/* Toolbar sticky (tepat di bawah Header h-[72px], tanpa celah) */}
          <div className="sticky top-[72px] z-10 -mx-4 flex items-center justify-between gap-3 border-b border-[#F0F0F3] bg-white/95 px-4 py-2.5 backdrop-blur-md md:mx-0 md:px-0">
            <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSheet(true)}
              disabled={!result}
              aria-haspopup="dialog"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-maroon-600 px-3 text-[13px] font-medium text-white transition-colors hover:bg-maroon-700 disabled:opacity-50"
            >
              <SlidersHorizontal aria-hidden className="size-3.5" />
              <span>
                <span className="hidden sm:inline">Semua </span>
                <span className="sm:hidden">Filter</span>
                <span className="hidden sm:inline">filter</span>
              </span>
            </button>
            <p className="hidden min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-muted tabular-nums sm:flex">
              {summary ? (
                <>
                  <span>
                    <strong className="font-semibold text-ink">{num(listCount)}</strong> formasi
                  </span>
                  <span aria-hidden className="text-slate-300">·</span>
                  <span>
                    <strong className="font-semibold text-ink">{num(summary.kuota)}</strong> kuota
                  </span>
                  <span aria-hidden className="hidden text-slate-300 sm:inline">·</span>
                  <span className="hidden sm:inline">
                    <strong className="font-semibold text-ink">{num(summary.instansi)}</strong> instansi
                  </span>
                </>
              ) : (
                <>Memuat {totalRows ? `${num(totalRows)} formasi` : "data"}…</>
              )}
            </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 text-[13px]">
              {/* View Switcher: Grid Kartu ↔ Daftar Ringkas */}
              <div
                role="group"
                aria-label="Mode tampilan"
                className="inline-flex h-9 items-center rounded-xl bg-[#F5F5F7] p-1"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("card")}
                  aria-pressed={viewMode === "card"}
                  title="Tampilan Grid Kartu"
                  className={`inline-flex size-7 items-center justify-center rounded-lg transition-all ${
                    viewMode === "card"
                      ? "bg-white text-ink shadow-[0_1px_2px_rgba(15,23,42,0.1)]"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  <LayoutGrid aria-hidden className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("row")}
                  aria-pressed={viewMode === "row"}
                  title="Tampilan Daftar Ringkas"
                  className={`inline-flex size-7 items-center justify-center rounded-lg transition-all ${
                    viewMode === "row"
                      ? "bg-white text-ink shadow-[0_1px_2px_rgba(15,23,42,0.1)]"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  <List aria-hidden className="size-3.5" />
                </button>
              </div>
              <label className="sr-only" htmlFor="sort">
                Urutkan
              </label>
              <div className="relative">
                <ArrowUpDown aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
                <select
                  id="sort"
                  value={sort}
                  onChange={(e) => setParams({ sort: e.target.value })}
                  className="h-9 max-w-[124px] cursor-pointer appearance-none truncate rounded-xl bg-[#F5F5F7] pl-8 pr-8 font-medium sm:max-w-none text-ink transition-colors hover:bg-[#EDEDF0] focus:outline-none"
                >
                  {SORTS.filter((s) => q || s.v !== "relevan").map((s) => (
                    <option key={s.v} value={s.v}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <ChevronDown aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
              </div>
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#F5F5F7] px-3 font-medium text-ink transition-colors hover:bg-[#EDEDF0]"
              >
                {copied ? <Check aria-hidden className="size-3.5 text-success" /> : <Link2 aria-hidden className="size-3.5" />}
                <span className="sr-only lg:not-sr-only">{copied ? "Tersalin" : "Salin link"}</span>
              </button>
            </div>
          </div>

          {activeChips.length > 0 && (
            <ul className="mt-2 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible sm:pb-0">
              {activeChips.map((c) => (
                <li key={c.key} className="shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      c.key.startsWith("jurusan:")
                        ? toggleJurusan(c.key.slice(8))
                        : c.key.startsWith("bebas:")
                          ? toggleBebas(c.key.slice(6) as ExcludeSyaratKey)
                          : handleClear(c.key)
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-maroon-50 px-2.5 text-[12px] font-medium text-maroon-700 transition-colors hover:bg-maroon-100"
                    aria-label={`Hapus filter ${c.label}`}
                  >
                    {c.instansi && (
                      <InstansiLogo
                        nama={c.instansi.nama}
                        logo={c.instansi.logo}
                        singkatan={c.instansi.singkatan}
                        size={16}
                      />
                    )}
                    <span className="max-w-[200px] truncate">{c.label}</span>
                    <X aria-hidden className="size-3 shrink-0" />
                  </button>
                </li>
              ))}
              {activeChips.length >= 2 && (
                <li>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[12px] font-medium text-muted transition-colors hover:bg-[#F5F5F7] hover:text-ink"
                  >
                    <RotateCcw aria-hidden className="size-3" /> Reset semua
                  </button>
                </li>
              )}
            </ul>
          )}

          {similar && similar.items.length > 0 && (
            <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50/60 px-3.5 py-3">
              <p className="text-[13px] font-semibold text-ink">Prodi mirip, cocokkan dengan ijazahmu</p>
              <p className="mt-0.5 text-[12px] text-muted">
                Nama di ijazah harus sama persis. Tambahkan hanya jika sesuai.
              </p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {similar.items.map((p) => (
                  <li key={p.slug}>
                    <button
                      type="button"
                      onClick={() =>
                        setParams({ jurusan: [...similar.targets, p.slug].join(","), jenjang: null, q: null, sort: null })
                      }
                      className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-left text-[12px] font-medium text-ink transition-colors hover:border-maroon-300 hover:text-maroon-700"
                    >
                      <Plus aria-hidden className="size-3 shrink-0" />
                      {p.label}
                      <span className="whitespace-nowrap text-muted tabular-nums">· {num(p.formasi)} formasi</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {ignored.length > 0 && (
            <p role="status" className="mt-3 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[13px] text-amber-900">
              Tidak ada formasi yang cocok dengan{" "}
              <strong className="font-semibold">{ignored.map((w) => `“${w}”`).join(", ")}</strong>
              {" "}di pencarian ini. Hasil di bawah hanya mengikuti kata lainnya.
            </p>
          )}

          {(result ? result.outcome.partial : preview?.partial) && (
            <p className="mt-3 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[13px] text-amber-900">
              Tidak ada formasi yang cocok dengan semua kata. Menampilkan hasil yang cocok sebagian.
            </p>
          )}

          {err && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-maroon-200 bg-maroon-50/70 px-4 py-3.5 text-[13px] text-maroon-800">
              <span>Gagal memuat indeks formasi: {err}</span>
              <button
                type="button"
                onClick={() => setRetryKey((k) => k + 1)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-maroon-600 px-3 text-[12px] font-semibold text-white transition-colors hover:bg-maroon-700"
              >
                <RotateCcw aria-hidden className="size-3.5" /> Coba lagi
              </button>
            </div>
          )}

          {!summary && !err && (
            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="flex h-[212px] flex-col justify-between rounded-[20px] border border-slate-200/80 bg-white p-4.5">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="skeleton h-8 w-28 rounded-xl" />
                      <div className="skeleton h-5 w-16 rounded-full" />
                    </div>
                    <div className="skeleton h-5 w-4/5 rounded-lg" />
                    <div className="skeleton h-3.5 w-3/5 rounded-lg" />
                  </div>
                  <div className="flex items-end justify-between border-t border-slate-100 pt-3">
                    <div className="skeleton h-4 w-24 rounded-lg" />
                    <div className="skeleton h-6 w-12 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {result && eng && (
            <>
              {/* Tab switch langsung untuk Cocok Jurusan vs Terbuka Semua Jurusan */}
              {result.wild.length > 0 && result.direct.length > 0 && (
                <div className="mt-3 grid w-full grid-cols-2 rounded-xl bg-[#F5F5F7] p-1 text-[12px] font-medium sm:inline-flex sm:w-auto sm:text-[12.5px]" role="tablist" aria-label="Kategori hasil jurusan">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={!showingWildTab}
                    onClick={() => {
                      setResultTab("direct");
                      setLimit(PAGE);
                    }}
                    className={`rounded-lg px-3 py-1.5 transition-all ${
                      !showingWildTab ? "bg-white font-semibold text-ink shadow-2xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    Cocok Jurusan <span className="ml-1 tabular-nums text-muted">({num(result.direct.length)})</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={showingWildTab}
                    onClick={() => {
                      setResultTab("wild");
                      setLimit(PAGE);
                    }}
                    className={`rounded-lg px-3 py-1.5 transition-all ${
                      showingWildTab ? "bg-white font-semibold text-maroon-600 shadow-2xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    Terbuka Semua {result.wildJenjang.map(jenjangLabel).join("/")}{" "}
                    <span className="ml-1 tabular-nums opacity-75">({num(result.wild.length)})</span>
                  </button>
                </div>
              )}

            </>
          )}

          {cards.length > 0 && (
            <div
              className={
                viewMode === "card"
                  ? "mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
                  : "mt-4 overflow-hidden rounded-[22px] border border-[#E8E8ED] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
              }
            >
              {cards.map((c) => (
                <FormasiCard
                  key={c.f.id}
                  inset={viewMode === "row"}
                  variant={viewMode}
                  f={c.f}
                  highlight={cardsHighlight}
                  wildcardHit={cardsWild}
                  viaJobdesc={c.viaJobdesc}
                />
              ))}
            </div>
          )}

          {preview && (
            <p role="status" className="mt-4 rounded-2xl bg-[#F5F5F7] px-4 py-3.5 text-center text-[13px] text-muted">
              {preview.count === 0
                ? "Tidak ada formasi yang cocok dengan pencarian ini."
                : `Menampilkan ${num(cards.length)} dari ${num(preview.count)} formasi.`}
              {!err && " Filter dan hasil lengkap sedang dimuat…"}
            </p>
          )}

          {result && eng && (
            <>
              {activeList.length > limit && (
                <button
                  type="button"
                  onClick={() => setLimit((l) => l + PAGE)}
                  className="group mt-4 flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-[#F5F5F7] text-[14px] font-medium text-ink transition-colors hover:bg-[#EDEDF0]"
                >
                  Tampilkan {Math.min(PAGE, activeList.length - limit)} lagi
                  <span className="text-muted">· sisa {num(activeList.length - limit)}</span>
                  <ChevronDown aria-hidden className="size-4 transition-transform group-hover:translate-y-0.5" />
                </button>
              )}
              {result.total === 0 && (
                <div className="mt-3 rounded-[24px] border border-[#E8E8ED] bg-white px-6 py-10 text-center">
                  <SearchX aria-hidden className="mx-auto size-8 text-[#C7C7CC]" />
                  <p className="mt-3 text-[15px] font-semibold text-ink">Tidak ada formasi yang cocok dengan kombinasi filter ini</p>
                  <p className="mt-1 text-[13px] text-muted">
                    {relaxSuggestions.length > 0
                      ? "Lepas salah satu filter di bawah tanpa harus mengulang dari awal:"
                      : "Coba kata lain (mis. “akuntansi”, “pranata komputer”, “jaksa”) atau longgarkan filter."}
                  </p>
                  {relaxSuggestions.length > 0 && (
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      {relaxSuggestions.map((s) => (
                        <button
                          key={s.key}
                          type="button"
                          onClick={() =>
                            s.key.startsWith("jurusan:")
                              ? toggleJurusan(s.key.slice(8))
                              : s.key.startsWith("bebas:")
                                ? toggleBebas(s.key.slice(6) as ExcludeSyaratKey)
                                : handleClear(s.key)
                          }
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E5E5EA] bg-[#FAFAFB] px-3.5 text-[12.5px] font-medium text-ink transition-colors hover:border-maroon-600/40 hover:bg-maroon-50/40 hover:text-maroon-700"
                        >
                          <X aria-hidden className="size-3.5 text-maroon-600" />
                          <span>Lepas {s.label}</span>
                          <span className="rounded-md bg-white px-1.5 py-0.5 text-[11px] font-semibold text-muted tabular-nums ring-1 ring-slate-200/80">
                            {num(s.count)} formasi
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  {(hasFilters || q) && (
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      {hasFilters && (
                        <button
                          type="button"
                          onClick={resetAllFilters}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-maroon-600 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-maroon-700"
                        >
                          <RotateCcw aria-hidden className="size-3.5" /> Reset semua filter
                        </button>
                      )}
                      {q && (
                        <button
                          type="button"
                          onClick={() => setParams({ q: null, sort: null })}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E5E5EA] bg-white px-4 text-[13px] font-medium text-ink transition-colors hover:bg-[#F5F5F7]"
                        >
                          <X aria-hidden className="size-3.5" /> Hapus kata kunci
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </section>

      {sheet && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Filter Lanjutan">
          <button type="button" aria-label="Tutup filter" className="absolute inset-0 bg-ink/40 backdrop-blur-[2px] animate-fade" onClick={() => setSheet(false)} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-[28px] bg-[#F5F5F7] shadow-2xl animate-fade md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[390px] md:rounded-none md:rounded-l-[24px]">
            <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#D1D1D6] md:hidden" />
            <div className="flex items-center justify-between px-5 pb-2 pt-3 md:border-b md:border-[#E5E5EA] md:bg-white md:py-4">
              <span className="text-[17px] font-semibold tracking-[-0.02em]">Semua Filter</span>
              <button type="button" onClick={() => setSheet(false)} className="inline-flex size-8 items-center justify-center rounded-full bg-white hover:bg-slate-100 md:bg-[#F5F5F7]" aria-label="Tutup">
                <X className="size-4" />
              </button>
            </div>
            <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3 md:pt-3">{facetPanel}</div>
            <div className="border-t border-[#E5E5EA] bg-white/95 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur">
              <button type="button" onClick={() => setSheet(false)} className="h-11 w-full rounded-2xl bg-maroon-600 text-[14px] font-semibold text-white transition-colors hover:bg-maroon-700">
                Lihat {result ? num(result.total) : ""} formasi
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

function FacetPanel({
  facets,
  filters,
  instansiMap,
  lockedJenjang,
  onPick,
  onToggleBebas,
  onUsia,
  onIpk,
  onReset,
  hasFilters,
}: {
  facets: Facets;
  filters: Filters;
  instansiMap: Map<string, InstansiMeta>;
  lockedJenjang?: string | null;
  onPick: (k: string, v: string) => void;
  onToggleBebas: (k: ExcludeSyaratKey) => void;
  onUsia: (v: string | null) => void;
  onIpk: (v: string | null) => void;
  onReset: () => void;
  hasFilters: boolean;
}) {
  const [usia, setUsia] = useState(filters.usia ? String(filters.usia) : "");
  const [ipk, setIpk] = useState(filters.ipk ? formatIpk(filters.ipk) : "");
  useEffect(() => setUsia(filters.usia ? String(filters.usia) : ""), [filters.usia]);
  useEffect(() => setIpk(filters.ipk ? formatIpk(filters.ipk) : ""), [filters.ipk]);
  return (
    <div className="space-y-2 text-sm">
      <div className={`items-center justify-end px-2 pb-1 pt-1 md:justify-between ${hasFilters ? "flex" : "hidden md:flex"}`}>
        <span className="hidden text-[15px] font-semibold tracking-[-0.02em] text-ink md:inline">Filter</span>
        {hasFilters && (
          <button type="button" onClick={onReset} className="text-[12px] font-medium text-maroon-600 hover:underline">
            Reset semua
          </button>
        )}
      </div>
      {FACET_TITLES.map(({ key, title, fmt, searchable }) => {
        if (key === "jenjang" && lockedJenjang) {
          return (
            <div key={key} className="rounded-2xl bg-white p-3">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{title}</p>
              <div className="mt-2 flex items-center gap-2 rounded-lg bg-[#F5F5F7] px-2.5 py-2 text-[12.5px] font-medium text-muted">
                <Lock aria-hidden className="size-3.5 shrink-0 text-muted/80" />
                <span className="truncate">{jenjangLabel(lockedJenjang)} · dari jurusan</span>
              </div>
            </div>
          );
        }
        if (key === "unit" && !filters.instansi) {
          return (
            <div key={key} className="rounded-2xl bg-white/75 p-3">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{title}</p>
              <p className="mt-1.5 px-1 text-[12px] text-muted/80">Pilih instansi terlebih dahulu</p>
            </div>
          );
        }
        return (
          <FacetGroup
            key={key}
            title={title}
            options={facets[key]}
            active={filters[key] as string | undefined}
            fmt={fmt}
            searchable={searchable}
            instansiMap={key === "instansi" ? instansiMap : undefined}
            onPick={(v) => onPick(key, v)}
          />
        );
      })}
      {facets.disabilitas.length > 0 && (
        <FacetGroup
          title="Aksesibilitas"
          options={[{ ...facets.disabilitas[0], value: "ya", label: "Ramah disabilitas" }]}
          active={filters.disabilitas}
          onPick={() => onPick("disabilitas", "ya")}
          keepSingle
        />
      )}
      <div role="group" aria-label="Bebas syarat khusus" className="rounded-2xl bg-white p-3">
        <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Bebas syarat khusus</p>
        <div className="space-y-1">
          {EXCLUDE_SYARAT_OPTS.map((opt) => {
            const on = Boolean(filters.bebas?.includes(opt.key));
            return (
              <button
                key={opt.key}
                type="button"
                aria-pressed={on}
                onClick={() => onToggleBebas(opt.key)}
                className={`flex h-8 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-[12.5px] transition-colors ${
                  on ? "bg-maroon-600 font-semibold text-white" : "bg-[#F5F5F7] text-ink hover:bg-[#EDEDF0]"
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  {on && <Check aria-hidden className="size-3.5 shrink-0" />}
                  <span className="truncate">{opt.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div role="group" aria-label="Gaji minimal" className="rounded-2xl bg-white p-3">
        <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Penghasilan minimal</p>
        <div className="grid grid-cols-2 gap-1.5">
          {GAJI_OPTS.map((g) => {
            const on = String(filters.gaji ?? "") === g.value;
            return (
              <button
                key={g.value}
                type="button"
                aria-pressed={on}
                onClick={() => onPick("gaji", g.value)}
                className={`h-8 rounded-lg text-[12px] font-medium transition-all duration-200 ${
                  on ? "bg-maroon-600 text-white shadow-[0_6px_14px_-6px_rgba(15,23,42,0.5)]" : "bg-[#F5F5F7] text-ink hover:bg-[#EDEDF0]"
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </div>
      </div>
      <form
        className="rounded-2xl bg-white p-3"
        onSubmit={(e) => {
          e.preventDefault();
          onUsia(usia || null);
        }}
      >
        <label htmlFor="usia" className="mb-2 block px-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
          Umur saya
        </label>
        <div className="flex gap-1.5">
          <input
            id="usia"
            inputMode="numeric"
            pattern="[0-9]*"
            value={usia}
            onChange={(e) => setUsia(e.target.value.replace(/\D/g, "").slice(0, 2))}
            placeholder="mis. 30"
            className="h-9 min-w-0 flex-1 rounded-lg bg-[#F5F5F7] px-3 text-[13px] tabular-nums text-ink placeholder:text-muted focus:bg-white focus:outline-none focus:ring-2 focus:ring-maroon-600/30"
          />
          <button type="submit" className="h-9 rounded-lg bg-maroon-600 px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-maroon-700">
            Terapkan
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {USIA_PRESETS.map((u) => {
            const on = String(filters.usia ?? "") === u;
            return (
              <button
                key={u}
                type="button"
                aria-pressed={on}
                onClick={() => onUsia(on ? null : u)}
                className={`h-7 rounded-md px-2 text-[11.5px] font-medium tabular-nums transition-colors ${
                  on ? "bg-maroon-600 text-white" : "bg-[#F5F5F7] text-muted hover:bg-[#EDEDF0] hover:text-ink"
                }`}
              >
                {u} th
              </button>
            );
          })}
          {filters.usia && (
            <button
              type="button"
              onClick={() => onUsia(null)}
              className="ml-auto h-7 rounded-md px-2 text-[11.5px] font-medium text-maroon-600 hover:bg-maroon-50"
            >
              Hapus
            </button>
          )}
        </div>
      </form>
      <form
        className="rounded-2xl bg-white p-3"
        onSubmit={(e) => {
          e.preventDefault();
          const n = Number(ipk.replace(",", "."));
          onIpk(Number.isFinite(n) && n >= 2 && n <= 4 ? n.toFixed(2) : null);
        }}
      >
        <label htmlFor="ipk" className="mb-2 block px-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
          IPK saya
        </label>
        <div className="flex gap-1.5">
          <input
            id="ipk"
            inputMode="decimal"
            value={ipk}
            onChange={(e) => setIpk(e.target.value.replace(/[^0-9.,]/g, "").slice(0, 4))}
            placeholder="mis. 3,15"
            className="h-9 min-w-0 flex-1 rounded-lg bg-[#F5F5F7] px-3 text-[13px] tabular-nums text-ink placeholder:text-muted focus:bg-white focus:outline-none focus:ring-2 focus:ring-maroon-600/30"
          />
          <button type="submit" className="h-9 rounded-lg bg-maroon-600 px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-maroon-700">
            Terapkan
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {IPK_PRESETS.map((v) => {
            const on = filters.ipk !== undefined && filters.ipk.toFixed(2) === v;
            return (
              <button
                key={v}
                type="button"
                aria-pressed={on}
                onClick={() => onIpk(on ? null : v)}
                className={`h-7 rounded-md px-2 text-[11.5px] font-medium tabular-nums transition-colors ${
                  on ? "bg-maroon-600 text-white" : "bg-[#F5F5F7] text-muted hover:bg-[#EDEDF0] hover:text-ink"
                }`}
              >
                {formatIpk(Number(v))}
              </button>
            );
          })}
          {filters.ipk && (
            <button
              type="button"
              onClick={() => onIpk(null)}
              className="ml-auto h-7 rounded-md px-2 text-[11.5px] font-medium text-maroon-600 hover:bg-maroon-50"
            >
              Hapus
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function FacetGroup({
  title,
  options,
  active,
  fmt,
  searchable,
  instansiMap,
  onPick,
  keepSingle,
}: {
  title: string;
  options: FacetOption[];
  active?: string;
  fmt?: (v: string) => string;
  searchable?: string;
  instansiMap?: Map<string, InstansiMeta>;
  onPick: (v: string) => void;
  keepSingle?: boolean;
}) {
  const [all, setAll] = useState(false);
  const [filterQ, setFilterQ] = useState("");
  // Faset dengan satu pilihan saja (mis. pengadaan hanya CPNS) tidak berguna sebagai filter.
  if (!keepSingle && options.length <= 1 && !active) return null;
  const q = filterQ.trim().toLowerCase();
  const filtered = q
    ? options.filter((o) => {
        const meta = instansiMap?.get(o.value);
        const label = fmt ? fmt(o.label) : o.label;
        return label.toLowerCase().includes(q) || (meta?.singkatan && meta.singkatan.toLowerCase().includes(q));
      })
    : options;
  const shown = all || q ? filtered : filtered.slice(0, 6);
  const max = Math.max(1, ...options.map((o) => o.count));
  return (
    <div role="group" aria-label={title} className="rounded-2xl bg-white p-2">
      <p className="px-2 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{title}</p>
      {searchable && options.length > 6 && (
        <div className="mb-1.5 px-1">
          <div className="flex items-center gap-1.5 rounded-lg bg-[#F5F5F7] px-2.5 py-1.5">
            <Search aria-hidden className="size-3.5 shrink-0 text-muted" />
            <input
              type="text"
              value={filterQ}
              onChange={(e) => setFilterQ(e.target.value)}
              placeholder={searchable}
              className="min-w-0 flex-1 bg-transparent text-[12px] text-ink placeholder:text-muted focus:outline-none"
            />
            {filterQ && (
              <button type="button" onClick={() => setFilterQ("")} aria-label="Bersihkan" className="text-muted hover:text-ink">
                <X aria-hidden className="size-3" />
              </button>
            )}
          </div>
        </div>
      )}
      <ul className="space-y-0.5">
        {shown.length === 0 ? (
          <li className="px-2 py-3 text-center text-[12px] text-muted">Tidak ditemukan</li>
        ) : (
          shown.map((o) => {
            const on = active === o.value;
            const meta = instansiMap?.get(o.value);
            return (
              <li key={o.value}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => onPick(o.value)}
                  title={fmt ? fmt(o.label) : o.label}
                  className={`group relative flex h-8 w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded-lg px-2 text-left text-[13px] transition-colors duration-150 ${
                    on ? "bg-maroon-600 font-semibold text-white" : "text-ink hover:bg-[#F5F5F7]"
                  }`}
                >
                  {!on && (
                    <span
                      aria-hidden
                      className="absolute inset-y-1 left-0 rounded-r-md bg-[#F2F2F5] transition-colors group-hover:bg-transparent"
                      style={{ width: `${(o.count / max) * 100}%` }}
                    />
                  )}
                  <span className="relative flex min-w-0 items-center gap-2">
                    {meta ? (
                      <span className={`inline-flex shrink-0 items-center justify-center rounded-md ${on ? "bg-white p-0.5" : ""}`}>
                        <InstansiLogo nama={meta.nama} logo={meta.logo} singkatan={meta.singkatan} size={18} />
                      </span>
                    ) : (
                      on && <Check aria-hidden className="size-3.5 shrink-0" />
                    )}
                    <span className="min-w-0 truncate">{fmt ? fmt(o.label) : o.label}</span>
                  </span>
                  <span className={`relative shrink-0 text-[12px] tabular-nums ${on ? "text-white/80" : "text-muted"}`}>{num(o.count)}</span>
                </button>
              </li>
            );
          })
        )}
      </ul>
      {!q && options.length > 6 && (
        <button
          type="button"
          onClick={() => setAll((a) => !a)}
          className="mt-1 flex w-full items-center gap-1 rounded-lg px-2 py-1.5 text-[12px] font-medium text-muted transition-colors hover:text-ink"
        >
          <ChevronDown aria-hidden className={`size-3.5 transition-transform ${all ? "rotate-180" : ""}`} />
          {all ? "Lebih sedikit" : `Semua ${options.length} pilihan`}
        </button>
      )}
    </div>
  );
}
