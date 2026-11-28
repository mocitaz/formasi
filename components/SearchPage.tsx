"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, Link2, SlidersHorizontal, X } from "lucide-react";
import { SearchBox } from "./SearchBox";
import { FormasiCard } from "./FormasiCard";
import { loadEngine } from "@/lib/search-client";
import type { Engine, FacetOption, Facets, Filters, Match, SortKey } from "@/lib/search-engine";
import { liteToCard } from "@/lib/card";
import { jenjangLabel, num } from "@/lib/format";

type Lib = typeof import("@/lib/search-engine");

const FILTER_KEYS = ["jurusan", "jabatan", "jenjang", "instansi", "lokasi", "penempatan", "pengadaan", "jenis", "str", "disabilitas", "gaji", "usia"] as const;
const SORTS: { v: SortKey; label: string }[] = [
  { v: "relevan", label: "Paling relevan" },
  { v: "kuota", label: "Kuota terbanyak" },
  { v: "gaji", label: "Gaji tertinggi" },
  { v: "usia", label: "Usia maks. tertinggi" },
  { v: "terbaru", label: "Terbaru" },
];
const GAJI_OPTS = [
  { value: "5000000", label: "≥ Rp 5 jt" },
  { value: "8000000", label: "≥ Rp 8 jt" },
  { value: "10000000", label: "≥ Rp 10 jt" },
  { value: "15000000", label: "≥ Rp 15 jt" },
];
const FACET_TITLES: { key: keyof Facets; title: string; fmt?: (v: string) => string }[] = [
  { key: "jenjang", title: "Jenjang", fmt: jenjangLabel },
  { key: "penempatan", title: "Tipe penempatan" },
  { key: "pengadaan", title: "Jenis pengadaan" },
  { key: "jenis", title: "Jenis formasi", fmt: (v) => (v === v.toUpperCase() ? v.charAt(0) + v.slice(1).toLowerCase().replace("/putri papua", "/Putri Papua") : v) },
  { key: "str", title: "Syarat STR" },
  { key: "instansi", title: "Instansi" },
  { key: "lokasi", title: "Provinsi" },
];
const PAGE = 30;

