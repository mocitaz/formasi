"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Compass, FileCheck2, Scale, Search, Sparkles, Target, X } from "lucide-react";
import type { PanduanArticle } from "@/data/panduan-cpns";

const CATEGORIES: ("Semua" | PanduanArticle["category"])[] = [
  "Semua",
  "SKD & Passing Grade",
  "Strategi CAT",
  "Formasi & Syarat",
  "SKB & Nilai Akhir",
];

function categoryStyle(cat: PanduanArticle["category"]) {
  switch (cat) {
    case "SKD & Passing Grade":
      return { pill: "bg-red-50 text-[#DC2626]", icon: Target };
    case "Strategi CAT":
      return { pill: "bg-amber-50 text-amber-800", icon: Sparkles };
    case "Formasi & Syarat":
      return { pill: "bg-sky-50 text-sky-700", icon: Compass };
    case "SKB & Nilai Akhir":
      return { pill: "bg-emerald-50 text-emerald-700", icon: Scale };
  }
}

export function PanduanCatalogClient({ articles }: { articles: PanduanArticle[] }) {
  const [cat, setCat] = useState<"Semua" | PanduanArticle["category"]>("Semua");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (cat !== "Semua" && a.category !== cat) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [articles, cat, query]);

  const showFeatured = cat === "Semua" && !query.trim() && filtered.length > 0;
  const featured = showFeatured ? filtered[0] : null;
  const gridItems = showFeatured ? filtered.slice(1) : filtered;

  return (
    <div className="space-y-6">
      {/* Filter & Search Tray selaras /tryout & /informasi */}
      <div className="rounded-[24px] bg-[#F5F5F7] p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter kategori panduan">
            {CATEGORIES.map((c) => {
              const active = cat === c;
              const count = c === "Semua" ? articles.length : articles.filter((a) => a.category === c).length;
              return (
                <button
                  key={c}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCat(c)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold transition-all ${
                    active
                      ? "bg-[#0F172A] text-white shadow-2xs"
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
              placeholder="Cari panduan (mis. TOEFL, PG)…"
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

      {/* Featured Panduan Utama (Light Editorial Spotlight) */}
      {featured && (
        <Link
          href={`/panduan/${featured.slug}`}
          className="group relative block overflow-hidden rounded-[24px] border border-slate-200/85 bg-white p-5 shadow-[0_12px_30px_-22px_rgba(15,23,42,0.14)] transition-all hover:border-slate-300 hover:shadow-md sm:p-6"
          style={{
            backgroundImage:
              "radial-gradient(42% 85% at 95% 15%, rgba(254, 226, 226, 0.5) 0%, transparent 72%)",
          }}
        >
          <div aria-hidden className="absolute inset-y-0 left-0 w-1 bg-[#DC2626]" />
          <div className="flex flex-col gap-4 pl-2 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-semibold">
                <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[#DC2626]">Panduan Utama</span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-500">{featured.category}</span>
                <span className="text-slate-400">·</span>
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Clock aria-hidden className="size-3.5" /> {featured.readMinutes} menit baca
                </span>
              </div>
              <h2 className="mt-2 text-[19px] font-semibold leading-snug tracking-[-0.025em] text-ink transition-colors group-hover:text-[#DC2626] sm:text-[21px]">
                {featured.title}
              </h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-600">{featured.description}</p>
            </div>
            <span className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white transition-colors group-hover:bg-[#B91C1C]">
              Baca Panduan <ArrowRight aria-hidden className="size-4" />
            </span>
          </div>
        </Link>
      )}

      {/* Grid Panduan Compact */}
      {gridItems.length === 0 ? (
        <div className="rounded-[22px] border border-dashed border-slate-200 bg-white px-6 py-12 text-center">
          <p className="text-[14px] font-semibold text-ink">Panduan tidak ditemukan</p>
          <p className="mt-1 text-[13px] text-muted">Coba kata kunci lain seperti Passing Grade, TOEFL, atau SKB.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {gridItems.map((art) => {
            const st = categoryStyle(art.category);
            const Icon = st.icon;
            return (
              <Link
                key={art.slug}
                href={`/panduan/${art.slug}`}
                className="group flex flex-col justify-between rounded-[22px] border border-slate-200/80 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_14px_30px_-22px_rgba(15,23,42,0.18)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${st.pill}`}>
                      <Icon aria-hidden className="size-3" />
                      {art.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Clock aria-hidden className="size-3" />
                      {art.readMinutes} mnt
                    </span>
                  </div>
                  <h2 className="mt-3 text-[15.5px] font-semibold leading-snug tracking-[-0.02em] text-ink transition-colors group-hover:text-[#DC2626]">
                    {art.title}
                  </h2>
                  <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-slate-500">
                    {art.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[12px] font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-slate-500 group-hover:text-ink">
                    <BookOpen aria-hidden className="size-3.5" />
                    {art.sections.length} bagian ringkas
                  </span>
                  <ArrowRight
                    aria-hidden
                    className="size-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#DC2626]"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Light Bottom Action Strip */}
      <div className="flex flex-col items-start justify-between gap-4 rounded-[22px] bg-[#F5F5F7] p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#DC2626] shadow-2xs ring-1 ring-slate-200/80">
            <FileCheck2 aria-hidden className="size-5" />
          </span>
          <div>
            <p className="text-[14.5px] font-semibold text-ink">Sudah paham aturannya? Langsung uji di Simulasi CAT!</p>
            <p className="text-[12.5px] text-slate-500">Tersedia 1.150+ soal tervalidasi TWK, TIU (termasuk Figural), TKP, dan SKB.</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            href="/tryout"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
          >
            Mulai Tryout Gratis
          </Link>
          <Link
            href="/informasi"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[12.5px] font-semibold text-ink ring-1 ring-slate-200/80 transition-colors hover:bg-slate-50"
          >
            Jadwal &amp; 23 Edaran
          </Link>
        </div>
      </div>
    </div>
  );
}
