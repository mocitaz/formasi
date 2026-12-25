import { useEffect, useState } from "react";
import type { AttemptRecord } from "@/lib/tryout/runtime";
import type { PlanTopic } from "@/lib/tryout/plan";
import type { DashboardInstansiOption, DashboardPackageItem, DashboardSeatInfo } from "./types";
import type { useDashboardProgress } from "./useDashboardProgress";
import { fmtRasio } from "@/lib/format";
import { HomeHero, type HeroSlide } from "./home/HomeHero";
import { TryoutShelf } from "./home/TryoutShelf";
import { Readiness } from "./home/Readiness";
import { HomeRail, HomeSchedule } from "./home/HomeRail";
import { TargetCard } from "./home/TargetCard";
import { InstansiLogo } from "@/components/InstansiLogo";
import { nextMilestone } from "@/lib/jadwal";

type Props = {
  firstName: string;
  progress: ReturnType<typeof useDashboardProgress>;
  attempts: AttemptRecord[];
  packages: DashboardPackageItem[];
  titles: Record<string, string>;
  topics: PlanTopic[];
  seat: DashboardSeatInfo | null;
  agency?: DashboardInstansiOption;
  selectTrend: (index: number) => void;
};

const catalog = "/dashboard?tab=tryout";
const report = (a: AttemptRecord) => "/dashboard/riwayat/" + a.id;

function focusSlide(firstName: string, active: DashboardPackageItem | undefined, progress: Props["progress"], last?: AttemptRecord): HeroSlide {
  const { latestSkd, subtestChecks, nextTryoutPkg: next } = progress;
  const base = { id: "fokus", eyebrow: `Halo, ${firstName}!` };
  if (active) return { ...base, title: "Lanjutkan ujianmu", detail: active.title, action: { label: "Lanjutkan ujian", href: "/tryout/" + active.slug } };
  // Kekurangan terbesar relatif terhadap ambang, bukan selisih poin: TIU 0 dari 80 lebih parah daripada TKP 29 dari 166
  const gap = subtestChecks.filter(s => !s.ok).sort((a,b) => (b.pg-b.score)/b.pg - (a.pg-a.score)/a.pg)[0];
  if (latestSkd && gap) return {
    ...base,
    title: gap.code === "TOTAL" ? "Tingkatkan skor SKD" : "Tingkatkan skor " + gap.code,
    detail: `Kurang ${gap.pg-gap.score} poin dari ambang batas.`,
    ...(next
      ? { action: { label: "Mulai tryout", href: "/tryout/" + next.slug }, secondary: { label: "Tinjau rapor", href: report(latestSkd) } }
      : { action: { label: "Tinjau rapor", href: report(latestSkd) } }),
  };
  if (next) return {
    ...base,
    title: last ? "Lanjutkan latihanmu" : "Mulai simulasi pertama",
    detail: `${next.title} · ${next.questionCount} soal · ${next.durationMinutes} menit`,
    action: { label: "Buka tryout", href: "/tryout/" + next.slug },
  };
  if (last) return { ...base, title: "Tinjau hasil belajarmu", detail: last.packageTitle || last.packageSlug, action: { label: "Buka rapor", href: report(last) } };
  return { ...base, title: "Pilih simulasi pertamamu", detail: "Cek jadwal dan akses paket SKD atau SKB.", action: { label: "Lihat katalog", href: catalog } };
}

export function DashboardHome({ firstName, progress, attempts, packages, titles, topics, seat, agency, selectTrend }: Props) {
  const { pkgStats } = progress;
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    if (!packages.some(p => p.sessionExpiry)) return;
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, [packages]);
  const active = packages.find(p => p.sessionExpiry && now && p.sessionExpiry > now && !pkgStats.has(p.slug));
  const focus = focusSlide(firstName, active, progress, attempts[0]);
  const available = packages.filter(p => p.unlocked && p.questionCount && !p.isScheduled &&
    p.sessionExpiry === undefined && !pkgStats.has(p.slug));

  const milestone = now ? nextMilestone(new Date(now)) : null;
  const ratio = seat?.competition?.estimasi.rasioMid;
  const slides: HeroSlide[] = [focus];
  if (milestone) slides.push({
    id: "jadwal", eyebrow: "Jadwal seleksi",
    title: milestone.days === 0 ? `${milestone.label} hari ini` : `${milestone.label} ${milestone.days} hari lagi`,
    detail: "Cek tanggal tiap tahapan supaya tidak ada yang terlewat.",
    action: { label: "Lihat jadwal", href: "/informasi" },
  });
  slides.push({
    id: "target", eyebrow: "Target formasi",
    title: seat?.jabatan ?? "Tentukan target formasimu",
    detail: seat
      ? `${seat.instansiNama}${ratio == null ? "" : ` · prediksi rasio ${fmtRasio(ratio)}`}`
      : "Pilih jabatan untuk membandingkan rasio pelamar per kursi.",
    action: { label: seat ? "Lihat target" : "Pilih target", href: "/dashboard?tab=target" },
    mark: agency?.logo && <InstansiLogo {...agency} size={24} />,
  });

  return (
    // Di layar lebar banner dan jadwal berbagi satu baris grid, jadi tepi atas dan bawahnya selalu sejajar
    <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 md:grid-cols-2 min-[80rem]:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 md:col-span-2 min-[80rem]:col-span-1 min-[80rem]:col-start-1 min-[80rem]:row-start-1 min-[80rem]:self-stretch">
        <HomeHero slides={slides} />
      </div>
      <div className="min-w-0 md:col-span-2 min-[80rem]:col-span-1 min-[80rem]:col-start-1 min-[80rem]:row-start-2">
        <TryoutShelf packages={available} />
      </div>
      <div className="min-w-0 md:col-span-2 min-[80rem]:col-span-1 min-[80rem]:col-start-1 min-[80rem]:row-start-3 min-[80rem]:self-stretch">
        <Readiness progress={progress} topics={topics} titles={titles} selectTrend={selectTrend} />
      </div>
      <HomeSchedule now={now} className="self-stretch min-[80rem]:col-start-2 min-[80rem]:row-start-1" />
      <TargetCard seat={seat} agency={agency} className="min-[80rem]:col-start-2 min-[80rem]:row-start-2" />
      <div className="min-w-0 md:col-span-2 min-[80rem]:col-span-1 min-[80rem]:col-start-2 min-[80rem]:row-start-3 min-[80rem]:self-stretch">
        <HomeRail attempts={attempts} titles={titles} />
      </div>
    </div>
  );
}