export function SearchPage({ version, totalRows }: { version: string | null; totalRows: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [eng, setEng] = useState<{ engine: Engine; lib: Lib } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [sheet, setSheet] = useState(false);
  const [copied, setCopied] = useState(false);

  const q = sp.get("q") ?? "";
  const filters: Filters = useMemo(() => {
    const f: Filters = {};
    for (const k of FILTER_KEYS) {
      const v = sp.get(k);
      if (!v) continue;
      if (k === "usia" || k === "gaji") {
        const n = Number(v);
        if (Number.isFinite(n) && n > 0) f[k] = n;
      } else if (k === "penempatan") {
        if (v === "pusat" || v === "regional" || v === "daerah") f.penempatan = v;
      } else if (k === "str") {
        if (v === "ya" || v === "tidak") f.str = v;
      } else if (k === "disabilitas") {
        if (v === "ya") f.disabilitas = "ya";
      } else f[k] = v;
    }
    return f;
  }, [sp]);
  const sortParam = sp.get("sort") as SortKey | null;
  const sort: SortKey = sortParam && SORTS.some((s) => s.v === sortParam) ? sortParam : q ? "relevan" : "kuota";

  useEffect(() => {
    loadEngine(version).then(setEng, (e: Error) => setErr(e.message));
  }, [version]);

  useEffect(() => setLimit(PAGE), [sp]);

  const setParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(sp.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v === null || v === "") next.delete(k);
        else next.set(k, v);
      }
      const s = next.toString();
      router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
    },
    [sp, router, pathname],
  );

  const result = useMemo(() => {
    if (!eng) return null;
    const { engine, lib } = eng;
    const outcome = lib.searchFormasi(engine, q);
    const all = [...outcome.matches.values()];
    const filtered = all.filter((m) => lib.matchesFilter(engine, engine.data.formasi[m.idx], m.idx, filters));
    const facets = lib.computeFacets(engine, all, filters);
    const jurPi = filters.jurusan ? engine.prodiBySlug.get(filters.jurusan) : undefined;
    const isWild = (m: Match) => m.viaWildcard || (jurPi !== undefined && !engine.data.formasi[m.idx].p.includes(jurPi));
    const sorted = lib.sortMatches(engine, filtered, sort);
    const hasProdiIntent = outcome.hits.some((h) => h.t === "jurusan") || outcome.parsed.jenjang.length > 0 || jurPi !== undefined;
    const direct = hasProdiIntent ? sorted.filter((m) => !isWild(m)) : sorted;
    const wild = hasProdiIntent ? sorted.filter(isWild) : [];
    const kuota = filtered.reduce((a, m) => a + engine.data.formasi[m.idx].n, 0);
    const wildJenjang = [...new Set(wild.flatMap((m) => engine.data.formasi[m.idx].w))];
    return { outcome, direct, wild, facets, kuota, total: filtered.length, wildJenjang };
  }, [eng, q, filters, sort]);

  const highlight = useMemo(() => {
    const s = new Set<string>();
    if (eng && result) for (const m of result.direct.slice(0, limit)) for (const p of m.matchedProdi) s.add(eng.engine.data.prodi[p][0]);
    if (filters.jurusan) s.add(filters.jurusan);
    return s;
  }, [eng, result, filters.jurusan, limit]);

  const activeChips = useMemo(() => {
    if (!eng) return [];
    const { data, prodiBySlug } = eng.engine;
    const chips: { key: string; label: string }[] = [];
    if (filters.jurusan) {
      const pi = prodiBySlug.get(filters.jurusan);
      chips.push({ key: "jurusan", label: `Jurusan: ${pi !== undefined ? data.prodi[pi][1] : filters.jurusan}` });
    }
    if (filters.jabatan) chips.push({ key: "jabatan", label: `Jabatan: ${data.formasi.find((f) => f.js === filters.jabatan)?.j ?? filters.jabatan}` });
    if (filters.lokasi && !eng.engine.provinsiBySlug.has(filters.lokasi))
      chips.push({ key: "lokasi", label: `Lokasi: ${data.formasi.find((f) => f.ls === filters.lokasi)?.l ?? filters.lokasi}` });
    if (filters.disabilitas === "ya") chips.push({ key: "disabilitas", label: "Ramah disabilitas" });
    if (filters.gaji) chips.push({ key: "gaji", label: `Gaji ≥ Rp ${num(Math.round(filters.gaji / 1_000_000))} jt` });
    if (filters.usia) chips.push({ key: "usia", label: `Umur saya: ${filters.usia}` });
    return chips;
  }, [eng, filters]);

  const hasFilters = FILTER_KEYS.some((k) => filters[k] !== undefined);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* abaikan */
    }
  };

  const facetPanel = result && (
    <FacetPanel
      facets={result.facets}
      filters={filters}
      onPick={(k, v) => setParams({ [k]: filters[k as keyof Filters] === v ? null : v })}
      onUsia={(v) => setParams({ usia: v })}
      onReset={() => setParams(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])))}
      hasFilters={hasFilters}
    />
  );

  return (
    <div className="container-page pb-16">
      <div className="sticky top-16 z-20 -mx-4 border-b border-line/70 bg-white/85 px-4 py-3.5 backdrop-blur-md md:-mx-6 md:px-6">
        <SearchBox size="md" defaultValue={q} version={version} onSubmitQuery={(v) => setParams({ q: v || null, sort: null })} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-[260px_1fr]">
        <aside className="hidden md:block" aria-label="Filter">
          <div className="sticky top-36 max-h-[calc(100dvh-10rem)] overflow-y-auto rounded-2xl border border-line/80 bg-surface/50 p-5">
            {facetPanel ?? <FacetSkeleton />}
          </div>
        </aside>

        <section aria-labelledby="hasil" className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 id="hasil" className="flex flex-wrap items-baseline gap-x-2 text-sm text-muted" aria-live="polite">
              {result ? (
                <>
                  <span className="num text-2xl font-semibold tracking-[-0.02em] text-ink">{num(result.total)}</span> formasi
                  <span className="num ml-2 font-semibold text-ink">{num(result.kuota)}</span> kuota
                  {q && (
                    <span className="w-full text-xs sm:ml-2 sm:w-auto">
                      untuk &ldquo;<span className="font-medium text-ink">{q}</span>&rdquo;
                    </span>
                  )}
                </>
              ) : (
                <>Memuat {totalRows ? `${num(totalRows)} formasi` : "data"}…</>
              )}
            </h1>
            <div className="flex items-center gap-2 text-xs sm:text-sm">
              <button
                type="button"
                onClick={() => setSheet(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 font-medium text-ink md:hidden"
              >
                <SlidersHorizontal aria-hidden className="size-3.5" /> Filter
                {hasFilters && <span className="size-1.5 rounded-full bg-[#B91C1C]" />}
              </button>
              <label className="sr-only" htmlFor="sort">
                Urutkan
              </label>
              <select
                id="sort"
                value={sort}
                onChange={(e) => setParams({ sort: e.target.value })}
                className="h-9 cursor-pointer rounded-full border border-line bg-white px-3.5 text-xs font-medium text-ink focus:border-ink/40 focus:outline-none sm:text-sm"
              >
                {SORTS.filter((s) => q || s.v !== "relevan").map((s) => (
                  <option key={s.v} value={s.v}>
                    {s.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-xs font-medium text-ink transition-colors hover:border-ink/40 sm:text-sm"
              >
                {copied ? <Check aria-hidden className="size-3.5 text-success" /> : <Link2 aria-hidden className="size-3.5" />}
                <span className="sr-only sm:not-sr-only">{copied ? "Tersalin" : "Salin link"}</span>
              </button>
            </div>
          </div>

          {activeChips.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {activeChips.map((c) => (
                <li key={c.key}>
                  <button
                    type="button"
                    onClick={() => setParams({ [c.key]: null })}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#B91C1C]/25 bg-red-50/70 px-3 py-1 text-xs font-medium text-[#B91C1C] transition-colors hover:bg-red-100/70"
                    aria-label={`Hapus filter ${c.label}`}
                  >
                    {c.label} <X aria-hidden className="size-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {result?.outcome.partial && (
            <p className="mt-3 rounded-xl border border-amber-200/70 bg-amber-50/60 px-3.5 py-2 text-xs text-amber-900">
              Tidak ada formasi yang cocok dengan semua kata. Menampilkan hasil yang cocok sebagian.
            </p>
          )}

          {err && <p className="mt-6 text-sm text-accent">Gagal memuat data: {err}</p>}

          {!result && !err && (
            <div className="mt-5 rounded-3xl border border-line/80 bg-white px-5 py-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex gap-4 border-b border-line/70 py-4 last:border-b-0">
                  <div className="skeleton size-8 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton h-4 w-1/2" />
                    <div className="skeleton h-3 w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {result && eng && (
            <>
              {result.direct.length > 0 && (
                <div className="mt-5 rounded-3xl border border-line/80 bg-white px-5 sm:px-6 [&>article:last-child]:border-b-0">
                  {result.direct.slice(0, limit).map((m) => (
                    <FormasiCard key={m.idx} f={liteToCard(eng.engine.data, eng.engine.data.formasi[m.idx])} highlight={highlight} viaJobdesc={m.viaJobdesc} />
                  ))}
                </div>
              )}
              {result.direct.length > limit && (
                <button
                  type="button"
                  onClick={() => setLimit((l) => l + PAGE)}
                  className="mt-4 h-11 w-full rounded-full border border-line bg-white text-sm font-medium text-ink transition-colors hover:border-ink/40"
                >
                  Tampilkan {Math.min(PAGE, result.direct.length - limit)} lagi dari {num(result.direct.length - limit)}
                </button>
              )}
              {result.total === 0 && (
                <div className="mt-6 rounded-2xl border border-dashed border-line bg-surface/50 p-8 text-center text-sm text-muted">
                  Tidak ada formasi yang cocok. Coba kata lain (mis. &ldquo;akuntansi&rdquo;, &ldquo;pranata komputer&rdquo;, &ldquo;jaksa&rdquo;) atau hapus filter.
                </div>
              )}

              {result.wild.length > 0 && (limit >= result.direct.length || result.direct.length === 0) && (
                <div className="mt-12">
                  <h2 className="text-base font-semibold text-ink">
                    Juga terbuka untuk semua jurusan {result.wildJenjang.map(jenjangLabel).join(", ")}
                    <span className="num ml-2 text-sm font-normal text-muted">{num(result.wild.length)} formasi</span>
                  </h2>
                  <div className="mt-3 border-t border-line">
                    {result.wild.slice(0, Math.max(PAGE, limit - result.direct.length)).map((m) => (
                      <FormasiCard key={m.idx} f={liteToCard(eng.engine.data, eng.engine.data.formasi[m.idx])} wildcardHit />
                    ))}
                  </div>
                  {result.wild.length > Math.max(PAGE, limit - result.direct.length) && (
                    <button
                      type="button"
                      onClick={() => setLimit((l) => l + PAGE)}
                      className="mt-2 w-full py-3 text-sm font-medium text-ink hover:text-[#B91C1C]"
                    >
                      Tampilkan lebih banyak
                    </button>
                  )}
                </div>
              )}
              {result.wild.length > 0 && limit < result.direct.length && (
                <p className="mt-4 text-sm text-muted">
                  + <span className="num">{num(result.wild.length)}</span> formasi terbuka semua jurusan{" "}
                  {result.wildJenjang.map(jenjangLabel).join(", ")} di bawah daftar ini.
                </p>
              )}
            </>
          )}
        </section>
      </div>

      {sheet && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Filter">
          <button type="button" aria-label="Tutup filter" className="absolute inset-0 bg-ink/30 animate-fade" onClick={() => setSheet(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-xl border-t border-line bg-white p-4 animate-fade">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-base font-semibold">Filter</span>
              <button type="button" onClick={() => setSheet(false)} className="rounded-md p-1" aria-label="Tutup">
                <X className="size-5" />
              </button>
            </div>
            {facetPanel}
            <button type="button" onClick={() => setSheet(false)} className="mt-4 h-11 w-full rounded-lg bg-[#B91C1C] text-sm font-semibold text-white">
              Lihat {result ? num(result.total) : ""} formasi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function FacetPanel({
  facets,
  filters,
  onPick,
  onUsia,
  onReset,
  hasFilters,
}: {
  facets: Facets;
  filters: Filters;
  onPick: (k: string, v: string) => void;
  onUsia: (v: string | null) => void;
  onReset: () => void;
  hasFilters: boolean;
}) {
  const [usia, setUsia] = useState(filters.usia ? String(filters.usia) : "");
  useEffect(() => setUsia(filters.usia ? String(filters.usia) : ""), [filters.usia]);
  return (
    <div className="divide-y divide-line text-sm [&>*]:py-5 [&>*:first-child]:pt-0">
      {hasFilters && (
        <button type="button" onClick={onReset} className="block text-left text-xs font-medium text-[#B91C1C] hover:underline">
          Hapus semua filter
        </button>
      )}
      {FACET_TITLES.map(({ key, title, fmt }) => (
        <FacetGroup key={key} title={title} options={facets[key]} active={filters[key] as string | undefined} fmt={fmt} onPick={(v) => onPick(key, v)} />
      ))}
      {facets.disabilitas.length > 0 && (
        <div role="group" aria-label="Aksesibilitas">
          <p className="mb-2 text-xs text-muted">Aksesibilitas</p>
          <button
            type="button"
            aria-pressed={filters.disabilitas === "ya"}
            onClick={() => onPick("disabilitas", "ya")}
            className={`group flex w-full items-center justify-between gap-2 py-1 text-left ${
              filters.disabilitas === "ya" ? "font-semibold text-[#B91C1C]" : "text-ink hover:text-[#B91C1C]"
            }`}
          >
            <span className="flex items-center gap-2">
              <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${filters.disabilitas === "ya" ? "bg-[#B91C1C]" : "bg-line group-hover:bg-[#B91C1C]/40"}`} />
              <span>Ramah disabilitas</span>
            </span>
            <span className={`num text-xs ${filters.disabilitas === "ya" ? "text-[#B91C1C]" : "text-muted"}`}>{num(facets.disabilitas[0].count)}</span>
          </button>
        </div>
      )}
      <div role="group" aria-label="Gaji minimal">
        <p className="mb-2 text-xs text-muted">Penghasilan minimal</p>
        <div className="flex flex-wrap gap-1.5">
          {GAJI_OPTS.map((g) => {
            const on = String(filters.gaji ?? "") === g.value;
            return (
              <button
                key={g.value}
                type="button"
                aria-pressed={on}
                onClick={() => onPick("gaji", g.value)}
                className={`rounded-md border px-2 py-1 text-xs transition-colors ${
                  on ? "border-[#B91C1C] bg-[#B91C1C] font-medium text-white" : "border-line text-ink hover:border-ink/40"
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onUsia(usia || null);
        }}
      >
        <label htmlFor="usia" className="mb-2 block text-xs text-muted">
          Umur saya
        </label>
        <div className="flex gap-2">
          <input
            id="usia"
            inputMode="numeric"
            pattern="[0-9]*"
            value={usia}
            onChange={(e) => setUsia(e.target.value.replace(/\D/g, "").slice(0, 2))}
            placeholder="mis. 30"
            className="num h-8 w-16 border-b border-line bg-transparent px-1 focus:border-[#B91C1C] focus:outline-none"
          />
          <button type="submit" className="text-sm font-medium text-ink hover:text-[#B91C1C]">
            Terapkan
          </button>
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
  onPick,
}: {
  title: string;
  options: FacetOption[];
  active?: string;
  fmt?: (v: string) => string;
  onPick: (v: string) => void;
}) {
  const [all, setAll] = useState(false);
  // Faset dengan satu pilihan saja (mis. pengadaan hanya CPNS) tidak berguna sebagai filter.
  if (options.length <= 1 && !active) return null;
  const shown = all ? options : options.slice(0, 8);
  return (
    <div role="group" aria-label={title}>
      <p className="mb-2 text-xs text-muted">{title}</p>
      <ul>
        {shown.map((o) => {
          const on = active === o.value;
          return (
            <li key={o.value}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onPick(o.value)}
                title={fmt ? fmt(o.label) : o.label}
                className={`group flex w-full min-w-0 items-center justify-between gap-2 py-1 text-left ${on ? "font-semibold text-[#B91C1C]" : "text-ink hover:text-[#B91C1C]"}`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${on ? "bg-[#B91C1C]" : "bg-line group-hover:bg-[#B91C1C]/40"}`} />
                  <span className="min-w-0 truncate">{fmt ? fmt(o.label) : o.label}</span>
                </span>
                <span className={`num shrink-0 text-xs ${on ? "text-[#B91C1C]" : "text-muted"}`}>{num(o.count)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {options.length > 8 && (
        <button type="button" onClick={() => setAll((a) => !a)} className="mt-1 text-xs font-medium text-muted hover:text-[#B91C1C]">
          {all ? "Lebih sedikit" : `Tampilkan semua (${options.length})`}
        </button>
      )}
    </div>
  );
}

function FacetSkeleton() {
  return (
    <div className="space-y-6">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="space-y-2">
          <div className="skeleton h-3 w-20" />
          <div className="skeleton h-7" />
          <div className="skeleton h-7" />
          <div className="skeleton h-7" />
        </div>
      ))}
    </div>
  );
}
