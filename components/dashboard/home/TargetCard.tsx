import Link from "next/link";
import { ArrowUpRight, Target } from "lucide-react";
import { InstansiLogo } from "@/components/InstansiLogo";
import { fmtRasio, num } from "@/lib/format";
import type { DashboardInstansiOption, DashboardSeatInfo } from "../types";

/** Judul dan tinggi kartu disamakan dengan deretan tryout di sebelahnya (PackageCard di dashboard). */
export function TargetCard({ seat, agency, className = "" }: {
  seat: DashboardSeatInfo | null;
  agency?: DashboardInstansiOption;
  className?: string;
}) {
  const ratio = seat?.competition?.estimasi.rasioMid;
  const name = seat?.jabatan ?? agency?.nama;
  return (
    <section className={`min-w-0 ${className}`}>
      <div className="mb-3 flex min-h-9 items-center justify-between">
        <h2 className="text-[15px] font-semibold tracking-tight">Target formasi</h2>
        {name && <Link href="/dashboard?tab=target" className="-mr-2 inline-flex min-h-9 items-center px-2 text-[13px] font-medium text-slate-500 hover:text-maroon-600">Ganti</Link>}
      </div>
      <Link href="/dashboard?tab=target"
        className="group relative flex h-48 lg:h-42 flex-col justify-between overflow-hidden rounded-[20px] bg-white p-4 shadow-[0_3px_18px_#401a2008] motion-safe:transition-transform motion-safe:duration-300 hover:-translate-y-1.5">
        <span aria-hidden className="absolute -top-14 -right-10 size-40 rounded-full border-[22px] border-maroon-50" />
        {name ? <>
          <span className="relative flex items-start gap-3">
            <span className="grid size-14 lg:size-11 shrink-0 place-items-center rounded-2xl border border-line bg-white">
              {agency ? <InstansiLogo {...agency} size={34} className="border-0!" /> : <Target size={24} className="text-maroon-700" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-[15px] leading-5 font-bold lg:text-sm">{name}</span>
              {seat && <span className="mt-1 block truncate text-xs text-slate-500">{seat.instansiNama}</span>}
            </span>
            <ArrowUpRight aria-hidden size={18} className="shrink-0 text-slate-400 motion-safe:transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
          {seat ? (
            <span className="relative grid grid-cols-2 divide-x divide-maroon-100 rounded-2xl bg-maroon-50 py-2.5 text-center tabular-nums">
              <span><span className="block text-lg leading-tight font-bold">{num(seat.kuota)}</span><span className="text-[11px] text-slate-500">kursi</span></span>
              <span><span className="block text-lg leading-tight font-bold text-maroon-700">{ratio == null ? "—" : fmtRasio(ratio)}</span><span className="text-[11px] text-slate-500">prediksi rasio</span></span>
            </span>
          ) : <span className="relative text-xs text-slate-600">Pilih jabatan untuk melihat prediksi rasio.</span>}
        </> : <>
          <span className="relative grid size-14 lg:size-11 place-items-center rounded-2xl bg-maroon-50 text-maroon-700"><Target size={26} /></span>
          <span className="relative">
            <span className="block text-base font-bold">Tentukan targetmu</span>
            <span className="mt-1 block text-xs leading-5 text-slate-600">Bandingkan rasio pelamar per kursi.</span>
          </span>
        </>}
      </Link>
    </section>
  );
}
