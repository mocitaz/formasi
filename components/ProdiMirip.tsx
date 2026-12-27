"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { num } from "@/lib/format";
import type { SimilarProdi } from "@/lib/search-engine";

/** Nama prodi yang mirip dengan pencarian; bisa ditutup dan dibuka lagi. */
export function ProdiMirip({ items, onAdd }: { items: SimilarProdi[]; onAdd: (slug: string) => void }) {
  const [open, setOpen] = useState(true);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mb-2 inline-flex min-h-9 items-center text-[13px] font-medium text-slate-500 hover:text-maroon-700 hover:underline">
        Lihat {items.length} prodi dengan nama mirip
      </button>
    );
  }

  return (
    <section aria-label="Prodi dengan nama mirip" className="mt-2 mb-6 rounded-2xl border border-slate-200 px-5 pt-4 pb-2">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[14px] font-semibold tracking-tight text-ink">Prodi dengan nama mirip</h2>
          <p className="mt-0.5 text-[12.5px] text-slate-500">Tambahkan hanya jika namanya sama persis dengan ijazahmu.</p>
        </div>
        <button type="button" onClick={() => setOpen(false)} aria-label="Tutup prodi mirip"
          className="-mt-2 -mr-3 grid size-11 shrink-0 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-50 hover:text-ink">
          <X aria-hidden className="size-4" />
        </button>
      </div>
      <ul className="mt-3 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p) => (
          <li key={p.slug} className="border-t border-slate-100">
            <button type="button" onClick={() => onAdd(p.slug)} aria-label={`Tambahkan ${p.label}, ${num(p.formasi)} formasi`}
              className="group flex min-h-11 w-full items-center gap-3 text-left text-[13px]">
              <span className="min-w-0 flex-1 py-2 leading-snug font-medium text-ink transition-colors group-hover:text-maroon-700">{p.label}</span>
              <span className="shrink-0 text-[12.5px] text-slate-500 tabular-nums">{num(p.formasi)} formasi</span>
              <Plus aria-hidden className="size-4 shrink-0 text-slate-400 transition-colors group-hover:text-maroon-700" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
