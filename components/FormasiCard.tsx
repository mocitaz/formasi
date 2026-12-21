import Link from "next/link";
import { Info, MapPin } from "lucide-react";
import type { CardFormasi } from "@/lib/card";
import { gajiRange, jenjangLabel, num } from "@/lib/format";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { formatIpk } from "@/lib/syarat";
import { InstansiLogo } from "./InstansiLogo";

type Props = {
  f: CardFormasi;
  highlight?: Set<string> | string[]; // slug prodi yang cocok dengan pencarian
  wildcardHit?: boolean;
  viaJobdesc?: boolean;
  /** Baris di dalam kontainer tanpa padding (halaman Cari & Panel): beri padding & hover sendiri. */
  inset?: boolean;
  /** Tampilan kartu 3-kolom modern (digunakan di grid /cari). */
  variant?: "row" | "card";
};

const jenisLabel = (s: string) => (s === "UMUM" ? null : titleCase(s));

function rasioBadge(
  rasio?: number | null,
): { label: string; cls: string; accentText: string; tip: string } | null {
  if (rasio == null || !Number.isFinite(rasio)) return null;
  const tip = `Estimasi rasio BKN instansi ~${rasio >= 10 ? Math.round(rasio) : rasio.toFixed(1).replace(".", ",")} org/kursi`;
  if (rasio < 15) {
    return { label: "Longgar", cls: "bg-[#0D9488] text-white", accentText: "text-[#0F766E]", tip };
  }
  if (rasio < 40) {
    return { label: "Sedang", cls: "bg-[#2563EB] text-white", accentText: "text-[#1D4ED8]", tip };
  }
  if (rasio < 80) {
    return { label: "Ketat", cls: "bg-[#D97706] text-white", accentText: "text-[#B45309]", tip };
  }
  return { label: "Sangat ketat", cls: "bg-[#DC2626] text-white", accentText: "text-[#DC2626]", tip };
}

function compactLokasi(raw: string): string {
  const s = raw.trim();
  if (s.length <= 46) return s;
  // Ringkas awalan panjang agar nama daerah/wilayah langsung terbaca jelas di 1 baris
  const cleaned = s
    .replace(/^Balai Penegakan Hukum Kehutanan\s+/i, "Gakkum ")
    .replace(/^Balai Pengelolaan Daerah Aliran Sungai\s+/i, "BPDAS ")
    .replace(/^Balai Konservasi Sumber Daya Alam\s+/i, "BKSDA ")
    .replace(/^Balai Besar Konservasi Sumber Daya Alam\s+/i, "BBKSDA ")
    .replace(/^Balai Besar Taman Nasional\s+/i, "BBTN ")
    .replace(/^Balai Taman Nasional\s+/i, "BTN ")
    .replace(/^Kantor Wilayah Kementerian\s+/i, "Kanwil ")
    .replace(/^Kantor Wilayah\s+/i, "Kanwil ")
    .replace(/\bSeksi Wilayah\b/gi, "Seksi");
  return cleaned;
}

type EstReason = { text: string; tone: "up" | "down" | "neutral" };

function buildEstPelamarReasons(
  f: CardFormasi,
  prodiCount: number,
  instansiLabel: string,
  gaji: string | null,
): EstReason[] {
  const reasons: EstReason[] = [];

  if (f.terbuka.length > 0) {
    reasons.push({
      tone: "up",
      text: `Terbuka semua jurusan ${f.terbuka.map(jenjangLabel).join("/")} — kolam pendaftar sangat luas.`,
    });
  } else if (prodiCount === 1) {
    reasons.push({
      tone: "down",
      text: "Khusus 1 prodi — menyaring pesaing alami, pelamar riil bisa lebih rendah.",
    });
  } else if (prodiCount >= 15) {
    reasons.push({
      tone: "up",
      text: `Menerima ${prodiCount} prodi sekaligus — perebutan lintas jurusan lebih ramai.`,
    });
  } else if (prodiCount > 1 && prodiCount <= 3) {
    reasons.push({
      tone: "down",
      text: `Hanya ${prodiCount} prodi yang diterima — persaingan lebih terseleksi.`,
    });
  }

  if (f.jumlah >= 500) {
    reasons.push({
      tone: "neutral",
      text: `Kuota besar (${num(f.jumlah)} kursi) menyerap porsi pelamar terbesar di ${instansiLabel}.`,
    });
  } else if (f.jumlah >= 50) {
    reasons.push({
      tone: "neutral",
      text: `Kuota cukup besar (${num(f.jumlah)} kursi) membuat total pendaftar ikut tinggi.`,
    });
  } else if (f.jumlah <= 3) {
    reasons.push({
      tone: "up",
      text: `Kuota terbatas (${num(f.jumlah)} kursi) — volume kecil tapi tiap kursi tetap ketat.`,
    });
  }

  if (f.butuhStr) {
    reasons.push({
      tone: "down",
      text: "Wajib STR menyaring pelamar umum sehingga pesaing riil lebih spesifik.",
    });
  } else if (f.jenis !== "UMUM") {
    reasons.push({
      tone: "down",
      text: `Jalur ${titleCase(f.jenis)} — hanya bersaing sesama pelamar jalur khusus.`,
    });
  } else if (f.ipkMin != null && f.ipkMin >= 3.25) {
    reasons.push({
      tone: "down",
      text: `Syarat IPK ≥${formatIpk(f.ipkMin)} ikut menyaring sebagian pendaftar.`,
    });
  } else if (gaji && f.gaji[1] != null && f.gaji[1] >= 9_000_000) {
    reasons.push({
      tone: "up",
      text: `Gaji tinggi (${gaji}) biasanya memicu lonjakan peminat.`,
    });
  }

  return reasons.slice(0, 3);
}

