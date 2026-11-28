import Link from "next/link";
import type { CardFormasi } from "@/lib/card";
import { gajiRange, jenjangLabel, num, usiaRange } from "@/lib/format";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { InstansiLogo } from "./InstansiLogo";
import { FormasiActions } from "./FormasiActions";

type Props = {
  f: CardFormasi;
  highlight?: Set<string> | string[]; // slug prodi yang cocok dengan pencarian
  wildcardHit?: boolean;
  viaJobdesc?: boolean;
};

const jenisLabel = (s: string) => (s === "UMUM" ? null : titleCase(s));

/** Satu baris formasi bergaya tabel dashboard (tanpa kotak). Dipakai di semua daftar. */
export function FormasiCard({ f, highlight, viaJobdesc }: Props) {
  const hl = highlight instanceof Set ? highlight : new Set(highlight ?? []);
  // "SLTA Sederajat" sudah tercakup label "Semua jurusan SMA/SLTA"
  const prodi = f.terbuka.includes("SLTA") ? f.prodi.filter((p) => !/sederajat/.test(p.slug)) : f.prodi;
  const matched = prodi.filter((p) => hl.has(p.slug)).slice(0, 2);
  const rest = prodi.length - matched.length;
  const usia = usiaRange(...f.usia);
  const gaji = gajiRange(...f.gaji);
  const jenis = jenisLabel(f.jenis);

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
          {prodi.length > 0 && (!matched.length || rest > 0) && <span>{matched.length ? `+${rest} prodi` : `${prodi.length} prodi`}</span>}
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
