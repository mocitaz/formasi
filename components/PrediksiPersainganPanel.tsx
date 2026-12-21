"use client";

import { ArrowDownRight, ArrowUpRight, Info } from "lucide-react";
import { InstansiLogo } from "@/components/InstansiLogo";
import { num } from "@/lib/format";
import type { PrediksiPersaingan, ZonaPersaingan } from "@/lib/prediksi-formasi";

const ZONA_STYLE: Record<ZonaPersaingan, { label: string; text: string; pill: string }> = {
  LONGGAR: { label: "Longgar · Peluang Besar", text: "text-[#0F766E]", pill: "bg-[#0D9488] text-white" },
  SEDANG: { label: "Persaingan Sedang", text: "text-[#1D4ED8]", pill: "bg-[#2563EB] text-white" },
  KETAT: { label: "Persaingan Ketat", text: "text-[#B45309]", pill: "bg-[#D97706] text-white" },
  SANGAT_KETAT: { label: "Sangat Ketat", text: "text-[#DC2626]", pill: "bg-[#DC2626] text-white" },
};

function fmtDec(v: number) {
  return v.toFixed(1).replace(".", ",");
}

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
  const z = ZONA_STYLE[data.estimasi.zona];
  const hasRange = data.hasBknData && data.estimasi.pelamarMin !== null && data.estimasi.pelamarMax !== null;
  const instShort = data.instansi.singkatan || data.instansi.nama;
  const kuotaFormasi = Math.max(1, Math.round(data.skb.slotSkb / 3));

  return (
    <section
      aria-labelledby="prediksi-persaingan-heading"
      className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white shadow-[0_2px_12px_-6px_rgba(15,23,42,0.05)]"
    >
      {/* 1. Header 1 Baris Bersih */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="prediksi-persaingan-heading" className="text-[14px] font-bold tracking-[-0.02em] text-ink">
            Analisis Persaingan &amp; Data Pelamar
          </h2>
          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${z.pill}`}>
            {z.label}
          </span>
        </div>
        <span className="text-[11px] font-medium text-slate-400 tabular-nums">
          Data BKN · {data.updatedLabel}
        </span>
      </div>

      {/* 2. 4 Kolom Angka Inti (Flat Hairline) */}
      {hasRange ? (
        <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 border-b border-slate-100 lg:grid-cols-4 lg:divide-y-0">
          <div className="p-3.5 sm:px-5 sm:py-4">
            <p className="text-[11px] font-medium text-slate-500">Est. Pelamar Formasi</p>
            <p className={`mt-1 text-[18px] font-extrabold leading-none tracking-[-0.03em] tabular-nums sm:text-[21px] ${z.text}`}>
              {num(data.estimasi.pelamarMin!)}–{num(data.estimasi.pelamarMax!)}
            </p>
            <p className="mt-1.5 truncate text-[11px] text-slate-500 tabular-nums">
              {kuotaFormasi > 1
                ? `~${fmtOrang(data.estimasi.rasioMin!)}–${fmtOrang(data.estimasi.rasioMax!)} org/kursi`
                : `Peluang ~${fmtPeluangRange(data.estimasi.rasioMin!, data.estimasi.rasioMax!)}`}
            </p>
          </div>

          <div className="p-3.5 sm:px-5 sm:py-4">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <InstansiLogo nama={data.instansi.nama} logo={data.instansi.logo} singkatan={instShort} size={15} />
              <span className="truncate">Resmi {instShort}</span>
            </div>
            <p className="mt-1 text-[18px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums sm:text-[21px]">
              {num(data.instansi.pelamar!)}
            </p>
            <p className="mt-1.5 truncate text-[11px] text-slate-500 tabular-nums">
              ~{fmtOrang(data.instansi.rasio!)}/kursi
              {data.instansi.persenSubmit !== null && ` · ${fmtDec(data.instansi.persenSubmit)}% submit`}
            </p>
          </div>

          <div className="p-3.5 sm:px-5 sm:py-4">
            <p className="text-[11px] font-medium text-slate-500">Skor Aman SKD</p>
            <p className="mt-1 text-[18px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums sm:text-[21px]">
              {data.skb.targetSkdMin}–{data.skb.targetSkdMax}
            </p>
            <p className="mt-1.5 truncate text-[11px] text-slate-500 tabular-nums">
              Top {num(data.skb.slotSkb)} lolos SKB (3×)
            </p>
          </div>

          <div className="p-3.5 sm:px-5 sm:py-4">
            <p className="text-[11px] font-medium text-slate-500">Posisi di {instShort}</p>
            <p className="mt-1 text-[18px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums sm:text-[21px]">
              {data.estimasi.lebihLonggarDariPersen}%
            </p>
            <p className="mt-1.5 truncate text-[11px] text-slate-500 tabular-nums">
              Lebih longgar · {num(data.estimasi.jumlahFormasiSeinstansi)} formasi
            </p>
          </div>
        </div>
      ) : (
        <div className="border-b border-slate-100 px-4 py-3 text-[12.5px] text-slate-600 sm:px-5">
          Data pelamar resmi BKN untuk instansi ini belum dirilis. Indeks keketatan formasi:{" "}
          <strong className="font-bold text-ink tabular-nums">{fmtDec(data.estimasi.indeksStruktural)}×</strong>.
        </div>
      )}

      {/* 3. Ringkasan 1 Baris + Faktor Penentu */}
      <div className="flex flex-col gap-2.5 px-4 py-3.5 sm:px-5">
        <p className="text-[12.5px] leading-relaxed text-slate-700">{data.ringkasan}</p>
        {data.faktor.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {data.faktor.map((item) => {
              const ringan = item.arah === "meringankan";
              return (
                <span
                  key={item.id}
                  title={item.alasan}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11.5px] font-semibold ${
                    ringan
                      ? "bg-teal-50/80 text-[#0F766E] ring-1 ring-teal-200/70"
                      : "bg-amber-50/80 text-[#B45309] ring-1 ring-amber-200/70"
                  }`}
                >
                  {ringan ? (
                    <ArrowDownRight aria-hidden className="size-3 shrink-0" />
                  ) : (
                    <ArrowUpRight aria-hidden className="size-3 shrink-0" />
                  )}
                  <span>{item.label}</span>
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Footer Tipis */}
      <div className="flex items-center gap-1.5 border-t border-slate-100 bg-[#FAFBFD] px-4 py-2 text-[11px] text-slate-400 sm:px-5">
        <Info aria-hidden className="size-3 shrink-0" />
        <span>
          Estimasi per formasi dihitung proporsional (±{data.estimasi.marginPersen}%) dari data pelamar resmi instansi BKN.
        </span>
      </div>
    </section>
  );
}
