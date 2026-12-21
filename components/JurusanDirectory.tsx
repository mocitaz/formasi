"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { LayoutGrid, List, Search, X } from "lucide-react";
import { jenjangLabel, num } from "@/lib/format";

type DirRow = { slug: string; label: string; nama: string; jenjang: string; formasi: number; kuota: number };

/** Tuple agar 4.000+ baris tidak mengulang nama kolom di payload halaman. */
export type PackedDirRow = [slug: string, label: string, nama: string, jenjang: string, formasi: number, kuota: number];

type SortKey = "kuota" | "formasi" | "nama";
type ViewMode = "card" | "az";

const PAGE_SIZE = 36;
const fold = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

export function JurusanDirectory({ rows: packed, jenjangKuota }: { rows: PackedDirRow[]; jenjangKuota?: Record<string, number> }) {
  const rows = useMemo<DirRow[]>(
    () => packed.map(([slug, label, nama, jenjang, formasi, kuota]) => ({ slug, label, nama, jenjang, formasi, kuota })),
    [packed],
  );
  const jenjangs = useMemo(() => [...new Set(rows.map((r) => r.jenjang))], [rows]);
  const [tab, setTab] = useState<string>("S-1");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("kuota");
  const [view, setView] = useState<ViewMode>("card");
  const [shown, setShown] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const f = fold(q);
    const list = rows.filter((r) => (tab === "ALL" || r.jenjang === tab) && (!f || fold(r.label).includes(f)));
    return [...list].sort((a, b) => {
      if (view === "az" || sort === "nama") return a.nama.localeCompare(b.nama, "id");
      if (sort === "formasi") return b.formasi - a.formasi || b.kuota - a.kuota;
      return b.kuota - a.kuota || b.formasi - a.formasi;
    });
  }, [rows, tab, q, sort, view]);

  const groups = useMemo(() => {
    if (view !== "az") return [];
    const m = new Map<string, DirRow[]>();
    for (const r of filtered) {
      const ch = /[a-z]/i.test(r.nama[0]) ? r.nama[0].toUpperCase() : "#";
      if (!m.has(ch)) m.set(ch, []);
      m.get(ch)!.push(r);
    }
    return [...m.entries()];
  }, [filtered, view]);

  const uniqueKuota = !q.trim() ? jenjangKuota?.[tab] : undefined;

  const tabs = [
    ...jenjangs.map((j) => ({ v: j, label: jenjangLabel(j), n: rows.filter((r) => r.jenjang === j).length })),
    { v: "ALL", label: "Semua", n: rows.length },
  ];

  const visibleCards = view === "card" ? filtered.slice(0, shown) : [];
  const hasMore = view === "card" && shown < filtered.length;

  return (
    <section className="min-w-0 space-y-4">
      {/* Filter & Search Bar (selaras dengan /cari & /instansi) */}
      <div className="rounded-2xl border border-slate-200/90 bg-[#F8FAFC] p-3 sm:p-3.5">
        <div className="flex flex-col gap-2.5">
          <label className="flex h-10 items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-3.5 transition-colors focus-within:border-slate-400">
            <Search aria-hidden className="size-4 shrink-0 text-slate-400" />
            <span className="sr-only">Cari nama jurusan</span>
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setShown(PAGE_SIZE);
              }}
              placeholder="Cari nama jurusan sesuai ijazah, mis. Informatika, Akuntansi, Hukum…"
              className="min-w-0 flex-1 bg-transparent text-[13px] text-ink placeholder:text-slate-400 focus:outline-none"
            />
            {q && (
              <button
                type="button"
                onClick={() => {
                  setQ("");
                  setShown(PAGE_SIZE);
                }}
                aria-label="Hapus pencarian"
                className="text-slate-400 transition-colors hover:text-ink"
              >
                <X className="size-4" />
              </button>
            )}
          </label>

          <div
            role="tablist"
            aria-label="Filter jenjang pendidikan"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {tabs.map((t) => {
              const on = tab === t.v;
              return (
                <button
                  key={t.v}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => {
                    setTab(t.v);
                    setShown(PAGE_SIZE);
                  }}
                  className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl px-3 text-[12px] font-semibold transition-colors ${
                    on
                      ? "bg-ink text-white"
                      : "border border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:bg-[#FAFAFB] hover:text-ink"
                  }`}
                >
                  <span>{t.label}</span>
                  <span className={`text-[11px] tabular-nums ${on ? "text-white/70" : "text-slate-400"}`}>{num(t.n)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Toolbar Ringkasan + Sort + View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <p className="text-[12.5px] text-slate-500 tabular-nums" aria-live="polite">
          <strong className="font-semibold text-ink">{num(filtered.length)}</strong> jurusan
          {uniqueKuota !== undefined ? (
            <>
              <span aria-hidden className="mx-1.5 text-slate-300">·</span>
              <strong className="font-semibold text-ink">{num(uniqueKuota)}</strong> kuota unik
            </>
          ) : (
            " cocok"
          )}
        </p>

        <div className="flex items-center gap-2">
          {view === "card" && (
            <label className="inline-flex items-center gap-1.5 text-[12px] text-slate-500">
              <span className="hidden sm:inline">Urutkan</span>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as SortKey);
                  setShown(PAGE_SIZE);
                }}
                className="h-9 rounded-xl border border-slate-200/90 bg-white px-2.5 text-[12.5px] font-medium text-ink focus:border-slate-400 focus:outline-none"
              >
                <option value="kuota">Kuota terbanyak</option>
                <option value="formasi">Formasi terbanyak</option>
                <option value="nama">Nama A–Z</option>
              </select>
            </label>
          )}

          <div
            role="group"
            aria-label="Mode tampilan jurusan"
            className="inline-flex items-center rounded-xl border border-slate-200/90 bg-white p-0.5"
          >
            <button
              type="button"
              onClick={() => setView("card")}
              aria-pressed={view === "card"}
              title="Tampilan kartu"
              className={`inline-flex size-8 items-center justify-center rounded-lg transition-colors ${
                view === "card" ? "bg-ink text-white" : "text-slate-500 hover:bg-slate-100 hover:text-ink"
              }`}
            >
              <LayoutGrid className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setView("az")}
              aria-pressed={view === "az"}
              title="Daftar indeks A–Z"
              className={`inline-flex size-8 items-center justify-center rounded-lg transition-colors ${
                view === "az" ? "bg-ink text-white" : "text-slate-500 hover:bg-slate-100 hover:text-ink"
              }`}
            >
              <List className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Mode 1: Grid Kartu 3 Kolom (selaras dengan /cari) */}
      {view === "card" ? (
        filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/90 bg-white px-6 py-12 text-center">
            <p className="text-[14px] font-semibold text-ink">Tidak ada jurusan yang cocok</p>
            <p className="mt-1 text-[12.5px] text-slate-500">Coba kata kunci lain atau pilih tab jenjang Semua.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {visibleCards.map((r) => {
                const avg = (r.kuota / Math.max(1, r.formasi)).toFixed(1).replace(".", ",");
                return (
                  <Link
                    key={r.slug}
                    href={`/jurusan/${r.slug}`}
                    prefetch={false}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 transition-colors duration-150 hover:border-slate-300 hover:bg-[#FAFAFB]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-flex rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[10.5px] font-bold text-slate-700">
                        {jenjangLabel(r.jenjang)}
                      </span>
                      <div className="flex shrink-0 items-baseline gap-1">
                        <span className="text-[20px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums">
                          {num(r.kuota)}
                        </span>
                        <span className="text-[11px] font-medium text-slate-400">kuota</span>
                      </div>
                    </div>

                    <h2 className="mt-2.5 line-clamp-2 text-[14.5px] font-bold leading-snug tracking-[-0.015em] text-ink">
                      {r.label}
                    </h2>

                    <div className="mt-3 grid grid-cols-2 divide-x divide-slate-100 border-t border-slate-100 pt-2.5">
                      <div className="pr-2">
                        <p className="text-[9.5px] font-semibold uppercase tracking-[0.05em] text-slate-400">Formasi</p>
                        <p className="mt-0.5 text-[12px] font-bold text-ink tabular-nums">{num(r.formasi)} formasi</p>
                      </div>
                      <div className="pl-2.5">
                        <p className="text-[9.5px] font-semibold uppercase tracking-[0.05em] text-slate-400">Rata-rata</p>
                        <p className="mt-0.5 text-[12px] font-bold text-slate-700 tabular-nums">{avg} kursi / formasi</p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            {hasMore && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setShown((n) => n + PAGE_SIZE)}
                  className="inline-flex h-10 items-center rounded-xl border border-slate-200/90 bg-white px-5 text-[13px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-[#FAFAFB]"
                >
                  Tampilkan lebih banyak ({num(filtered.length - shown)} lagi)
                </button>
              </div>
            )}
          </div>
        )
      ) : (
        /* Mode 2: Daftar Indeks A–Z */
        <div className="space-y-3">
          {groups.length > 1 && (
            <nav
              aria-label="Indeks huruf"
              className="flex flex-wrap gap-1 rounded-2xl border border-slate-200/90 bg-white p-2.5"
            >
              {groups.map(([ch]) => (
                <a
                  key={ch}
                  href={`#huruf-${ch}`}
                  className="inline-flex size-7 items-center justify-center rounded-lg text-[11.5px] font-semibold text-slate-600 transition-colors hover:bg-ink hover:text-white"
                >
                  {ch}
                </a>
              ))}
            </nav>
          )}

          {groups.map(([ch, list]) => (
            <section
              key={ch}
              id={`huruf-${ch}`}
              className="scroll-mt-20 overflow-hidden rounded-2xl border border-slate-200/90 bg-white"
            >
              <h2 className="flex items-center justify-between border-b border-slate-100 bg-[#FAFAFB] px-4 py-2">
                <span className="text-[13px] font-bold text-ink">{ch}</span>
                <span className="text-[11px] font-medium text-slate-500 tabular-nums">{num(list.length)} jurusan</span>
              </h2>
              <ul className="divide-y divide-slate-100">
                {list.map((r) => (
                  <li key={r.slug}>
                    <Link
                      href={`/jurusan/${r.slug}`}
                      prefetch={false}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAFAFB]"
                    >
                      <span className="min-w-0 truncate font-semibold text-ink">{r.label}</span>
                      <span className="flex shrink-0 items-center gap-3 tabular-nums">
                        <span className="hidden text-[12px] text-slate-500 sm:inline">{num(r.formasi)} formasi</span>
                        <span className="min-w-[56px] text-right font-bold text-ink">{num(r.kuota)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          {!groups.length && (
            <div className="rounded-2xl border border-slate-200/90 bg-white px-6 py-10 text-center text-[13px] text-slate-500">
              Tidak ada jurusan yang cocok.
            </div>
          )}
        </div>
      )}
    </section>
  );
}
