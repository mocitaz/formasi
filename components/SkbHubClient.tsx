"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Calculator, CheckSquare, Play, ShieldCheck, Square } from "lucide-react";

type SkbGuide = {
  slug: string;
  nama: string;
  catWeightPct: number;
  nonCatTests: { id: string; label: string; note: string }[];
};

const SKB_GUIDES: SkbGuide[] = [
  {
    slug: "kementerian-kehutanan",
    nama: "Kementerian Kehutanan",
    catWeightPct: 60,
    nonCatTests: [
      { id: "kemenhut-1", label: "Kesamaptaan / Kebugaran Fisik (Polhut & Manggala Agni)", note: "Lari 12 menit, push-up, sit-up, shuttle run" },
      { id: "kemenhut-2", label: "Psikotes & Wawancara Teknis", note: "Komitmen penempatan di kawasan hutan/lapangan" },
      { id: "kemenhut-3", label: "Cek Kesehatan & Tidak Buta Warna", note: "Surat keterangan sehat dari faskes pemerintah" },
    ],
  },
  {
    slug: "kementerian-imigrasi-dan-pemasyarakatan",
    nama: "Kementerian Imigrasi & Pemasyarakatan",
    catWeightPct: 50,
    nonCatTests: [
      { id: "imipas-1", label: "Tes Kesehatan & Pengamatan Fisik (Tinggi Badan)", note: "Bebas tato, tindik (pria), dan buta warna" },
      { id: "imipas-2", label: "Kesamaptaan Jasmani", note: "Lari, pull-up/chinning, sit-up, push-up, shuttle run" },
      { id: "imipas-3", label: "Wawancara, Pengamatan Fisik & Keterampilan (WPFK)", note: "Etika, integritas, dan bela diri/keterampilan" },
    ],
  },
  {
    slug: "kementerian-hukum",
    nama: "Kementerian Hukum & Kementerian HAM",
    catWeightPct: 60,
    nonCatTests: [
      { id: "kemenkum-1", label: "Psikotes & Tes Potensi", note: "Penalaran hukum & stabilitas emosi" },
      { id: "kemenkum-2", label: "Wawancara Substansi & Integritas", note: "Pemahaman perundang-undangan & HAM" },
      { id: "kemenkum-3", label: "Praktik Kerja (jabatan fungsional tertentu)", note: "Penyusunan legal drafting / analisis kasus" },
    ],
  },
  {
    slug: "badan-pusat-statistik",
    nama: "Badan Pusat Statistik (BPS)",
    catWeightPct: 100,
    nonCatTests: [
      { id: "bps-1", label: "Fokus Utama: SKB CAT BKN (Statistika & Komputasi)", note: "Bobot penuh CAT BKN — kuasai probabilitas, inferensia, regresi" },
      { id: "bps-2", label: "Penguasaan Metodologi Survei & Sensus", note: "Sampling, kuesioner, dan analisis indikator makro BPS" },
    ],
  },
  {
    slug: "kementerian-keuangan",
    nama: "Kementerian Keuangan",
    catWeightPct: 50,
    nonCatTests: [
      { id: "kemenkeu-1", label: "Psikotes Lanjutan", note: "Ketahanan kerja, analitis, dan integritas fiskal" },
      { id: "kemenkeu-2", label: "Tes Kesehatan & Kebugaran", note: "Medical check-up & tes lari/kebugaran" },
      { id: "kemenkeu-3", label: "Wawancara User & Bahasa Inggris", note: "Isu APBN, perpajakan, bea cukai, dan ekonomi makro" },
    ],
  },
  {
    slug: "kementerian-pendidikan-dasar-dan-menengah",
    nama: "Kemendikdasmen & Kemendiktisaintek",
    catWeightPct: 50,
    nonCatTests: [
      { id: "dikbud-1", label: "Praktik Mengajar / Microteaching (Dosen & Guru)", note: "RPP/RPS, penguasaan kelas, dan metode asesmen" },
      { id: "dikbud-2", label: "Wawancara Akademik & Literasi Digital", note: "Komitmen pendidikan, penelitian, dan pengabdian" },
    ],
  },
  {
    slug: "kementerian-kesehatan",
    nama: "Kementerian Kesehatan & BGN",
    catWeightPct: 60,
    nonCatTests: [
      { id: "kemenkes-1", label: "Verifikasi STR Aktif & Kompetensi Klinis", note: "Sesuai UU Kesehatan No. 17 Tahun 2023" },
      { id: "kemenkes-2", label: "Wawancara / Praktik Kerja Teknis", note: "6 Pilar Transformasi Kesehatan & gizi masyarakat" },
    ],
  },
];

