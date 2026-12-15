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
      {/* Soft Summary Filter Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {(
          [
            { key: "ALL", label: "Semua Soal", sub: "Total di buku salah" },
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
              className={`group rounded-[18px] p-3.5 text-left transition-all hover:-translate-y-0.5 ${
                active
                  ? "bg-[#FEF2F2]/80 ring-1 ring-[#FECACA]"
                  : "bg-white ring-1 ring-black/[0.04] shadow-[0_6px_18px_-14px_rgba(15,23,42,0.08)] hover:bg-[#F8F9FA]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[12px] font-medium ${active ? "text-[#DC2626]" : "text-[#64748B]"}`}
                >
                  {c.label}
                </span>
                {active ? <span className="size-1.5 rounded-full bg-[#DC2626]" /> : null}
              </div>
              <p className="mt-1.5 text-[21px] font-semibold leading-none tracking-[-0.025em] text-[#0F172A] tabular-nums">
                {counts[c.key]}
              </p>
              <p className="mt-1 truncate text-[11px] text-[#94A3B8]">{c.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Search Bar Ringkas */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12.5px] text-[#64748B]">
          Menampilkan <span className="font-semibold text-[#0F172A] tabular-nums">{filtered.length}</span> soal
          {catFilter !== "ALL" ? ` kategori ${catFilter}` : ""}
        </p>

        <div className="relative w-full sm:w-72">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-[#94A3B8]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Cari sub-topik atau kata di soal…"
            className="h-9 w-full rounded-full bg-white pl-9 pr-4 text-[12.5px] text-[#0F172A] placeholder:text-[#94A3B8] shadow-[0_4px_14px_-10px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15"
          />
        </div>
      </div>

      {/* Empty State atau Daftar Soal Berhalaman (5 soal / halaman) */}
      {items.length === 0 ? (
        <div className="rounded-[24px] bg-white px-6 py-11 text-center shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.03]">
          <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-[#FEF2F2] text-[#DC2626]">
            <BookmarkCheck aria-hidden className="size-5.5" />
          </span>
          <h3 className="mt-3.5 text-[16px] font-semibold tracking-[-0.015em] text-[#0F172A]">
            Buku Salah masih kosong
          </h3>
          <p className="mx-auto mt-1 max-w-md text-[13px] leading-relaxed text-[#64748B]">
            Soal yang dijawab keliru (atau TKP di bawah poin 5) saat Tryout CAT otomatis tersimpan di sini untuk bahan
            review cepat.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/tryout"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#DC2626] px-5 text-[13px] font-medium text-white shadow-[0_10px_22px_-12px_rgba(220,38,38,0.65)] transition-all hover:-translate-y-0.5 hover:bg-[#B91C1C]"
            >
              Mulai Tryout <ArrowRight aria-hidden className="size-3.5" />
            </Link>
            <Link
              href="/latihan"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#F4F7FB] px-5 text-[13px] font-medium text-[#334155] transition-colors hover:bg-[#E9EFF8] hover:text-[#0F172A]"
            >
              <Zap aria-hidden className="size-3.5 text-[#DC2626]" /> Latihan Harian
            </Link>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[24px] bg-white px-6 py-10 text-center shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.03]">
          <p className="text-[14px] font-semibold text-[#0F172A]">Tidak ada soal yang cocok</p>
          <p className="mt-1 text-[12.5px] text-[#64748B]">Coba ubah filter kategori atau kata kunci pencarian.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {pageItems.map((item) => {
            const q = item.question;
            const show = revealed.has(q.id);
            return (
              <article
                key={q.id}
                className="rounded-[20px] bg-white p-5 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.03] transition-shadow hover:shadow-[0_12px_28px_-18px_rgba(15,23,42,0.14)]"
              >
                {/* Baris Meta + Aksi */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[11px] font-medium text-[#0F172A]">
                      {q.category}
                    </span>
                    <span className="font-medium text-[#475569]">{q.subTopic}</span>
                    {item.lastSelected ? (
                      <span className="rounded-full bg-[#FFF1F2] px-2.5 py-0.5 text-[11px] font-medium text-[#DC2626]">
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
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-[#F4F7FB] px-3.5 text-[12px] font-medium text-[#334155] transition-colors hover:bg-[#E9EFF8] hover:text-[#0F172A]"
                    >
                      <span>{show ? "Tutup Kunci" : "Lihat Kunci"}</span>
                      <ChevronDown
                        aria-hidden
                        className={`size-3.5 text-[#64748B] transition-transform duration-150 ${show ? "rotate-180" : ""}`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeOne(q.id)}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-[#ECFDF5] px-3.5 text-[12px] font-medium text-[#047857] transition-colors hover:bg-[#D1FAE5]"
                    >
                      <CheckCircle2 aria-hidden className="size-3.5" />
                      <span>Sudah Paham</span>
                    </button>
                  </div>
                </div>

                {/* Cuplikan Soal */}
                <div
                  className={`mt-3 text-[13.5px] leading-relaxed text-[#0F172A] ${
                    show ? "" : "line-clamp-2"
                  }`}
                >
                  <QuestionContent text={q.stem} imageUrl={show ? q.imageUrl : null} />
                </div>

                {/* Kunci & Pembahasan */}
                {show ? (
                  <div className="mt-4 space-y-2.5 border-t border-[#F1F5F9] pt-4 text-[13px]">
                    {q.options
                      .filter((o) => o.score >= (q.category === "TKP" ? 4 : 5))
                      .map((o) => (
                        <div
                          key={o.key}
                          className="rounded-2xl bg-[#ECFDF5] px-4 py-2.5 text-emerald-950 ring-1 ring-emerald-200/70"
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
                    <div className="rounded-2xl bg-[#F5F6F8] p-4 text-[#0F172A]">
                      <p className="mb-1 text-[11.5px] font-semibold text-[#0F172A]">Pembahasan</p>
                      <QuestionContent text={q.explanation} />
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-5 py-3 shadow-[0_6px_18px_-14px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.03]">
              <p className="text-[12px] text-[#64748B] tabular-nums">
                Menampilkan {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} dari{" "}
                <strong className="font-semibold text-[#0F172A]">{filtered.length}</strong> soal
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-[#F4F7FB] px-3 text-[12px] font-medium text-[#0F172A] transition-colors hover:bg-[#E9EFF8] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft aria-hidden className="size-3.5" />
                  <span>Sebelumnya</span>
                </button>
                <span className="px-2 text-[12px] font-medium text-[#0F172A] tabular-nums">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-[#F4F7FB] px-3 text-[12px] font-medium text-[#0F172A] transition-colors hover:bg-[#E9EFF8] disabled:cursor-not-allowed disabled:opacity-40"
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
