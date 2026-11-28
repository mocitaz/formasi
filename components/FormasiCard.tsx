import Link from "next/link";
import type { CardFormasi } from "@/lib/card";
import { gajiRange, jenjangLabel, num, usiaRange } from "@/lib/format";
import { InstansiLogo } from "./InstansiLogo";

type Props = {
  f: CardFormasi;
  highlight?: Set<string> | string[]; // slug prodi yang cocok dengan pencarian
  wildcardHit?: boolean;
  maxChips?: number;
};

const titleJenis = (s: string) => (s === "UMUM" ? "Umum" : s.charAt(0) + s.slice(1).toLowerCase());

export function FormasiCard({ f, highlight, wildcardHit, maxChips = 3 }: Props) {
  const hl = highlight instanceof Set ? highlight : new Set(highlight ?? []);
  const matched = f.prodi.filter((p) => hl.has(p.slug)).slice(0, 4);
  const others = f.prodi.filter((p) => !hl.has(p.slug));
  const shown = [...matched, ...others.slice(0, Math.max(0, maxChips - matched.length))];
  const rest = f.prodi.length - shown.length;
  const meta = [f.pengadaan, titleJenis(f.jenis), usiaRange(...f.usia) && `Usia ${usiaRange(...f.usia)}`, gajiRange(...f.gaji)].filter(Boolean);

  return (
    <article className="card group relative flex min-w-0 gap-3 p-4 hover:border-ink/20 sm:gap-4">
      <InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={40} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-semibold leading-snug text-ink">
              <Link href={`/formasi/${f.id}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
                {f.jabatan}
              </Link>
            </h3>
            <p className="mt-0.5 truncate text-sm text-muted">
              {f.instansi.nama} · {f.lokasi}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <div className="num text-xl font-semibold leading-none text-ink">{num(f.jumlah)}</div>
            <div className="mt-1 text-xs text-muted">kuota</div>
          </div>
        </div>
        <p className="mt-2 text-xs text-muted">{meta.join(" · ")}</p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {(wildcardHit || f.terbuka.length > 0) &&
            f.terbuka.map((j) => (
              <span key={j} className="rounded-md border border-primary/30 bg-primary/5 px-2 py-0.5 text-xs font-medium text-primary">
                Terbuka untuk semua jurusan {jenjangLabel(j)}
              </span>
            ))}
          {shown.map((p) => (
            <span
              key={p.slug}
              className={
                hl.has(p.slug)
                  ? "rounded-md border border-ink bg-ink px-2 py-0.5 text-xs font-medium text-white"
                  : "rounded-md border border-line bg-surface px-2 py-0.5 text-xs text-ink"
              }
            >
              {p.label}
            </span>
          ))}
          {rest > 0 && <span className="px-1 py-0.5 text-xs text-muted">+{rest} prodi</span>}
          {f.mapel && (
            <>
              <span className="rounded-md border border-line bg-surface px-2 py-0.5 text-xs text-ink">Mapel: {f.mapel}</span>
              <span className="px-1 py-0.5 text-xs text-muted">kualifikasi lihat pengumuman resmi</span>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
