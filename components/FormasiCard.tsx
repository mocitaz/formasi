import Link from "next/link";
import { TrendingUp, Users } from "lucide-react";
import type { CardFormasi } from "@/lib/card";
import { angkaRasio, fmtRasio, gajiRange, jenjangLabel, num } from "@/lib/format";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { formatIpk } from "@/lib/syarat";
import { FormasiActions } from "./FormasiActions";
import { InfoTip } from "./InfoTip";
import { InstansiLogo } from "./InstansiLogo";
import { PELUANG, Peluang, peluangOf } from "./Peluang";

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

/** Baris atau kartu formasi: kuota, persaingan, gaji, dan syarat ringkas. */
export function FormasiCard({ f, highlight, wildcardHit, viaJobdesc, inset, variant = "row" }: Props) {
  const prodi = f.terbuka.includes("SLTA") ? f.prodi.filter((p) => !/sederajat/.test(p.slug)) : f.prodi;
  const gaji = gajiRange(...f.gaji);
  const jenis = jenisLabel(f.jenis);
  const tier = peluangOf(f.rasio);

  const hlSet = highlight instanceof Set ? highlight : highlight?.length ? new Set(highlight) : null;
  const matchedProdi = hlSet && !wildcardHit ? f.prodi.find((p) => hlSet.has(p.slug)) : null;

  const prodiInfo =
    f.terbuka.length > 0 ? `Semua ${f.terbuka.map(jenjangLabel).join("/")}` : prodi.length > 0 ? `${prodi.length} prodi` : null;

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

    const rasio = f.rasio != null && Number.isFinite(f.rasio) ? f.rasio : null;
    const syarat = [
      matchedProdi?.label ?? prodiInfo, gaji, usiaText, f.ipkMin != null && `IPK ≥${formatIpk(f.ipkMin)}`,
      f.butuhStr && "STR", jenis, f.disabilitas && "Ramah disabilitas", viaJobdesc && "Cocok uraian tugas",
    ].filter(Boolean);

    const estReasons = estPelamar ? buildEstPelamarReasons(f, prodi.length, instansiLabel, gaji) : [];

    return (
      <article className="group relative flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:z-30 hover:border-slate-300 has-[[aria-expanded=true]]:z-30">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={24} />
            <span className="truncate text-[12.5px] text-slate-500" title={f.instansi.nama}>{instansiLabel}</span>
          </div>
          <FormasiActions id={f.id} />
        </div>

        <h3 className="mt-3 truncate text-[15.5px] leading-snug font-semibold tracking-tight text-ink group-hover:text-maroon-700">
          <Link href={`/formasi/${f.id}`} prefetch={false} className="after:absolute after:inset-0">
            {prettyJabatan(f.jabatan)}
          </Link>
        </h3>
        <p className="mt-1 truncate text-[13px] text-slate-600" title={f.lokasi}>{lokasiShort}</p>
        <p className="mt-3 line-clamp-2 text-[12.5px] leading-relaxed text-slate-500 tabular-nums">{syarat.join("  ·  ")}</p>

        <div className="mt-auto pt-4">
          <div className="grid grid-cols-3 gap-3 border-t border-slate-100 pt-4">
            <div className="min-w-0">
              <p className="text-[11.5px] text-slate-500">Kuota</p>
              <p className="mt-1 text-[14px] font-semibold text-ink tabular-nums">{num(f.jumlah)}</p>
            </div>
          {estPelamar && rasio !== null ? (
            <InfoTip icon={Users} label="Est. pelamar" value={`~${num(estPelamar)}`} align="center">
              <p className="text-[11px] font-bold text-ink">Kenapa estimasi ~{num(estPelamar)} pelamar?</p>
              <p className="mt-1 text-[11px] leading-snug text-slate-600 tabular-nums">
                Dihitung dari <strong className="font-semibold text-ink">{num(f.jumlah)} kuota</strong> × rasio BKN{" "}
                {instansiLabel} (<strong className="font-semibold text-ink">{fmtRasio(rasio)}</strong>).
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
            </InfoTip>
          ) : (
            <div className="min-w-0">
              <p className="truncate text-[11.5px] text-slate-500">Lolos ke SKB</p>
              <p className="mt-1 truncate text-[14px] font-semibold text-ink tabular-nums">Top {num(slotSkb)}</p>
            </div>
          )}
          {rasio !== null && tier && (
            <InfoTip icon={TrendingUp} label="Persaingan" value={fmtRasio(rasio)} valueClass={PELUANG[tier].text} dot={PELUANG[tier].dot} align="right">
              <p className="text-[11px] font-bold text-ink">{PELUANG[tier].label}, rasio BKN {fmtRasio(rasio)}</p>
              <p className="mt-1 text-[11px] leading-snug text-slate-600 tabular-nums">
                Rata-rata <strong className="font-semibold text-ink">{angkaRasio(rasio)} pelamar</strong> memperebutkan 1 kursi di {instansiLabel} (peluang kasar ~<strong className="font-semibold text-ink">{fmtPeluangPct(rasio)}</strong>).
              </p>
              <p className="mt-1.5 border-t border-slate-100 pt-1.5 text-[11px] leading-snug text-slate-600">
                {buildRasioReason(rasio, instansiLabel)} Masuk SKB butuh tembus <strong className="font-semibold text-ink">Top {num(slotSkb)}</strong> nilai SKD.
              </p>
            </InfoTip>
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
      <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 sm:mt-0 sm:size-10">
        <InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={24} />
      </span>

      {/* Kolom Tengah: 2 Baris Utama */}
      <div className="min-w-0 flex-1">
        {/* Baris 1: Nama Jabatan + Tag Jalur Khusus + Penanda Kecocokan */}
        <div className="flex items-center gap-1.5">
          <h3 className="min-w-0 truncate text-[14.5px] font-semibold leading-snug tracking-[-0.015em] text-ink transition-colors duration-150 group-hover:text-maroon-600 sm:text-[15px]">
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

        {/* Khusus HP: persaingan, prodi, dan gaji */}
        {(tier || prodiInfo || gaji) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-slate-500 tabular-nums sm:hidden">
            {tier && <Peluang tier={tier} />}
            {prodiInfo && <span>{prodiInfo}</span>}
            {gaji && <span>{gaji}</span>}
          </div>
        )}
      </div>

      {/* Kolom Kanan-Tengah (Desktop): Rasio/Prodi & Gaji sejajar 2 baris */}
      {(tier || prodiInfo || gaji) && (
        <div className="hidden shrink-0 flex-col items-end gap-1 text-right text-[12px] text-slate-500 tabular-nums sm:flex">
          <div className="flex items-center gap-3">
            {tier && <Peluang tier={tier} />}
            {prodiInfo && <span>{prodiInfo}</span>}
          </div>
          <span>{gaji ?? f.pengadaan}</span>
        </div>
      )}

      <FormasiActions id={f.id} variant="row" />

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
