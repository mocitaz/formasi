import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, ChevronDown, LockKeyhole, Play, Search, Trophy } from "lucide-react";
import { MistakeNotebook } from "@/components/MistakeNotebook";
import { QuotaStrip } from "@/components/QuotaStrip";
import { quotaForPackage, type PackageQuota } from "@/lib/tryout/quota";
import { PackageCard } from "./PackageCard";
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
const GROUPS = [
  { type: "SKD", title: "SKD", note: "Seleksi Kompetensi Dasar", dot: "bg-[#2f4f8f]" },
  { type: "SKB", title: "SKB", note: "Seleksi Kompetensi Bidang", dot: "bg-[#1f7a6b]" },
] as const;
const panel = "rounded-[20px] bg-white shadow-[0_3px_18px_#401a2008]";

/** Status, tombol, dan tujuan satu paket di katalog. */
function CatalogCard({ pkg, quota, stats, now }: {
  pkg: DashboardPackageItem;
  quota: PackageQuota;
  stats: PackageStats;
  now: number;
}) {
  const result = stats.get(pkg.slug);
  const started = pkg.sessionExpiry !== undefined;
  const running = started && pkg.sessionExpiry! > now;
  const locked = !result && !started && !pkg.unlocked;
  const slot = result || started ? null : quotaForPackage(quota, pkg);
  const action = result ? "Buka rapor" : locked ? "Buka akses"
    : running ? "Lanjutkan"
    : started || pkg.isScheduled || !pkg.questionCount ? "Lihat detail" : "Mulai";
  const badge = result ? <><Trophy aria-hidden size={11} />{result.best} poin</>
    : started ? (running ? "Sesi aktif" : "Waktu habis")
    : locked ? <><LockKeyhole aria-hidden size={11} />{slot?.left === 0 ? "Jatah habis" : "Terkunci"}</>
    : pkg.isScheduled ? "Terjadwal" : pkg.isFree ? "Gratis" : "Premium";
  return (
    <PackageCard pkg={pkg} label={action} badge={badge} compact done={!!result}
      note={slot && !locked ? `Pakai 1 jatah ${slot.type}` : undefined}
      href={result ? "/dashboard/riwayat/" + result.latestId : locked ? "/dashboard?tab=transaksi" : "/tryout/" + pkg.slug}
      action={<>{action === "Mulai" || action === "Lanjutkan" ? <Play aria-hidden size={12} className="fill-current" /> : null}{action}{action === "Mulai" || action === "Lanjutkan" ? null : <ArrowRight aria-hidden size={13} />}</>} />
  );
}

