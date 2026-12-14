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
  Zap,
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
      {/* Toolbar Filter & Pencarian Ringkas */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["ALL", "TWK", "TIU", "TKP", "SKB"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCatFilter(cat);
                setPage(1);
              }}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-semibold transition-all ${
                catFilter === cat
                  ? "border-[#0F172A] bg-[#0F172A] text-white"
                  : "border-slate-200/85 bg-white text-muted hover:border-slate-300 hover:text-ink"
              }`}
            >
              <span>{cat === "ALL" ? "Semua" : cat}</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  catFilter === cat ? "text-white/75" : "text-muted"
                }`}
              >
                {counts[cat]}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Cari sub-topik atau soal…"
            className="h-9 w-full rounded-full border border-slate-200/85 bg-white pl-9 pr-4 text-[12.5px] text-ink placeholder:text-slate-400 focus:border-ink/40 focus:outline-none"
          />
        </div>
      </div>

      {/* Empty State atau Daftar Ringkas Berhalaman (5 soal / halaman, tanpa scroll panjang) */}
      {items.length === 0 ? (
        <div className="rounded-[24px] border border-slate-200/85 bg-[#F8FAFC] px-6 py-12 text-center">
          <span className="mx-auto inline-flex size-12 items-center justify-center rounded-full border border-slate-200/80 bg-white text-[#DC2626] shadow-2xs">
            <BookmarkCheck aria-hidden className="size-5" />
          </span>
          <h3 className="mt-4 text-[16px] font-semibold text-ink">Buku Salah masih kosong</h3>
          <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-muted">
            Soal yang dijawab keliru (atau TKP di bawah poin 5) saat Tryout CAT otomatis tersimpan di sini untuk bahan review cepat.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/tryout"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#DC2626] px-5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
            >
              Mulai Tryout <ArrowRight aria-hidden className="size-3.5" />
            </Link>
            <Link
              href="/latihan"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-slate-50"
            >
              <Zap aria-hidden className="size-3.5 text-[#DC2626]" /> Latihan Harian
            </Link>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[24px] border border-slate-200/85 bg-[#F8FAFC] px-6 py-10 text-center">
          <p className="text-[14px] font-semibold text-ink">Tidak ada soal yang cocok</p>
          <p className="mt-1 text-[12.5px] text-muted">Coba ubah filter kategori atau kata kunci pencarian.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-[24px] border border-slate-200/85 bg-white shadow-[0_12px_32px_-26px_rgba(15,23,42,0.12)]">
          <div className="divide-y divide-slate-100">
            {pageItems.map((item) => {
              const q = item.question;
              const show = revealed.has(q.id);
              return (
                <article key={q.id} className="p-5 transition-colors hover:bg-slate-50/40 sm:px-6">
                  {/* Baris Meta + Aksi Ringkas */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-[12px]">
                      <span
                        className={`font-mono text-[11px] font-bold uppercase tracking-[0.08em] ${
                          q.category === "TKP" ? "text-[#DC2626]" : "text-ink"
                        }`}
                      >
                        {q.category}
                      </span>
                      <span aria-hidden className="text-slate-300">·</span>
                      <span className="font-medium text-muted">{q.subTopic}</span>
                      {item.lastSelected ? (
                        <>
                          <span aria-hidden className="text-slate-300">·</span>
                          <span className="text-muted">
                            Jawabanmu: <strong className="font-mono font-semibold text-[#DC2626]">{item.lastSelected}</strong>
                          </span>
                        </>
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
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 text-[12px] font-medium text-ink transition-colors hover:bg-slate-50"
                      >
                        <span>{show ? "Tutup Kunci" : "Lihat Kunci"}</span>
                        <ChevronDown
                          aria-hidden
                          className={`size-3.5 text-muted transition-transform duration-150 ${show ? "rotate-180" : ""}`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeOne(q.id)}
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-emerald-50 px-3 text-[12px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
                      >
                        <CheckCircle2 aria-hidden className="size-3.5" />
                        <span>Sudah Paham</span>
                      </button>
                    </div>
                  </div>

                  {/* Cuplikan Soal (Ringkas 2 Baris saat Tertutup, Penuh saat Dibuka) */}
                  <div
                    className={`mt-2.5 text-[13.5px] leading-relaxed text-ink ${
                      show ? "" : "line-clamp-2"
                    }`}
                  >
                    <QuestionContent text={q.stem} imageUrl={show ? q.imageUrl : null} />
                  </div>

                  {/* Kunci & Pembahasan saat Dibuka */}
                  {show ? (
                    <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-[13px]">
                      {q.options
                        .filter((o) => o.score >= (q.category === "TKP" ? 4 : 5))
                        .map((o) => (
                          <div
                            key={o.key}
                            className="rounded-xl border border-emerald-200/80 bg-emerald-50/55 px-4 py-2.5 text-emerald-950"
                          >
                            <strong className="font-semibold">
                              Opsi {o.key} (+{o.score}):
                            </strong>{" "}
                            <QuestionContent text={o.text} className="inline" />
                            {o.rationale ? (
                              <p className="mt-0.5 text-[12px] text-emerald-900/80">{o.rationale}</p>
                            ) : null}
                          </div>
                        ))}
                      <div className="rounded-xl border border-slate-200/75 bg-[#F8FAFC] p-4 text-ink">
                        <p className="mb-1 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-muted">
                          Pembahasan
                        </p>
                        <QuestionContent text={q.explanation} />
                      </div>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>

          {/* Pagination Footer (Mencegah Scroll Panjang) */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-[#F8FAFC] px-5 py-3.5 sm:px-6">
              <p className="font-mono text-[11.5px] text-muted tabular-nums">
                Menampilkan {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} dari{" "}
                <strong className="font-semibold text-ink">{filtered.length}</strong> soal
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-8 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft aria-hidden className="size-3.5" />
                  <span>Sebelumnya</span>
                </button>
                <span className="px-2 font-mono text-[11.5px] font-semibold text-ink tabular-nums">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex h-8 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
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
