"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, RotateCcw } from "lucide-react";

type QuickQ = {
  id: string;
  cat: "TWK" | "TIU" | "TKP";
  stem: string;
  options: { key: "A" | "B" | "C" | "D"; text: string; score: number }[];
};

const QUICK_QUESTIONS: QuickQ[] = [
  {
    id: "qr-1",
    cat: "TWK",
    stem: "Lembaga negara yang berwenang menguji undang-undang terhadap UUD NRI Tahun 1945 adalah…",
    options: [
      { key: "A", text: "Mahkamah Agung", score: 0 },
      { key: "B", text: "Mahkamah Konstitusi", score: 5 },
      { key: "C", text: "Komisi Yudisial", score: 0 },
      { key: "D", text: "Dewan Perwakilan Rakyat", score: 0 },
    ],
  },
  {
    id: "qr-2",
    cat: "TIU",
    stem: "Semua peserta yang lolos SKD mengikuti tes SKB. Sebagian pendaftar CPNS 2026 tidak mengikuti tes SKB. Kesimpulan yang paling sahih adalah…",
    options: [
      { key: "A", text: "Semua pendaftar CPNS 2026 lolos SKD", score: 0 },
      { key: "B", text: "Sebagian pendaftar CPNS 2026 tidak lolos SKD", score: 5 },
      { key: "C", text: "Sebagian peserta yang lolos SKD tidak ikut SKB", score: 0 },
      { key: "D", text: "Tidak ada pendaftar CPNS 2026 yang lolos SKD", score: 0 },
    ],
  },
  {
    id: "qr-3",
    cat: "TIU",
    stem: "Suatu proyek selesai dalam 18 hari oleh 12 pekerja. Jika harus selesai dalam 12 hari, berapa tambahan pekerja yang dibutuhkan?",
    options: [
      { key: "A", text: "4 orang", score: 0 },
      { key: "B", text: "6 orang", score: 5 },
      { key: "C", text: "8 orang", score: 0 },
      { key: "D", text: "18 orang", score: 0 },
    ],
  },
  {
    id: "qr-4",
    cat: "TKP",
    stem: "Loket pelayanan hampir tutup, tetapi seorang warga lansia datang dari jauh dengan berkas kurang satu fotokopi KTP. Sikap Anda…",
    options: [
      { key: "A", text: "Memintanya pulang dan kembali besok pagi sesuai jam operasional", score: 2 },
      { key: "B", text: "Mengarahkan ke fotokopi terdekat dan tetap memproses berkasnya dengan ramah selama memungkinkan", score: 5 },
      { key: "C", text: "Menerima berkas tanpa KTP agar cepat selesai", score: 1 },
      { key: "D", text: "Menjelaskan kekurangan berkas dengan sopan dan menyarankan datang lain waktu", score: 4 },
    ],
  },
  {
    id: "qr-5",
    cat: "TKP",
    stem: "Instansi meluncurkan aplikasi absensi baru. Rekan senior kesulitan mengoperasikannya dan mengeluh. Tindakan Anda…",
    options: [
      { key: "A", text: "Membiarkannya karena bukan tugas pokok saya", score: 1 },
      { key: "B", text: "Melaporkan ke atasan bahwa rekan tersebut menolak perubahan", score: 2 },
      { key: "C", text: "Meluangkan waktu mendampingi langkah demi langkah hingga beliau paham dan nyaman", score: 5 },
      { key: "D", text: "Mengirimkan tautan video tutorial saja tanpa menanyakan kendalanya", score: 3 },
    ],
  },
];