export function TryoutCatalog({ quota, packages, pkgFilter, setPkgFilter, pkgQuery, setPkgQuery,
  pkgStats, storageScope, notebookOpen, toggleNotebook }: Props) {
  const [mistakes, setMistakes] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  // Di HP cukup 4 paket per kelompok agar SKB tidak terkubur jauh di bawah
  const [preview, setPreview] = useState(8);
  useEffect(() => {
    const phone = window.matchMedia("(max-width: 639px)");
    const update = () => setPreview(phone.matches ? 4 : 8);
    update();
    phone.addEventListener("change", update);
    return () => phone.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    setNow(Date.now());
    if (!packages.some(p => p.sessionExpiry)) return;
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, [packages]);
  useEffect(() => setOpened({}), [pkgFilter, pkgQuery]);

  const active = (p: DashboardPackageItem) => !!now && !!p.sessionExpiry && p.sessionExpiry > now && !pkgStats.has(p.slug);
  const resume = packages.find(active);
  const featured = resume ?? nextTryout(packages, pkgStats);
  const finished = packages.filter(p => pkgStats.has(p.slug)).length;
  const percent = packages.length ? Math.round((finished / packages.length) * 100) : 0;
  const available = (p: DashboardPackageItem) => active(p) ||
    (p.unlocked && !pkgStats.has(p.slug) && p.sessionExpiry === undefined && p.questionCount > 0 && !p.isScheduled);
  const order = (p: DashboardPackageItem) => active(p) ? 0 : available(p) ? (p.isFree ? 1 : 2)
    : pkgStats.has(p.slug) ? 3 : p.unlocked ? 4 : 5;
  const matches = (p: DashboardPackageItem, filter: PackageFilter) =>
    filter === "DONE" ? pkgStats.has(p.slug)
    : filter === "UNLOCKED" ? available(p)
    : filter === "ALL" || p.examType === filter;
  const query = pkgQuery.trim().toLowerCase();
  const found = packages.filter(p => !query || [p.title, p.description, p.examType].some(value => value.toLowerCase().includes(query)));
  const visible = found.filter(p => matches(p, pkgFilter)).sort((a,b) => order(a)-order(b));

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="grid gap-4 sm:gap-6 min-[80rem]:grid-cols-[minmax(0,1fr)_290px]">
        <section className="relative flex min-h-[176px] min-w-0 items-center overflow-hidden rounded-[20px] bg-maroon-800 p-4 text-white sm:px-6 sm:py-5">
          <div aria-hidden className="absolute inset-y-0 right-0 w-[52%] bg-maroon-600 [clip-path:polygon(26%_0,100%_0,100%_100%,0_100%)]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hero/peserta-cpns.webp" alt="" className="pointer-events-none absolute right-0 bottom-0 h-[90%] w-[47%] object-contain object-bottom sm:right-[5%] sm:h-[calc(100%-6px)] sm:w-[264px] sm:object-cover sm:object-top" />
          <div className="relative w-[60%] sm:w-[62%]">
            <p className="text-xs font-medium text-maroon-100">{resume ? "Sesi aktif" : featured ? "Rekomendasi tryout" : "Tryout CAT"}</p>
            <h1 className="mt-1.5 line-clamp-3 text-[clamp(18px,5.2vw,22px)] sm:line-clamp-2 leading-[1.14] font-bold tracking-[-0.035em] text-balance">
              {featured?.title.replace(/\s*\(Gratis\)$/, "") ?? (finished ? "Tinjau hasil tryout" : "Pilih paket belajar")}
            </h1>
            <p className="mt-1.5 text-xs text-maroon-50 sm:text-[13px]">
              {featured ? `${featured.questionCount} soal · ${featured.durationMinutes} menit` : `${finished} dari ${packages.length} paket selesai`}
            </p>
            <Link href={featured ? "/tryout/"+featured.slug : finished ? "/dashboard?tab=riwayat" : "/dashboard?tab=transaksi"}
              className="group mt-3 inline-flex min-h-11 lg:min-h-9 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-semibold text-maroon-700 shadow-lg shadow-black/10 transition-transform hover:-translate-y-0.5 sm:px-5">
              {resume ? "Lanjutkan ujian" : featured ? "Buka tryout" : finished ? "Lihat rapor" : "Lihat akses"}
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </section>

        <aside className={`${panel} flex flex-col justify-between gap-3 p-4`}>
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold tracking-tight">Progresmu</h2>
              <span className="text-xs text-slate-500">{percent}%</span>
            </div>
            <p className="mt-2 text-[30px] leading-none font-bold tracking-[-0.04em] text-maroon-700 tabular-nums">
              {finished}<span className="ml-1.5 text-sm font-medium tracking-normal text-slate-500">dari {packages.length} paket selesai</span>
            </p>
            <div role="progressbar" aria-label="Paket selesai" aria-valuenow={finished} aria-valuemin={0} aria-valuemax={packages.length} className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-maroon-600 motion-safe:transition-[width] motion-safe:duration-700" style={{ width: `${percent}%` }} />
            </div>
          </div>
          <button type="button" onClick={toggleNotebook} aria-expanded={notebookOpen} aria-controls="buku-salah"
            className="flex min-h-14 lg:min-h-12 w-full items-center gap-3 rounded-2xl bg-maroon-50 p-3 lg:py-2 text-left transition-colors hover:bg-maroon-100">
            <span className="grid size-10 lg:size-8 shrink-0 place-items-center rounded-xl bg-white text-maroon-700"><BookOpen aria-hidden size={18} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold">Buku Salah</span>
              <span className="block text-xs text-slate-600">{mistakes === null ? "Memuat soal…" : mistakes ? `${mistakes} soal untuk ditinjau` : "Belum ada soal tersimpan"}</span>
            </span>
            <ChevronDown aria-hidden size={17} className={`shrink-0 text-maroon-700 motion-safe:transition-transform ${notebookOpen ? "rotate-180" : ""}`} />
          </button>
        </aside>
      </div>

      <section id="buku-salah" hidden={!notebookOpen} className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 className="text-base font-semibold tracking-tight">Buku Salah</h2>
          <span className="text-xs text-slate-500">Tersimpan di akunmu</span>
        </div>
        <MistakeNotebook key={storageScope} storageScope={storageScope} onCount={setMistakes} onCatalog={toggleNotebook} />
      </section>
      <QuotaStrip quota={quota} />

      <section aria-labelledby="katalog" className="@container min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="katalog" className="text-base font-semibold tracking-tight">Katalog tryout</h2>
          <label className={`${panel} flex h-11 lg:h-9 w-full items-center gap-2 px-4 text-slate-500 focus-within:ring-2 focus-within:ring-maroon-300 sm:w-72`}>
            <Search aria-hidden size={16} />
            <input type="search" aria-label="Cari di katalog tryout" placeholder="Cari paket atau materi" value={pkgQuery}
              onChange={e => setPkgQuery(e.target.value)} className="min-w-0 flex-1 bg-transparent text-base text-slate-800 outline-none placeholder:text-slate-500 sm:text-sm" />
          </label>
        </div>
        <div role="group" aria-label="Filter paket" className="-mx-4 mt-3 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
          {filters.map(([value,label]) => (
            <button type="button" key={value} aria-pressed={pkgFilter === value} onClick={() => setPkgFilter(value)}
              className="min-h-10 lg:min-h-8 shrink-0 rounded-full px-3.5 text-[13px] font-semibold text-slate-500 transition-colors hover:bg-white hover:text-ink aria-pressed:bg-maroon-100 aria-pressed:text-maroon-700">
              {label} <span className="font-medium tabular-nums opacity-70">{found.filter(p => matches(p, value)).length}</span>
            </button>
          ))}
        </div>

        {/* SKD dan SKB dipisah agar tidak menumpuk */}
        {GROUPS.map(group => {
          const items = visible.filter(p => (p.examType === "SKB" ? "SKB" : "SKD") === group.type);
          if (!items.length) return null;
          const all = opened[group.type];
          return (
            <section key={group.type} aria-label={`Paket ${group.title}`} className="mt-6 first-of-type:mt-4">
              <h3 className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span aria-hidden className={`size-2.5 rounded-full ${group.dot}`} />
                <span className="text-base font-semibold">{group.title}</span>
                <span className="text-xs text-slate-500">{group.note} · {items.length} paket</span>
              </h3>
              {/* Kolom mengikuti lebar area, bukan lebar layar, karena sidebar bisa diringkas */}
              <div className="mt-3 grid grid-cols-1 gap-3 sm:gap-4 @md:grid-cols-2 @2xl:grid-cols-3 @4xl:grid-cols-4">
                {items.slice(0, all ? items.length : preview).map(pkg => <CatalogCard key={pkg.id} pkg={pkg} quota={quota} stats={pkgStats} now={now} />)}
              </div>
              {items.length > preview && (
                <button type="button" aria-expanded={!!all} onClick={() => setOpened({ ...opened, [group.type]: !all })} className={`${panel} mt-3 flex min-h-12 w-full items-center justify-center gap-1.5 text-sm font-semibold hover:bg-maroon-50`}>
                  {all ? "Ringkas" : `Lihat ${items.length - preview} paket ${group.title} lainnya`} <ChevronDown aria-hidden size={16} className={all ? "rotate-180" : ""} />
                </button>
              )}
            </section>
          );
        })}
        {!visible.length && <div className={`${panel} mt-3 py-10 text-center text-sm`}>
          <p>{packages.length ? "Tidak ada paket yang cocok." : "Belum ada paket tryout."}</p>
          {!!packages.length && <button type="button" className="min-h-11 lg:min-h-9 font-medium text-maroon-600" onClick={() => { setPkgFilter("ALL"); setPkgQuery(""); }}>Hapus filter dan pencarian</button>}
        </div>}
      </section>
    </div>
  );
}
