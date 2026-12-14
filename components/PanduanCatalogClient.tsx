"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Clock,
  Compass,
  FileCheck2,
  FileText,
  Scale,
  Search,
  Sparkles,
  Target,
  X,
} from "lucide-react";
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
      return { text: "text-[#DC2626]", icon: Target };
    case "Strategi CAT":
      return { text: "text-amber-700", icon: Sparkles };
    case "Formasi & Syarat":
      return { text: "text-sky-700", icon: Compass };
    case "SKB & Nilai Akhir":
      return { text: "text-emerald-700", icon: Scale };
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
    <div className="space-y-8">
      {/* Filter & Search Bar Clean */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E5E9F0] bg-[#F8FAFC] p-3.5 lg:flex-row lg:items-center lg:justify-between">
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
                className={`inline-flex h-8.5 items-center gap-1.5 rounded-xl px-3.5 text-[12.5px] font-semibold transition-all ${
                  active
                    ? "bg-[#0F172A] text-white shadow-2xs"
                    : "bg-white text-slate-600 ring-1 ring-[#E2E8F0] hover:text-ink"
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
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari topik (mis. TOEFL, PG)…"
            className="h-9 w-full rounded-xl border border-[#DCE2EC] bg-white pl-8.5 pr-8 text-[12.5px] text-ink placeholder:text-slate-400 focus:border-[#0F172A] focus:outline-none"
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

      {/* Featured Panduan Utama (Crisp Sky-Blue Editorial Spotlight) */}
      {featured && (
        <Link
          href={`/panduan/${featured.slug}`}
          className="group block overflow-hidden rounded-[24px] border border-[#CFE0F5] bg-gradient-to-br from-[#F2F7FE] via-[#F8FBFF] to-white p-6 transition-all hover:border-[#B5D0F0] hover:shadow-[0_18px_40px_-28px_rgba(37,99,235,0.22)] sm:p-7"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold">
                <span className="uppercase tracking-[0.08em] text-[#DC2626]">Panduan Utama</span>
                <span className="text-slate-300">·</span>
                <span className="text-slate-600">{featured.category}</span>
                <span className="text-slate-300">·</span>
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Clock aria-hidden className="size-3.5" /> {featured.readMinutes} menit baca
                </span>
              </div>
              <h2 className="mt-2.5 text-[21px] font-bold leading-snug tracking-[-0.025em] text-ink transition-colors group-hover:text-[#DC2626] sm:text-[24px]">
                {featured.title}
              </h2>
              <p className="mt-2 text-[14px] leading-relaxed text-slate-600">{featured.description}</p>
            </div>
            <span className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#0F172A] px-5 text-[13px] font-semibold text-white transition-colors group-hover:bg-[#DC2626]">
              Baca Panduan <ArrowRight aria-hidden className="size-4" />
            </span>
          </div>
        </Link>
      )}

      {/* Grid Panduan 3 Kolom Clean */}
      {gridItems.length === 0 ? (
        <div className="rounded-[22px] border border-dashed border-slate-200 bg-white px-6 py-14 text-center">
          <p className="text-[14.5px] font-semibold text-ink">Panduan tidak ditemukan</p>
          <p className="mt-1 text-[13px] text-slate-500">Coba kata kunci lain seperti Passing Grade, TOEFL, atau SKB.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {gridItems.map((art) => {
            const st = categoryStyle(art.category);
            const Icon = st.icon;
            return (
              <Link
                key={art.slug}
                href={`/panduan/${art.slug}`}
                className="group flex flex-col justify-between rounded-[22px] border border-[#E5E9F0] bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_16px_34px_-24px_rgba(15,23,42,0.18)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11.5px] font-semibold">
                    <span className={`inline-flex items-center gap-1.5 ${st.text}`}>
                      <Icon aria-hidden className="size-3.5" />
                      {art.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Clock aria-hidden className="size-3" />
                      {art.readMinutes} mnt
                    </span>
                  </div>
                  <h2 className="mt-3 text-[16px] font-bold leading-snug tracking-[-0.02em] text-ink transition-colors group-hover:text-[#DC2626]">
                    {art.title}
                  </h2>
                  <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-slate-500">{art.description}</p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#F1F5F9] pt-3.5 text-[12px] font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-slate-500 group-hover:text-ink">
                    <BookOpen aria-hidden className="size-3.5" />
                    {art.sections.length} pembahasan ringkas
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

      {/* Widget Aksi Cepat Persiapan (3 Kartu Ringkas Selaras Ekosistem) */}
      <section className="grid gap-4 pt-2 md:grid-cols-3" aria-label="Aksi cepat persiapan CPNS">
        <Link
          href="/tryout"
          className="group flex items-start gap-3.5 rounded-[20px] border border-[#E5E9F0] bg-[#F8FAFC] p-5 transition-colors hover:border-slate-300 hover:bg-white"
        >
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#DC2626] ring-1 ring-[#E5E9F0]">
            <FileCheck2 aria-hidden className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[14px] font-bold text-ink group-hover:text-[#DC2626]">Simulasi CAT 110 Soal</p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-500">
              Uji strategi waktumu langsung pada tryout SKD &amp; SKB gratis.
            </p>
          </div>
        </Link>

        <Link
          href="/informasi"
          className="group flex items-start gap-3.5 rounded-[20px] border border-[#E5E9F0] bg-[#F8FAFC] p-5 transition-colors hover:border-slate-300 hover:bg-white"
        >
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-ink ring-1 ring-[#E5E9F0]">
            <FileText aria-hidden className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[14px] font-bold text-ink group-hover:text-[#DC2626]">23 Edaran &amp; Jadwal BKN</p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-500">
              Cek batas usia, syarat TOEFL, dan PDF pengumuman instansi.
            </p>
          </div>
        </Link>

        <Link
          href="/statistik"
          className="group flex items-start gap-3.5 rounded-[20px] border border-[#E5E9F0] bg-[#F8FAFC] p-5 transition-colors hover:border-slate-300 hover:bg-white"
        >
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-ink ring-1 ring-[#E5E9F0]">
            <BarChart3 aria-hidden className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[14px] font-bold text-ink group-hover:text-[#DC2626]">Statistik Pelamar BKN</p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-500">
              Pantau rasio persaingan dan tren peringkat 23 instansi.
            </p>
          </div>
        </Link>
      </section>
    </div>
  );
}
