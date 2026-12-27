import Link from "next/link";
import { ArrowRight } from "lucide-react";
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
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[13px]">
        <span className={primary ? "font-semibold" : "text-slate-600"}>{label}</span>
        <strong className="tabular-nums">{fmtRasio(ratio)}</strong>
      </div>
      <div aria-hidden className="h-2.5 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${primary ? "bg-maroon-600" : "bg-slate-300"}`}
          style={{ width: `${max ? ratio / max * 100 : 0}%` }} />
      </div>
    </div>
  );
}

const panel = "rounded-[20px] bg-white p-4 shadow-[0_3px_18px_#401a2008] sm:p-5";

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
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <section className={`flex min-w-0 flex-col gap-4 ${panel}`}>
          <h2 className="text-base font-semibold tracking-tight">Pelamar per kursi</h2>
          {ratio != null && average != null ? (
            <>
              <RatioBar label="Formasi targetmu" ratio={ratio} max={max} primary />
              <RatioBar label="Rata-rata instansi" ratio={average} max={max} />
              <p className="mt-auto rounded-2xl bg-maroon-50 px-3.5 py-2.5 text-xs leading-relaxed text-maroon-900">
                {diff != null && (diff === 0 ? "Mendekati rata-rata instansi. " : <><strong>{Math.abs(diff)}% lebih {diff < 0 ? "rendah" : "tinggi"}</strong> dari rata-rata instansi. </>)}
                {estimate?.rasioMin != null && estimate.rasioMax != null && <>Kisaran estimasi {angkaRasio(estimate.rasioMin)}–{angkaRasio(estimate.rasioMax)} pelamar.</>}
              </p>
            </>
          ) : (
            <p className="my-auto rounded-2xl bg-slate-50 p-4 text-[13px] leading-relaxed text-slate-600">
              Data pelamar belum cukup untuk memperkirakan rasio formasi ini. Kuota target tersedia sebanyak {num(target.kuota)} kursi.
            </p>
          )}
        </section>
        <section className={`flex min-w-0 flex-col gap-3 ${panel}`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold tracking-tight">Instansi</h2>
            <Link className="-my-2 inline-flex min-h-11 lg:min-h-9 items-center gap-1 text-[13px] font-semibold text-maroon-700 hover:underline"
              href={`/formasi/${target.formasiId}#prediksi-persaingan-heading`}>Analisis lengkap <ArrowRight size={15} aria-hidden /></Link>
          </div>
          <dl className="grid grid-cols-3 gap-2 text-center tabular-nums">
            {[
              ["Kuota", num(agency?.totalKuota)],
              ["Pelamar", num(agency?.pelamar)],
              ["Sudah kirim", num(agency?.submit)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-slate-50 px-1 py-3">
                <dd className="text-base font-bold sm:text-xl">{value}</dd>
                <dt className="mt-0.5 text-[11px] text-slate-500">{label}</dt>
              </div>
            ))}
          </dl>
          <p className="mt-auto text-[11.5px] leading-relaxed text-slate-500">
            {data && <>Data instansi dari BKN per {data.updatedLabel}. </>}Angka pelamar per formasi merupakan estimasi Portal CPNS.
          </p>
        </section>
      </div>
      {alternatives.length > 0 && (
        <section className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight">Alternatif lebih longgar</h2>
          <p className="mt-0.5 text-xs text-slate-500">Cek syarat pendidikan dan penempatan sebelum mengganti target.</p>
          <ul className="mt-3 grid gap-2.5 lg:grid-cols-2">
            {alternatives.map(item => (
              <li key={item.id} className="min-w-0">
                <Link href={`/formasi/${item.id}`} className="group flex h-full items-center gap-3 rounded-[20px] bg-white p-3 shadow-[0_3px_18px_#401a2008] motion-safe:transition-transform hover:-translate-y-0.5">
                  <span className="grid size-14 shrink-0 place-content-center rounded-2xl bg-maroon-600 text-center text-white tabular-nums">
                    <span className="text-[15px] leading-tight font-bold">{angkaRasio(item.estRasioMid)}</span>
                    <span className="text-[10px] text-maroon-100">per kursi</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="line-clamp-2 text-[13.5px] leading-snug font-semibold group-hover:text-maroon-700">{prettyJabatan(item.jabatan)}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                      <InstansiLogo logo={item.instansiLogo} nama={item.instansi} singkatan={item.instansiSingkatan ?? item.instansi} size={18} />
                      <span className="truncate">{item.instansiSingkatan ?? item.instansi} · {num(item.kuota)} kursi</span>
                    </p>
                  </div>
                  <ArrowRight size={16} className="shrink-0 text-slate-400" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