export function QuickReadinessWidget() {
  const [idx, setIdx] = useState(0);
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [done, setDone] = useState(false);

  const cur = QUICK_QUESTIONS[idx];
  const totalScore = Object.values(picks).reduce((a, b) => a + b, 0);
  const projected550 = Math.round((totalScore / 25) * 550);

  const choose = (score: number) => {
    const next = { ...picks, [cur.id]: score };
    setPicks(next);
    if (idx < QUICK_QUESTIONS.length - 1) {
      setIdx((i) => i + 1);
    } else {
      setDone(true);
    }
  };

  const reset = () => {
    setIdx(0);
    setPicks({});
    setDone(false);
  };

  return (
    <section className="rounded-[26px] bg-[#F5F5F7] p-5 sm:p-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.85fr_1.35fr] lg:items-center">
        <div className="px-1">
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-maroon-600">
            Tes Kesiapan Cepat · Tanpa Login
          </span>
          <h2 className="mt-2 text-[22px] font-semibold leading-snug tracking-[-0.03em] text-ink sm:text-[26px]">
            Cek kesiapan SKD 2026 dalam 2 menit.
          </h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
            Jawab 5 soal sampel (TWK, TIU, TKP) langsung di sini untuk melihat proyeksi skor awal skala 550.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-[11.5px] font-semibold text-muted">
            <span className="rounded-lg bg-white px-2.5 py-1 text-ink">1 TWK</span>
            <span className="rounded-lg bg-white px-2.5 py-1 text-ink">2 TIU</span>
            <span className="rounded-lg bg-white px-2.5 py-1 text-ink">2 TKP (1–5)</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 sm:p-6">
          {!done ? (
            <div>
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="rounded-md bg-[#F5F5F7] px-2 py-0.5 font-bold text-ink">{cur.cat}</span>
                <span className="font-mono text-[12px] font-semibold text-muted tabular-nums">
                  {String(idx + 1).padStart(2, "0")} / {String(QUICK_QUESTIONS.length).padStart(2, "0")}
                </span>
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#F0F0F3]">
                <div
                  className="h-full rounded-full bg-maroon-600 transition-all duration-300"
                  style={{ width: `${((idx + 1) / QUICK_QUESTIONS.length) * 100}%` }}
                />
              </div>
              <p className="mt-4 text-[14px] font-medium leading-relaxed text-ink">{cur.stem}</p>
              <div className="mt-4 space-y-2">
                {cur.options.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => choose(opt.score)}
                    className="flex w-full items-start gap-2.5 rounded-xl border border-[#EDEDF0] bg-[#FAFAFB] px-3.5 py-2.5 text-left text-[13px] text-ink transition-all hover:border-ink/30 hover:bg-white"
                  >
                    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-white text-[11.5px] font-bold text-ink ring-1 ring-line">
                      {opt.key}
                    </span>
                    <span className="leading-snug">{opt.text}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-2 text-center">
              <span className="mx-auto inline-flex size-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <CheckCircle2 aria-hidden className="size-5" />
              </span>
              <p className="mt-3 text-[11.5px] font-semibold uppercase tracking-wider text-muted">
                Proyeksi Skor Awal SKD 2026
              </p>
              <p className="mt-1 text-[40px] font-bold leading-none tracking-[-0.04em] text-maroon-600 tabular-nums">
                {projected550} <span className="text-[15px] font-medium text-muted">/ 550</span>
              </p>
              <p className="mx-auto mt-2 max-w-md text-[13px] text-muted">
                Poin tes cepat <strong className="text-ink tabular-nums">{totalScore}/25</strong>.{" "}
                {projected550 >= 400
                  ? "Pondasimu kuat — lanjut uji ketahanan di simulasi CAT penuh."
                  : projected550 >= 311
                    ? "Melewati ambang dasar — tingkatkan kecepatan TIU & poin 5 TKP."
                    : "Perlu penguatan konsep dasar — mulai dari Materi & Mini-Drill."}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link
                  href="/daftar?next=/tryout"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-maroon-600 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-maroon-700"
                >
                  Daftar Gratis &amp; Tryout Penuh <ArrowRight aria-hidden className="size-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#F5F5F7] px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-[#EDEDF0]"
                >
                  <RotateCcw aria-hidden className="size-3.5" /> Ulangi
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
