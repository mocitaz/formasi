"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowUpRight } from "lucide-react";
import { InstansiLogo } from "@/components/InstansiLogo";
import { num } from "@/lib/format";
import { prettyJabatan } from "@/lib/normalize";
import type {
  MomentumTren,
  PrediksiPersaingan,
  StabilitasFormasi,
  ZonaPersaingan,
} from "@/lib/prediksi-formasi";

const ZONA_STYLE: Record<ZonaPersaingan, { label: string; text: string; pill: string }> = {
  LONGGAR: { label: "Longgar · Peluang Besar", text: "text-[#0F766E]", pill: "bg-[#0D9488] text-white" },
  SEDANG: { label: "Persaingan Sedang", text: "text-[#1D4ED8]", pill: "bg-[#2563EB] text-white" },
  KETAT: { label: "Persaingan Ketat", text: "text-[#B45309]", pill: "bg-[#D97706] text-white" },
  SANGAT_KETAT: { label: "Sangat Ketat", text: "text-[#DC2626]", pill: "bg-[#DC2626] text-white" },
};

const MOMENTUM_STYLE: Record<MomentumTren, { label: string; text: string }> = {
  LONJAKAN_CEPAT: { label: "Lonjakan cepat", text: "text-[#DC2626]" },
  STABIL: { label: "Laju stabil", text: "text-slate-500" },
  MELANDAI: { label: "Tren melandai", text: "text-emerald-700" },
};

const STABILITAS_STYLE: Record<StabilitasFormasi, { label: string; text: string }> = {
  STABIL: { label: "Relatif stabil", text: "text-emerald-700" },
  SEDANG: { label: "Cukup stabil", text: "text-slate-600" },
  RAWAN_LONJAKAN: { label: "Rawan lonjakan H-1", text: "text-amber-700" },
};

type TabKey = "ringkasan" | "faktor" | "alternatif";

function fmtDec(v: number) {
  return v.toFixed(1).replace(".", ",");
}

/** Bulatkan ke bilangan bulat jika >= 10 atau bulat sempurna agar gampang dibaca */
function fmtOrang(v: number) {
  if (v >= 10 || Math.abs(v - Math.round(v)) < 0.05) {
    return num(Math.max(1, Math.round(v)));
  }
  return v.toFixed(1).replace(".", ",");
}

function fmtPeluangPct(rasio: number) {
  const pct = Math.min(100, 100 / Math.max(1, rasio));
  if (pct >= 10) return `${Math.round(pct)}%`;
  if (pct >= 1) return `${pct.toFixed(1).replace(".", ",")}%`;
  return "<1%";
}

function fmtPeluangRange(rasioMin: number, rasioMax: number) {
  const low = fmtPeluangPct(rasioMax);
  const high = fmtPeluangPct(rasioMin);
  return low === high ? low : `${low}–${high}`;
}

