import { isStandardSkd } from "./recommendation";
import Link from "next/link";
import type { AttemptRecord } from "@/lib/tryout/runtime";
import type { TrendSummary, HistoryFilter, DashboardPackageItem } from "@/components/dashboard/types";
import { useMemo } from "react";
import { Search, History, ArrowRight, ChevronRight, Trophy, ChartColumn, CircleCheck } from "lucide-react";
import { fmtDateShort } from "@/components/dashboard/format";

type Props = {
  userAttempts: AttemptRecord[];
  bestScore: number;
  trendSummary: TrendSummary;
  histFilter: HistoryFilter;
  setHistFilter: (filter: HistoryFilter) => void;
  histQuery: string;
  setHistQuery: (query: string) => void;
  nextTryoutPkg: DashboardPackageItem | null;
  packageTitles: Record<string, string>;
};

const isSkbAttempt = (a: AttemptRecord) => a.examType === "SKB" || a.packageSlug.toLowerCase().includes("skb");

export function AttemptHistory({
  userAttempts, bestScore, trendSummary, histFilter, setHistFilter,
  histQuery, setHistQuery, nextTryoutPkg, packageTitles,
}: Props) {
  const filteredAttempts = useMemo(() => {
    const q = histQuery.trim().toLowerCase();
    return userAttempts.filter((a) => {
      const title = (a.packageTitle || packageTitles[a.packageSlug] || a.packageSlug).toLowerCase();
      const isSkb = isSkbAttempt(a);
      if (histFilter === "SKD" && isSkb) return false;
      if (histFilter === "SKB" && !isSkb) return false;
      if (histFilter === "LOLOS" && (!isStandardSkd(a) || !a.passedPg)) return false;
      if (q && !title.includes(q) && !a.packageSlug.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [userAttempts, packageTitles, histFilter, histQuery]);

  // Passing grade hanya ada di SKD, jadi rekap kelulusan tidak menghitung SKB
  const skdAttempts = userAttempts.filter(isStandardSkd);
  const passedCount = skdAttempts.filter((a) => a.passedPg).length;

  const latest = userAttempts[0];
  const titleOf = (a: AttemptRecord) => a.packageTitle || packageTitles[a.packageSlug] || a.packageSlug;
  const count = skdAttempts.length;
  const stats = [
    { label: "Terbaik", score: bestScore, max: 550, icon: Trophy, fill: "bg-amber-400" },
    { label: "Rata-rata", score: trendSummary.avg, max: 550, icon: ChartColumn, fill: "bg-maroon-500" },
    { label: "Lolos PG", score: passedCount, max: count, icon: CircleCheck, fill: "bg-emerald-500" },
  ];

  return (
    <>
      <div className="grid gap-4 xl:grid-cols-[1.65fr_1fr] xl:gap-5">
        <header className="relative isolate flex min-h-44 flex-col justify-center overflow-hidden rounded-[18px] bg-maroon-600 p-5 text-white sm:p-6">
          <div aria-hidden className="absolute -right-12 -z-10 aspect-square w-[47%] rounded-full bg-maroon-500 ring-[22px] ring-white/5" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/dashboard/zoey-wave.webp" alt="" className="pointer-events-none absolute right-0 bottom-1 -z-10 h-[92%] w-[32%] object-contain drop-shadow-lg sm:right-2" />
          <h1 className="text-[21px] font-semibold tracking-tight sm:text-[24px]">Riwayat &amp; Rapor</h1>
          <div className="mt-2 w-[72%] text-sm text-maroon-50">
            {latest ? <>
              <p className="line-clamp-2 [overflow-wrap:anywhere]">{titleOf(latest)}</p>
              <p className="mt-1 text-xs">Skor {latest.scoreTotal} · {fmtDateShort(latest.submittedAt)}</p>
            </> : "Selesaikan tryout untuk melihat hasil pertamamu."}
          </div>
          <Link href={latest ? `/dashboard/riwayat/${latest.id}` : "/dashboard?tab=tryout"}
            className="mt-4 inline-flex min-h-11 w-fit items-center gap-2 rounded-xl bg-white px-4 text-[13px] font-semibold text-maroon-700 hover:bg-maroon-50">
            {latest ? "Rapor terakhir" : "Pilih tryout"} <ArrowRight size={16} />
          </Link>
        </header>
        <section className="@container flex flex-col justify-between gap-4 rounded-[18px] bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold tracking-tight sm:text-lg">Performa SKD</h2>
            <span className="text-xs font-medium text-slate-500">110 soal</span>
          </div>
          <dl className="grid grid-cols-3 gap-[5%]">
            {stats.map(({ label, score, max, icon: Icon, fill }) => (
              <div key={label}>
                <dt className="flex flex-col items-start gap-1.5 text-xs font-medium text-slate-600 @min-[325px]:flex-row @min-[325px]:items-center">
                  <span className="grid size-7 place-items-center rounded-[9px] bg-maroon-50 text-maroon-600"><Icon aria-hidden size={16} /></span>
                  {label}
                </dt>
                <dd>
                <div className="mt-2 flex items-baseline gap-0.5 leading-none tabular-nums">
                  <strong className="text-[clamp(20px,6cqi,26px)] leading-none font-semibold tracking-tight">{count ? score : "—"}</strong>
                  {!!count && <span className="text-[11px] text-slate-500 @min-[325px]:text-xs">/{max}</span>}
                </div>
                <div aria-hidden className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${fill}`} style={{ width: count ? `${Math.min(100, score / max * 100)}%` : "0%" }} />
                </div>
                </dd>
              </div>
            ))}
          </dl>
          <p className="border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500">
            {count ? <>
              <strong className="font-medium text-slate-700">{count} dari {userAttempts.length} simulasi</strong> adalah SKD 110 soal.
              {count > 8 && " Rata-rata dari 8 hasil terbaru."}
            </> : userAttempts.length ? `Belum ada SKD 110 soal dari ${userAttempts.length} simulasi.` : "Belum ada simulasi."}
          </p>
        </section>
      </div>

      <section className="rounded-[18px] bg-white px-3 py-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight">Daftar rapor <span className="ml-1 text-sm font-normal text-slate-500" aria-live="polite">({filteredAttempts.length})</span></h2>
        <div className="relative w-full sm:w-64">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={histQuery}
            onChange={(e) => setHistQuery(e.target.value)}
            placeholder="Cari nama paket…"
            aria-label="Cari nama paket"
            className="max-sm:h-11 max-sm:text-base h-9.5 w-full rounded-xl border border-slate-200/85 bg-white pl-9 pr-3.5 text-[12.5px] text-ink placeholder:text-slate-400 transition-colors focus:border-slate-400 focus:outline-none"
          />
        </div>
      </div>


        <div className="my-4 grid grid-cols-[1fr_.8fr_.8fr_1.2fr] gap-1 rounded-xl bg-surface p-1 sm:flex sm:w-fit">
          {([["ALL","Semua"],["SKD","SKD"],["SKB","SKB"],["LOLOS","Lolos PG"]] as const).map(([key,label]) => (
            <button key={key} type="button" aria-pressed={histFilter === key} onClick={() => setHistFilter(key)}
              className={`min-h-11 rounded-lg text-xs font-semibold sm:min-h-10 sm:px-5 sm:text-sm ${histFilter === key ? "bg-maroon-600 text-white" : "text-slate-600 hover:bg-maroon-50"}`}>
              {label}
            </button>
          ))}
        </div>
        {filteredAttempts.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <span className="mx-auto inline-flex size-11 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-slate-500">
              <History aria-hidden className="size-5" />
            </span>
            <p className="mt-3 text-[14.5px] font-bold text-ink">
              {userAttempts.length === 0 ? "Belum ada riwayat tryout" : "Tidak ada hasil yang cocok"}
            </p>
            <p className="mx-auto mt-1 max-w-md text-[12.5px] text-slate-500">
              {userAttempts.length === 0
                ? "Selesaikan simulasi pertama untuk membuka rapor, analisis sub-tes, dan sertifikat PNG."
                : "Ubah filter atau kata kunci pencarian."}
            </p>
            {userAttempts.length === 0 ? (
              <Link
                href={nextTryoutPkg ? `/tryout/${nextTryoutPkg.slug}` : "/tryout"}
                className="mt-4 inline-flex h-9.5 items-center gap-1.5 rounded-xl bg-maroon-600 px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-maroon-800"
              >
                {nextTryoutPkg ? "Buka tryout" : "Lihat katalog"} <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            ) : (
              <button type="button" className="mt-2 h-11 px-3 text-sm font-semibold text-maroon-700"
                onClick={() => { setHistQuery(""); setHistFilter("ALL"); }}>
                Hapus filter
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {filteredAttempts.map(a => (
              <li key={a.id}>
                <Link href={`/dashboard/riwayat/${a.id}`} className="group grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 py-4 hover:bg-maroon-50/40 sm:grid-cols-[auto_1fr_auto_auto] sm:gap-x-5 sm:px-2">
                  <span className="flex size-12 flex-col items-center justify-center rounded-2xl bg-maroon-50 text-lg leading-tight font-bold tabular-nums text-maroon-600 sm:size-14 sm:text-xl">
                    {a.scoreTotal}<span className="text-[10px] font-medium">{isSkbAttempt(a) ? "SKB" : "SKD"}</span>
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold [overflow-wrap:anywhere] group-hover:text-maroon-700 sm:text-base">{titleOf(a)}</h3>
                    <p className="mt-1 text-xs text-slate-500">{fmtDateShort(a.submittedAt)} · {a.mode === "EXAM" ? "BKN" : "Belajar"}</p>
                  </div>
                  <div className="col-span-full flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums sm:col-span-1 sm:flex-col sm:items-end">
                    {isStandardSkd(a) && <span className={`rounded-lg px-2 py-1 font-semibold ${a.passedPg ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{a.passedPg ? "Lolos PG" : "Belum PG"}</span>}
                    <span className="text-slate-600">{isSkbAttempt(a) ? `${Object.keys(a.answers).length} soal` : `TWK ${a.scoreTwk} · TIU ${a.scoreTiu} · TKP ${a.scoreTkp}`}</span>
                  </div>
                  <ChevronRight aria-hidden className="col-start-3 row-start-1 size-5 text-slate-400 group-hover:text-maroon-600 sm:col-start-4" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
