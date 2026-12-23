import Link from "next/link";
import { ArrowRight, Building2, ChartNoAxesColumn } from "lucide-react";
import { angkaRasio, fmtRasio, num } from "@/lib/format";
import { prettyJabatan } from "@/lib/normalize";
import { InstansiLogo } from "@/components/InstansiLogo";
import type { DashboardSeatInfo } from "./types";

function RatioBar({ label, ratio, max, primary = false }: {
  label: string;
  ratio: number;
  max: number;
  primary?: boolean;
}) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-2 text-sm">
        <span>{label}</span>
        <strong className="text-lg tabular-nums">{fmtRasio(ratio)}</strong>
      </div>
      <div aria-hidden className="h-3 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${primary ? "bg-maroon-600" : "bg-maroon-300"}`}
          style={{ width: `${max ? ratio / max * 100 : 0}%` }} />
      </div>
    </div>
  );
}

export function TargetCompetition({ target }: { target: DashboardSeatInfo }) {
  const data = target.competition;
  const estimate = data?.estimasi;
  const agency = data?.instansi;
  const ratio = estimate?.rasioMid;
  const average = agency?.rasio;
  const max = Math.max(ratio ?? 0, average ?? 0);
  const diff = ratio != null && average != null && average > 0
    ? Math.round((ratio / average - 1) * 100)
    : null;
  const alternatives = data?.alternatif ?? [];

  return (
    <>
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-[1.35fr_1fr]">
        <section className="flex min-w-0 flex-col gap-5 rounded-[18px] bg-white p-5 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold tracking-tight">Prediksi persaingan</h2>
            <ChartNoAxesColumn size={20} aria-hidden className="shrink-0 text-maroon-600" />
          </div>
          {ratio != null && average != null ? (
            <>
              <div>
                <p className="text-sm text-slate-600"><strong className="mr-1 text-[26px] tracking-tight text-maroon-600">{angkaRasio(ratio)}</strong> pelamar per kursi</p>
                {estimate?.rasioMin != null && estimate.rasioMax != null && (
                  <p className="mt-1 text-[13px] text-slate-600">Kisaran estimasi {angkaRasio(estimate.rasioMin)}–{angkaRasio(estimate.rasioMax)} pelamar per kursi.</p>
                )}
              </div>
              <div className="my-auto space-y-4">
                <RatioBar label="Formasi target" ratio={ratio} max={max} primary />
                <RatioBar label="Rata-rata instansi" ratio={average} max={max} />
              </div>
              {diff != null && (
                <p className="rounded-xl bg-maroon-50 px-4 py-3 text-[13px] leading-relaxed text-maroon-700">
                  {diff === 0 ? "Rasio target mendekati rata-rata instansi." : <>Rasio target diperkirakan <strong>{Math.abs(diff)}% lebih {diff < 0 ? "rendah" : "tinggi"}</strong> dari rata-rata instansi.</>}
                </p>
              )}
            </>
          ) : (
            <p className="my-auto rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-600">
              Data pelamar belum cukup untuk memperkirakan rasio formasi ini. Kuota target tersedia sebanyak {num(target.kuota)} kursi.
            </p>
          )}
        </section>
        <section className="flex min-w-0 flex-col gap-4 rounded-[18px] bg-white p-5 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold tracking-tight">Formasi &amp; instansi</h2>
            <Building2 size={19} aria-hidden className="shrink-0 text-maroon-600" />
          </div>
          <dl className="grid gap-3 text-[13px] sm:text-sm">
            {[
              ["Kuota target", num(target.kuota) + " kursi"],
              ["Estimasi pelamar target", num(estimate?.pelamarMid)],
              ["Kuota instansi", num(agency?.totalKuota)],
              ["Pelamar instansi", num(agency?.pelamar)],
              ["Sudah kirim lamaran", num(agency?.submit)],
            ].map(([label, value], index) => (
              <div key={label} className={`flex flex-wrap items-baseline justify-between gap-x-2 ${index === 2 ? "border-t border-slate-100 pt-3" : ""}`}>
                <dt className="text-slate-600">{label}</dt>
                <dd className="font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-auto text-xs leading-relaxed text-slate-500">
            {data && <>Data instansi dari BKN per {data.updatedLabel}. </>}Angka pelamar per formasi merupakan estimasi Portal CPNS.
          </p>
          <Link className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-maroon-50 text-sm font-semibold text-maroon-700 hover:bg-maroon-100"
            href={`/formasi/${target.formasiId}#prediksi-persaingan-heading`}>Lihat analisis lengkap <ArrowRight size={16} aria-hidden /></Link>
        </section>
      </div>
      {alternatives.length > 0 && (
        <section className="rounded-[18px] bg-white p-5 sm:p-5">
          <h2 className="text-lg font-semibold tracking-tight">Alternatif dengan rasio lebih rendah</h2>
          <p className="mt-1 text-[13px] text-slate-600">Periksa syarat pendidikan dan penempatan sebelum mengganti target.</p>
          <ul className="mt-3 divide-y divide-slate-100">
            {alternatives.map(item => (
              <li key={item.id}>
                <Link href={`/formasi/${item.id}`} className="group flex items-center gap-3 py-3">
                  <InstansiLogo logo={item.instansiLogo} nama={item.instansi} singkatan={item.instansiSingkatan ?? item.instansi} size={36} />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold group-hover:text-maroon-600">{prettyJabatan(item.jabatan)}</h3>
                    <p className="mt-1 text-xs text-slate-600">{item.instansi} · {num(item.kuota)} kursi</p>
                    <p className="mt-1 text-xs font-semibold text-maroon-600 sm:hidden">Estimasi {fmtRasio(item.estRasioMid)}</p>
                  </div>
                  <span className="hidden text-sm font-semibold text-maroon-600 sm:block">Estimasi {fmtRasio(item.estRasioMid)}</span>
                  <ArrowRight size={17} className="shrink-0 text-maroon-600" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
