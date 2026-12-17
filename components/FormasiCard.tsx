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

/** Baris formasi 1 kolom presisi 2 baris — seimbang, rapi, tanpa tombol simpan/bandingkan. */
export function FormasiCard({ f, inset }: Props) {
  const prodi = f.terbuka.includes("SLTA") ? f.prodi.filter((p) => !/sederajat/.test(p.slug)) : f.prodi;
  const gaji = gajiRange(...f.gaji);
  const jenis = jenisLabel(f.jenis);

  const prodiInfo =
    f.terbuka.length > 0
      ? { label: `Semua ${f.terbuka.map(jenjangLabel).join("/")}`, cls: "bg-red-50 text-[#B91C1C]" }
      : prodi.length === 1
        ? { label: "Khusus 1 prodi", cls: "bg-emerald-50 text-emerald-700" }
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
          ? "group relative flex items-center gap-3.5 border-b border-[#F0F0F3] px-4 py-3.5 transition-colors duration-150 last:border-b-0 hover:bg-[#FAFAFB] sm:gap-4 sm:px-5"
          : "group relative flex items-center gap-3.5 border-b border-line py-3.5 transition-colors duration-150 last:border-b-0 hover:bg-[#FAFAFB]/60 sm:gap-4"
      }
    >
      {/* Logo Instansi (seimbang 40px) */}
      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F5F5F7] ring-1 ring-inset ring-black/[0.04] transition-transform duration-200 group-hover:scale-[1.04]">
        <InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={26} />
      </span>

      {/* Kolom Tengah: 2 Baris Utama */}
      <div className="min-w-0 flex-1">
        {/* Baris 1: Nama Jabatan + Tag Jalur Khusus (jika ada) */}
        <div className="flex items-center gap-2">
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
        </div>

        {/* Baris 2: Instansi · Lokasi Penempatan */}
        <div className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-muted sm:text-[13px]">
          <span className="shrink-0 font-medium text-ink/80">{instansiLabel}</span>
          <span aria-hidden className="text-slate-300">
            ·
          </span>
          <span className="min-w-0 truncate">{f.lokasi}</span>
          {/* Pada mobile tampilkan badge prodi ringkas inline di baris 2 */}
          {prodiInfo && (
            <span className={`ml-auto shrink-0 rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold sm:hidden ${prodiInfo.cls}`}>
              {prodiInfo.label}
            </span>
          )}
        </div>
      </div>

      {/* Kolom Kanan-Tengah (Desktop): Prodi & Gaji sejajar 2 baris */}
      {(prodiInfo || gaji) && (
        <div className="hidden shrink-0 flex-col items-end justify-center gap-1 text-right sm:flex">
          {prodiInfo ? (
            <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold leading-tight ${prodiInfo.cls}`}>
              {prodiInfo.label}
            </span>
          ) : (
            <span className="text-[11px] text-transparent">–</span>
          )}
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
