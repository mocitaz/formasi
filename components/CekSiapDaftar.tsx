"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, CircleHelp, Search, X } from "lucide-react";
import { Panel } from "./Panel";
import { jenjangLabel, num } from "@/lib/format";
import { cekKesiapan, JALUR_KHUSUS, JAWABAN_KOSONG, ringkasKesiapan, usiaPada, type JawabanPelamar, type StatusCek, type SyaratFormasi } from "@/lib/kesiapan";
import { JENJANG_ORDER, type Jenjang } from "@/lib/types";

const PROFIL_KEY = "formasi:cek-profil:v1";
const DOK_KEY = "formasi:cek-dokumen:v1";
const USIA_OPTIONS = Array.from({ length: 29 }, (_, idx) => 17 + idx); // 17 s.d. 45 tahun

type ProdiOption = {
  jenjang: Jenjang;
  nama: string;
  label: string;
  totalKuota: number;
};

type DropdownOption = {
  value: string;
  label: string;
};

const prodiCache = new Map<string, ProdiOption[]>();

const GAYA: Record<StatusCek, { icon: typeof Check; warna: string; badge: string; teks: string }> = {
  COCOK: { icon: Check, warna: "bg-emerald-50 text-emerald-700", badge: "bg-emerald-50 text-emerald-700", teks: "Cocok" },
  TIDAK: { icon: X, warna: "bg-maroon-50 text-maroon-700", badge: "bg-maroon-50 text-maroon-700", teks: "Tidak cocok" },
  CEK: { icon: CircleHelp, warna: "bg-amber-50 text-amber-800", badge: "bg-amber-50 text-amber-800", teks: "Pastikan" },
};

const INPUT =
  "h-10 w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 text-[13.5px] text-ink transition-colors hover:border-ink/25 focus:border-ink/45 focus:outline-none focus:ring-2 focus:ring-maroon-600/20";

function baca<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...(JSON.parse(raw) as T) } : fallback;
  } catch {
    return fallback;
  }
}
function tulis(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* penyimpanan penuh atau diblokir: cukup tidak diingat */
  }
}

