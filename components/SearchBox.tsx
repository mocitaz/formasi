"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { InstansiLogo } from "./InstansiLogo";
import type { EntityHit, Suggestions } from "@/lib/search-engine";
import type { EntityType } from "@/lib/search-config";
import { num } from "@/lib/format";

const GROUPS: { key: EntityType; label: string; base: string }[] = [
  { key: "jurusan", label: "Jurusan", base: "/cari?jurusan=" },
  { key: "jabatan", label: "Jabatan", base: "/jabatan/" },
  { key: "instansi", label: "Instansi", base: "/instansi/" },
  { key: "lokasi", label: "Lokasi", base: "/lokasi/" },
];

const PLACEHOLDERS = ["S-1 Akuntansi", "Pranata Komputer", "Jaksa", "hukum s1", "Mahkamah Agung", "D-III Manajemen Informatika"];

type Props = {
  size?: "lg" | "md";
  defaultValue?: string;
  version?: string | null;
  /** Bila diisi, Enter memanggil ini (mis. memperbarui URL /cari) alih-alih navigasi. */
  onSubmitQuery?: (q: string) => void;
  /** Bila diisi, memilih saran dari dropdown memanggil ini alih-alih navigasi ke halaman entitas. */
  onSelectHit?: (hit: EntityHit) => void;
  autoFocus?: boolean;
};

