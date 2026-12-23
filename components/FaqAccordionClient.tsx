"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, ChevronDown, Search, X } from "lucide-react";

export type FaqItem = {
  id: string;
  category: "Simulasi CAT" | "Formasi & Data" | "Akun & Paket";
  q: string;
  a: string;
};

const CATS: ("Semua" | FaqItem["category"])[] = ["Semua", "Simulasi CAT", "Formasi & Data", "Akun & Paket"];

export function FaqAccordionClient({ items }: { items: FaqItem[] }) {
  const [cat, setCat] = useState<"Semua" | FaqItem["category"]>("Semua");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (cat !== "Semua" && item.category !== cat) return false;
      if (!q) return true;
      return item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
    });
  }, [items, cat, query]);

  return (
    <div className="space-y-6">
      {/* Filter & Search Bar selaras /panduan */}
      <div className="rounded-[24px] bg-[#F5F5F7] p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Kategori FAQ">
            {CATS.map((c) => {
              const active = cat === c;
              const count = c === "Semua" ? items.length : items.filter((i) => i.category === c).length;
              return (
                <button
                  key={c}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCat(c)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold transition-all ${
                    active
                      ? "bg-maroon-600 text-white shadow-2xs"
                      : "bg-white text-slate-600 ring-1 ring-slate-200/80 hover:text-ink"
                  }`}
                >
                  <span>{c}</span>
                  <span className={`text-[11px] tabular-nums ${active ? "text-slate-300" : "text-slate-400"}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-64">
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari pertanyaan…"
              className="h-9 w-full rounded-xl border border-slate-200/90 bg-white pl-8 pr-8 text-[12.5px] text-ink placeholder:text-slate-400 focus:border-ink/40 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-ink"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Accordion List Compact & Rapi */}
      {filtered.length === 0 ? (
        <div className="rounded-[22px] border border-dashed border-slate-200 bg-white px-6 py-12 text-center">
          <p className="text-[14px] font-semibold text-ink">Pertanyaan tidak ditemukan</p>
          <p className="mt-1 text-[13px] text-muted">Coba kata kunci lain seperti CAT, Passing Grade, QRIS, atau sertifikat.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-[22px] border border-slate-200/80 bg-white shadow-2xs">
          {filtered.map((item, idx) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id} className="transition-colors hover:bg-[#FAFAFC]">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-4.5"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-[#F5F5F7] font-mono text-[11px] font-bold text-slate-500">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                        {item.category}
                      </span>
                      <p className="mt-0.5 text-[14.5px] font-semibold leading-snug text-ink">{item.q}</p>
                    </div>
                  </div>
                  <ChevronDown
                    aria-hidden
                    className={`mt-1 size-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-maroon-600" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pl-14 pr-6 sm:px-6 sm:pl-[60px]">
                    <p className="border-t border-slate-100 pt-3 text-[13.5px] leading-relaxed text-slate-600">
                      {item.a}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Light Bottom Strip menuju Panduan & Tryout */}
      <div className="flex flex-col items-start justify-between gap-4 rounded-[22px] bg-[#F5F5F7] p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-maroon-600 shadow-2xs ring-1 ring-slate-200/80">
            <BookOpen aria-hidden className="size-5" />
          </span>
          <div>
            <p className="text-[14.5px] font-semibold text-ink">Butuh penjelasan lebih mendalam soal CPNS 2026?</p>
            <p className="text-[12.5px] text-slate-500">
              Baca panduan Passing Grade, rumus SKD–SKB 40:60, dan syarat TOEFL di halaman Panduan.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            href="/panduan"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-4 text-[12.5px] font-semibold text-ink ring-1 ring-slate-200/80 transition-colors hover:bg-slate-50"
          >
            Buka Panduan <ArrowRight aria-hidden className="size-3.5" />
          </Link>
          <Link
            href="/tryout"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-maroon-600 px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-maroon-700"
          >
            Mulai Tryout Gratis
          </Link>
        </div>
      </div>
    </div>
  );
}
