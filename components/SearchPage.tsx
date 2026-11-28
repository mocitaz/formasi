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

const FILTER_KEYS = ["jurusan", "jabatan", "jenjang", "instansi", "lokasi", "pengadaan", "jenis", "usia"] as const;
const SORTS: { v: SortKey; label: string }[] = [
  { v: "relevan", label: "Paling relevan" },
  { v: "kuota", label: "Kuota terbanyak" },
  { v: "gaji", label: "Gaji tertinggi" },
  { v: "usia", label: "Usia maks. tertinggi" },
  { v: "terbaru", label: "Terbaru" },
];
const FACET_TITLES: { key: keyof Facets; title: string; fmt?: (v: string) => string }[] = [
  { key: "jenjang", title: "Jenjang", fmt: jenjangLabel },
  { key: "pengadaan", title: "Jenis pengadaan" },
  { key: "jenis", title: "Jenis formasi" },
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
      if (k === "usia") {
        const n = Number(v);
        if (Number.isFinite(n) && n > 0) f.usia = n;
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
      <div className="sticky top-14 z-20 -mx-4 border-b border-line bg-white/95 px-4 py-3 md:-mx-6 md:px-6">
        <SearchBox size="md" defaultValue={q} version={version} onSubmitQuery={(v) => setParams({ q: v || null, sort: null })} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-[240px_1fr]">
        <aside className="hidden md:block" aria-label="Filter">
          {facetPanel ?? <FacetSkeleton />}
        </aside>

        <section aria-labelledby="hasil" className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 id="hasil" className="text-sm text-muted" aria-live="polite">
              {result ? (
                <>
                  <span className="num font-semibold text-ink">{num(result.total)}</span> formasi ·{" "}
                  <span className="num font-semibold text-ink">{num(result.kuota)}</span> kuota
                  {q && (
                    <>
                      {" "}
                      untuk &ldquo;<span className="text-ink">{q}</span>&rdquo;
                    </>
                  )}
                </>
              ) : (
                <>Memuat {totalRows ? `${num(totalRows)} formasi` : "data"}…</>
              )}
            </h1>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSheet(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line px-3 text-sm md:hidden"
              >
                <SlidersHorizontal aria-hidden className="size-4" /> Filter
                {hasFilters && <span className="size-1.5 rounded-full bg-primary" />}
              </button>
              <label className="sr-only" htmlFor="sort">
                Urutkan
              </label>
              <select
                id="sort"
                value={sort}
                onChange={(e) => setParams({ sort: e.target.value })}
                className="h-9 rounded-md border border-line bg-white px-2 text-sm"
              >
                {SORTS.filter((s) => q || s.v !== "relevan").map((s) => (
                  <option key={s.v} value={s.v}>
                    {s.label}
                  </option>
                ))}
              </select>
              <button type="button" onClick={copyLink} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line px-3 text-sm hover:border-ink/30">
                {copied ? <Check aria-hidden className="size-4 text-success" /> : <Link2 aria-hidden className="size-4" />}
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
                    className="inline-flex items-center gap-1 rounded-md bg-ink px-2 py-1 text-xs text-white"
                    aria-label={`Hapus filter ${c.label}`}
                  >
                    {c.label} <X aria-hidden className="size-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {result?.outcome.partial && (
            <p className="mt-3 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-muted">
              Tidak ada formasi yang cocok dengan semua kata. Menampilkan hasil yang cocok sebagian.
            </p>
          )}

          {err && <p className="mt-6 text-sm text-accent">Gagal memuat data: {err}</p>}

          {!result && !err && (
            <div className="mt-4 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton h-28" />
              ))}
            </div>
          )}

          {result && eng && (
            <>
              <div className="mt-4 grid grid-cols-1 gap-3">
                {result.direct.slice(0, limit).map((m) => (
                  <FormasiCard key={m.idx} f={liteToCard(eng.engine.data, eng.engine.data.formasi[m.idx])} highlight={highlight} />
                ))}
              </div>
              {result.direct.length > limit && (
                <button
                  type="button"
                  onClick={() => setLimit((l) => l + PAGE)}
                  className="mt-4 h-10 w-full rounded-lg border border-line text-sm font-medium hover:border-ink/30"
                >
                  Tampilkan {Math.min(PAGE, result.direct.length - limit)} lagi dari {num(result.direct.length - limit)}
                </button>
              )}
              {result.total === 0 && (
                <div className="card mt-4 p-6 text-sm text-muted">
                  Tidak ada formasi yang cocok. Coba kata lain (mis. &ldquo;akuntansi&rdquo;, &ldquo;pranata komputer&rdquo;, &ldquo;bandung&rdquo;) atau
                  hapus filter.
                </div>
              )}

              {result.wild.length > 0 && (limit >= result.direct.length || result.direct.length === 0) && (
                <div className="mt-10">
                  <h2 className="text-xl font-semibold tracking-[-0.01em]">
                    Juga terbuka: Semua Jurusan {result.wildJenjang.map(jenjangLabel).join(", ")}
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    <span className="num">{num(result.wild.length)}</span> formasi ini menerima lulusan jurusan apa pun di jenjang tersebut.
                  </p>
                  <div className="mt-4 grid grid-cols-1 gap-3">
                    {result.wild.slice(0, Math.max(PAGE, limit - result.direct.length)).map((m) => (
                      <FormasiCard key={m.idx} f={liteToCard(eng.engine.data, eng.engine.data.formasi[m.idx])} wildcardHit />
                    ))}
                  </div>
                  {result.wild.length > Math.max(PAGE, limit - result.direct.length) && (
                    <button
                      type="button"
                      onClick={() => setLimit((l) => l + PAGE)}
                      className="mt-4 h-10 w-full rounded-lg border border-line text-sm font-medium hover:border-ink/30"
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
            <button type="button" onClick={() => setSheet(false)} className="mt-4 h-11 w-full rounded-lg bg-ink text-sm font-semibold text-white">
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
    <div className="space-y-6 text-sm">
      {hasFilters && (
        <button type="button" onClick={onReset} className="text-primary hover:underline">
          Hapus semua filter
        </button>
      )}
      {FACET_TITLES.map(({ key, title, fmt }) => (
        <FacetGroup key={key} title={title} options={facets[key]} active={filters[key] as string | undefined} fmt={fmt} onPick={(v) => onPick(key, v)} />
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onUsia(usia || null);
        }}
      >
        <label htmlFor="usia" className="mb-2 block text-xs font-medium uppercase tracking-wide text-muted">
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
            className="num h-9 w-20 rounded-md border border-line px-2"
          />
          <button type="submit" className="h-9 rounded-md border border-line px-3 hover:border-ink/30">
            Terapkan
          </button>
        </div>
        <p className="mt-1 text-xs text-muted">Sembunyikan formasi yang batas usianya tidak sesuai.</p>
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
  if (!options.length && !active) return null;
  const shown = all ? options : options.slice(0, 8);
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">{title}</legend>
      <ul className="space-y-0.5">
        {shown.map((o) => {
          const on = active === o.value;
          return (
            <li key={o.value}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onPick(o.value)}
                className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left ${on ? "bg-ink text-white" : "hover:bg-surface"}`}
              >
                <span className="min-w-0 truncate">{fmt ? fmt(o.label) : o.label}</span>
                <span className={`num shrink-0 text-xs ${on ? "text-white/80" : "text-muted"}`}>{num(o.count)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {options.length > 8 && (
        <button type="button" onClick={() => setAll((a) => !a)} className="mt-1 px-2 text-xs text-primary hover:underline">
          {all ? "Lebih sedikit" : `Tampilkan semua (${options.length})`}
        </button>
      )}
    </fieldset>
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
