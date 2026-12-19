import Link from "next/link";
import type { CardFormasi } from "@/lib/card";
import { gajiRange, jenjangLabel, num } from "@/lib/format";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { InstansiLogo } from "./InstansiLogo";

type Props = {
  f: CardFormasi;
  highlight?: Set<string> | string[]; // slug prodi yang cocok dengan pencarian
  wildcardHit?: boolean;
  viaJobdesc?: boolean;
  /** Baris di dalam kontainer tanpa padding (halaman Cari & Panel): beri padding & hover sendiri. */
  inset?: boolean;
};

const jenisLabel = (s: string) => (s === "UMUM" ? null : titleCase(s));

function rasioBadge(rasio?: number | null): { label: string; cls: string; tip: string } | null {
  if (rasio == null || !Number.isFinite(rasio)) return null;
  const tip = `Estimasi rasio BKN instansi ~${rasio >= 10 ? Math.round(rasio) : rasio.toFixed(1).replace(".", ",")} org/kursi`;
  if (rasio < 15) return { label: "Longgar", cls: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200/70", tip };
  if (rasio < 40) return { label: "Sedang", cls: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200/80", tip };
  if (rasio < 80) return { label: "Ketat", cls: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/80", tip };
  return { label: "Sangat ketat", cls: "bg-red-50 text-[#DC2626] ring-1 ring-inset ring-red-200/80", tip };
}

/** Baris formasi 1 kolom presisi 2 baris — seimbang, rapi, dengan badge rasio BKN & penanda kecocokan. */
export function FormasiCard({ f, highlight, wildcardHit, viaJobdesc, inset }: Props) {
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

  const instansiLabel = f.instansi.singkatan || f.instansi.nama;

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