export function SearchBox({ size = "lg", defaultValue = "", version, onSubmitQuery, onSelectHit, autoFocus }: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [q, setQ] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [sugg, setSugg] = useState<Suggestions | null>(null);
  /** Kata kunci hasil pembetulan salah ketik; saran yang tampil berasal dari sini, bukan dari ketikan asli. */
  const [koreksi, setKoreksi] = useState<string | null>(null);
  const [instansiBySlug, setInstansiBySlug] = useState<Map<string, [string, string, string, string | null]> | null>(null);
  const [ph, setPh] = useState(0);
  const [showExamples, setShowExamples] = useState(false);

  useEffect(() => setQ(defaultValue), [defaultValue]);

  // Placeholder bergilir (tanpa animasi selain ganti teks)
  useEffect(() => {
    const input = inputRef.current;
    if (size !== "lg" || !input) return;
    const observer = new ResizeObserver(([entry]) => setShowExamples(entry.contentRect.width >= 300));
    observer.observe(input);
    return () => observer.disconnect();
  }, [size]);

  useEffect(() => {
    if (!showExamples) return;
    const t = setInterval(() => setPh((p) => (p + 1) % PLACEHOLDERS.length), 3000);
    return () => clearInterval(t);
  }, [showExamples]);

  // "/" memfokuskan kotak pencarian
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Autocomplete lewat endpoint server ringan (/api/suggest, <5 KB) agar HP tidak mengunduh 25 MB search.json
  useEffect(() => {
    const trimmed = q.trim();
    if (trimmed.length < 2) {
      setSugg(null);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const qs = new URLSearchParams({ q: trimmed });
      if (version) qs.set("v", version);
      fetch(`/api/suggest?${qs.toString()}`, { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { suggestions?: Suggestions; koreksi?: string | null; instansi?: Record<string, [string, string, string, string | null]> } | null) => {
          if (controller.signal.aborted) return;
          if (!data?.suggestions) return setSugg(null);
          setSugg(data.suggestions);
          setKoreksi(data.koreksi ?? null);
          if (data.instansi) {
            setInstansiBySlug((cur) => {
              const next = new Map(cur ?? []);
              for (const [slug, row] of Object.entries(data.instansi!)) next.set(slug, row);
              return next;
            });
          }
          setActive(-1);
        })
        .catch(() => {
          if (!controller.signal.aborted) setSugg(null);
        });
    }, 120);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [q, version]);

  const flat = useMemo(() => {
    const items: { hit: EntityHit; href: string }[] = [];
    if (sugg) for (const g of GROUPS) for (const h of sugg[g.key]) items.push({ hit: h, href: g.base + h.slug });
    return items;
  }, [sugg]);

  const submit = (value: string) => {
    const v = value.trim();
    setOpen(false);
    if (onSubmitQuery) onSubmitQuery(v);
    else router.push(v ? `/cari?q=${encodeURIComponent(v)}` : "/cari");
  };

  const selectHit = (hit: EntityHit, href: string) => {
    setOpen(false);
    setActive(-1);
    if (onSelectHit) {
      setQ("");
      setSugg(null);
      onSelectHit(hit);
    } else {
      router.push(href);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(flat.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(-1, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active >= 0 && flat[active]) selectHit(flat[active].hit, flat[active].href);
      else submit(q);
    } else if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  };

  const showList = open && q.trim().length >= 2 && sugg !== null;
  const big = size === "lg";
  let idx = -1;

  return (
    <div className="relative">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit(q);
        }}
      >
        <label htmlFor={`${listId}-input`} className="sr-only">
          Cari jurusan, jabatan, instansi, atau lokasi
        </label>
        <div
          className={`flex items-center gap-2.5 border bg-white transition-all duration-150 ${
            big
              ? "h-14 rounded-2xl border-black/10 pl-4 pr-2 shadow-[0_14px_40px_-14px_rgba(15,23,42,0.3)] focus-within:border-ink/30 focus-within:ring-4 focus-within:ring-white/40"
              : "h-11 rounded-xl border-line px-3 focus-within:border-ink/40"
          }`}
        >
          <Search aria-hidden className={big ? "size-5 text-muted" : "size-4 text-muted"} />
          <input
            ref={inputRef}
            id={`${listId}-input`}
            type="search"
            role="combobox"
            aria-expanded={showList}
            aria-controls={`${listId}-list`}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `${listId}-opt-${active}` : undefined}
            autoComplete="off"
            spellCheck={false}
            autoFocus={autoFocus}
            enterKeyHint="search"
            value={q}
            placeholder={big ? (showExamples ? `Coba "${PLACEHOLDERS[ph]}"` : "Kata kunci") : "Cari formasi CPNS"}
            onChange={(e) => {
              setQ(e.target.value);
              setOpen(true);
            }}
            onFocus={() => {
              setOpen(true);
            }}
            onBlur={() => setTimeout(() => setOpen(false), 120)}
            onKeyDown={onKeyDown}
            className={`min-w-0 flex-1 bg-transparent text-ink placeholder:text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden ${
              big ? "text-[15px] sm:text-base" : "text-sm"
            }`}
          />
          {q.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                setSugg(null);
                setOpen(false);
                onSubmitQuery?.("");
                inputRef.current?.focus();
              }}
              aria-label="Hapus kata kunci"
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-[#F5F5F7] hover:text-ink"
            >
              <X aria-hidden className="size-4" />
            </button>
          )}
          {!q.length && (
            <kbd aria-hidden className="hidden rounded-md border border-line bg-surface px-1.5 py-0.5 font-mono text-xs text-muted sm:inline-block">
              /
            </kbd>
          )}
          {big && (
            <button
              type="submit"
              className="h-10 shrink-0 rounded-xl bg-maroon-600 px-4 text-sm font-medium text-white transition-colors hover:bg-maroon-700 sm:px-5"
            >
              Cari
            </button>
          )}
        </div>
      </form>

      {showList && (
        <div
          id={`${listId}-list`}
          role="listbox"
          className="absolute inset-x-0 top-full z-50 mt-2 max-h-[65vh] overflow-y-auto rounded-2xl border border-line bg-white py-1.5 text-left shadow-[0_18px_40px_-14px_rgba(15,23,42,0.22)] animate-fade"
        >
          {flat.length === 0 && <div className="px-4 py-3 text-sm text-muted">Tidak ada saran. Tekan Enter untuk mencari &ldquo;{q}&rdquo;.</div>}
          {koreksi && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                setQ(koreksi);
                submit(koreksi);
              }}
              className="w-full border-b border-line px-4 py-2.5 text-left text-sm text-muted hover:bg-surface"
            >
              Maksud kamu <strong className="font-semibold text-primary">{koreksi}</strong>?
            </button>
          )}
          {GROUPS.map((g) =>
            sugg![g.key].length ? (
              <div key={g.key} role="group" aria-label={g.label}>
                <div className="px-4 pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-muted">{g.label}</div>
                {sugg![g.key].map((h) => {
                  idx++;
                  const i = idx;
                  return (
                    <div
                      key={h.id}
                      id={`${listId}-opt-${i}`}
                      role="option"
                      aria-selected={active === i}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        selectHit(h, g.base + h.slug);
                      }}
                      onMouseMove={() => active !== i && setActive(i)}
                      className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-2 text-sm ${active === i ? "bg-surface" : ""}`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        {g.key === "instansi" &&
                          (() => {
                            const row = instansiBySlug?.get(h.slug);
                            return row ? (
                              <InstansiLogo nama={row[1]} singkatan={row[2]} logo={row[3]} size={20} />
                            ) : null;
                          })()}
                        <span className="min-w-0 truncate text-ink">{h.label}</span>
                      </span>
                      <span className="num shrink-0 text-xs text-muted">
                        {num(h.count)} formasi · {num(h.kuota)} kuota
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : null,
          )}
          {flat.length > 0 && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                if (koreksi) setQ(koreksi);
                submit(koreksi ?? q);
              }}
              className="mt-1 w-full border-t border-line px-4 py-2.5 text-left text-sm text-primary hover:bg-surface"
            >
              Lihat semua formasi untuk &ldquo;{koreksi ?? q}&rdquo; →
            </button>
          )}
        </div>
      )}
    </div>
  );
}
