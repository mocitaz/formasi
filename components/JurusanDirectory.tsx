"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, Search, X } from "lucide-react";
import { jenjangLabel, num } from "@/lib/format";

export type DirRow = { slug: string; label: string; nama: string; jenjang: string; formasi: number; kuota: number };

const fold = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

export function JurusanDirectory({ rows, jenjangKuota }: { rows: DirRow[]; jenjangKuota?: Record<string, number> }) {
  const jenjangs = useMemo(() => [...new Set(rows.map((r) => r.jenjang))], [rows]);
  const [tab, setTab] = useState<string>("S-1");
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const f = fold(q);
    return rows
      .filter((r) => (tab === "ALL" || r.jenjang === tab) && (!f || fold(r.label).includes(f)))
      .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  }, [rows, tab, q]);

  const groups = useMemo(() => {
    const m = new Map<string, DirRow[]>();
    for (const r of filtered) {
      const ch = /[a-z]/i.test(r.nama[0]) ? r.nama[0].toUpperCase() : "#";
      if (!m.has(ch)) m.set(ch, []);
      m.get(ch)!.push(r);
    }
    return [...m.entries()];
  }, [filtered]);

  const uniqueKuota = !q.trim() ? jenjangKuota?.[tab] : undefined;

  const tabs = [...jenjangs.map((j) => ({ v: j, label: jenjangLabel(j), n: rows.filter((r) => r.jenjang === j).length })), { v: "ALL", label: "Semua", n: rows.length }];

  return (
    <div className="min-w-0 rounded-[24px] bg-[#F5F5F7] p-3">
      {/* Toolbar */}
      <div className="rounded-2xl bg-white p-3">
        <div role="tablist" aria-label="Jenjang" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
          {tabs.map((t) => {
            const on = tab === t.v;
            return (
              <button
                key={t.v}
                role="tab"
                aria-selected={on}
                onClick={() => setTab(t.v)}
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-medium transition-all duration-200 ${
                  on ? "bg-ink text-white shadow-[0_6px_14px_-6px_rgba(15,23,42,0.5)]" : "bg-[#F5F5F7] text-ink/75 hover:bg-[#EDEDF0] hover:text-ink"
                }`}
              >
                {t.label}
                <span className={`tabular-nums ${on ? "text-white/60" : "text-muted"}`}>{t.n}</span>
              </button>
            );
          })}
        </div>

        <label className="mt-2.5 flex h-10 items-center gap-2.5 rounded-xl bg-[#F5F5F7] px-3 transition-all focus-within:bg-white focus-within:ring-2 focus-within:ring-[#DC2626]/25">
          <Search aria-hidden className="size-4 text-muted" />
          <span className="sr-only">Saring jurusan</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Saring nama jurusan, mis. Informatika"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-ink placeholder:text-muted focus:outline-none"
          />
          {q && (
            <button type="button" onClick={() => setQ("")} aria-label="Hapus saringan" className="text-muted hover:text-ink">
              <X className="size-4" />
            </button>
          )}
        </label>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          {groups.length > 1 ? (
            <nav aria-label="Indeks huruf" className="flex flex-wrap gap-0.5">
              {groups.map(([ch]) => (
                <a
                  key={ch}
                  href={`#huruf-${ch}`}
                  className="inline-flex size-6 items-center justify-center rounded-md text-[11px] font-semibold text-muted transition-colors hover:bg-[#DC2626] hover:text-white"
                >
                  {ch}
                </a>
              ))}
            </nav>
          ) : (
            <span />
          )}
          <p className="text-[12px] text-muted" aria-live="polite">
            <span className="font-semibold text-ink tabular-nums">{num(filtered.length)}</span> jurusan
            {uniqueKuota !== undefined ? (
              <>
                {" "}
                · <span className="font-semibold text-ink tabular-nums">{num(uniqueKuota)}</span> kuota unik
              </>
            ) : (
              " cocok"
            )}
          </p>
        </div>
        <p className="mt-2 border-t border-[#F0F0F3] pt-2 text-[11.5px] leading-snug text-muted">
          Kuota per jurusan dihitung penuh untuk setiap prodi yang diterima; satu formasi dapat menerima lebih dari satu prodi.
        </p>
      </div>

      {/* Daftar A–Z */}
      <div className="mt-2 space-y-2">
        {groups.map(([ch, list]) => (
          <section key={ch} id={`huruf-${ch}`} className="scroll-mt-20 overflow-hidden rounded-2xl bg-white">
            <h2 className="flex items-center justify-between border-b border-[#F0F0F3] px-4 py-2">
              <span className="text-[13px] font-bold text-[#DC2626]">{ch}</span>
              <span className="text-[11px] text-muted tabular-nums">{list.length}</span>
            </h2>
            <ul>
              {list.map((r) => (
                <li key={r.slug} className="border-b border-[#F5F5F7] last:border-b-0">
                  <Link
                    href={`/jurusan/${r.slug}`}
                    className="group grid grid-cols-[1fr_auto] items-center gap-x-4 px-4 py-2.5 transition-colors hover:bg-[#FAFAFB] sm:grid-cols-[1fr_96px_72px_16px]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[13.5px] font-medium text-ink transition-colors group-hover:text-[#DC2626]">{r.label}</span>
                      <span className="block text-[11.5px] text-muted sm:hidden">{num(r.formasi)} formasi</span>
                    </span>
                    <span className="hidden text-right text-[12px] text-muted tabular-nums sm:block">{num(r.formasi)} formasi</span>
                    <span className="text-right text-[13.5px] font-semibold tracking-[-0.02em] text-ink tabular-nums">{num(r.kuota)}</span>
                    <ChevronRight aria-hidden className="hidden size-4 text-[#C7C7CC] transition-all group-hover:translate-x-0.5 group-hover:text-ink sm:block" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!groups.length && (
          <div className="rounded-2xl bg-white px-6 py-10 text-center text-[13px] text-muted">Tidak ada jurusan yang cocok.</div>
        )}
      </div>
    </div>
  );
}
