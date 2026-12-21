"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, Search, X } from "lucide-react";

export type ProdiItem = {
  slug: string;
  label: string;
  rawTitle: string;
};

type SearchHint = { slugs: string[]; q: string };

const INITIAL_LIMIT = 5;
const STORAGE_KEY = "pcpns_last_search_prodi";

function norm(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function scoreProdiMatch(p: ProdiItem, hint: SearchHint | null): number {
  if (!hint) return 0;
  if (hint.slugs.includes(p.slug)) return 100;

  const qNorm = norm(hint.q);
  if (!qNorm) return 0;

  const labelNorm = norm(`${p.label} ${p.rawTitle}`);
  if (labelNorm.includes(qNorm)) return 80;

  const tokens = qNorm.split(" ").filter((t) => t.length >= 2);
  if (!tokens.length) return 0;
  const matched = tokens.filter((t) => labelNorm.includes(t) || p.slug.includes(t));
  if (matched.length === tokens.length) return 60;
  // Cocokkan kata inti (bukan sekadar jenjang s1/d3/d4)
  const coreTokens = tokens.filter((t) => !/^(s1|s2|s3|d3|d4|diii|div|slta|sma|smk)$/.test(t));
  if (coreTokens.length > 0 && coreTokens.every((t) => labelNorm.includes(t))) return 40;
  return 0;
}

export function ProdiFilterList({ prodi }: { prodi: ProdiItem[] }) {
  const [q, setQ] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [hint, setHint] = useState<SearchHint | null>(null);

  useEffect(() => {
    try {
      const slugs: string[] = [];
      let query = "";

      // 1. Cek referrer jika datang langsung dari /cari?jurusan=... atau /cari?q=...
      if (document.referrer) {
        const refUrl = new URL(document.referrer);
        if (refUrl.pathname.startsWith("/cari")) {
          const refJur = refUrl.searchParams.get("jurusan");
          if (refJur) slugs.push(...refJur.split(",").map((s) => s.trim()).filter(Boolean));
          query = refUrl.searchParams.get("q")?.trim() ?? "";
        }
      }

      // 2. Fallback / gabung dengan sessionStorage dari pencarian terakhir di /cari
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SearchHint>;
        if (Array.isArray(parsed.slugs)) {
          for (const s of parsed.slugs) {
            if (typeof s === "string" && s && !slugs.includes(s)) slugs.push(s);
          }
        }
        if (!query && typeof parsed.q === "string") query = parsed.q.trim();
      }

      if (slugs.length > 0 || query) {
        setHint({ slugs, q: query });
      }
    } catch {
      /* abaikan error storage/URL */
    }
  }, []);

  // Urutkan prodi yang cocok dengan pencarian user ke paling depan agar tidak tersembunyi di "+N lainnya"
  const ordered = useMemo(() => {
    if (!hint) return prodi.map((p) => ({ ...p, matched: false }));
    const scored = prodi.map((p, idx) => ({
      ...p,
      idx,
      score: scoreProdiMatch(p, hint),
    }));
    scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
    return scored.map(({ slug, label, rawTitle, score }) => ({
      slug,
      label,
      rawTitle,
      matched: score > 0,
    }));
  }, [prodi, hint]);

  const showSearch = expanded && prodi.length > 10;
  const trimmed = q.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!trimmed) return ordered;
    return ordered.filter(
      (p) =>
        p.label.toLowerCase().includes(trimmed) ||
        p.rawTitle.toLowerCase().includes(trimmed) ||
        p.slug.includes(trimmed),
    );
  }, [ordered, trimmed]);

  const matchedCount = useMemo(() => filtered.filter((p) => p.matched).length, [filtered]);
  const limit = Math.max(INITIAL_LIMIT, matchedCount);
  const visible = trimmed || expanded ? filtered : filtered.slice(0, limit);
  const remaining = !trimmed && !expanded ? Math.max(0, filtered.length - limit) : 0;

  return (
    <div className="mt-2.5 space-y-2">
      {showSearch && (
        <div className="flex h-8 items-center gap-2 rounded-lg border border-slate-200/90 bg-[#FAFBFD] px-2.5 focus-within:border-slate-400 focus-within:bg-white">
          <Search aria-hidden className="size-3.5 shrink-0 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Cari dari ${prodi.length} prodi…`}
            aria-label="Cari program studi di formasi ini"
            className="min-w-0 flex-1 bg-transparent text-[12px] text-ink placeholder:text-slate-400 focus:outline-none"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Hapus pencarian prodi"
              className="text-slate-400 hover:text-ink"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      )}

      {visible.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {visible.map((p) => (
            <Link
              key={p.slug}
              href={`/cari?jurusan=${p.slug}`}
              title={`Teks SSCASN: ${p.rawTitle}`}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11.5px] transition-colors ${
                p.matched
                  ? "border-teal-300 bg-teal-50/80 font-semibold text-[#0F766E] hover:bg-teal-100/70"
                  : "border-slate-200/85 bg-[#FAFBFD] font-medium text-ink hover:border-slate-300 hover:bg-slate-100/70"
              }`}
            >
              {p.matched && <Check aria-hidden className="size-3 shrink-0" />}
              <span>{p.label}</span>
            </Link>
          ))}

          {remaining > 0 && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-[11.5px] font-semibold text-slate-700 transition-colors hover:bg-slate-200/80 hover:text-ink tabular-nums"
            >
              +{remaining} prodi lainnya
            </button>
          )}

          {expanded && prodi.length > limit && !trimmed && (
            <button
              type="button"
              onClick={() => {
                setExpanded(false);
                setQ("");
              }}
              className="inline-flex items-center rounded-lg px-2 py-1 text-[11.5px] font-medium text-slate-500 transition-colors hover:text-ink"
            >
              Ringkas
            </button>
          )}
        </div>
      ) : (
        <p className="text-[12px] text-slate-500">
          &ldquo;{q.trim()}&rdquo; tidak ditemukan di daftar prodi formasi ini.
        </p>
      )}
    </div>
  );
}
