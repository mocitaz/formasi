import Link from "next/link";
import type { CardFormasi } from "@/lib/card";
import { gajiRange, jenjangLabel, num, usiaRange } from "@/lib/format";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { formatIpk } from "@/lib/syarat";
import { InstansiLogo } from "./InstansiLogo";
import { FormasiActions } from "./FormasiActions";

type Props = {
  f: CardFormasi;
  highlight?: Set<string> | string[]; // slug prodi yang cocok dengan pencarian
  wildcardHit?: boolean;
  viaJobdesc?: boolean;
  /** Baris di dalam kontainer tanpa padding (halaman Cari): beri padding & hover sendiri. */
  inset?: boolean;
};

const jenisLabel = (s: string) => (s === "UMUM" ? null : titleCase(s));

/** Satu baris formasi bergaya tabel dashboard (tanpa kotak). Dipakai di semua daftar. */
export function FormasiCard({ f, highlight, viaJobdesc, inset }: Props) {
  const hl = highlight instanceof Set ? highlight : new Set(highlight ?? []);
  // "SLTA Sederajat" sudah tercakup label "Semua jurusan SMA/SLTA"
  const prodi = f.terbuka.includes("SLTA") ? f.prodi.filter((p) => !/sederajat/.test(p.slug)) : f.prodi;
  const matched = prodi.filter((p) => hl.has(p.slug)).slice(0, 2);
  const rest = prodi.length - matched.length;
  const usia = usiaRange(...f.usia);
  const gaji = gajiRange(...f.gaji);
  const jenis = jenisLabel(f.jenis);
  const exclusivity =
    f.terbuka.length > 0
      ? null
      : prodi.length === 1
        ? { label: "Khusus 1 prodi", cls: "bg-emerald-50 text-emerald-800" }
        : prodi.length >= 2 && prodi.length <= 3
          ? { label: `Eksklusif · ${prodi.length} prodi`, cls: "bg-sky-50 text-sky-800" }
          : prodi.length >= 15
            ? { label: `Bersaing ${prodi.length} prodi`, cls: "bg-amber-50 text-amber-800" }
            : null;

  if (inset) {
    return (
      <article className="group relative grid grid-cols-[44px_1fr_auto] items-start gap-x-4 border-b border-[#F0F0F3] px-4 py-4 transition-colors duration-200 last:border-b-0 hover:bg-[#FAFAFB] sm:px-5">
        <span className="inline-flex size-11 items-center justify-center rounded-xl bg-[#F5F5F7] transition-transform duration-300 group-hover:scale-105">
          <InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={30} />
        </span>
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold leading-snug tracking-[-0.01em] text-ink transition-colors duration-150 group-hover:text-[#DC2626]">
            <Link href={`/formasi/${f.id}`} prefetch={false} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
              {prettyJabatan(f.jabatan)}
            </Link>
          </h3>
          <p className="mt-0.5 truncate text-[13px] text-muted">
            <span className="font-medium text-ink/80">{f.instansi.singkatan || f.instansi.nama}</span> · {f.lokasi}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11.5px]">
            {f.terbuka.length > 0 && (
              <span className="rounded-md bg-red-50 px-1.5 py-0.5 font-semibold text-[#B91C1C]">Semua jurusan {f.terbuka.map(jenjangLabel).join(", ")}</span>
            )}
            {matched.map((p) => (
              <span key={p.slug} className="rounded-md bg-red-50 px-1.5 py-0.5 font-semibold text-[#B91C1C]">
                {p.label}
              </span>
            ))}
            {prodi.length > 0 && (!matched.length || rest > 0) && !(exclusivity && !matched.length) && (
              <span className="rounded-md bg-[#F5F5F7] px-1.5 py-0.5 font-medium text-ink/70">{matched.length ? `+${rest} prodi` : `${prodi.length} prodi`}</span>
            )}
            {exclusivity && <span className={`rounded-md px-1.5 py-0.5 font-medium ${exclusivity.cls}`}>{exclusivity.label}</span>}
            {jenis && <span className="rounded-md bg-ink px-1.5 py-0.5 font-medium text-white">{jenis}</span>}
            {f.butuhStr && <span className="rounded-md bg-amber-50 px-1.5 py-0.5 font-medium text-amber-800">Butuh STR</span>}
            {f.ipkMin != null && <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 font-medium text-indigo-800 tabular-nums">IPK ≥ {formatIpk(f.ipkMin)}</span>}
            {f.tinggiMin && <span className="rounded-md bg-amber-50 px-1.5 py-0.5 font-medium text-amber-800 tabular-nums">Tinggi ≥ {f.tinggiMin}</span>}
            {f.disabilitas && f.jenis !== "PENYANDANG DISABILITAS" && (
              <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-800">Ramah disabilitas</span>
            )}
            {viaJobdesc && <span className="rounded-md bg-[#F5F5F7] px-1.5 py-0.5 text-muted">Cocok di uraian tugas</span>}
          </div>
          <p className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] text-muted">
            <span>{f.pengadaan}</span>
            {usia && <span>{usia}</span>}
            {gaji && <span className="font-medium text-ink/80">{gaji}</span>}
            {f.mapel && <span>Mapel {titleCase(f.mapel).replace(/^Guru\s+/i, "")}</span>}
          </p>
        </div>
        <div className="flex flex-col items-end">
          <div className="text-[22px] font-semibold leading-none tracking-[-0.04em] text-ink tabular-nums">{num(f.jumlah)}</div>
          <div className="mt-1 text-[11px] font-medium uppercase tracking-[0.08em] text-muted">kuota</div>
          <FormasiActions id={f.id} variant="card" />
        </div>
      </article>
    );
  }

  return (
    <article className="group relative grid grid-cols-[32px_1fr_auto] items-start gap-x-4 border-b border-line py-4">
      <InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={32} />
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold leading-snug text-ink transition-colors duration-150 group-hover:text-[#B91C1C]">
          <Link href={`/formasi/${f.id}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {prettyJabatan(f.jabatan)}
          </Link>
        </h3>
        <p className="mt-0.5 truncate text-sm text-muted">
          {f.instansi.nama} · {f.lokasi}
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          <span>{f.pengadaan}</span>
          {jenis && <span className="font-medium text-ink">{jenis}</span>}
          {f.butuhStr && <span className="rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-800">Butuh STR</span>}
          {f.ipkMin != null && <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-medium text-indigo-800 tabular-nums">IPK ≥ {formatIpk(f.ipkMin)}</span>}
          {f.tinggiMin && <span className="rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-800 tabular-nums">Tinggi ≥ {f.tinggiMin}</span>}
          {f.disabilitas && f.jenis !== "PENYANDANG DISABILITAS" && (
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-800">Ramah disabilitas</span>
          )}
          {usia && <span>{usia}</span>}
          {gaji && <span>{gaji}</span>}
          {f.terbuka.length > 0 && <span className="font-medium text-[#B91C1C]">Semua jurusan {f.terbuka.map(jenjangLabel).join(", ")}</span>}
          {matched.map((p) => (
            <span key={p.slug} className="font-medium text-[#B91C1C]">
              {p.label}
            </span>
          ))}
          {prodi.length > 0 && (!matched.length || rest > 0) && !(exclusivity && !matched.length) && (
            <span>{matched.length ? `+${rest} prodi` : `${prodi.length} prodi`}</span>
          )}
          {exclusivity && <span className={`rounded px-1.5 py-0.5 font-medium ${exclusivity.cls}`}>{exclusivity.label}</span>}
          {f.mapel && <span>Mapel {titleCase(f.mapel).replace(/^Guru\s+/i, "")}</span>}
          {viaJobdesc && <span className="rounded bg-surface px-1.5 py-0.5 text-muted">Cocok di uraian tugas</span>}
        </p>
      </div>
      <div className="text-right">
        <div className="num text-xl font-semibold leading-none text-ink">{num(f.jumlah)}</div>
        <div className="mt-1 text-xs text-muted">kuota</div>
        <FormasiActions id={f.id} variant="card" />
      </div>
    </article>
  );
}