export function PrediksiPersainganPanel({ data }: { data: PrediksiPersaingan }) {
  const [tab, setTab] = useState<TabKey>("ringkasan");
  const [skdScore, setSkdScore] = useState<number>(() => Math.min(480, Math.max(330, data.skb.targetSkdMin)));

  const z = ZONA_STYLE[data.estimasi.zona];
  const mom = MOMENTUM_STYLE[data.instansi.momentum];
  const stab = STABILITAS_STYLE[data.estimasi.stabilitas];
  const hasRange = data.hasBknData && data.estimasi.pelamarMin !== null && data.estimasi.pelamarMax !== null;

  const faktorRingan = useMemo(() => data.faktor.filter((f) => f.arah === "meringankan"), [data.faktor]);
  const faktorKetat = useMemo(() => data.faktor.filter((f) => f.arah !== "meringankan"), [data.faktor]);

  // Posisi spektrum (kiri = paling longgar, kanan = paling ketat)
  const spectrumLeftPct = Math.min(94, Math.max(6, 100 - data.estimasi.lebihLonggarDariPersen));

  // Status simulasi skor SKD
  const skdVerdict = useMemo(() => {
    if (skdScore >= data.skb.targetSkdMin) {
      return {
        label: `Zona Aman Top 3× SKB (${data.skb.targetSkdMin}–${data.skb.targetSkdMax})`,
        cls: "text-emerald-700",
      };
    }
    if (skdScore >= data.skb.targetSkdMin - 25) {
      return {
        label: `Perbatasan · butuh +${data.skb.targetSkdMin - skdScore} poin ke zona aman`,
        cls: "text-amber-700",
      };
    }
    return {
      label: `Masih Rawan · target aman ${data.skb.targetSkdMin}–${data.skb.targetSkdMax}`,
      cls: "text-[#DC2626]",
    };
  }, [skdScore, data.skb.targetSkdMin, data.skb.targetSkdMax]);

  const instShort = data.instansi.singkatan || data.instansi.nama;
  const kuotaFormasi = Math.max(1, Math.round(data.skb.slotSkb / 3));
  const firstTren = data.instansi.tren.length >= 2 ? data.instansi.tren[0] : null;
  const lastTren = data.instansi.tren.length >= 2 ? data.instansi.tren[data.instansi.tren.length - 1] : null;
  const projInstansiPelamar =
    !data.instansi.pendaftaranTutup &&
    data.instansi.sisaHariTutup > 0 &&
    data.instansi.proyeksiRasioTutup !== null &&
    data.instansi.totalKuota > 0
      ? Math.round(data.instansi.proyeksiRasioTutup * data.instansi.totalKuota)
      : null;

  return (
    <section
      aria-labelledby="prediksi-persaingan-heading"
      className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white shadow-[0_2px_12px_-6px_rgba(15,23,42,0.06)]"
    >
      {/* Header Bersih & Modern */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-slate-100 px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h2 id="prediksi-persaingan-heading" className="text-[15px] font-bold tracking-[-0.02em] text-ink">
            Analisis Persaingan &amp; Data Pelamar
          </h2>
          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${z.pill}`}>
            {z.label}
          </span>
        </div>
        <span className="text-[11.5px] font-medium text-slate-500 tabular-nums">
          Data BKN · {data.updatedLabel}
        </span>
      </div>

      {/* Isi Kartu */}
      <div>
        {/* 3 Tab Ringkas — Mobile Scrollable Tanpa Scrollbar Kasar */}
        <div
          role="tablist"
          aria-label="Tampilan analisis persaingan"
          className="flex items-center gap-1 overflow-x-auto whitespace-nowrap border-b border-[#F0F0F3] bg-[#FAFAFB] px-3 pt-1.5 [scrollbar-width:none] sm:px-5 [&::-webkit-scrollbar]:hidden"
        >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "ringkasan"}
          onClick={() => setTab("ringkasan")}
          className={`min-h-[42px] border-b-2 px-3 py-2 text-[12.5px] font-semibold transition-colors ${
            tab === "ringkasan"
              ? "border-[#DC2626] text-ink"
              : "border-transparent text-muted hover:text-ink"
          }`}
        >
          Ringkasan
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === "faktor"}
          onClick={() => setTab("faktor")}
          className={`min-h-[42px] border-b-2 px-3 py-2 text-[12.5px] font-semibold transition-colors ${
            tab === "faktor"
              ? "border-[#DC2626] text-ink"
              : "border-transparent text-muted hover:text-ink"
          }`}
        >
          Kenapa Segini?{" "}
          {data.faktor.length > 0 && (
            <span className="text-[11.5px] font-medium text-muted tabular-nums">({data.faktor.length})</span>
          )}
        </button>

        {data.alternatif.length > 0 && (
          <button
            type="button"
            role="tab"
            aria-selected={tab === "alternatif"}
            onClick={() => setTab("alternatif")}
            className={`min-h-[42px] border-b-2 px-3 py-2 text-[12.5px] font-semibold transition-colors ${
              tab === "alternatif"
                ? "border-[#DC2626] text-ink"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            Alternatif Lebih Longgar{" "}
            <span className="text-[11.5px] font-semibold text-emerald-700 tabular-nums">({data.alternatif.length})</span>
          </button>
        )}
      </div>

      {/* TAB 1: RINGKASAN (SUPER SIMPEL & BERSIH) */}
      {tab === "ringkasan" && (
        <div className="space-y-4 p-4 sm:p-5">
          {/* Ringkasan Lugas 1 Kalimat */}
          <p className="text-[13.5px] leading-relaxed text-slate-700">{data.ringkasan}</p>

          {/* Hero Strip 2 Kolom — Angka pakai font utama Plus Jakarta Sans (tabular-nums) */}
          {hasRange ? (
            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/90 bg-[#F8FAFC] p-4 sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-slate-200/80">
              {/* Kiri: Estimasi Formasi Ini */}
              <div className="space-y-1.5 sm:pr-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-muted">
                    Estimasi Formasi Ini
                  </span>
                  <span className={`text-[11px] font-bold ${stab.text}`}>{stab.label}</span>
                </div>
                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                  <span className={`text-[22px] font-extrabold leading-none tracking-[-0.03em] tabular-nums sm:text-[26px] ${z.text}`}>
                    {num(data.estimasi.pelamarMin!)}–{num(data.estimasi.pelamarMax!)}
                  </span>
                  <span className="text-[12.5px] font-semibold text-slate-600 sm:text-[13px]">pelamar</span>
                </div>
                <p className="text-[12.5px] text-slate-600 tabular-nums">
                  {kuotaFormasi > 1 ? (
                    <>
                      ~<strong className="font-bold text-ink">
                        {fmtOrang(data.estimasi.rasioMin!)}–{fmtOrang(data.estimasi.rasioMax!)}
                      </strong>{" "}
                      orang / kursi
                    </>
                  ) : (
                    <>
                      Peluang lulus{" "}
                      <strong className="font-bold text-ink">
                        ~{fmtPeluangRange(data.estimasi.rasioMin!, data.estimasi.rasioMax!)}
                      </strong>
                    </>
                  )}
                  {data.estimasi.pelamarSubmitMid !== null && (
                    <span className="text-muted">
                      {" "}· ~<strong className="font-semibold text-slate-700">{num(data.estimasi.pelamarSubmitMid)}</strong> sudah submit
                    </span>
                  )}
                </p>
              </div>

              {/* Kanan: Basis Resmi BKN Instansi + Logo */}
              <div className="space-y-1.5 border-t border-slate-200/80 pt-3.5 sm:border-t-0 sm:pl-5 sm:pt-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <InstansiLogo
                      nama={data.instansi.nama}
                      logo={data.instansi.logo}
                      singkatan={instShort}
                      size={18}
                    />
                    <span className="truncate text-[11px] font-semibold uppercase tracking-[0.04em] text-muted">
                      Resmi BKN · {instShort}
                    </span>
                  </div>
                  <span className={`shrink-0 text-[11px] font-bold ${mom.text}`}>{mom.label}</span>
                </div>
                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                  <span className="text-[22px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums sm:text-[26px]">
                    {num(data.instansi.pelamar!)}
                  </span>
                  <span className="text-[12.5px] font-semibold text-slate-600 sm:text-[13px]">pelamar</span>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[12.5px] text-slate-600 tabular-nums">
                    <span>
                      ~<strong className="font-bold text-ink">{fmtOrang(data.instansi.rasio!)}</strong> orang / kursi
                      {data.instansi.deltaRatio !== null && data.instansi.deltaRatio >= 0.5 && (
                        <span className="ml-1 text-[11.5px] font-semibold text-[#DC2626]">
                          (+{fmtOrang(data.instansi.deltaRatio)})
                        </span>
                      )}
                    </span>
                    {data.instansi.persenSubmit !== null && (
                      <span className="text-[12px] text-muted">
                        Submit <strong className="font-bold text-ink">{fmtDec(data.instansi.persenSubmit)}%</strong>
                      </span>
                    )}
                  </div>
                  {data.instansi.persenSubmit !== null && (
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                      <div
                        className="h-full rounded-full bg-slate-800"
                        style={{ width: `${Math.min(100, Math.max(4, data.instansi.persenSubmit))}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-muted">
                  Indeks Struktural Formasi
                </span>
                <span className="text-[13.5px] font-bold text-ink tabular-nums">
                  {fmtDec(data.estimasi.indeksStruktural)}× basis normal
                </span>
              </div>
              <p className="mt-1 text-[12.5px] text-slate-600">
                Statistik pelamar resmi BKN untuk instansi ini belum tersedia di rilis terbaru. Cek tab <strong>Kenapa Segini?</strong> untuk melihat faktor keketatan &amp; simulasi skor SKD.
              </p>
            </div>
          )}

          {/* Spektrum Posisi Visual dalam Instansi */}
          {data.estimasi.jumlahFormasiSeinstansi > 1 && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                <span className="text-slate-600">
                  Posisi dibanding <strong className="font-semibold text-ink tabular-nums">{num(data.estimasi.jumlahFormasiSeinstansi)}</strong> formasi di {instShort}
                </span>
                <span className="font-bold text-ink tabular-nums">
                  Lebih longgar dari {data.estimasi.lebihLonggarDariPersen}% formasi
                </span>
              </div>
              <div className="relative h-2 w-full rounded-full bg-gradient-to-r from-emerald-500/30 via-amber-400/35 to-red-500/45">
                <span
                  aria-hidden
                  style={{ left: `${spectrumLeftPct}%` }}
                  className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-ink shadow-sm"
                />
              </div>
              <div className="flex justify-between text-[10.5px] font-medium text-muted">
                <span>Paling Longgar</span>
                <span>Rata-rata</span>
                <span>Paling Ketat</span>
              </div>
            </div>
          )}

          {/* Strip Arah Tren Ringkas (Tanpa Grafik Batang yang Ramai) */}
          {firstTren && lastTren && (
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-xl border border-slate-200/75 bg-[#FAFAFB] px-3.5 py-2.5 text-[12px] text-slate-600 tabular-nums">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-semibold text-ink">Arah tren {instShort}:</span>
                <span>
                  {num(firstTren.pelamar)} <span className="text-muted">({firstTren.shortLabel})</span>
                </span>
                <span aria-hidden className="text-slate-400">→</span>
                <strong className="font-bold text-ink">
                  {num(lastTren.pelamar)} <span className="font-normal text-muted">({lastTren.shortLabel})</span>
                </strong>
                {projInstansiPelamar !== null && (
                  <>
                    <span aria-hidden className="text-slate-400">→</span>
                    <span className="font-semibold text-[#DC2626]">
                      ~{num(projInstansiPelamar)} <span className="font-normal text-muted">(est. H-0)</span>
                    </span>
                  </>
                )}
              </div>
              {data.instansi.velocityHarian !== null && (
                <span className="text-[11.5px] font-medium text-muted">
                  Laju ~+{num(data.instansi.velocityHarian)}/hari
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: KENAPA SEGINI? (2 KOLOM FAKTOR + SIMULASI LOLOS SKB) */}
      {tab === "faktor" && (
        <div className="space-y-4 p-4 sm:p-5">
          {/* Simulasi Cepat Lolos SKB (Kompak) */}
          <div className="space-y-2 rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-3 py-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-[11.5px]">
              <div className="text-slate-600 tabular-nums">
                <span className="font-semibold text-ink">Simulasi SKB</span> ·{" "}
                <strong className="font-bold text-ink">{num(data.skb.slotSkb)} besar</strong>{" "}
                <span className="text-muted">
                  (3× kuota{data.skb.peluangLolosSkbPct !== null ? ` · ~${fmtDec(data.skb.peluangLolosSkbPct)}% pelamar` : ""})
                </span>
              </div>
              <span className={`font-bold ${skdVerdict.cls}`}>{skdVerdict.label}</span>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-2.5">
                <label htmlFor="skd-sim-slider" className="sr-only">
                  Geser target skor SKD
                </label>
                <input
                  id="skd-sim-slider"
                  type="range"
                  min={310}
                  max={500}
                  step={5}
                  value={skdScore}
                  onChange={(e) => setSkdScore(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-[#DC2626]"
                />
                <span className="w-[70px] shrink-0 text-right text-[13px] font-bold text-ink tabular-nums">
                  {skdScore} <span className="text-[10.5px] font-normal text-muted">/ 550</span>
                </span>
              </div>

              <Link
                href="/tryout"
                className="inline-flex min-h-[34px] w-full shrink-0 items-center justify-center gap-1 rounded-lg bg-ink px-3 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-slate-800 sm:w-auto"
              >
                Uji Tryout CAT
                <ArrowUpRight aria-hidden className="size-3" />
              </Link>
            </div>
          </div>

          {/* 2 Kolom Faktor: Meringankan vs Memperketat */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2 rounded-2xl border border-slate-200/80 bg-[#FAFAFB] p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.04em] text-emerald-700">
                ↓ Faktor Meringankan ({faktorRingan.length})
              </p>
              {faktorRingan.length > 0 ? (
                <ul className="space-y-2">
                  {faktorRingan.map((item) => (
                    <li key={item.id} className="rounded-xl border border-slate-200/75 bg-white px-3 py-2.5">
                      <p className="text-[12.5px] font-semibold text-ink">{item.label}</p>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-muted">{item.alasan}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12px] text-muted">Tidak ada faktor penyaring khusus yang meringankan kepadatan.</p>
              )}
            </div>

            <div className="space-y-2 rounded-2xl border border-slate-200/80 bg-[#FAFAFB] p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#DC2626]">
                ↑ Faktor Memperketat ({faktorKetat.length})
              </p>
              {faktorKetat.length > 0 ? (
                <ul className="space-y-2">
                  {faktorKetat.map((item) => (
                    <li key={item.id} className="rounded-xl border border-slate-200/75 bg-white px-3 py-2.5">
                      <p className="text-[12.5px] font-semibold text-ink">{item.label}</p>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-muted">{item.alasan}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12px] text-muted">Tidak ada faktor struktural utama yang memperketat persaingan.</p>
              )}
            </div>
          </div>

          <p className="rounded-xl border border-slate-200/70 bg-[#FAFAFB] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-muted">
            <strong className="font-semibold text-slate-700">Transparansi perhitungan:</strong> BKN hanya merilis jumlah
            pelamar resmi per instansi, bukan per formasi. Portal CPNS mengalokasikan total pelamar resmi BKN secara
            proporsional (<em>Gravity Allocation Model</em>, zero-sum) berdasarkan jenjang pendidikan, kuota, lebar &amp;
            populasi prodi, syarat penyaring (TOEFL/STR/fisik/IPK), jalur formasi, lokasi, serta gaji dengan rentang{" "}
            <strong className="font-semibold text-slate-700 tabular-nums">±{data.estimasi.marginPersen}%</strong>. Angka
            otomatis berubah setiap data BKN diperbarui.
          </p>
        </div>
      )}

      {/* TAB 3: ALTERNATIF LEBIH LONGGAR (LINTAS INSTANSI) */}
      {tab === "alternatif" && data.alternatif.length > 0 && (
        <div className="space-y-3 p-4 sm:p-5">
          <p className="text-[12.5px] text-slate-600">
            Formasi lintas instansi yang cocok dengan prodi &amp; jenjangmu, sudah disaring dari syarat fisik/STR yang tidak relevan.
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {data.alternatif.map((alt) => (
              <Link
                key={alt.id}
                href={`/formasi/${alt.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-[#FAFAFB] p-3.5 transition-colors hover:border-emerald-300 hover:bg-emerald-50/35"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <InstansiLogo
                        nama={alt.instansi}
                        logo={alt.instansiLogo}
                        singkatan={alt.instansiSingkatan || alt.instansi}
                        size={18}
                      />
                      <span className="truncate text-[10.5px] font-semibold uppercase text-muted">
                        {alt.instansiSingkatan || alt.instansi}
                      </span>
                    </div>
                    <span className="shrink-0 text-[11.5px] font-bold text-emerald-700 tabular-nums">
                      ~{fmtOrang(alt.estRasioMin)}–{fmtOrang(alt.estRasioMax)}/kursi
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[13px] font-semibold leading-snug text-ink group-hover:text-emerald-800">
                    {prettyJabatan(alt.jabatan)}
                  </p>
                </div>
                <p className="mt-2.5 truncate border-t border-slate-200/70 pt-2 text-[11.5px] text-muted tabular-nums">
                  <strong className="font-bold text-ink">
                    ~{num(alt.estPelamarMin)}–{num(alt.estPelamarMax)}
                  </strong>{" "}
                  pel · {num(alt.kuota)} kuota
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}
      {/* Disclaimer Kuning Transparan (Selalu Terlihat di Bawah Kartu Putih) */}
      <div className="flex items-start gap-2.5 border-t border-amber-200/80 bg-amber-50/75 px-4 py-2.5 text-[11.5px] leading-snug text-amber-900 sm:px-5">
        <AlertCircle aria-hidden className="mt-0.5 size-3.5 shrink-0 text-amber-600" />
        <p>
          <strong className="font-semibold">Disclaimer:</strong> Angka per formasi adalah{" "}
          <strong>estimasi/prediksi model</strong> dari data resmi tingkat instansi BKN —{" "}
          <strong>bukan data pelamar resmi per formasi</strong>. Gunakan sebagai bahan pertimbangan, bukan patokan mutlak.
        </p>
      </div>
      </div>
    </section>
  );
}