const CHECKLIST_KEY = "formasi_skb_checklist_v1";

export function SkbHubClient() {
  // Kalkulator Integrasi 40% SKD + 60% SKB
  const [skdScore, setSkdScore] = useState(415);
  const [skbCatScore, setSkbCatScore] = useState(380); // skala 0-500 (100 soal x 5)
  const [skbCatWeightPct, setSkbCatWeightPct] = useState(60); // proporsi CAT di dalam SKB
  const [skbNonCatScore, setSkbNonCatScore] = useState(82); // skala 0-100

  // Checklist Non-CAT per Instansi
  const [selectedSlug, setSelectedSlug] = useState(SKB_GUIDES[0].slug);
  const [checked, setChecked] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_KEY);
      if (raw) setChecked(new Set(JSON.parse(raw)));
    } catch {
      /* abaikan */
    }
  }, []);

  const toggleCheck = (id: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(CHECKLIST_KEY, JSON.stringify([...next]));
      } catch {
        /* abaikan */
      }
      return next;
    });
  };

  const activeGuide = useMemo(
    () => SKB_GUIDES.find((g) => g.slug === selectedSlug) ?? SKB_GUIDES[0],
    [selectedSlug],
  );

  // Rumus resmi integrasi nilai akhir:
  // SKD (40%) = (SKD / 550) * 100 * 0.40
  // SKB (60%) = [ (SKB_CAT / 500 * 100) * (catWeight/100) + SKB_NonCAT * ((100-catWeight)/100) ] * 0.60
  const skdNormalized = Math.min(100, Math.max(0, (skdScore / 550) * 100));
  const skbCatNormalized = Math.min(100, Math.max(0, (skbCatScore / 500) * 100));
  const skbCombined =
    skbCatNormalized * (skbCatWeightPct / 100) +
    Math.min(100, Math.max(0, skbNonCatScore)) * ((100 - skbCatWeightPct) / 100);
  const skdWeighted = skdNormalized * 0.4;
  const skbWeighted = skbCombined * 0.6;
  const finalScore = skdWeighted + skbWeighted;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_1fr]">
        {/* 1. Kalkulator Integrasi Nilai Akhir 40% SKD + 60% SKB */}
        <section className="rounded-[24px] border border-[#EDEDF0] bg-white p-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-maroon-50 text-maroon-600">
              <Calculator aria-hidden className="size-5" />
            </span>
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-ink">
                Kalkulator Nilai Akhir (40% SKD + 60% SKB)
              </h2>
              <p className="text-[12.5px] text-muted">Simulasikan skor integrasi akhir sesuai PermenPANRB 18/2026.</p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <div className="flex justify-between text-[12.5px] font-medium text-ink">
                <label htmlFor="calc-skd">Skor SKD (maks 550)</label>
                <span className="font-bold tabular-nums">{skdScore} ({skdNormalized.toFixed(1)} / 100)</span>
              </div>
              <input
                id="calc-skd"
                type="range"
                min={250}
                max={550}
                value={skdScore}
                onChange={(e) => setSkdScore(Number(e.target.value))}
                className="mt-1.5 w-full accent-maroon-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-[12.5px] font-medium text-ink">
                <label htmlFor="calc-skb-cat">Skor SKB CAT (maks 500)</label>
                <span className="font-bold tabular-nums">{skbCatScore} ({skbCatNormalized.toFixed(1)} / 100)</span>
              </div>
              <input
                id="calc-skb-cat"
                type="range"
                min={100}
                max={500}
                value={skbCatScore}
                onChange={(e) => setSkbCatScore(Number(e.target.value))}
                className="mt-1.5 w-full accent-ink"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="calc-cat-w" className="mb-1 block text-[12px] font-medium text-muted">
                  Bobot CAT di SKB (%)
                </label>
                <select
                  id="calc-cat-w"
                  value={skbCatWeightPct}
                  onChange={(e) => setSkbCatWeightPct(Number(e.target.value))}
                  className="h-10 w-full rounded-xl bg-[#F5F5F7] px-3 text-[13px] font-semibold text-ink"
                >
                  <option value={100}>100% CAT (tanpa Non-CAT)</option>
                  <option value={60}>60% CAT · 40% Non-CAT</option>
                  <option value={50}>50% CAT · 50% Non-CAT</option>
                </select>
              </div>
              <div>
                <label htmlFor="calc-noncat" className="mb-1 block text-[12px] font-medium text-muted">
                  Nilai SKB Non-CAT (0–100)
                </label>
                <input
                  id="calc-noncat"
                  type="number"
                  min={0}
                  max={100}
                  disabled={skbCatWeightPct === 100}
                  value={skbNonCatScore}
                  onChange={(e) => setSkbNonCatScore(Number(e.target.value))}
                  className="h-10 w-full rounded-xl bg-[#F5F5F7] px-3 text-[13px] font-semibold tabular-nums text-ink disabled:opacity-40"
                />
              </div>
            </div>

            {/* Result box */}
            <div className="rounded-2xl bg-slate-900 p-5 text-white">
              <div className="flex items-baseline justify-between">
                <span className="text-[12px] font-semibold uppercase tracking-wider text-white/65">
                  Estimasi Nilai Akhir Terintegrasi
                </span>
                <span className="text-[34px] font-extrabold tracking-[-0.04em] text-emerald-400 tabular-nums">
                  {finalScore.toFixed(2)}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/15 pt-3 text-[12px] text-white/80 tabular-nums">
                <span>Kontribusi SKD (40%): <strong className="text-white">{skdWeighted.toFixed(2)}</strong></span>
                <span>Kontribusi SKB (60%): <strong className="text-white">{skbWeighted.toFixed(2)}</strong></span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Panduan & Checklist SKB Non-CAT per Instansi */}
        <section className="rounded-[24px] bg-[#F5F5F7] p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-[16px] font-semibold tracking-[-0.02em] text-ink">
                <ShieldCheck aria-hidden className="size-5 text-emerald-600" /> Checklist SKB Non-CAT Instansi
              </h2>
              <p className="text-[12px] text-muted">Centang persiapanmu — tersimpan otomatis di browser.</p>
            </div>
          </div>

          <select
            value={selectedSlug}
            onChange={(e) => {
              setSelectedSlug(e.target.value);
              const g = SKB_GUIDES.find((x) => x.slug === e.target.value);
              if (g) setSkbCatWeightPct(g.catWeightPct);
            }}
            className="mt-4 h-11 w-full rounded-xl bg-white px-3.5 text-[13.5px] font-semibold text-ink shadow-2xs"
          >
            {SKB_GUIDES.map((g) => (
              <option key={g.slug} value={g.slug}>
                {g.nama} (CAT {g.catWeightPct}%)
              </option>
            ))}
          </select>

          <ul className="mt-4 space-y-2.5">
            {activeGuide.nonCatTests.map((t) => {
              const on = checked.has(t.id);
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => toggleCheck(t.id)}
                    className={`flex w-full items-start gap-3 rounded-2xl bg-white p-3.5 text-left transition-all ${
                      on ? "ring-1 ring-emerald-400" : "hover:bg-white/80"
                    }`}
                  >
                    {on ? (
                      <CheckSquare aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Square aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
                    )}
                    <div>
                      <p className={`text-[13.5px] font-semibold ${on ? "text-emerald-800 line-through" : "text-ink"}`}>
                        {t.label}
                      </p>
                      <p className="mt-0.5 text-[12px] text-muted">{t.note}</p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-5 flex items-center justify-between border-t border-[#E5E5EA] pt-4">
            <span className="text-[12px] text-muted">Latihan SKB CAT 90 menit tersedia sekarang</span>
            <Link
              href="/tryout/skb-2026-rumpun-populer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-maroon-600 px-4 text-[12.5px] font-semibold text-white hover:bg-maroon-700"
            >
              <Play aria-hidden className="size-3.5 fill-current" /> Mulai Tryout SKB
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
