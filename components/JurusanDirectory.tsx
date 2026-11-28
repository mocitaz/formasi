"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { jenjangLabel, num } from "@/lib/format";

export type DirRow = { slug: string; label: string; nama: string; jenjang: string; formasi: number; kuota: number };

const fold = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

export function JurusanDirectory({ rows }: { rows: DirRow[] }) {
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

  const tabs = [...jenjangs.map((j) => ({ v: j, label: jenjangLabel(j), n: rows.filter((r) => r.jenjang === j).length })), { v: "ALL", label: "Semua", n: rows.length }];

  return (
    <div>
      <div role="tablist" aria-label="Jenjang" className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.v}
            role="tab"
            aria-selected={tab === t.v}
            onClick={() => setTab(t.v)}
            className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium transition-colors ${
              tab === t.v ? "bg-ink text-white" : "bg-surface text-muted hover:text-ink"
            }`}
          >
            {t.label}
            <span className={`num text-[11px] ${tab === t.v ? "text-white/75" : "text-muted"}`}>{t.n}</span>
          </button>
        ))}
      </div>

      <label className="mt-5 flex h-11 items-center gap-2.5 rounded-xl border border-line bg-surface/40 px-3.5 transition-colors focus-within:border-ink/40 focus-within:bg-white">
        <Search aria-hidden className="size-4 text-muted" />
        <span className="sr-only">Saring jurusan</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Saring nama jurusan, mis. S-1 Informatika"
          className="min-w-0 flex-1 bg-transparent text-sm focus:outline-none"
        />
      </label>

      {groups.length > 1 && (
        <nav aria-label="Indeks huruf" className="mt-4 flex flex-wrap gap-1">
          {groups.map(([ch]) => (
            <a
              key={ch}
              href={`#huruf-${ch}`}
              className="num inline-flex size-7 items-center justify-center rounded-lg text-xs font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
            >
              {ch}
            </a>
          ))}
        </nav>
      )}

      <p className="mt-4 text-xs text-muted" aria-live="polite">
        {num(filtered.length)} jurusan
      </p>

      <div className="mt-4 space-y-8">
        {groups.map(([ch, list]) => (
          <section key={ch} id={`huruf-${ch}`} className="scroll-mt-20">
            <h2 className="num mb-1 text-sm font-semibold text-[#B91C1C]">{ch}</h2>
            <ul className="border-t border-line">
              {list.map((r) => (
                <li key={r.slug} className="border-b border-line">
                  <Link href={`/jurusan/${r.slug}`} className="group flex items-baseline gap-3 py-2.5 text-sm">
                    <span className="min-w-0 flex-1 text-ink group-hover:text-[#B91C1C]">{r.label}</span>
                    <span className="num w-20 shrink-0 text-right text-xs text-muted">{num(r.formasi)} formasi</span>
                    <span className="num w-20 shrink-0 text-right text-xs font-medium text-ink">{num(r.kuota)} kuota</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!groups.length && <p className="text-sm text-muted">Tidak ada jurusan yang cocok.</p>}
      </div>
    </div>
  );
}
