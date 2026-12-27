import Link from "next/link";
import type { ReactNode } from "react";
import type { DashboardPackageItem } from "./types";

/** Warna menandai jenis ujian: biru tua untuk SKD, hijau tua untuk SKB. Paket yang sudah dikerjakan abu-abu. */
export const PACKAGE_COLOR = { SKD: "from-[#2f4f8f] to-[#1b2f5c]", SKB: "from-[#1f7a6b] to-[#114c42]" };

/** Ilustrasi (public/tryout/art) menurut slug paket. Urutan menentukan prioritas. */
const SKD_ART: [RegExp, string][] = [
  [/diagnostik/, "diagnostik"], [/figural/, "figural"], [/tkp/, "tkp"], [/hots/, "hots"],
  [/simulasi/, "simulasi"], [/akbar|nasional|final/, "nasional"],
];
const SKB_ART: [RegExp, string][] = [
  [/penelaah/, "penelaah"], [/kehutanan/, "kehutanan"], [/hukum/, "hukum"], [/keuangan/, "keuangan"],
  [/statistika/, "statistika"], [/siber/, "siber"], [/imigrasi/, "imigrasi"], [/kesehatan/, "kesehatan"],
  [/pendidikan/, "pendidikan"], [/auditor/, "auditor"], [/pertanian/, "pertanian"], [/kelautan/, "kelautan"],
  [/arsiparis/, "arsip"],
];

export function artOf(p: Pick<DashboardPackageItem, "slug" | "examType">) {
  const [list, fallback] = p.examType === "SKB" ? [SKB_ART, "rumpun"] as const : [SKD_ART, "standar"] as const;
  return list.find(([match]) => match.test(p.slug))?.[1] ?? fallback;
}

/** Kartu paket tryout berwarna, dipakai beranda, katalog, dan halaman publik /tryout. Seluruh kartu bisa diklik.
 * Di dashboard desktop ukurannya sedikit lebih kecil (kelas `.dashboard-theme`). */
export function PackageCard({ pkg, href, action, label, badge, note, compact = false, done = false, className = "" }: {
  pkg: Pick<DashboardPackageItem, "slug" | "title" | "examType" | "durationMinutes" | "questionCount">;
  href: string;
  /** Isi tombol, termasuk ikonnya. */
  action: ReactNode;
  /** Nama aksi untuk pembaca layar. */
  label: string;
  badge?: ReactNode;
  note?: string;
  /** Di HP kartunya dipendekkan: judul dua baris dan catatan disembunyikan. */
  compact?: boolean;
  done?: boolean;
  className?: string;
}) {
  return (
    <Link href={href} title={pkg.title} aria-label={`${label} · ${pkg.title}`}
      className={`group relative flex ${compact ? "h-40 sm:h-48" : "h-48"} [.dashboard-theme_&]:lg:h-42 flex-col overflow-hidden rounded-[20px] bg-linear-to-br p-4 text-white shadow-[0_14px_24px_-18px_#401a20cc] motion-safe:transition-transform motion-safe:duration-300 hover:-translate-y-1 ${done ? "from-slate-500 to-slate-700" : PACKAGE_COLOR[pkg.examType === "SKB" ? "SKB" : "SKD"]} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/tryout/art/${artOf(pkg)}.svg`} alt="" loading="lazy" className={`pointer-events-none absolute [.dashboard-theme_&]:lg:size-22 [.dashboard-theme_&]:lg:-right-2 [.dashboard-theme_&]:lg:-bottom-2 ${compact ? "-right-2 -bottom-2 size-20 sm:-right-4 sm:-bottom-3 sm:size-28" : "-right-4 -bottom-3 size-28"} motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-110 group-hover:-rotate-6 ${done ? "grayscale opacity-60" : ""}`} />
      <span className={`relative text-[15px] leading-5 font-bold [.dashboard-theme_&]:lg:line-clamp-2 [.dashboard-theme_&]:lg:text-sm ${compact ? "line-clamp-2 sm:line-clamp-3" : "line-clamp-3"}`}>{pkg.title.replace(/\s*\(Gratis\)$/, "")}</span>
      <span className="relative mt-1.5 text-xs text-white/90">{pkg.questionCount} soal · {pkg.durationMinutes} menit</span>
      {badge && <span className={`relative mt-2 inline-flex items-center gap-1 self-start rounded-full bg-black/25 px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap tabular-nums`}>{badge}</span>}
      {note && <span className={`relative mt-1 text-[11px] text-white/85 ${compact ? "max-sm:hidden" : ""}`}>{note}</span>}
      <span className="relative mt-auto flex">
        <span className="inline-flex min-h-9 [.dashboard-theme_&]:lg:min-h-8 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold whitespace-nowrap text-slate-900 shadow-md">{action}</span>
      </span>
    </Link>
  );
}
