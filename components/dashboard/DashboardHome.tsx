import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ChevronRight, Flame, Target, Check, CalendarDays } from "lucide-react";
import { RadarFormasi } from "@/components/RadarFormasi";
import { InstansiLogo } from "@/components/InstansiLogo";
import { SkdReadiness } from "./SkdReadiness";
import type { AttemptRecord } from "@/lib/tryout/runtime";
import type { ComputedStreak } from "@/lib/tryout/streak";
import type { DashboardInstansiOption, DashboardPackageItem, DashboardSeatInfo } from "./types";
import type { useDashboardProgress } from "./useDashboardProgress";
import { fmtRasio, num } from "@/lib/format";
import { fmtDateCompact } from "./format";
import { ScoreTrend } from "./ScoreTrend";

type Props = {
  firstName: string;
  email: string;
  progress: ReturnType<typeof useDashboardProgress>;
  attempts: AttemptRecord[];
  packages: DashboardPackageItem[];
  titles: Record<string, string>;
  streak: ComputedStreak;
  seat: DashboardSeatInfo | null;
  agency?: DashboardInstansiOption;
  selectTrend: (index: number) => void;
};

const targetUrl = "/dashboard?tab=target";
const catalog = "/dashboard?tab=tryout";
const report = (a: AttemptRecord) => "/dashboard/riwayat/" + a.id;
const panel = "min-w-0 rounded-[18px] bg-white p-4 shadow-[0_3px_18px_#401a2006] sm:p-5";
const heading = "text-base font-semibold tracking-tight sm:text-lg";
const link = "inline-flex min-h-11 items-center gap-1 text-[13px] font-medium text-maroon-600 hover:underline";

function focusFor(active: DashboardPackageItem | undefined, progress: Props["progress"], last?: AttemptRecord) {
  const { latestSkd, subtestChecks, nextTryoutPkg: next } = progress;
  if (active) return { title: "Lanjutkan ujianmu", detail: active.title, action: "Lanjutkan ujian", href: "/tryout/" + active.slug };
  const gap = subtestChecks.filter(s => !s.ok).sort((a,b) => (b.pg-b.score) - (a.pg-a.score))[0];
  if (latestSkd && gap) return {
    title: gap.code === "TOTAL" ? "Tingkatkan skor SKD" : "Tingkatkan skor " + gap.code,
    detail: <>{`Kurang ${gap.pg-gap.score} poin lagi.`}<span className="hidden sm:inline"> Cek pembahasan simulasi terakhir.</span></>,
    action: "Tinjau rapor", href: report(latestSkd),
  };
  if (next) return {
    title: last ? "Lanjutkan latihanmu" : "Mulai simulasi pertama",
    detail: `${next.title} · ${next.questionCount} soal · ${next.durationMinutes} menit`,
    action: "Buka tryout", href: "/tryout/" + next.slug,
  };
  if (last) return { title: "Tinjau hasil belajarmu", detail: last.packageTitle || last.packageSlug, action: "Buka rapor", href: report(last) };
  return { title: "Pilih simulasi pertamamu", detail: "Cek jadwal dan akses paket SKD atau SKB.", action: "Lihat katalog", href: catalog };
}

