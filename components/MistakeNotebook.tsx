"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookmarkCheck, CheckCircle2, Eye, Search, Trash2, Zap } from "lucide-react";
import { QuestionContent } from "./QuestionContent";
import type { MistakeItem } from "./CatExamRoom";

const MISTAKE_KEY_PREFIX = "formasi_mistake_book_v1";

type CatFilter = "ALL" | "TWK" | "TIU" | "TKP" | "SKB";

export function MistakeNotebook({ storageScope = "guest" }: { storageScope?: string }) {
  const storageKey = `${MISTAKE_KEY_PREFIX}:${storageScope}`;
  const [items, setItems] = useState<MistakeItem[]>([]);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [catFilter, setCatFilter] = useState<CatFilter>("ALL");
  const [query, setQuery] = useState("");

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

  return (
    <div className="space-y-4">
      {/* Pill Filter & Search Toolbar — selaras dengan Katalog Tryout & Riwayat */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["ALL", "TWK", "TIU", "TKP", "SKB"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12.5px] font-medium transition-all ${
                catFilter === cat
                  ? "bg-[#DC2626] text-white shadow-[0_4px_12px_rgba(220,38,38,0.22)]"
                  : "bg-white text-[#475569] shadow-[0_1px_4px_rgba(15,23,42,0.03)] hover:text-[#0F172A]"
              }`}
            >
              <span>{cat === "ALL" ? "Semua" : cat}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums ${
                  catFilter === cat ? "bg-white/20 text-white" : "bg-[#F3F5F9] text-[#64748B]"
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
            className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-[#94A3B8]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari sub-topik atau soal…"
            className="h-9 w-full rounded-full bg-white pl-9 pr-4 text-[12.5px] text-[#0F172A] shadow-[0_1px_4px_rgba(15,23,42,0.03)] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#DC2626]/25"
          />
        </div>
      </div>

      {/* Empty State or Question List */}
      {items.length === 0 ? (
        <div className="rounded-[22px] bg-white px-6 py-12 text-center shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <span className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-[#F3F5F9] text-[#DC2626]">
            <BookmarkCheck aria-hidden className="size-5" />
          </span>
          <h2 className="mt-4 text-[16px] font-semibold text-[#0F172A]">Buku Salah masih kosong</h2>
          <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-[#64748B]">
            Soal yang dijawab keliru (atau TKP di bawah poin 5) saat Tryout CAT akan otomatis tersimpan di sini untuk
            bahan review cepat.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/tryout/skd-2026-diagnostik-1"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#DC2626] px-5 text-[12.5px] font-semibold text-white shadow-[0_6px_16px_rgba(220,38,38,0.2)] transition-colors hover:bg-[#B91C1C]"
            >
              Mulai Tryout <ArrowRight aria-hidden className="size-3.5" />
            </Link>
            <Link
              href="/latihan"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F3F5F9] px-5 text-[12.5px] font-semibold text-[#0F172A] transition-colors hover:bg-[#E7EBF3]"
            >
              <Zap aria-hidden className="size-3.5 text-[#DC2626]" /> Latihan Harian
            </Link>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[22px] bg-white px-6 py-10 text-center shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <p className="text-[14px] font-semibold text-[#0F172A]">Tidak ada soal yang cocok</p>
          <p className="mt-1 text-[12.5px] text-[#64748B]">Coba ubah filter kategori atau kata kunci pencarian.</p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((item) => {
            const q = item.question;
            const show = revealed.has(q.id);
            return (
              <article
                key={q.id}
                className="rounded-[20px] bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#F3F5F9] pb-3">
                  <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-semibold">
                    <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[#DC2626]">{q.category}</span>
                    <span className="rounded-full bg-[#F3F5F9] px-2.5 py-0.5 text-[#475569]">{q.subTopic}</span>
                    {item.lastSelected ? (
                      <span className="font-medium text-[#64748B]">Jawaban terakhir: {item.lastSelected}</span>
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
                      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#F3F5F9] px-3.5 text-[12px] font-medium text-[#0F172A] transition-colors hover:bg-[#E7EBF3]"
                    >
                      <Eye aria-hidden className="size-3.5" /> {show ? "Tutup Kunci" : "Lihat Kunci"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeOne(q.id)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 text-[12px] font-medium text-emerald-700 transition-colors hover:bg-emerald-100"
                    >
                      <CheckCircle2 aria-hidden className="size-3.5" /> Sudah Paham
                    </button>
                    <button
                      type="button"
                      onClick={() => removeOne(q.id)}
                      aria-label="Hapus dari Buku Salah"
                      className="inline-flex size-8 items-center justify-center rounded-full text-[#94A3B8] transition-colors hover:bg-red-50 hover:text-[#DC2626]"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3.5 text-[14px] leading-relaxed text-[#0F172A]">
                  <QuestionContent text={q.stem} imageUrl={q.imageUrl} />
                </div>

                {show ? (
                  <div className="mt-4 space-y-2.5 border-t border-[#F3F5F9] pt-4 text-[13px]">
                    {q.options
                      .filter((o) => o.score >= (q.category === "TKP" ? 4 : 5))
                      .map((o) => (
                        <div key={o.key} className="rounded-2xl bg-emerald-50/75 px-4 py-2.5 text-emerald-950">
                          <strong>
                            Opsi {o.key} (Poin {o.score}):
                          </strong>{" "}
                          <QuestionContent text={o.text} className="inline" />
                          {o.rationale ? <p className="mt-0.5 text-[12px] text-emerald-900/80">{o.rationale}</p> : null}
                        </div>
                      ))}
                    <div className="rounded-2xl bg-[#F3F5F9] p-4 text-[#0F172A]">
                      <QuestionContent text={q.explanation} />
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
