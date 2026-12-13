"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { Check, ChevronDown, CircleHelp, X } from "lucide-react";
import { Panel } from "./Panel";
import { jenjangLabel } from "@/lib/format";
import { cekKesiapan, JALUR_KHUSUS, JAWABAN_KOSONG, ringkasKesiapan, usiaPada, type JawabanPelamar, type StatusCek, type SyaratFormasi } from "@/lib/kesiapan";
import { JENJANG_ORDER, type Jenjang } from "@/lib/types";

const PROFIL_KEY = "formasi:cek-profil:v1";
const DOK_KEY = "formasi:cek-dokumen:v1";
const USIA_OPTIONS = Array.from({ length: 29 }, (_, idx) => 17 + idx); // 17 s.d. 45 tahun

const GAYA: Record<StatusCek, { icon: typeof Check; warna: string; badge: string; teks: string }> = {
  COCOK: { icon: Check, warna: "bg-emerald-50 text-emerald-700", badge: "bg-emerald-50 text-emerald-700", teks: "Cocok" },
  TIDAK: { icon: X, warna: "bg-red-50 text-[#B91C1C]", badge: "bg-red-50 text-[#B91C1C]", teks: "Tidak cocok" },
  CEK: { icon: CircleHelp, warna: "bg-amber-50 text-amber-800", badge: "bg-amber-50 text-amber-800", teks: "Pastikan" },
};

const INPUT =
  "h-10 w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 text-[13.5px] text-ink transition-colors hover:border-ink/25 focus:border-ink/45 focus:outline-none focus:ring-2 focus:ring-[#DC2626]/20";
const SELECT = `${INPUT} cursor-pointer appearance-none pr-10`;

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
            className={`flex h-8 cursor-pointer items-center rounded-lg px-3 text-[12.5px] font-medium has-focus-visible:ring-2 has-focus-visible:ring-[#DC2626]/40 ${value === v ? "bg-ink text-white" : "bg-[#F5F5F7] text-ink/75 hover:bg-[#EDEDF0]"}`}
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
          <button type="button" onClick={() => setBuka(true)} className="h-10 rounded-xl bg-ink px-4 text-[13px] font-semibold text-white hover:bg-ink/85">
            Cek syaratku
          </button>
        </div>
      </Panel>
    );
  }

  const hariIni = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const hasil = cekKesiapan(syarat, jawab, hariIni);
  const ringkas = ringkasKesiapan(hasil);
  const jenjangAda = JENJANG_ORDER.filter((j) => j !== "LAINNYA");
  const perluProdi = jawab.jenjang !== "" && !syarat.semuaJurusan.includes(jawab.jenjang) && syarat.prodi.some((p) => p.jenjang === jawab.jenjang);

  return (
    <Panel title="Cek siap daftar" aside="Jawaban hanya tersimpan di browser ini">
      <div className="grid gap-x-4 gap-y-3.5 px-4 pt-4 sm:grid-cols-2 sm:px-5">
        <label className="block text-[12.5px] font-medium text-ink">
          <span>Jenjang ijazah</span>
          <span className="relative mt-1.5 block">
            <select className={SELECT} value={jawab.jenjang} onChange={(e) => ubah({ jenjang: e.target.value as Jenjang | "" })}>
              <option value="">Pilih jenjang</option>
              {jenjangAda.map((j) => (
                <option key={j} value={j}>
                  {jenjangLabel(j)}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          </span>
        </label>
        <label className="block text-[12.5px] font-medium text-ink">
          <span>Usia saat ini</span>
          <span className="relative mt-1.5 block">
            <select
              className={SELECT}
              value={jawab.usia ?? ""}
              onChange={(e) => {
                const raw = e.target.value;
                ubah({ usia: raw ? Number(raw) : null, lahir: "" });
              }}
            >
              <option value="">Pilih usia</option>
              {USIA_OPTIONS.map((age) => (
                <option key={age} value={age}>
                  {age} tahun
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          </span>
        </label>
        {perluProdi && (
          <label className="block text-[12.5px] font-medium text-ink sm:col-span-2">
            <span>Nama prodi, persis seperti di ijazah</span>
            <input
              className={`${INPUT} mt-1.5`}
              value={jawab.prodi}
              maxLength={140}
              placeholder="mis. Teknik Informatika"
              onChange={(e) => ubah({ prodi: e.target.value })}
            />
          </label>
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
                  <input type="checkbox" className="mt-1 size-4 shrink-0 accent-[#DC2626]" checked={siap.includes(i)} onChange={() => centang(i)} />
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
