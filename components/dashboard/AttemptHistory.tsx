import { isStandardSkd } from "./recommendation";
import Link from "next/link";
import type { AttemptSummary } from "@/lib/tryout/attempt-summary";
import type { TrendSummary, HistoryFilter, DashboardPackageItem } from "@/components/dashboard/types";
import { useMemo } from "react";
import { Search, History, ArrowRight, ChevronRight } from "lucide-react";
import { PACKAGE_COLOR } from "./PackageCard";
import { fmtDateShort } from "@/components/dashboard/format";

type Props = {
  userAttempts: AttemptSummary[];
  bestScore: number;
  trendSummary: TrendSummary;
  histFilter: HistoryFilter;
  setHistFilter: (filter: HistoryFilter) => void;
  histQuery: string;
  setHistQuery: (query: string) => void;
  nextTryoutPkg: DashboardPackageItem | null;
  packageTitles: Record<string, string>;
};

const panel = "rounded-[20px] bg-white shadow-[0_3px_18px_#401a2008]";
const isSkbAttempt = (a: AttemptSummary) => a.examType === "SKB" || a.packageSlug.toLowerCase().includes("skb");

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
  const titleOf = (a: AttemptSummary) => (a.packageTitle || packageTitles[a.packageSlug] || a.packageSlug).replace(/\s*\(Gratis\)$/, "");
  const count = skdAttempts.length;
  const stats = [
    { label: "Terbaik", value: count ? bestScore : "—", suffix: count ? "/550" : "" },
    { label: "Rata-rata", value: count ? trendSummary.avg : "—", suffix: count ? "/550" : "" },
    { label: "Lolos PG", value: count ? passedCount : "—", suffix: count ? `/${count}` : "" },
  ];
  const counts = {
    ALL: userAttempts.length,
    SKD: userAttempts.filter(a => !isSkbAttempt(a)).length,
    SKB: userAttempts.filter(isSkbAttempt).length,
    LOLOS: passedCount,
  };

  return (
    <>
      <div className="grid gap-4 sm:gap-6 min-[80rem]:grid-cols-[minmax(0,1fr)_290px]">
        <header className="relative flex min-h-[148px] min-w-0 items-center overflow-hidden rounded-[20px] bg-maroon-800 p-4 text-white sm:px-6 sm:py-4">
          <div aria-hidden className="absolute inset-y-0 right-0 w-[52%] bg-maroon-600 [clip-path:polygon(26%_0,100%_0,100%_100%,0_100%)]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hero/korpri-duo.webp" alt="" className="pointer-events-none absolute right-0 bottom-0 h-[90%] w-[44%] object-contain object-bottom sm:right-[6%] sm:h-[calc(100%-6px)] sm:w-[248px] sm:object-cover sm:object-top" />
          <div className="relative w-[62%]">
            <h1 className="text-xl leading-tight font-bold tracking-tight sm:text-[22px]">Riwayat &amp; Rapor</h1>
            {latest ? <>
              <p className="mt-1.5 line-clamp-1 text-xs text-maroon-50 [overflow-wrap:anywhere] sm:text-[13px]">{titleOf(latest)}</p>
              <p className="mt-0.5 text-xs text-maroon-100">Skor {latest.scoreTotal} · {fmtDateShort(latest.submittedAt)}</p>
            </> : <p className="mt-2 text-xs text-maroon-50 sm:text-sm">Selesaikan tryout untuk melihat hasil pertamamu.</p>}
            <Link href={latest ? `/dashboard/riwayat/${latest.id}` : "/dashboard?tab=tryout"}
              className="group mt-3 inline-flex min-h-11 lg:min-h-9 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-semibold text-maroon-700 sm:px-5">
              {latest ? "Buka rapor terakhir" : "Pilih tryout"} <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </header>

        <section className={`${panel} flex flex-col justify-between gap-3 p-3 sm:px-5 sm:py-4`}>
          <div className="flex items-center justify-between max-sm:px-1">
            <h2 className="text-sm font-semibold tracking-tight sm:text-base">Performa SKD</h2>
            <span className="text-xs text-slate-500">110 soal</span>
          </div>
          <dl className="grid grid-cols-3 divide-x divide-slate-100 text-center tabular-nums">
            {stats.map(x => (
              <div key={x.label} className="px-1">
                <dt className="text-[11px] text-slate-500">{x.label}</dt>
                <dd className="mt-1 text-2xl leading-none font-bold tracking-tight text-maroon-700">{x.value}<span className="block text-[11px] font-medium tracking-normal text-slate-400">{x.suffix || "\u00a0"}</span></dd>
              </div>
            ))}
          </dl>
          <p className="text-xs leading-relaxed text-slate-500 max-sm:hidden">
            {count ? <>{count} dari {userAttempts.length} simulasi adalah SKD 110 soal.{count > 8 && " Rata-rata dari 8 hasil terbaru."}</>
              : userAttempts.length ? `Belum ada SKD 110 soal dari ${userAttempts.length} simulasi.` : "Belum ada simulasi."}
          </p>
        </section>
      </div>

      <section aria-labelledby="daftar-rapor" className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="daftar-rapor" className="text-base font-semibold tracking-tight">Daftar rapor <span className="ml-1 text-sm font-normal text-slate-500" aria-live="polite">({filteredAttempts.length})</span></h2>
          <label className={`${panel} flex h-11 lg:h-9 w-full items-center gap-2 px-4 text-slate-500 focus-within:ring-2 focus-within:ring-maroon-300 sm:w-72`}>
            <Search aria-hidden size={16} />
            <input type="search" value={histQuery} onChange={(e) => setHistQuery(e.target.value)} placeholder="Cari nama paket…" aria-label="Cari nama paket"
              className="min-w-0 flex-1 bg-transparent text-base text-slate-800 outline-none placeholder:text-slate-500 sm:text-sm" />
          </label>
        </div>
        <div role="group" aria-label="Filter rapor" className="mt-3 flex gap-1">
          {([["ALL","Semua"],["SKD","SKD"],["SKB","SKB"],["LOLOS","Lolos PG"]] as const).map(([key,label]) => (
            <button key={key} type="button" aria-pressed={histFilter === key} onClick={() => setHistFilter(key)}
              className="min-h-10 lg:min-h-8 rounded-full px-3 text-[13px] font-semibold whitespace-nowrap text-slate-500 transition-colors hover:bg-white hover:text-ink aria-pressed:bg-maroon-100 aria-pressed:text-maroon-700 sm:px-3.5">
              {label} <span className="font-medium tabular-nums opacity-70">{counts[key]}</span>
            </button>
          ))}
        </div>

        {filteredAttempts.length === 0 ? (
          <div className={`${panel} mt-3 px-5 py-10 text-center`}>
            <History aria-hidden className="mx-auto size-6 text-slate-400" />
            <p className="mt-3 text-sm font-semibold">{userAttempts.length === 0 ? "Belum ada riwayat tryout" : "Tidak ada hasil yang cocok"}</p>
            <p className="mx-auto mt-1 max-w-md text-[13px] text-slate-500">
              {userAttempts.length === 0 ? "Selesaikan simulasi pertama untuk membuka rapor dan analisis sub-tes." : "Ubah filter atau kata kunci pencarian."}
            </p>
            {userAttempts.length === 0 ? (
              <Link href={nextTryoutPkg ? `/tryout/${nextTryoutPkg.slug}` : "/tryout"} className="mt-4 inline-flex min-h-11 lg:min-h-9 items-center gap-1.5 rounded-full bg-maroon-600 px-5 text-[13px] font-semibold text-white">
                {nextTryoutPkg ? "Buka tryout" : "Lihat katalog"} <ArrowRight aria-hidden size={14} />
              </Link>
            ) : (
              <button type="button" className="mt-2 h-11 lg:h-9 px-3 text-sm font-semibold text-maroon-700" onClick={() => { setHistQuery(""); setHistFilter("ALL"); }}>Hapus filter</button>
            )}
          </div>
        ) : (
          <ul className="@container mt-3 grid gap-3 min-[80rem]:grid-cols-2">
            {filteredAttempts.map(a => {
              const skb = isSkbAttempt(a);
              return (
                <li key={a.id} className="min-w-0">
                  <Link href={`/dashboard/riwayat/${a.id}`} className={`${panel} group flex h-full items-center gap-3 p-3 motion-safe:transition-transform hover:-translate-y-0.5 sm:p-3`}>
                    <span className={`grid size-12 shrink-0 place-items-center rounded-2xl sm:size-12 bg-linear-to-br text-center text-white tabular-nums ${PACKAGE_COLOR[skb ? "SKB" : "SKD"]}`}>
                      <span><strong className="block text-lg leading-none">{a.scoreTotal}</strong><span className="text-[10px] font-medium text-white/80">{skb ? "SKB" : "SKD"}</span></span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm leading-5 font-semibold [overflow-wrap:anywhere]">{titleOf(a)}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500 tabular-nums sm:gap-x-2 sm:text-xs">
                        <span>{fmtDateShort(a.submittedAt)}</span>
                        <span aria-hidden>·</span>
                        <span>{skb ? `${a.questionCount} soal` : `TWK ${a.scoreTwk} · TIU ${a.scoreTiu} · TKP ${a.scoreTkp}`}</span>
                        {isStandardSkd(a) && <span className={`font-semibold ${a.passedPg ? "text-success" : "text-maroon-700"}`}>{a.passedPg ? "Lolos PG" : "Belum PG"}</span>}
                      </span>
                    </span>
                    <ChevronRight aria-hidden className="size-5 shrink-0 text-slate-400 group-hover:text-maroon-600" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