export function DashboardHome({ firstName, progress, attempts, packages, titles, email, streak, seat, agency, selectTrend }: Props) {
  const { trendPoints, trendSummary, activeTrendAttempt, pkgStats } = progress;
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    if (!packages.some(p => p.sessionExpiry)) return;
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, [packages]);
  const active = packages.find(p => p.sessionExpiry && now && p.sessionExpiry > now && !pkgStats.has(p.slug));
  const focus = focusFor(active, progress, attempts[0]);
  const available = packages.filter(p => p.unlocked && p.questionCount && !p.isScheduled &&
    p.sessionExpiry === undefined && !pkgStats.has(p.slug) && focus.href !== "/tryout/" + p.slug).slice(0,3);
  const targetRatio = seat?.competition?.estimasi.rasioMid;
  const agencyRatio = seat?.competition?.instansi.rasio;
  return (
    <div className="grid grid-cols-1 gap-3 sm:gap-5 min-[73.75rem]:grid-cols-[minmax(0,1fr)_clamp(290px,24vw,376px)]">
      <section className="relative isolate flex min-h-[170px] min-[73.75rem]:col-start-1 min-[73.75rem]:row-start-1 items-center overflow-hidden rounded-[18px] bg-maroon-600 p-4 text-white sm:min-h-[216px] sm:p-6">
        <div aria-hidden className="absolute inset-y-0 right-0 -z-10 w-[38%] sm:w-[43%]">
          <div className="absolute top-1/2 left-[58%] aspect-square w-[120%] -translate-1/2 rounded-full bg-maroon-500 ring-[30px] ring-white/5" />
          <div className="absolute top-[55%] left-[54%] h-[54%] w-[140%] -translate-1/2 -rotate-[28deg] rounded-[100%] border border-white/30" />
          <svg viewBox="0 0 240 180" className="absolute inset-0 size-full" fill="#ffe2a2" preserveAspectRatio="none">
            <path d="M38 17q2 11 11 12-9 1-11 12-1-11-11-12 10-1 11-12M211 94q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9" />
            <circle cx="10" cy="127" r="4"/><circle cx="204" cy="36" r="5" fill="#ffd4b8"/>
          </svg>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/dashboard/zoey-wave.webp" alt="" className="absolute -right-[6%] bottom-[13%] h-[78%] sm:bottom-[3%] w-full object-contain drop-shadow-xl sm:right-0 sm:h-[93%] sm:w-[75%]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/dashboard/classroom-hero-3d.webp" alt="" className="absolute bottom-[7%] -left-[5%] h-[60%] w-[51%] -rotate-6 object-contain object-bottom drop-shadow-lg sm:left-0 sm:w-[50%]" />
        </div>
        <div className="w-[62%] sm:w-[58%]">
          <p className="truncate text-[13px] font-medium text-maroon-100 sm:text-base">Halo, {firstName}!</p>
          <h1 className="mt-1 text-[clamp(18px,5.3vw,21px)] leading-[1.18] font-semibold tracking-[-0.035em] text-balance sm:text-[24px]">{focus.title}</h1>
          <p className="mt-1.5 sm:mt-2 line-clamp-3 text-[13px] leading-[18px] break-words text-maroon-50 sm:text-sm">{focus.detail}</p>
          <Link href={focus.href} className="mt-3 sm:mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-3.5 text-[13px] font-semibold text-maroon-700 hover:bg-maroon-50 sm:px-5 sm:text-sm">
            {focus.action}<ArrowRight size={16} className="shrink-0 max-[360px]:hidden" />
          </Link>
        </div>
      </section>

      <SkdReadiness progress={progress} className={panel+" min-[73.75rem]:col-start-1 min-[73.75rem]:row-start-2"} />
      <ScoreTrend
        className={panel+" max-sm:order-2 min-[73.75rem]:col-start-1 min-[73.75rem]:row-start-3"}
        trendPoints={trendPoints}
        trendSummary={trendSummary}
        activeTrendAttempt={activeTrendAttempt}
        setSelectedTrendIdx={selectTrend}
        packageTitles={titles}
      />
      {available.length > 0 && <section className="min-w-0 max-sm:order-4 min-[73.75rem]:col-start-1 min-[73.75rem]:row-start-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className={heading}>Tryout tersedia</h2>
          <Link className={link} href={catalog}>Lihat semua <ArrowRight size={15} /></Link>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[repeat(auto-fit,minmax(145px,1fr))] sm:gap-4">
          {available.map((p, i) => (
            <Link key={p.id} href={"/tryout/"+p.slug} className="group flex min-w-0 items-center gap-3 rounded-[18px] bg-white p-2.5 hover:shadow-md sm:block">
              <div className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-[12px] sm:h-24 sm:w-full" style={{ background: ["#f8e5e5","#ffebce","#d7f1eb"][i] }}>
                <div className="absolute -right-6 -bottom-12 size-32 rounded-full border-[14px] border-white/40" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/tryout/icon-${p.examType === "SKB" ? "skb" : ["starter", "hots", "nasional"][i]}.webp`} alt="" className="relative size-12 object-contain brightness-105 mix-blend-multiply motion-safe:transition-transform group-hover:scale-110 sm:size-20" />
              </div>
              <div className="min-w-0 flex-1 sm:px-1.5 sm:pt-3 sm:pb-1.5">
                <p className="break-words text-sm font-semibold sm:line-clamp-2 sm:min-h-10">{p.title}</p>
                <p className="mt-1 text-xs text-slate-500">{p.questionCount} soal · {p.durationMinutes} menit</p>
              </div>
              <ChevronRight size={17} className="mr-1 text-slate-500 sm:hidden" />
            </Link>
          ))}
        </div>
      </section>}
      <aside className="contents sm:max-[73.75rem]:grid sm:max-[73.75rem]:grid-cols-2 lg:max-[73.75rem]:grid-cols-[1fr_360px] sm:gap-5">
        <StudyWeek attempts={attempts} streak={streak} now={now} />
        <section className={panel+" flex flex-col max-sm:order-3 min-[73.75rem]:col-start-2 min-[73.75rem]:row-start-2"}>
          <div className="flex items-center justify-between"><h2 className={heading}>Target formasi</h2><Target size={20} className="text-maroon-600" /></div>
          {seat || agency ? <div className="mt-3 flex flex-1 items-center gap-3 break-words">
            {agency && <InstansiLogo {...agency} />}
            <div className="min-w-0"><p className="font-semibold">{seat?.jabatan || agency?.nama}</p>
              {seat && <p className="mt-1 text-sm text-slate-600">{seat.instansiNama} · {seat.lokasi}</p>}
            </div>
          </div> : <p className="my-3 flex flex-1 items-center text-sm leading-6 text-slate-600">Pilih jabatan dan instansi untuk membandingkan rasio pelamar per kursi.</p>}
          {seat && <dl className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-sm tabular-nums">
            <div className="flex justify-between gap-2">
              <dt>Kuota formasi</dt>
              <dd className="font-semibold">{num(seat.kuota)} kursi</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Prediksi rasio formasi</dt>
              <dd className="font-semibold text-maroon-600">{targetRatio == null ? "—" : fmtRasio(targetRatio)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Rasio instansi</dt>
              <dd className="font-semibold">{agencyRatio == null ? "—" : fmtRasio(agencyRatio)}</dd>
            </div>
          </dl>}
          <Link className={link+" mt-1 -mb-2 self-start"} href={targetUrl}>{seat ? "Lihat target" : "Tentukan target"} <ArrowRight size={15} /></Link>
        </section>
        <section className={panel+" flex flex-col max-sm:order-3 min-[73.75rem]:col-start-2 min-[73.75rem]:row-start-3"}>
          <h2 className={heading}>Aktivitas terakhir</h2>
          {!attempts.length && <p className="my-4 flex flex-1 items-center text-sm leading-6 text-slate-600">Rapor dan pembahasan akan muncul di sini setelah tryout pertama.</p>}
          {attempts.slice(0,4).map(a => (
            <Link key={a.id} href={report(a)} className="flex items-center gap-3 border-b border-slate-100 py-3.5 text-sm hover:text-maroon-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.examType === "SKB" ? "/tryout/icon-skb.webp" : "/tryout/icon-starter.webp"} className="size-10 shrink-0 rounded-xl object-contain" alt="" />
              <div className="min-w-0 flex-1"><p className="[overflow-wrap:anywhere] sm:truncate font-medium">{a.packageTitle || titles[a.packageSlug] || a.packageSlug}</p>
                <p className="mt-1 text-xs text-slate-500">{fmtDateCompact(a.submittedAt)} · {a.scoreTotal} poin</p></div>
              <ChevronRight size={16} />
            </Link>
          ))}
          <Link className={link+" mt-auto self-start pt-2"} href={attempts.length ? "/dashboard?tab=riwayat" : "/dashboard?tab=tryout&section=buku-salah"}>{attempts.length ? "Semua rapor" : "Buka Buku Salah"} <ArrowRight size={15} /></Link>
        </section>
        <div className="empty:hidden max-sm:order-1 min-[73.75rem]:col-start-2 min-[73.75rem]:row-start-4"><RadarFormasi email={email} /></div>
      </aside>
    </div>
  );
}

const wib = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });

function StudyWeek({ attempts, streak, now }: Pick<Props, "attempts" | "streak"> & { now: number | null }) {
  const completed = useMemo(() => new Set(attempts.map(a => wib.format(new Date(a.submittedAt)))), [attempts]);
  const today = now ? Date.parse(wib.format(now)) : 0;
  const days = Array.from({ length: 7 }, (_, i) => new Date(today - (6-i)*86400000));
  return (
    <section className={panel+" flex flex-col justify-between min-[73.75rem]:col-start-2 min-[73.75rem]:row-start-1"}>
      <div className="flex items-center justify-between">
        <h2 className={heading}>7 hari terakhir</h2>
        <CalendarDays size={19} className="text-maroon-600" />
      </div>
      <div className="my-2.5 grid min-h-[56px] sm:my-5 grid-cols-7 gap-1 text-center text-xs text-slate-500">
        {now && days.map((day, i) => {
          const done = completed.has(wib.format(day)) || (i === 6 && streak.todayAnswered > 0);
          return <div key={i} className="flex flex-col items-center gap-2">
            {["Min","Sen","Sel","Rab","Kam","Jum","Sab"][day.getUTCDay()]}
            <span className={`grid aspect-square w-full max-w-8 place-items-center rounded-full font-medium ${done ? "bg-[#e4f6ef] text-[#17725e]" : i === 6 ? "bg-maroon-600 text-white" : "bg-slate-100 text-slate-600"}`}>
              {done ? <><Check size={15} /><span className="sr-only">{day.getUTCDate()} belajar</span></> : day.getUTCDate()}
            </span>
          </div>;
        })}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 sm:pt-3 text-xs font-medium">
        <Flame className="size-4 fill-orange-100 text-orange-600" />
        {streak.streakDays ? streak.streakDays+" hari beruntun" : "Target harian"}
        <span className="ml-auto text-slate-500">{streak.todayAnswered}/{streak.dailyGoal} soal hari ini</span>
      </div>
    </section>
  );
}
