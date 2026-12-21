"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { QuestionContent } from "./QuestionContent";
import type { MistakeItem } from "./CatExamRoom";

const MISTAKE_KEY_PREFIX = "formasi_mistake_book_v1";
const PAGE_SIZE = 5;

type CatFilter = "ALL" | "TWK" | "TIU" | "TKP" | "SKB";

export function MistakeNotebook({ storageScope = "guest" }: { storageScope?: string }) {
  const storageKey = `${MISTAKE_KEY_PREFIX}:${storageScope}`;
  const [items, setItems] = useState<MistakeItem[]>([]);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [catFilter, setCatFilter] = useState<CatFilter>("ALL");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) setItems(JSON.parse(raw));
      else setItems([]);
    } catch {
      /* abaikan */
    }
  }, [storageKey]);

  const removeOne = (id: string) => {
    const next = items.filter((m) => m.question.id !== id);
    setItems(next);
    setRevealed((prev) => {
      if (!prev.has(id)) return prev;
      const copy = new Set(prev);
      copy.delete(id);
      return copy;
    });
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* abaikan */
    }
  };

  const counts = useMemo(() => {
    const c: Record<CatFilter, number> = { ALL: items.length, TWK: 0, TIU: 0, TKP: 0, SKB: 0 };
    for (const m of items) {
      const cat = m.question.category as CatFilter;
      if (cat in c) c[cat] += 1;
    }
    return c;
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((m) => {
      if (catFilter !== "ALL" && m.question.category !== catFilter) return false;
      if (
        q &&
        !m.question.stem.toLowerCase().includes(q) &&
        !m.question.subTopic.toLowerCase().includes(q) &&
        !m.question.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, catFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-4">
      {/* 1 Flat Hairline Category Filter Strip (Scrollable di HP, 5 kolom di desktop) */}
      <div className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white">
        <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 sm:grid-cols-5 sm:divide-y-0">
          {(
            [
              { key: "ALL", label: "Semua Soal", sub: "Total buku salah" },
              { key: "TWK", label: "TWK", sub: "Wawasan Kebangsaan" },
              { key: "TIU", label: "TIU", sub: "Intelegensia Umum" },
              { key: "TKP", label: "TKP", sub: "Karakteristik Pribadi" },
              { key: "SKB", label: "SKB", sub: "Kompetensi Bidang" },
            ] as const
          ).map((c) => {
            const active = catFilter === c.key;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => {
                  setCatFilter(c.key);
                  setPage(1);
                }}
                className={`p-3.5 text-left transition-colors ${
                  active ? "bg-[#0F172A] text-white" : "hover:bg-[#FAFAFB]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[11.5px] font-semibold ${active ? "text-white/80" : "text-slate-500"}`}
                  >
                    {c.label}
                  </span>
                  {active ? <span className="size-1.5 rounded-full bg-[#5EEAD4]" /> : null}
                </div>
                <p
                  className={`mt-1 text-[20px] font-bold leading-none tracking-[-0.025em] tabular-nums ${
                    active ? "text-white" : "text-ink"
                  }`}
                >
                  {counts[c.key]}
                </p>
                <p
                  className={`mt-1 truncate text-[10.5px] ${
                    active ? "text-white/65" : "text-slate-400"
                  }`}
                >
                  {c.sub}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search Bar Ringkas */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[12.5px] text-slate-500">
          Menampilkan <span className="font-bold text-ink tabular-nums">{filtered.length}</span> soal
          {catFilter !== "ALL" ? ` kategori ${catFilter}` : ""}
        </p>

        <div className="relative w-full sm:w-72">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Cari sub-topik atau kata di soal…"
            className="h-9.5 w-full rounded-xl border border-slate-200/85 bg-white pl-9 pr-3.5 text-[12.5px] text-ink placeholder:text-slate-400 transition-colors focus:border-slate-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Empty State atau Daftar Soal Berhalaman (5 soal / halaman) */}
      {items.length === 0 ? (
        <div className="rounded-[20px] border border-slate-200/85 bg-white px-6 py-11 text-center">
          <span className="mx-auto inline-flex size-11 items-center justify-center rounded-xl border border-slate-200/80 bg-[#FAFBFD] text-slate-500">
            <BookmarkCheck aria-hidden className="size-5" />
          </span>
          <h3 className="mt-3 text-[15.5px] font-bold tracking-[-0.015em] text-ink">
            Buku Salah masih kosong
          </h3>
          <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-slate-500">
            Soal yang dijawab keliru (atau TKP di bawah poin 5) saat Tryout CAT otomatis tersimpan di sini untuk bahan
            review cepat.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/tryout"
              className="inline-flex h-9.5 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
            >
              Mulai Tryout <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[20px] border border-slate-200/85 bg-white px-6 py-10 text-center">
          <p className="text-[14px] font-bold text-ink">Tidak ada soal yang cocok</p>
          <p className="mt-1 text-[12.5px] text-slate-500">Coba ubah filter kategori atau kata kunci pencarian.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {pageItems.map((item) => {
            const q = item.question;
            const show = revealed.has(q.id);
            return (
              <article
                key={q.id}
                className="rounded-[20px] border border-slate-200/85 bg-white p-4 transition-colors hover:border-slate-300 sm:p-5"
              >
                {/* Baris Meta + Aksi */}
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                    <span className="rounded-md bg-[#0F172A] px-2 py-0.5 text-[10.5px] font-bold text-white">
                      {q.category}
                    </span>
                    <span className="font-semibold text-slate-700">{q.subTopic}</span>
                    {item.lastSelected ? (
                      <span className="rounded-full bg-[#DC2626] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                        Jawabanmu: {item.lastSelected}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setRevealed((prev) => {
                          const next = new Set(prev);
                          if (next.has(q.id)) next.delete(q.id);
                          else next.add(q.id);
                          return next;
                        })
                      }
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200/90 bg-white px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-[#FAFAFB] sm:flex-none"
                    >
                      <span>{show ? "Tutup Kunci" : "Lihat Kunci"}</span>
                      <ChevronDown
                        aria-hidden
                        className={`size-3.5 text-slate-500 transition-transform duration-150 ${show ? "rotate-180" : ""}`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeOne(q.id)}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-xl bg-[#0D9488] px-3 text-[12px] font-semibold text-white transition-colors hover:bg-[#0F766E] sm:flex-none"
                    >
                      <CheckCircle2 aria-hidden className="size-3.5" />
                      <span>Sudah Paham</span>
                    </button>
                  </div>
                </div>

                {/* Cuplikan Soal */}
                <div
                  className={`mt-3 text-[13.5px] leading-relaxed text-ink ${
                    show ? "" : "line-clamp-2"
                  }`}
                >
                  <QuestionContent text={q.stem} imageUrl={show ? q.imageUrl : null} />
                </div>

                {/* Kunci & Pembahasan */}
                {show ? (
                  <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-[13px]">
                    {q.options
                      .filter((o) => o.score >= (q.category === "TKP" ? 4 : 5))
                      .map((o) => (
                        <div
                          key={o.key}
                          className="rounded-xl border border-[#0D9488]/25 bg-[#F0FDFA] px-3.5 py-2.5 text-slate-800"
                        >
                          <strong className="font-bold text-[#0F766E]">
                            Opsi {o.key} (+{o.score}):
                          </strong>{" "}
                          <QuestionContent text={o.text} className="inline" />
                          {o.rationale ? (
                            <p className="mt-0.5 text-[12px] text-slate-600">{o.rationale}</p>
                          ) : null}
                        </div>
                      ))}
                    <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-3.5 text-ink">
                      <p className="mb-1 text-[11.5px] font-bold text-ink">Pembahasan</p>
                      <QuestionContent text={q.explanation} />
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-slate-200/85 bg-white px-4 py-3">
              <p className="text-[12px] text-slate-500 tabular-nums">
                Menampilkan {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} dari{" "}
                <strong className="font-bold text-ink">{filtered.length}</strong> soal
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-[#FAFAFB] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft aria-hidden className="size-3.5" />
                  <span>Sebelumnya</span>
                </button>
                <span className="px-2 text-[12px] font-bold text-ink tabular-nums">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-[#FAFAFB] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span>Berikutnya</span>
                  <ChevronRight aria-hidden className="size-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
