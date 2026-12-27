"use client";

import { useState } from "react";
import Link from "next/link";
import type { PanduanArticle } from "@/data/panduan-cpns";

type Tab = "Semua" | PanduanArticle["category"];
const TABS: { id: Tab; label: string }[] = [
  { id: "Semua", label: "Semua" },
  { id: "SKD & Passing Grade", label: "SKD" },
  { id: "Strategi CAT", label: "Strategi CAT" },
  { id: "Formasi & Syarat", label: "Formasi dan syarat" },
  { id: "SKB & Nilai Akhir", label: "SKB" },
];

export function PanduanCatalogClient({ articles }: { articles: Pick<PanduanArticle, "slug" | "title" | "description" | "category" | "readMinutes">[] }) {
  const [tab, setTab] = useState<Tab>("Semua");
  const tampil = articles.filter((a) => tab === "Semua" || a.category === tab);

  return (
    <section aria-label="Daftar panduan">
      <div className="flex gap-7 overflow-x-auto overflow-y-hidden border-b border-slate-200 [scrollbar-width:none]">
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}
            className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 text-[14px] font-semibold whitespace-nowrap transition-colors ${
              tab === t.id ? "border-maroon-600 text-maroon-700" : "border-transparent text-slate-500 hover:text-ink"
            }`}>
            {t.label}
            <span className="text-[12px] font-medium text-slate-400 tabular-nums">
              {t.id === "Semua" ? articles.length : articles.filter((a) => a.category === t.id).length}
            </span>
          </button>
        ))}
      </div>
      <ul className="mt-2 grid gap-x-16 md:grid-cols-2">
        {tampil.map((a) => (
          <li key={a.slug} className="border-b border-slate-100">
            <Link href={`/panduan/${a.slug}`} className="group block py-6">
              <h2 className="text-[15.5px] leading-snug font-semibold tracking-tight text-ink transition-colors group-hover:text-maroon-700">{a.title}</h2>
              <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-slate-500">{a.description}</p>
              <p className="mt-2.5 text-[12px] text-slate-400">{a.readMinutes} menit baca</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