function buildRasioReason(rasio: number, instansiLabel: string): string {
  if (rasio < 15) {
    return `Zona longgar: kuota ${instansiLabel} sangat besar dibanding total pelamar BKN-nya.`;
  }
  if (rasio < 40) {
    return `Persaingan sedang: jumlah pelamar dan kuota ${instansiLabel} masih relatif seimbang.`;
  }
  if (rasio < 80) {
    return `Persaingan ketat: peminat ${instansiLabel} jauh melampaui kuota yang tersedia.`;
  }
  return `Sangat ketat: instansi favorit dengan kuota terbatas, butuh skor SKD tinggi agar aman.`;
}

function fmtPeluangPct(rasio: number): string {
  const pct = Math.min(100, 100 / Math.max(1, rasio));
  if (pct >= 10) return `${Math.round(pct)}%`;
  if (pct >= 1) return `${pct.toFixed(1).replace(".", ",")}%`;
  return "<1%";
}

/** Baris atau kartu formasi dengan badge rasio BKN, gaji, syarat ringkas, dan kuota. */
export function FormasiCard({ f, highlight, wildcardHit, viaJobdesc, inset, variant = "row" }: Props) {
  const prodi = f.terbuka.includes("SLTA") ? f.prodi.filter((p) => !/sederajat/.test(p.slug)) : f.prodi;
  const gaji = gajiRange(...f.gaji);
  const jenis = jenisLabel(f.jenis);
  const rasio = rasioBadge(f.rasio);

  const hlSet = highlight instanceof Set ? highlight : highlight?.length ? new Set(highlight) : null;
  const matchedProdi = hlSet && !wildcardHit ? f.prodi.find((p) => hlSet.has(p.slug)) : null;

  const prodiInfo =
    f.terbuka.length > 0
      ? { label: `Semua ${f.terbuka.map(jenjangLabel).join("/")}`, cls: "bg-red-50 text-[#B91C1C]" }
      : prodi.length === 1
        ? { label: "Khusus 1 prodi", cls: "bg-slate-100 text-slate-700" }
        : prodi.length > 1 && prodi.length <= 3
          ? { label: `Eksklusif · ${prodi.length} prodi`, cls: "bg-sky-50 text-sky-700" }
          : prodi.length >= 15
            ? { label: `${prodi.length} prodi`, cls: "bg-amber-50 text-amber-800" }
            : prodi.length > 0
              ? { label: `${prodi.length} prodi`, cls: "bg-[#F5F5F7] text-slate-600" }
              : null;

  const instansiLabel = /kependudukan\s+dan\s+pembangunan\s+keluarga/i.test(f.instansi.nama)
    ? "Kemendukbangga / BKKBN"
    : f.instansi.nama.length > 34 && f.instansi.singkatan && f.instansi.singkatan.length >= 4
      ? f.instansi.singkatan
      : f.instansi.nama;

  if (variant === "card") {
    const usiaText =
      f.usia[0] != null && f.usia[1] != null
        ? `${f.usia[0]}–${f.usia[1]} th`
        : f.usia[1] != null
          ? `Maks ${f.usia[1]} th`
          : null;
    const estPelamar = f.rasio != null && Number.isFinite(f.rasio) ? Math.max(f.jumlah, Math.round(f.jumlah * f.rasio)) : null;
    const slotSkb = f.jumlah * 3;
    const lokasiShort = compactLokasi(f.lokasi);

    const ratioText =
      f.rasio != null && Number.isFinite(f.rasio)
        ? f.rasio >= 10
          ? `1:${Math.round(f.rasio)}`
          : `1:${f.rasio.toFixed(1).replace(".", ",")}`
        : null;

    const estReasons = estPelamar ? buildEstPelamarReasons(f, prodi.length, instansiLabel, gaji) : [];
    const rasioReason = f.rasio != null && Number.isFinite(f.rasio) ? buildRasioReason(f.rasio, instansiLabel) : null;
    const rasioNumLabel =
      f.rasio != null && Number.isFinite(f.rasio)
        ? f.rasio >= 10
          ? num(Math.round(f.rasio))
          : f.rasio.toFixed(1).replace(".", ",")
        : null;

    return (
      <article className="group relative flex h-full flex-col rounded-[20px] border border-slate-200/85 bg-white shadow-[0_2px_10px_-6px_rgba(15,23,42,0.06)] transition-all duration-200 hover:z-30 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-[#FAFAFB] hover:shadow-[0_18px_36px_-22px_rgba(15,23,42,0.16)]">
        {/* Body Fit & Proporsional */}
        <div className="flex flex-1 flex-col px-3.5 pb-3 pt-3 sm:px-4 sm:pb-3.5 sm:pt-3.5">
          {/* Header: Logo + Instansi di kiri; Badge Peluang + Kuota Besar di kanan atas */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#F8FAFC] ring-1 ring-slate-200/75">
                  <InstansiLogo
                    nama={f.instansi.nama}
                    logo={f.instansi.logo}
                    singkatan={f.instansi.singkatan}
                    size={22}
                  />
                </span>
                <span className="truncate text-[12px] font-semibold text-slate-600" title={f.instansi.nama}>
                  {instansiLabel}
                </span>
              </div>

              {/* Judul Jabatan */}
              <h3 className="mt-2.5 truncate text-[15.5px] font-bold leading-snug tracking-[-0.02em] text-ink transition-colors group-hover:text-[#DC2626]">
                <Link href={`/formasi/${f.id}`} prefetch={false} className="after:absolute after:inset-0">
                  {prettyJabatan(f.jabatan)}
                </Link>
              </h3>
            </div>

            {/* Kanan Atas: Badge Peluang + Kuota Besar */}
            <div className="flex shrink-0 flex-col items-end">
              {rasio && (
                <span
                  title={rasio.tip}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold leading-tight tracking-[0.02em] ${rasio.cls}`}
                >
                  {rasio.label}
                </span>
              )}
              <div className="mt-1.5 text-right leading-none">
                <span className="text-[20px] font-extrabold tracking-[-0.03em] text-ink tabular-nums">
                  {num(f.jumlah)}
                </span>
                <span className="mt-0.5 block text-[10px] font-medium text-slate-400">kuota</span>
              </div>
            </div>
          </div>

          {/* Lokasi Penempatan (1 baris sejajar, nama daerah jelas & tegas) */}
          <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-slate-600" title={f.lokasi}>
            <MapPin aria-hidden className="size-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{lokasiShort}</span>
          </p>

          {/* Chip Informasi Penting */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {prodiInfo && (
              <span className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${prodiInfo.cls}`}>
                {matchedProdi ? matchedProdi.label : prodiInfo.label}
              </span>
            )}
            {jenis && (
              <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                {jenis}
              </span>
            )}
            {f.ipkMin != null && (
              <span className="rounded-lg bg-[#F5F5F7] px-2 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
                IPK ≥{formatIpk(f.ipkMin)}
              </span>
            )}
            {usiaText && (
              <span className="rounded-lg bg-[#F5F5F7] px-2 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums">
                {usiaText}
              </span>
            )}
            {f.butuhStr && (
              <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                STR
              </span>
            )}
            {f.disabilitas && (
              <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                Disabilitas
              </span>
            )}
            {viaJobdesc && (
              <span className="rounded-lg bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
                Cocok tugas
              </span>
            )}
          </div>
        </div>

        {/* Footer Band 3 Kolom Simetris: Gaji · Est. Pelamar · Rasio / Slot SKB */}
        <div className="grid grid-cols-3 items-center divide-x divide-slate-200/75 rounded-b-[20px] border-t border-slate-100 bg-[#FAFBFD] py-2.5">
          <div className="min-w-0 px-2.5 sm:px-3.5">
            <p className="text-[9px] font-semibold uppercase tracking-[0.04em] text-slate-400 sm:text-[9.5px]">Gaji</p>
            <p className="mt-0.5 truncate text-[11.5px] font-bold text-ink tabular-nums sm:text-[12.5px]">
              {gaji ?? "Sesuai instansi"}
            </p>
          </div>

          <div className={`min-w-0 px-2.5 sm:px-3.5 ${estPelamar ? "group/est relative z-10 sm:cursor-help" : ""}`}>
            <p className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.04em] text-slate-400 sm:text-[9.5px]">
              <span className="truncate">{estPelamar ? "Est. Pelamar" : "Slot SKB"}</span>
              {estPelamar && <Info aria-hidden className="hidden size-2.5 shrink-0 text-slate-400 transition-colors group-hover/est:text-ink sm:inline" />}
            </p>
            <p className="mt-0.5 truncate text-[11.5px] font-bold text-ink tabular-nums sm:text-[12.5px]">
              {estPelamar ? `~${num(estPelamar)}` : `${num(slotSkb)} org`}
            </p>

            {estPelamar && ratioText && (
              <div
                role="tooltip"
                className="pointer-events-none invisible absolute top-full left-1/2 z-50 mt-2.5 hidden w-[264px] -translate-x-1/2 -translate-y-1 rounded-xl border border-slate-200/95 bg-white p-3 text-left opacity-0 shadow-[0_14px_34px_-12px_rgba(15,23,42,0.22)] transition-all duration-150 group-hover/est:visible group-hover/est:translate-y-0 group-hover/est:opacity-100 sm:block"
              >
                <span aria-hidden className="absolute -top-1.5 left-1/2 size-2.5 -translate-x-1/2 rotate-45 border-l border-t border-slate-200/95 bg-white" />
                <p className="text-[11px] font-bold text-ink">Kenapa estimasi ~{num(estPelamar)} pelamar?</p>
                <p className="mt-1 text-[11px] leading-snug text-slate-600 tabular-nums">
                  Dihitung dari <strong className="font-semibold text-ink">{num(f.jumlah)} kuota</strong> × rasio BKN{" "}
                  {instansiLabel} (<strong className="font-semibold text-ink">{ratioText}</strong>).
                </p>
                {estReasons.length > 0 && (
                  <ul className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-[11px] leading-snug text-slate-600">
                    {estReasons.map((reason) => (
                      <li key={reason.text} className="flex items-start gap-1.5">
                        <span aria-hidden className="mt-1.5 size-1 shrink-0 rounded-full bg-slate-400" />
                        <span>{reason.text}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className={`min-w-0 px-2.5 sm:px-3.5 ${ratioText ? "group/rasio relative z-10 sm:cursor-help" : ""}`}>
            <p className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.04em] text-slate-400 sm:text-[9.5px]">
              <span className="truncate">{ratioText ? "Rasio BKN" : "Tahap SKB"}</span>
              {ratioText && <Info aria-hidden className="hidden size-2.5 shrink-0 text-slate-400 transition-colors group-hover/rasio:text-ink sm:inline" />}
            </p>
            <p className={`mt-0.5 truncate text-[11.5px] font-bold tabular-nums sm:text-[12.5px] ${ratioText && rasio ? rasio.accentText : "text-ink"}`}>
              {ratioText ?? `Top ${num(slotSkb)}`}
            </p>

            {ratioText && rasioReason && rasioNumLabel && f.rasio != null && (
              <div
                role="tooltip"
                className="pointer-events-none invisible absolute top-full right-2 z-50 mt-2.5 hidden w-[256px] -translate-y-1 rounded-xl border border-slate-200/95 bg-white p-3 text-left opacity-0 shadow-[0_14px_34px_-12px_rgba(15,23,42,0.22)] transition-all duration-150 group-hover/rasio:visible group-hover/rasio:translate-y-0 group-hover/rasio:opacity-100 sm:block"
              >
                <span aria-hidden className="absolute -top-1.5 right-6 size-2.5 rotate-45 border-l border-t border-slate-200/95 bg-white" />
                <p className="text-[11px] font-bold text-ink">Arti Rasio BKN {ratioText}</p>
                <p className="mt-1 text-[11px] leading-snug text-slate-600 tabular-nums">
                  Rata-rata <strong className="font-semibold text-ink">{rasioNumLabel} pelamar</strong> memperebutkan 1 kursi di {instansiLabel} (peluang kasar ~<strong className="font-semibold text-ink">{fmtPeluangPct(f.rasio)}</strong>).
                </p>
                <p className="mt-1.5 border-t border-slate-100 pt-1.5 text-[11px] leading-snug text-slate-600">
                  {rasioReason} Masuk SKB butuh tembus <strong className="font-semibold text-ink">Top {num(slotSkb)}</strong> nilai SKD.
                </p>
              </div>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className={
        inset
          ? "group relative flex items-start gap-3 border-b border-[#F0F0F3] px-3.5 py-3 transition-colors duration-150 last:border-b-0 hover:bg-[#FAFAFB] sm:items-center sm:gap-4 sm:px-5 sm:py-3.5"
          : "group relative flex items-start gap-3 border-b border-line py-3 transition-colors duration-150 last:border-b-0 hover:bg-[#FAFAFB]/60 sm:items-center sm:gap-4 sm:py-3.5"
      }
    >
      {/* Logo Instansi (seimbang 36px di mobile, 40px di desktop) */}
      <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#F5F5F7] ring-1 ring-inset ring-black/[0.04] transition-transform duration-200 group-hover:scale-[1.04] sm:mt-0 sm:size-10">
        <InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={24} />
      </span>

      {/* Kolom Tengah: 2 Baris Utama */}
      <div className="min-w-0 flex-1">
        {/* Baris 1: Nama Jabatan + Tag Jalur Khusus + Penanda Kecocokan */}
        <div className="flex items-center gap-1.5">
          <h3 className="min-w-0 truncate text-[14.5px] font-semibold leading-snug tracking-[-0.015em] text-ink transition-colors duration-150 group-hover:text-[#DC2626] sm:text-[15px]">
            <Link
              href={`/formasi/${f.id}`}
              prefetch={false}
              className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
            >
              {prettyJabatan(f.jabatan)}
            </Link>
          </h3>
          {jenis && (
            <span className="hidden shrink-0 rounded-md bg-ink/[0.07] px-1.5 py-0.5 text-[10.5px] font-semibold text-ink sm:inline-block">
              {jenis}
            </span>
          )}
          {matchedProdi && (
            <span className="hidden max-w-[165px] shrink-0 truncate rounded-md bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-700 lg:inline-block">
              Cocok: {matchedProdi.label}
            </span>
          )}
          {!matchedProdi && viaJobdesc && (
            <span className="hidden shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-medium text-slate-600 lg:inline-block">
              Uraian tugas
            </span>
          )}
        </div>

        {/* Baris 2: Instansi · Lokasi Penempatan */}
        <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted sm:text-[13px]">
          <span className="shrink-0 font-medium text-ink/80">{instansiLabel}</span>
          <span aria-hidden className="text-slate-300">
            ·
          </span>
          <span className="min-w-0 truncate">{f.lokasi}</span>
        </div>

        {/* Baris 3 (Khusus Mobile): Rasio + Prodi + Gaji rapi tanpa berdesakan */}
        {(rasio || prodiInfo || gaji) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 sm:hidden">
            {rasio && (
              <span title={rasio.tip} className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold leading-tight ${rasio.cls}`}>
                {rasio.label}
              </span>
            )}
            {prodiInfo && (
              <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold leading-tight ${prodiInfo.cls}`}>
                {prodiInfo.label}
              </span>
            )}
            {gaji && (
              <span className="text-[11px] font-medium text-muted tabular-nums">
                {gaji}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Kolom Kanan-Tengah (Desktop): Rasio/Prodi & Gaji sejajar 2 baris */}
      {(rasio || prodiInfo || gaji) && (
        <div className="hidden shrink-0 flex-col items-end justify-center gap-1 text-right sm:flex">
          <div className="flex items-center gap-1.5">
            {rasio && (
              <span title={rasio.tip} className={`rounded-md px-2 py-0.5 text-[10.5px] font-semibold leading-tight ${rasio.cls}`}>
                {rasio.label}
              </span>
            )}
            {prodiInfo && (
              <span className={`rounded-md px-2 py-0.5 text-[10.5px] font-semibold leading-tight ${prodiInfo.cls}`}>
                {prodiInfo.label}
              </span>
            )}
          </div>
          <span className="text-[12px] font-medium leading-tight text-muted tabular-nums">
            {gaji ?? f.pengadaan}
          </span>
        </div>
      )}

      {/* Kolom Kanan: Kuota ringkas & presisi */}
      <div className="flex min-w-[46px] shrink-0 flex-col items-end justify-center border-l border-[#F0F0F3] pl-3.5 text-right sm:min-w-[60px] sm:pl-4">
        <span className="text-[15px] font-bold leading-tight tracking-[-0.02em] text-ink tabular-nums sm:text-[16px]">
          {num(f.jumlah)}
        </span>
        <span className="mt-0.5 text-[10.5px] font-medium leading-tight text-muted">kuota</span>
      </div>
    </article>
  );
}