function TemplateDropdown({
  label,
  placeholder,
  value,
  options,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const btnId = useId();
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const selectedOption = options.find((o) => o.value === value);

  return (
    <div ref={boxRef} className="relative">
      <label htmlFor={btnId} className="block text-[12.5px] font-medium text-ink">
        {label}
      </label>
      <button
        id={btnId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
        className={`${INPUT} mt-1.5 flex items-center justify-between gap-2 text-left`}
      >
        <span className={`truncate ${selectedOption ? "text-ink" : "text-muted"}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          aria-hidden
          className={`size-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute left-0 right-0 z-20 mt-1.5 max-h-60 overflow-y-auto rounded-2xl border border-[#ECEFF4] bg-white p-1.5 shadow-[0_12px_28px_rgba(15,23,42,0.1)]"
        >
          {value && (
            <button
              type="button"
              role="option"
              aria-selected={false}
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] text-muted transition-colors hover:bg-[#F3F5F9] hover:text-ink"
            >
              <span>{placeholder}</span>
            </button>
          )}
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] transition-colors ${
                  selected ? "bg-maroon-50 font-semibold text-maroon-600" : "text-ink hover:bg-[#F3F5F9]"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {selected && <Check aria-hidden className="size-3.5 shrink-0 text-maroon-600" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function YaTidak({ label, value, onChange }: { label: string; value: boolean | null; onChange: (v: boolean) => void }) {
  const name = useId();
  return (
    <fieldset className="flex items-center justify-between gap-4 py-2">
      <legend className="sr-only">{label}</legend>
      <span aria-hidden className="text-[13px] text-ink">
        {label}
      </span>
      <span className="flex shrink-0 gap-1.5">
        {[true, false].map((v) => (
          <label
            key={String(v)}
            className={`flex h-8 cursor-pointer items-center rounded-lg px-3 text-[12.5px] font-medium has-focus-visible:ring-2 has-focus-visible:ring-maroon-600/40 ${value === v ? "bg-ink text-white" : "bg-[#F5F5F7] text-ink/75 hover:bg-[#EDEDF0]"}`}
          >
            <input type="radio" name={name} className="sr-only" checked={value === v} onChange={() => onChange(v)} />
            {v ? "Ya" : "Tidak"}
          </label>
        ))}
      </span>
    </fieldset>
  );
}

/** Cocokkan pelamar dengan syarat formasi ini. Semua jawaban tinggal di browser, tidak dikirim ke server. */
export function CekSiapDaftar({ formasiId, syarat, dokumen, linkInstansi }: { formasiId: string; syarat: SyaratFormasi; dokumen: string[]; linkInstansi: string }) {
  const [buka, setBuka] = useState(false);
  const [jawab, setJawab] = useState<JawabanPelamar>(JAWABAN_KOSONG);
  const [siap, setSiap] = useState<number[]>([]);

  const [prodiOpen, setProdiOpen] = useState(false);
  const [prodiSearch, setProdiSearch] = useState("");
  const [prodiOptions, setProdiOptions] = useState<ProdiOption[]>([]);
  const [prodiLoading, setProdiLoading] = useState(false);
  const prodiBoxRef = useRef<HTMLDivElement>(null);
  const prodiInputId = useId();
  const prodiListId = useId();

  useEffect(() => {
    const saved = baca(PROFIL_KEY, JAWABAN_KOSONG);
    if ((saved.usia === null || saved.usia === undefined) && saved.lahir) {
      const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
      const calc = usiaPada(saved.lahir, today);
      if (calc && calc.tahun >= 17 && calc.tahun <= 45) {
        saved.usia = calc.tahun;
      }
    }
    setJawab(saved);
    setSiap(baca<Record<string, number[]>>(DOK_KEY, {})[formasiId] ?? []);
  }, [formasiId]);

  const perluProdi = jawab.jenjang !== "" && !syarat.semuaJurusan.includes(jawab.jenjang) && syarat.prodi.some((p) => p.jenjang === jawab.jenjang);

  useEffect(() => {
    if (!buka || !perluProdi || !jawab.jenjang) return;
    const q = prodiSearch.trim();
    const cacheKey = `${jawab.jenjang}::${q.toLowerCase()}`;
    const cached = prodiCache.get(cacheKey);
    if (cached) {
      setProdiOptions(cached);
      setProdiLoading(false);
      return;
    }

    const controller = new AbortController();
    setProdiLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ jenjang: jawab.jenjang, limit: "60" });
        if (q) params.set("q", q);
        const res = await fetch(`/api/prodi?${params.toString()}`, { signal: controller.signal });
        if (!res.ok) throw new Error("Gagal memuat jurusan");
        const data = (await res.json()) as { items?: ProdiOption[] };
        const items = Array.isArray(data.items) ? data.items : [];
        prodiCache.set(cacheKey, items);
        setProdiOptions(items);
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setProdiOptions([]);
        }
      } finally {
        if (!controller.signal.aborted) setProdiLoading(false);
      }
    }, q ? 140 : 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [buka, perluProdi, jawab.jenjang, prodiSearch]);

  useEffect(() => {
    if (!prodiOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (prodiBoxRef.current && !prodiBoxRef.current.contains(e.target as Node)) {
        setProdiOpen(false);
        setProdiSearch("");
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProdiOpen(false);
        setProdiSearch("");
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [prodiOpen]);

  const ubah = (p: Partial<JawabanPelamar>) => {
    const next = { ...jawab, ...p };
    setJawab(next);
    tulis(PROFIL_KEY, next);
  };
  const centang = (i: number) => {
    const next = siap.includes(i) ? siap.filter((x) => x !== i) : [...siap, i];
    setSiap(next);
    tulis(DOK_KEY, { ...baca<Record<string, number[]>>(DOK_KEY, {}), [formasiId]: next });
  };

  if (!buka) {
    return (
      <Panel title="Cek siap daftar">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
          <p className="max-w-md text-[13px] leading-relaxed text-ink/75">Cocokkan ijazah, usia, dan syarat khusus formasi ini sebelum mengakhiri pendaftaran di SSCASN.</p>
          <button type="button" onClick={() => setBuka(true)} className="h-10 rounded-xl bg-maroon-600 px-4 text-[13px] font-semibold text-white hover:bg-maroon-700">
            Cek syaratku
          </button>
        </div>
      </Panel>
    );
  }

  const hariIni = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const hasil = cekKesiapan(syarat, jawab, hariIni);
  const ringkas = ringkasKesiapan(hasil);
  const jenjangOptions: DropdownOption[] = JENJANG_ORDER.filter((j) => j !== "LAINNYA").map((j) => ({
    value: j,
    label: jenjangLabel(j),
  }));
  const usiaOptions: DropdownOption[] = USIA_OPTIONS.map((age) => ({
    value: String(age),
    label: `${age} tahun`,
  }));

  return (
    <Panel title="Cek siap daftar" aside="Jawaban hanya tersimpan di browser ini" bodyClass="overflow-visible">
      <div className="grid gap-x-4 gap-y-3.5 px-4 pt-4 sm:grid-cols-2 sm:px-5">
        <TemplateDropdown
          label="Jenjang ijazah"
          placeholder="Pilih jenjang"
          value={jawab.jenjang}
          options={jenjangOptions}
          onChange={(raw) => {
            const nextJenjang = raw as Jenjang | "";
            ubah({ jenjang: nextJenjang, prodi: nextJenjang === jawab.jenjang ? jawab.prodi : "" });
            setProdiSearch("");
            setProdiOpen(false);
          }}
        />
        <TemplateDropdown
          label="Usia saat ini"
          placeholder="Pilih usia"
          value={jawab.usia ? String(jawab.usia) : ""}
          options={usiaOptions}
          onChange={(raw) => ubah({ usia: raw ? Number(raw) : null, lahir: "" })}
        />
        {perluProdi && jawab.jenjang && (
          <div ref={prodiBoxRef} className="relative sm:col-span-2">
            <label htmlFor={prodiInputId} className="block text-[12.5px] font-medium text-ink">
              Nama jurusan / program studi
            </label>
            <div className="relative mt-1.5">
              <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
              <input
                id={prodiInputId}
                type="text"
                role="combobox"
                aria-controls={prodiListId}
                aria-expanded={prodiOpen}
                aria-autocomplete="list"
                autoComplete="off"
                value={prodiOpen ? prodiSearch : jawab.prodi}
                onFocus={() => {
                  setProdiOpen(true);
                  setProdiSearch("");
                }}
                onChange={(e) => {
                  setProdiSearch(e.target.value);
                  setProdiOpen(true);
                }}
                placeholder={`Cari jurusan ${jenjangLabel(jawab.jenjang)} dari database…`}
                className={`${INPUT} pl-9 ${jawab.prodi ? "pr-16" : "pr-10"}`}
              />
              <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-0.5">
                {jawab.prodi && (
                  <button
                    type="button"
                    onClick={() => {
                      ubah({ prodi: "" });
                      setProdiSearch("");
                    }}
                    aria-label="Hapus jurusan"
                    className="inline-flex size-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-[#F5F5F7] hover:text-ink"
                  >
                    <X aria-hidden className="size-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setProdiOpen((v) => !v)}
                  aria-label="Toggle daftar jurusan"
                  className="inline-flex size-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-[#F5F5F7] hover:text-ink"
                >
                  <ChevronDown aria-hidden className={`size-4 transition-transform ${prodiOpen ? "rotate-180" : ""}`} />
                </button>
              </div>
            </div>

            {prodiOpen && (
              <div
                id={prodiListId}
                role="listbox"
                className="absolute left-0 right-0 z-20 mt-1.5 max-h-60 overflow-y-auto rounded-2xl border border-[#ECEFF4] bg-white p-1.5 shadow-[0_12px_28px_rgba(15,23,42,0.1)]"
              >
                {prodiLoading ? (
                  <p className="px-3 py-4 text-center text-[12px] text-muted">Memuat daftar jurusan…</p>
                ) : prodiOptions.length === 0 ? (
                  <p className="px-3 py-4 text-center text-[12px] text-muted">
                    Jurusan tidak ditemukan di database {jenjangLabel(jawab.jenjang)}.
                  </p>
                ) : (
                  prodiOptions.map((p) => {
                    const selected = jawab.prodi.toUpperCase() === p.nama.toUpperCase() || jawab.prodi.toUpperCase() === p.label.toUpperCase();
                    return (
                      <button
                        key={p.label}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          ubah({ prodi: p.nama });
                          setProdiSearch("");
                          setProdiOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] transition-colors ${
                          selected
                            ? "bg-maroon-50 font-semibold text-maroon-600"
                            : "text-ink hover:bg-[#F3F5F9]"
                        }`}
                      >
                        <span className="truncate">{p.label}</span>
                        <span className="shrink-0 text-[11px] tabular-nums text-muted">
                          {num(p.totalKuota)} kuota
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="divide-y divide-[#F5F5F7] px-4 pt-2 sm:px-5">
        {syarat.butuhStr && <YaTidak label="Punya STR yang masih berlaku" value={jawab.str} onChange={(str) => ubah({ str })} />}
        {JALUR_KHUSUS[syarat.jenisFormasi] && <YaTidak label={JALUR_KHUSUS[syarat.jenisFormasi]} value={jawab.jalur} onChange={(jalur) => ubah({ jalur })} />}
        {syarat.khusus.map((k) => (
          <YaTidak key={k.id} label={k.label} value={jawab.khusus[k.id] ?? null} onChange={(v) => ubah({ khusus: { ...jawab.khusus, [k.id]: v } })} />
        ))}
      </div>

      <div aria-live="polite" className="mt-3.5 border-t border-[#F0F0F3]">
        <div className={`flex items-center gap-2 px-4 py-3 text-[13px] font-semibold sm:px-5 ${GAYA[ringkas.nada].warna}`}>
          <span>{ringkas.teks}</span>
        </div>
        <ul>
          {hasil.map((h) => {
            const { icon: Icon, warna, badge, teks } = GAYA[h.status];
            return (
              <li key={h.id} className="flex items-start gap-3 border-t border-[#F5F5F7] px-4 py-3 sm:px-5">
                <span className={`mt-0.5 inline-flex size-[22px] shrink-0 items-center justify-center rounded-full ${warna}`}>
                  <Icon aria-hidden className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1 text-[13px]">
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-ink">{h.label}</span>
                    <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium leading-none ${badge}`}>{teks}</span>
                  </span>
                  <span className="mt-0.5 block text-[12.5px] leading-relaxed text-ink/70">{h.detail}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {dokumen.length > 0 && (
        <div className="border-t border-[#F0F0F3] px-4 py-4 sm:px-5">
          <p className="text-[13px] font-semibold text-ink">
            Dokumen wajib siap: <span className="tabular-nums">{siap.filter((i) => i < dokumen.length).length}</span> dari <span className="tabular-nums">{dokumen.length}</span>
          </p>
          <ul className="mt-2 space-y-2">
            {dokumen.map((d, i) => (
              <li key={i}>
                <label className="flex cursor-pointer items-start gap-2.5 text-[12.5px] leading-relaxed text-ink/80">
                  <input type="checkbox" className="mt-1 size-4 shrink-0 accent-maroon-600" checked={siap.includes(i)} onChange={() => centang(i)} />
                  <span className={siap.includes(i) ? "line-clamp-1 text-muted" : "line-clamp-3"}>{d}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="border-t border-[#F0F0F3] px-4 py-3 text-[12px] leading-relaxed text-muted sm:px-5">
        Ini bantuan pengecekan dari data SSCASN, bukan keputusan verifikator. Syarat lengkap ada di{" "}
        <Link href={linkInstansi} className="font-medium text-ink underline underline-offset-2">
          pengumuman instansi
        </Link>
        .
      </p>
    </Panel>
  );
}
