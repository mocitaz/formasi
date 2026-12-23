import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, BookOpenCheck, ChevronDown, Clock3, FileText, LockKeyhole, Search } from "lucide-react";
import { MistakeNotebook } from "@/components/MistakeNotebook";
import { QuotaStrip } from "@/components/QuotaStrip";
import { quotaForPackage, type PackageQuota } from "@/lib/tryout/quota";
import type { DashboardPackageItem, PackageFilter, PackageStats } from "./types";
import { nextTryout } from "./recommendation";

type Props = {
  quota: PackageQuota;
  packages: DashboardPackageItem[];
  pkgFilter: PackageFilter;
  setPkgFilter: (filter: PackageFilter) => void;
  pkgQuery: string;
  setPkgQuery: (query: string) => void;
  pkgStats: PackageStats;
  storageScope: string;
  notebookOpen: boolean;
  toggleNotebook: () => void;
};

const filters = [
  ["ALL", "Semua"], ["SKD", "SKD"], ["SKB", "SKB"],
  ["UNLOCKED", "Tersedia"], ["DONE", "Selesai"],
] as const;

function PackageRow({ pkg, quota, stats, now }: {
  pkg: DashboardPackageItem;
  quota: PackageQuota;
  stats: PackageStats;
  now: number;
}) {
  const result = stats.get(pkg.slug);
  const started = pkg.sessionExpiry !== undefined;
  const locked = !result && !started && !pkg.unlocked;
  const slot = result || started ? null : quotaForPackage(quota, pkg);
  const status = result ? `${result.best} poin`
    : started ? (pkg.sessionExpiry! > now ? "Sesi aktif" : "Waktu habis")
    : locked ? (slot?.left === 0 ? "Jatah habis" : "Terkunci")
    : pkg.isScheduled ? "Terjadwal" : pkg.isFree ? "Gratis" : "Premium";
  const action = result ? "Buka rapor" : locked ? "Buka akses"
    : pkg.sessionExpiry && pkg.sessionExpiry > now ? "Lanjutkan"
    : started || pkg.isScheduled || !pkg.questionCount ? "Lihat detail" : "Mulai";
  const kind = pkg.examType === "SKB" ? "skb" : pkg.isScheduled ? "nasional" : pkg.isFree ? "starter" : "hots";
  const tint = { skb: "#e4f5f0", nasional: "#fff1ce", starter: "#f8e5e5", hots: "#f5e9e2" };
  return (
    <article className="flex min-w-0 items-start gap-3 py-4 sm:items-center sm:gap-4 sm:py-5">
      <div className="grid size-11 shrink-0 place-items-center rounded-[14px] sm:size-16 sm:rounded-2xl" style={{ background: tint[kind] }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/tryout/icon-${kind}.webp`} alt="" className="size-9 object-contain brightness-105 mix-blend-multiply sm:size-12" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-5">
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] leading-snug font-semibold tracking-tight break-words sm:text-base">{pkg.title}</h3>
          <p className="mt-1 hidden truncate text-[13px] text-slate-500 sm:block" title={pkg.description}>{pkg.description}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
            <span className="font-medium text-maroon-700">{pkg.examType}</span>
            <span className="inline-flex items-center gap-1"><FileText size={13} />{pkg.questionCount} soal</span>
            <span className="inline-flex items-center gap-1"><Clock3 size={13} />{pkg.durationMinutes} menit</span>
            {slot && !locked && <span>Pakai 1 jatah {slot.type}</span>}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 sm:gap-4">
          <span className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${locked ? "text-slate-500" : result ? "text-emerald-800" : "text-maroon-700"}`}>
            {locked && <LockKeyhole size={13} />}{status}
          </span>
          <Link href={result ? "/dashboard/riwayat/" + result.latestId : locked ? "/dashboard?tab=transaksi" : "/tryout/" + pkg.slug}
            aria-label={action+" · "+pkg.title}
            className={`inline-flex min-h-11 min-w-24 items-center justify-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold sm:min-w-28 ${locked || result ? "border border-slate-200 hover:bg-slate-50" : "bg-maroon-50 text-maroon-700 hover:bg-maroon-100"}`}>
            {action}<ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function TryoutCatalog({ quota, packages, pkgFilter, setPkgFilter, pkgQuery, setPkgQuery,
  pkgStats, storageScope, notebookOpen, toggleNotebook }: Props) {
  const [mistakes, setMistakes] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    if (!packages.some(p => p.sessionExpiry)) return;
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, [packages]);

  const active = (p: DashboardPackageItem) => !!now && !!p.sessionExpiry && p.sessionExpiry > now && !pkgStats.has(p.slug);
  const resume = packages.find(active);
  const featured = resume ?? nextTryout(packages, pkgStats);
  const finished = packages.filter(p => pkgStats.has(p.slug)).length;
  const available = (p: DashboardPackageItem) => active(p) ||
    (p.unlocked && !pkgStats.has(p.slug) && p.sessionExpiry === undefined && p.questionCount > 0 && !p.isScheduled);
  const order = (p: DashboardPackageItem) => active(p) ? 0 : available(p) ? (p.isFree ? 1 : 2)
    : pkgStats.has(p.slug) ? 3 : p.unlocked ? 4 : 5;
  const query = pkgQuery.trim().toLowerCase();
  const visible = packages.filter(p => {
    if (pkgFilter === "DONE" && !pkgStats.has(p.slug)) return false;
    if (pkgFilter === "UNLOCKED" && !available(p)) return false;
    if ((pkgFilter === "SKD" || pkgFilter === "SKB") && p.examType !== pkgFilter) return false;
    return !query || [p.title, p.description, p.examType].some(value => value.toLowerCase().includes(query));
  }).sort((a,b) => order(a)-order(b));

  return (
    <div className="space-y-3 sm:space-y-6">
      <div className="grid gap-3 sm:gap-5 min-[73.75rem]:grid-cols-[minmax(0,1fr)_minmax(290px,29%)]">
        <section className="relative isolate flex min-w-0 flex-col items-start justify-center overflow-hidden rounded-[18px] bg-maroon-600 p-4 text-white sm:min-h-[184px] sm:p-6">
          <div aria-hidden className="absolute -right-[7%] -z-10 aspect-square w-[45%] rounded-full bg-maroon-500 ring-[25px] ring-white/5" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/dashboard/classroom-hero-3d.webp" alt="" className="absolute right-[2%] -z-10 max-h-[88%] w-[30%] rotate-6 object-contain drop-shadow-xl sm:right-[5%]" />
          <p className="text-xs font-medium text-maroon-100 sm:text-sm">{resume ? "Sesi aktif" : featured ? "Rekomendasi tryout" : "Tryout CAT"}</p>
          <h1 className="mt-1 w-[71%] text-[19px] leading-tight font-semibold tracking-tight break-words sm:w-[63%] sm:text-[24px]">
            {featured?.title ?? (finished ? "Tinjau hasil tryout" : "Pilih paket belajar")}
          </h1>
          <p className="mt-2 w-[70%] text-[13px] text-maroon-50 sm:text-sm">
            {featured ? `${featured.questionCount} soal · ${featured.durationMinutes} menit` : `${finished} dari ${packages.length} paket selesai`}
          </p>
          <Link href={featured ? "/tryout/"+featured.slug : finished ? "/dashboard?tab=riwayat" : "/dashboard?tab=transaksi"}
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-[13px] font-semibold text-maroon-700 hover:bg-maroon-50 sm:text-sm">
            {resume ? "Lanjutkan ujian" : featured ? "Buka tryout" : finished ? "Lihat rapor" : "Lihat akses"} <ArrowRight size={16} />
          </Link>
        </section>
        <button type="button" onClick={toggleNotebook} aria-expanded={notebookOpen} aria-controls="buku-salah"
          className="flex items-center gap-3 rounded-[18px] bg-white p-4 text-left transition-shadow hover:shadow-sm sm:rounded-[18px] sm:p-5 min-[73.75rem]:flex-col min-[73.75rem]:items-start min-[73.75rem]:justify-between">
          <BookOpenCheck className="size-7 shrink-0 text-maroon-600" />
          <span className="flex-1">
            <span className="block font-semibold tracking-tight sm:text-lg">Buku Salah</span>
            <span className="mt-1 block text-[13px] text-slate-600">{mistakes === null ? "Memuat soal…" : mistakes ? `${mistakes} soal untuk ditinjau` : "Belum ada soal tersimpan"}</span>
          </span>
          <span className="flex items-center gap-1 text-[13px] font-semibold text-maroon-600">
            {notebookOpen ? "Tutup" : "Buka"} <ChevronDown size={16} className={notebookOpen ? "rotate-180" : ""} />
          </span>
        </button>
      </div>
      <section id="buku-salah" hidden={!notebookOpen} className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 className="text-lg font-semibold tracking-tight">Buku Salah</h2>
          <span className="text-xs text-slate-500">Tersimpan di perangkat ini</span>
        </div>
        <MistakeNotebook key={storageScope} storageScope={storageScope} onCount={setMistakes} onCatalog={toggleNotebook} />
      </section>
      <QuotaStrip quota={quota} />
      <section className="rounded-[18px] bg-white px-4 py-2 sm:rounded-[18px] sm:px-6 sm:py-3">
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <h2 className="text-lg font-semibold tracking-tight">Katalog tryout</h2>
          <span className="text-xs text-slate-500">{finished} dari {packages.length} selesai</span>
        </div>
        <div className="mt-3 flex flex-col-reverse gap-2 border-b border-slate-100 pb-2 sm:mt-4 xl:flex-row xl:items-center xl:justify-between xl:pb-4">
          <div role="group" aria-label="Filter paket" className="flex flex-wrap items-center justify-between sm:justify-start sm:gap-1">
            {filters.map(([value,label]) => (
              <button type="button" key={value} aria-pressed={pkgFilter === value} onClick={() => setPkgFilter(value)}
                className="min-h-11 rounded-xl px-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 aria-pressed:bg-maroon-50 aria-pressed:font-semibold aria-pressed:text-maroon-700 sm:px-4 sm:text-sm">
                {label}
              </button>
            ))}
          </div>
          <label className="flex h-11 items-center gap-2 rounded-xl bg-surface px-3 text-slate-500 focus-within:ring-2 focus-within:ring-maroon-300 xl:w-64">
            <Search size={16} />
            <input type="search" aria-label="Cari di katalog tryout" placeholder="Cari paket atau materi" value={pkgQuery}
              onChange={e => setPkgQuery(e.target.value)} className="min-w-0 flex-1 bg-transparent text-base text-slate-800 outline-none placeholder:text-slate-500 sm:text-sm" />
          </label>
        </div>
        <div className="divide-y divide-slate-100">
          {visible.map(pkg => <PackageRow key={pkg.id} pkg={pkg} quota={quota} stats={pkgStats} now={now} />)}
        </div>
        {!visible.length && <div className="py-8 text-center text-sm">
          <p>{packages.length ? "Tidak ada paket yang cocok." : "Belum ada paket tryout."}</p>
          {!!packages.length && <button type="button" className="min-h-11 font-medium text-maroon-600" onClick={() => { setPkgFilter("ALL"); setPkgQuery(""); }}>Hapus filter dan pencarian</button>}
        </div>}
      </section>
    </div>
  );
}
