"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, GraduationCap, Search, X } from "lucide-react";

export type ProdiItem = {
  slug: string;
  label: string;
  rawTitle: string;
};

const INITIAL_LIMIT = 12;

export function ProdiFilterList({ prodi }: { prodi: ProdiItem[] }) {
  const [q, setQ] = useState("");
  const [expanded, setExpanded] = useState(false);

  const showSearch = prodi.length > INITIAL_LIMIT;
  const trimmed = q.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!trimmed) return prodi;
    return prodi.filter(
      (p) =>
        p.label.toLowerCase().includes(trimmed) ||
        p.rawTitle.toLowerCase().includes(trimmed) ||
        p.slug.includes(trimmed),
    );
  }, [prodi, trimmed]);

  const visible = trimmed || expanded ? filtered : filtered.slice(0, INITIAL_LIMIT);
  const remaining = !trimmed && !expanded ? Math.max(0, filtered.length - INITIAL_LIMIT) : 0;

  return (
    <div>
      {showSearch && (
        <div className="border-b border-[#F0F0F3] bg-[#FAFAFB] px-4 py-2.5 sm:px-5">
          <div className="flex h-9 items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-3 focus-within:border-[#DC2626]/40 focus-within:ring-2 focus-within:ring-[#DC2626]/10">
            <Search aria-hidden className="size-3.5 shrink-0 text-muted" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={`Cari dari ${prodi.length} prodi (mis. Manajemen, Akuntansi)…`}
              aria-label="Cari program studi di formasi ini"
              className="min-w-0 flex-1 bg-transparent text-[12.5px] text-ink placeholder:text-muted focus:outline-none"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label="Hapus pencarian prodi"
                className="text-muted hover:text-ink"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
          {trimmed && (
            <p className="mt-1.5 text-[11.5px] text-muted">
              {filtered.length > 0 ? (
                <>
                  Ditemukan <strong className="font-semibold text-ink tabular-nums">{filtered.length}</strong> prodi cocok dengan &ldquo;{q.trim()}&rdquo;.
                </>
              ) : (
                <span className="font-medium text-[#DC2626]">
                  &ldquo;{q.trim()}&rdquo; tidak tercantum di daftar prodi formasi ini.
                </span>
              )}
            </p>
          )}
        </div>
      )}

      {visible.length > 0 && (
        <ul className={`grid grid-cols-1 ${visible.length > 1 ? "sm:grid-cols-2" : ""}`}>
          {visible.map((p) => (
            <li
              key={p.slug}
              className={`border-b border-[#F5F5F7] ${visible.length > 1 ? "sm:odd:border-r sm:odd:border-r-[#F5F5F7]" : ""}`}
            >
              <Link
                href={`/cari?jurusan=${p.slug}`}
                title={`Teks SSCASN: ${p.rawTitle}`}
                className="group flex h-11 items-center justify-between gap-3 px-4 text-[13px] text-ink transition-colors hover:bg-[#FAFAFB] sm:px-5"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <GraduationCap aria-hidden className="size-3.5 shrink-0 text-muted group-hover:text-[#DC2626]" />
                  <span className="min-w-0 truncate font-medium group-hover:text-[#DC2626]">{p.label}</span>
                </span>
                <ChevronRight aria-hidden className="size-4 shrink-0 text-[#C7C7CC] transition-all group-hover:translate-x-0.5 group-hover:text-ink" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {remaining > 0 && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="flex h-11 w-full cursor-pointer items-center justify-center gap-1.5 border-t border-[#F0F0F3] text-[13px] font-medium text-ink transition-colors hover:bg-[#FAFAFB]"
        >
          Tampilkan {remaining} prodi lainnya
          <ChevronDown aria-hidden className="size-4" />
        </button>
      )}
    </div>
  );
}
