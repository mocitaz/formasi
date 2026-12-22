"use client";

import Link from "next/link";
import type {
  TabId,
  DashboardInstansiOption,
  DashboardProdiOption,
  DashboardPackageItem,
  DashboardProductItem,
  DashboardSeatInfo,
  PackageFilter,
  HistoryFilter,
  OrderFilter,
} from "@/components/dashboard/types";
import type { SessionUser } from "@/lib/auth/session";
import type { SandboxOrder, AttemptRecord, DashboardAnnouncement } from "@/lib/tryout/runtime";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { sendInteraction } from "@/lib/analytics/browser";
import { useShortlist, invalidateShortlistAuth } from "@/lib/shortlist";
import type { DailyStreakData } from "@/components/InteractiveDrill";
import { computeDailyStreak } from "@/lib/tryout/streak";
import { TIER_META } from "@/components/dashboard/format";
import { useDashboardProgress } from "@/components/dashboard/useDashboardProgress";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import {
  Menu,
  ChevronRight,
  X,
  Target,
  Search,
  Play,
  ArrowRight,
  Award,
  Flame,
  BookmarkCheck,
  Compass,
  Scale,
  CreditCard,
  Pencil,
  FileCheck2,
  ArrowUpRight,
  LayoutDashboard,
  History,
  Bookmark,
  UserCog,
  LogOut,
} from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { InstansiLogo } from "@/components/InstansiLogo";
import { num } from "@/lib/format";
import { RadarFormasi } from "@/components/RadarFormasi";
import { ScoreTrend } from "@/components/dashboard/ScoreTrend";
import type { PackageQuota } from "@/lib/tryout/quota";
import { TryoutCatalog } from "@/components/dashboard/TryoutCatalog";
import { AttemptHistory } from "@/components/dashboard/AttemptHistory";
import { MistakeNotebook } from "@/components/MistakeNotebook";
import { TersimpanPage } from "@/components/TersimpanPage";
import { BandingkanPage } from "@/components/BandingkanPage";
import { BillingPanel } from "@/components/dashboard/BillingPanel";
import { DashboardProfileHub } from "@/components/DashboardProfileHub";

export type {
  DashboardInstansiOption,
  DashboardPackageItem,
  DashboardProductItem,
  DashboardSeatInfo,
  DashboardProdiOption,
} from "@/components/dashboard/types";

const VALID_TABS: TabId[] = [
  "ringkasan",
  "tryout",
  "riwayat",
  "buku-salah",
  "tersimpan",
  "bandingkan",
  "transaksi",
  "profil",
];
const STREAK_KEY_PREFIX = "formasi_daily_streak_v1";

const JALUR_INFO: Record<SessionUser["jalurKebutuhan"], { label: string; pg: string; detail: string }> = {
  UMUM: {
    label: "Kebutuhan Umum",
    pg: "TWK ≥ 65 · TIU ≥ 80 · TKP ≥ 166",
    detail: "Semua sub-tes wajib memenuhi ambang batas sekaligus (KepmenPANRB 674/2026).",
  },
  CUMLAUDE: {
    label: "Lulusan Terbaik (Cumlaude)",
    pg: "Kumulatif ≥ 311 · TIU ≥ 85",
    detail: "Fokus nilai kumulatif SKD minimal 311 dengan TIU minimal 85.",
  },
  DIASPORA: {
    label: "Diaspora",
    pg: "Kumulatif ≥ 311 · TIU ≥ 85",
    detail: "Fokus nilai kumulatif SKD minimal 311 dengan TIU minimal 85.",
  },
  DISABILITAS: {
    label: "Penyandang Disabilitas",
    pg: "Kumulatif ≥ 286 · TIU ≥ 60",
    detail: "Tersedia durasi aksesibilitas 130 menit untuk disabilitas sensorik netra.",
  },
  PAPUA: {
    label: "Putra/Putri Papua",
    pg: "Kumulatif ≥ 286 · TIU ≥ 60",
    detail: "Fokus nilai kumulatif SKD minimal 286 dengan TIU minimal 60.",
  },
};

export function DashboardWorkspace({
  user,
  instansiOptions,
  prodiOptions,
  packages,
  quota,
  products,
  userOrders,
  userAttempts,
  packageTitles,
  announcement,
  seatInfo = null,
}: {
  user: SessionUser;
  instansiOptions: DashboardInstansiOption[];
  prodiOptions: DashboardProdiOption[];
  packages: DashboardPackageItem[];
  quota: PackageQuota;
  products: DashboardProductItem[];
  userOrders: SandboxOrder[];
  userAttempts: AttemptRecord[];
  packageTitles: Record<string, string>;
  announcement: DashboardAnnouncement;
  seatInfo?: DashboardSeatInfo | null;
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const tabParam = sp.get("tab") as TabId | null;
  const activeTab: TabId = tabParam && VALID_TABS.includes(tabParam) ? tabParam : "ringkasan";
  useEffect(() => {
    if (activeTab === "transaksi") sendInteraction("pricing_viewed");
  }, [activeTab]);
  const sectionParam = sp.get("section");
  const profileSection: "biodata" | "target" | "preferensi" | "keamanan" =
    sectionParam === "target" || sectionParam === "preferensi" || sectionParam === "keamanan"
      ? sectionParam
      : "biodata";

  const emailLower = user.email.toLowerCase();
  const { saved: savedIds, compare: compareIds } = useShortlist(emailLower);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [heroSearch, setHeroSearch] = useState("");
  const [selectedTrendIdx, setSelectedTrendIdx] = useState<number | null>(null);

  // Streak state (dihitung dari riwayat Tryout CAT nyata + fallback localStorage per akun)
  const [streak, setStreak] = useState<DailyStreakData>(() => computeDailyStreak(userAttempts));

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`${STREAK_KEY_PREFIX}:${emailLower}`);
      const parsed = raw ? (JSON.parse(raw) as DailyStreakData) : null;
      setStreak(computeDailyStreak(userAttempts, parsed));
    } catch {
      setStreak(computeDailyStreak(userAttempts));
    }
  }, [emailLower, userAttempts]);

  // Filter Tryout, Riwayat & Transaksi
  const [pkgFilter, setPkgFilter] = useState<PackageFilter>("ALL");
  const [pkgQuery, setPkgQuery] = useState("");
  const [histFilter, setHistFilter] = useState<HistoryFilter>("ALL");
  const [histQuery, setHistQuery] = useState("");
  const [orderFilter, setOrderFilter] = useState<OrderFilter>("ALL");

  // State profil sinkron untuk sidebar & ringkasan
  const [name, setName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.avatarUrl ?? null);
  const [jalur, setJalur] = useState<SessionUser["jalurKebutuhan"]>(user.jalurKebutuhan);
  const [targetInstansiSlug, setTargetInstansiSlug] = useState(user.targetInstansiSlug ?? "");

  const switchTab = (next: TabId) => {
    setMobileOpen(false);
    const url = next === "ringkasan" ? "/dashboard" : `/dashboard?tab=${next}`;
    router.push(url, { scroll: false });
  };

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim();
    if (!q) return;
    setPkgQuery(q);
    switchTab("tryout");
  };

  const selectedInstansi = instansiOptions.find((i) => i.slug === targetInstansiSlug);
  const pgRule = JALUR_INFO[jalur];
  const tierMeta = TIER_META[user.activeTier];
  const firstName = user.name.trim().split(/\s+/)[0] || user.name;

  const {
    bestScore, bestPassed, trendPoints, latestSkd, subtestChecks, subtestPassedCount,
    pkgStats, trendSummary, activeTrendAttempt, nextTryoutPkg,
  } = useDashboardProgress(userAttempts, packages, jalur, selectedTrendIdx);
  const unlockedCount = useMemo(() => packages.filter((p) => p.unlocked).length, [packages]);
  const pendingOrders = useMemo(
    () => userOrders.filter((o) => o.status === "PENDING"),
    [userOrders],
  );

  const getOrderCheckoutHref = (o: SandboxOrder) => {
    const prod = o.snapshot?.product ?? products.find((p) => p.id === o.productId) ?? products.find((p) => p.tier === o.tier);
    const slug = prod?.slug ?? "eceran-tryout-akbar";
    return `/checkout/${encodeURIComponent(slug)}?order=${encodeURIComponent(o.orderCode)}`;
  };

  const [confirmLogout, setConfirmLogout] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);

  const logout = async () => {
    setLogoutBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      invalidateShortlistAuth(null);
      router.push("/");
      router.refresh();
    } finally {
      setLogoutBusy(false);
    }
  };

  const renderSidebar = () => (
    <DashboardSidebar
      switchTab={switchTab}
      activeTab={activeTab}
      packages={packages}
      userAttempts={userAttempts}
      savedCount={savedIds.length}
      compareCount={compareIds.length}
      tierMeta={tierMeta}
      user={user}
      setConfirmLogout={setConfirmLogout}
    />
  );

  // Clean Minimal Sub-Tab Header + Optional Paired Sub-Tab Switcher (sinkron dengan 5 menu Bottom Nav mobile)
  const renderSubTabHeader = (
    title: string,
    subtitle: string,
    switcher?: Array<{ id: TabId; label: string; count?: number }>,
  ) => (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Buka navigasi"
          className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-ink transition-colors hover:bg-[#FAFAFB] lg:hidden"
        >
          <Menu className="size-4" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <button
              type="button"
              onClick={() => switchTab("ringkasan")}
              className="transition-colors hover:text-ink"
            >
              Beranda
            </button>
            <ChevronRight aria-hidden className="size-3" />
            <span className="truncate text-slate-600">{title}</span>
          </div>
          <h1 className="mt-0.5 text-[18px] font-bold tracking-[-0.02em] text-ink sm:text-[21px]">
            {title}
          </h1>
          <p className="mt-0.5 text-[12.5px] text-slate-500">{subtitle}</p>
        </div>
      </div>

      {switcher && switcher.length > 0 ? (
        <div
          role="tablist"
          aria-label={`Navigasi ${title}`}
          className="grid w-full grid-cols-2 gap-1 rounded-xl border border-slate-200/85 bg-white p-1 sm:inline-flex sm:w-auto sm:shrink-0"
        >
          {switcher.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => switchTab(item.id)}
                className={`inline-flex h-8.5 items-center justify-center gap-1.5 rounded-lg px-3.5 text-[12px] font-semibold transition-colors ${
                  active
                    ? "bg-[#0F172A] text-white"
                    : "text-slate-600 hover:bg-[#FAFAFB] hover:text-ink"
                }`}
              >
                <span className="truncate">{item.label}</span>
                {typeof item.count === "number" && item.count > 0 ? (
                  <span
                    className={`rounded-md px-1.5 py-px text-[10px] font-bold tabular-nums ${
                      active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </header>
  );

  return (
    <div className="flex min-h-dvh bg-[#FAFBFD] text-[#0F172A]">
      {/* Fixed Left Sidebar (Desktop) */}
      <aside className="sticky top-0 hidden h-dvh w-[252px] shrink-0 border-r border-slate-200/80 bg-white lg:block">
        {renderSidebar()}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden
          />
          <aside className="relative z-10 flex h-full w-[264px] max-w-[82vw] flex-col bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Tutup menu"
              className="absolute right-3 top-4 inline-flex size-8 items-center justify-center rounded-full bg-slate-100 text-[#475569]"
            >
              <X className="size-4" />
            </button>
            {renderSidebar()}
          </aside>
        </div>
      ) : null}

      {/* Main Content Canvas (pb-24 di HP agar aman dari Fixed Bottom Nav) */}
      <div className="min-w-0 flex-1 bg-[#FAFBFD] px-3.5 pb-24 pt-4 sm:px-7 sm:py-6 lg:pb-10">
        <div className="mx-auto w-full max-w-[1280px] space-y-5">
          {/* ================= TAB 1: BERANDA (MOBILE-FIRST & SELARAS DESIGN SYSTEM) ================= */}
          {activeTab === "ringkasan" ? (
            <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_316px]">
              {/* KOLOM UTAMA */}
              <div className="min-w-0 space-y-4 sm:space-y-5">
                {/* 1. MOBILE COMPACT HEADER (Avatar + Sapaan + Tier + Target Instansi) */}
                <div className="flex items-center justify-between gap-2.5 lg:hidden">
                  <button
                    type="button"
                    onClick={() => switchTab("profil")}
                    className="flex min-w-0 items-center gap-2.5 text-left"
                  >
                    <UserAvatar name={name.trim() || user.name} avatarUrl={avatarUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-[14.5px] font-bold leading-tight text-ink">
                        Halo, {firstName}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                        <span className="inline-flex rounded-full bg-[#0F172A] px-2 py-px text-[9.5px] font-bold text-white">
                          {tierMeta.short}
                        </span>
                        <span className="truncate">{pgRule.label}</span>
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => switchTab("profil")}
                      className="inline-flex h-8.5 max-w-[138px] items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2.5 text-[11.5px] font-semibold text-ink transition-colors hover:bg-[#FAFAFB]"
                    >
                      {selectedInstansi ? (
                        <InstansiLogo
                          logo={selectedInstansi.logo}
                          nama={selectedInstansi.nama}
                          singkatan={selectedInstansi.singkatan}
                          size={18}
                        />
                      ) : (
                        <Target aria-hidden className="size-3.5 shrink-0 text-[#DC2626]" />
                      )}
                      <span className="truncate">
                        {selectedInstansi ? selectedInstansi.singkatan || selectedInstansi.nama : "Target"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMobileOpen(true)}
                      aria-label="Buka semua menu"
                      className="inline-flex size-8.5 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 transition-colors hover:bg-[#FAFAFB] hover:text-ink"
                    >
                      <Menu className="size-4" />
                    </button>
                  </div>
                </div>

                {/* Desktop Top Search Bar (disembunyikan di HP agar langsung masuk ke aksi utama) */}
                <form onSubmit={handleHeroSearch} className="relative hidden lg:block">
                  <Search
                    aria-hidden
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="search"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder="Cari tryout SKD, SKB, atau materi latihan…"
                    className="h-10 w-full rounded-xl border border-slate-200/85 bg-white pl-10 pr-4 text-[13px] text-ink placeholder:text-slate-400 transition-colors focus:border-slate-400 focus:outline-none"
                  />
                </form>

                {/* 2. HERO ACTION CARD — SMART NEXT STEP (Selaras banner /instansi/[slug]) */}
                <section className="overflow-hidden rounded-[20px] border border-[#DCE7F5] bg-gradient-to-r from-[#F8FBFF] via-[#F2F7FE] to-[#EAF2FC]">
                  <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[1.35fr_0.65fr]">
                    <div className="p-4 sm:p-6">
                      <div className="hidden items-center gap-2 lg:flex">
                        <span className="inline-flex rounded-full bg-[#0F172A] px-2.5 py-0.5 text-[10px] font-bold text-white">
                          {tierMeta.short}
                        </span>
                        <span className="text-[11.5px] font-medium text-slate-500">{pgRule.label}</span>
                      </div>

                      <h1 className="text-[18px] font-bold leading-snug tracking-[-0.025em] text-ink sm:text-[22px] lg:mt-2">
                        {userAttempts.length === 0
                          ? `Siap mulai simulasi pertamamu, ${firstName}?`
                          : `Lanjutkan ritme belajarmu, ${firstName}`}
                      </h1>
                      <p className="mt-1.5 max-w-[440px] text-[12.5px] leading-relaxed text-slate-600 sm:text-[13px]">
                        {announcement.isActive && announcement.message ? (
                          <>
                            <span className="font-semibold text-ink">{announcement.title}</span> — {announcement.message}
                          </>
                        ) : selectedInstansi ? (
                          <>
                            Target aktif:{" "}
                            <span className="font-semibold text-ink">{selectedInstansi.nama}</span>.{" "}
                            {nextTryoutPkg
                              ? `Rekomendasi berikutnya: ${nextTryoutPkg.title}.`
                              : "Jaga skor di atas passing grade tiap minggu."}
                          </>
                        ) : (
                          <>
                            {nextTryoutPkg
                              ? `Rekomendasi berikutnya: ${nextTryoutPkg.title} (${nextTryoutPkg.questionCount} soal · ${nextTryoutPkg.durationMinutes} mnt).`
                              : "Pilih simulasi CAT 110 soal SKD atau paket SKB untuk mengukur kesiapanmu."}
                          </>
                        )}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <Link
                          href={nextTryoutPkg ? `/tryout/${nextTryoutPkg.slug}` : "/tryout"}
                          className="inline-flex h-9.5 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C] sm:flex-none"
                        >
                          <Play aria-hidden className="size-3.5 fill-current" />
                          <span>{userAttempts.length === 0 ? "Mulai Tryout Gratis" : "Lanjut Tryout"}</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => switchTab("tryout")}
                          className="inline-flex h-9.5 flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200/90 bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-[#FAFAFB] sm:flex-none"
                        >
                          <span>Semua Paket</span>
                          <ArrowRight aria-hidden className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* 3D Isometric Classroom Illustration */}
                    <div className="hidden items-center justify-center p-3 sm:flex sm:pr-5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/dashboard/classroom-hero-3d.webp?v=3"
                        alt="Ilustrasi ruang belajar CPNS 2026"
                        draggable={false}
                        className="h-[154px] w-auto select-none object-contain drop-shadow-[0_12px_18px_rgba(15,23,42,0.10)]"
                      />
                    </div>
                  </div>
                </section>

                {/* Pending Payment Alert (jika ada transaksi PENDING) */}
                {pendingOrders.length > 0 && (
                  <section className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-amber-200/90 bg-[#FFFBEB] px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-amber-800">
                        Menunggu Pembayaran ({pendingOrders.length})
                      </p>
                      <p className="mt-0.5 truncate text-[12.5px] font-semibold text-ink">
                        {pendingOrders[0].productName} ·{" "}
                        <span className="tabular-nums text-[#DC2626]">Rp{num(pendingOrders[0].amountIdr)}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        href={getOrderCheckoutHref(pendingOrders[0])}
                        className="inline-flex h-8.5 items-center gap-1.5 rounded-xl bg-[#DC2626] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                      >
                        Bayar <ArrowRight aria-hidden className="size-3.5" />
                      </Link>
                      {pendingOrders.length > 1 && (
                        <button
                          type="button"
                          onClick={() => switchTab("transaksi")}
                          className="inline-flex h-8.5 items-center rounded-xl border border-amber-200 bg-white px-3 text-[12px] font-semibold text-amber-900 hover:bg-amber-50"
                        >
                          Semua
                        </button>
                      )}
                    </div>
                  </section>
                )}

                {/* 3. SATU KARTU KPI FLAT HAIRLINE (3 KOLOM SEJAJAR DI HP & DESKTOP — HEMAT SCROLL!) */}
                <section
                  aria-label="Ringkasan progres belajar"
                  className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white shadow-[0_2px_10px_-6px_rgba(15,23,42,0.05)]"
                >
                  <div className="grid grid-cols-3 divide-x divide-slate-100">
                    {/* Kolom 1: Skor Terbaik */}
                    <button
                      type="button"
                      onClick={() => switchTab("riwayat")}
                      className="flex flex-col justify-between p-3 text-left transition-colors hover:bg-[#FAFAFB] sm:p-4"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[10.5px] font-medium text-slate-500 sm:text-[11.5px]">Skor Terbaik</span>
                        <Award aria-hidden className="hidden size-3.5 shrink-0 text-slate-400 sm:inline" />
                      </div>
                      <p className="mt-1.5 text-[19px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums sm:text-[24px]">
                        {bestScore > 0 ? bestScore : "0"}
                        <span className="ml-0.5 text-[10.5px] font-medium text-slate-400 sm:text-[12px]">/550</span>
                      </p>
                      <p className="mt-1.5 truncate text-[10.5px] font-semibold sm:text-[11px]">
                        <span className={bestPassed ? "text-[#0F766E]" : "text-slate-500"}>
                          {bestPassed ? "Lolos PG" : latestSkd ? "Belum PG" : "Belum ujian SKD"}
                        </span>
                      </p>
                    </button>

                    {/* Kolom 2: Streak & Harian */}
                    <button
                      type="button"
                      onClick={() => switchTab("tryout")}
                      className="flex flex-col justify-between p-3 text-left transition-colors hover:bg-[#FAFAFB] sm:p-4"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[10.5px] font-medium text-slate-500 sm:text-[11.5px]">Streak</span>
                        <Flame aria-hidden className="hidden size-3.5 shrink-0 text-[#DC2626] sm:inline" />
                      </div>
                      <p className="mt-1.5 text-[19px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums sm:text-[24px]">
                        {streak.streakDays}
                        <span className="ml-0.5 text-[10.5px] font-medium text-slate-400 sm:text-[12px]">hr</span>
                      </p>
                      <p className="mt-1.5 truncate text-[10.5px] text-slate-500 tabular-nums sm:text-[11px]">
                        {streak.todayAnswered}/{streak.dailyGoal} soal hari ini
                      </p>
                    </button>

                    {/* Kolom 3: Sub-Tes SKD */}
                    <button
                      type="button"
                      onClick={() => switchTab("riwayat")}
                      className="flex flex-col justify-between p-3 text-left transition-colors hover:bg-[#FAFAFB] sm:p-4"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[10.5px] font-medium text-slate-500 sm:text-[11.5px]">Sub-Tes SKD</span>
                        <Target aria-hidden className="hidden size-3.5 shrink-0 text-slate-400 sm:inline" />
                      </div>
                      <p className="mt-1.5 text-[19px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums sm:text-[24px]">
                        {latestSkd ? `${subtestPassedCount}/3` : "0/3"}
                      </p>
                      <div className="mt-1.5 flex items-center gap-1">
                        {subtestChecks.map((s) => (
                          <span
                            key={s.code}
                            className={`rounded px-1 py-px text-[9px] font-bold sm:px-1.5 sm:text-[10px] ${
                              !latestSkd
                                ? "bg-slate-100 text-slate-500"
                                : s.ok
                                  ? "bg-[#0D9488] text-white"
                                  : "bg-[#DC2626] text-white"
                            }`}
                          >
                            {s.code}
                          </span>
                        ))}
                      </div>
                    </button>
                  </div>
                </section>

                {/* 4. SHORTCUT CEPAT 4 KOLOM (KHUSUS HP — 1 TAP TANPA BUKA DRAWER) */}
                <section aria-label="Pintasan cepat" className="grid grid-cols-4 gap-2 lg:hidden">
                  <button
                    type="button"
                    onClick={() => switchTab("buku-salah")}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200/85 bg-white px-2 py-2.5 text-center transition-colors hover:bg-[#FAFAFB]"
                  >
                    <span className="inline-flex size-8 items-center justify-center rounded-xl bg-amber-50 text-[#B45309]">
                      <BookmarkCheck aria-hidden className="size-4" />
                    </span>
                    <span className="text-[10.5px] font-semibold text-ink">Buku Salah</span>
                  </button>
                  <Link
                    href="/cari"
                    className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200/85 bg-white px-2 py-2.5 text-center transition-colors hover:bg-[#FAFAFB]"
                  >
                    <span className="inline-flex size-8 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                      <Compass aria-hidden className="size-4" />
                    </span>
                    <span className="text-[10.5px] font-semibold text-ink">Cari Formasi</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => switchTab("bandingkan")}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200/85 bg-white px-2 py-2.5 text-center transition-colors hover:bg-[#FAFAFB]"
                  >
                    <span className="inline-flex size-8 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E]">
                      <Scale aria-hidden className="size-4" />
                    </span>
                    <span className="text-[10.5px] font-semibold text-ink">Bandingkan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchTab("transaksi")}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200/85 bg-white px-2 py-2.5 text-center transition-colors hover:bg-[#FAFAFB]"
                  >
                    <span className="inline-flex size-8 items-center justify-center rounded-xl bg-slate-100 text-ink">
                      <CreditCard aria-hidden className="size-4" />
                    </span>
                    <span className="text-[10.5px] font-semibold text-ink">Paket</span>
                  </button>
                </section>

                {/* Radar Formasi (hanya muncul bila ada perubahan pada formasi tersimpan) */}
                <RadarFormasi email={emailLower} />

                {/* 5. SIMULASI & TRYOUT (Flat Hairline Card — Selaras /cari & /tryout) */}
                <section className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white shadow-[0_2px_10px_-6px_rgba(15,23,42,0.05)]">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-[#FAFBFD] px-4 py-3 sm:px-5">
                    <h2 className="text-[14px] font-bold tracking-[-0.02em] text-ink">
                      Simulasi &amp; Tryout
                    </h2>
                    <button
                      type="button"
                      onClick={() => switchTab("tryout")}
                      className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-slate-600 transition-colors hover:text-ink"
                    >
                      Lihat semua <ChevronRight aria-hidden className="size-3.5" />
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {packages.slice(0, 4).map((pkg) => {
                      const st = pkgStats.get(pkg.slug);
                      const isSkb = pkg.examType === "SKB";
                      const iconSrc = isSkb
                        ? "/tryout/icon-skb.webp"
                        : pkg.isScheduled
                          ? "/tryout/icon-nasional.webp"
                          : pkg.isFree
                            ? "/tryout/icon-starter.webp"
                            : "/tryout/icon-hots.webp";

                      return (
                        <Link
                          key={pkg.id}
                          href={pkg.unlocked ? `/tryout/${pkg.slug}` : "/paket"}
                          className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[#FAFAFB] sm:px-5"
                        >
                          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white p-1.5">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={iconSrc} alt="" className="size-6 object-contain" />
                          </span>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13.5px] font-bold text-ink">
                              {pkg.title}
                            </p>
                            <p className="mt-0.5 text-[11.5px] text-slate-500 tabular-nums">
                              {pkg.questionCount} soal · {pkg.durationMinutes} menit
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold tabular-nums ${
                                !pkg.unlocked
                                  ? "bg-slate-100 text-slate-600"
                                  : st
                                    ? "bg-[#0D9488] text-white"
                                    : pkg.isFree
                                      ? "bg-[#0D9488] text-white"
                                      : "bg-[#2563EB] text-white"
                              }`}
                            >
                              {!pkg.unlocked ? "Premium" : st ? `Skor ${st.best}` : pkg.isFree ? "Gratis" : "Terbuka"}
                            </span>
                            <ChevronRight
                              aria-hidden
                              className="size-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
                            />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>

                {/* 5. PERKEMBANGAN SKOR (Flat Hairline Interactive Column Chart) */}
                {trendPoints.length > 0 ? (
                  <ScoreTrend
                    trendPoints={trendPoints}
                    trendSummary={trendSummary}
                    activeTrendAttempt={activeTrendAttempt}
                    setSelectedTrendIdx={setSelectedTrendIdx}
                    packageTitles={packageTitles}
                  />
                ) : null}
              </div>

              {/* KOLOM KANAN: CLEAN STUDY RAIL (Flat Hairline Cards) */}
              <aside className="space-y-4 xl:sticky xl:top-6">
                {/* 1. Kartu Profil Peserta */}
                <div className="rounded-[20px] border border-slate-200/85 bg-white p-5">
                  <div className="flex items-center gap-3">
                    <UserAvatar
                      name={name.trim() || user.name}
                      avatarUrl={avatarUrl}
                      size="md"
                      className="size-12 shrink-0 ring-2 ring-slate-100"
                    />
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-[14.5px] font-bold tracking-[-0.015em] text-ink">
                        {name.trim() || user.name}
                      </h2>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex rounded-full bg-[#0F172A] px-2 py-0.5 text-[10px] font-bold text-white">
                          {tierMeta.short}
                        </span>
                        <span className="truncate text-[11.5px] text-slate-500">{pgRule.label}</span>
                      </div>
                    </div>
                  </div>

                  {/* Target Instansi Ringkas */}
                  <button
                    type="button"
                    onClick={() => switchTab("profil")}
                    className="mt-4 flex w-full items-center gap-2.5 rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-3 py-2.5 text-left transition-colors hover:bg-slate-100/70"
                  >
                    {selectedInstansi ? (
                      <InstansiLogo
                        logo={selectedInstansi.logo}
                        nama={selectedInstansi.nama}
                        singkatan={selectedInstansi.singkatan}
                        size={28}
                      />
                    ) : (
                      <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-red-50 text-[#DC2626]">
                        <Target aria-hidden className="size-3.5" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[10.5px] font-medium text-slate-400">Instansi Target</p>
                      <p className="truncate text-[12.5px] font-bold text-ink">
                        {selectedInstansi ? selectedInstansi.singkatan || selectedInstansi.nama : "Pilih target instansi"}
                      </p>
                    </div>
                    <Pencil aria-hidden className="size-3.5 shrink-0 text-slate-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() => switchTab("profil")}
                    className="mt-3 inline-flex h-9 w-full items-center justify-center rounded-xl bg-[#0F172A] text-[12px] font-semibold text-white transition-colors hover:bg-slate-800"
                  >
                    Kelola Profil &amp; Target
                  </button>
                </div>

                {/* 2. Ambang Sub-Tes SKD */}
                <div className="rounded-[20px] border border-slate-200/85 bg-white p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[14px] font-bold tracking-[-0.015em] text-ink">
                      Ambang Sub-Tes SKD
                    </h3>
                    <span className="text-[11px] font-medium text-slate-500">{pgRule.label}</span>
                  </div>

                  <div className="mt-3.5 space-y-3">
                    {subtestChecks.map((s) => {
                      const pct = Math.min(100, Math.round((s.score / s.max) * 100));
                      const diff = s.pg > 0 ? s.score - s.pg : null;
                      return (
                        <div key={s.code}>
                          <div className="flex items-center justify-between text-[12px]">
                            <span className="font-semibold text-ink">
                              {s.code}{" "}
                              <span className="font-normal text-slate-400">
                                {s.pg > 0 ? `· PG ${s.pg}` : ""}
                              </span>
                            </span>
                            <span className="font-bold tabular-nums text-ink">
                              {latestSkd ? s.score : 0}
                              <span className="font-normal text-slate-400">/{s.max}</span>
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full transition-all ${
                                !latestSkd
                                  ? "bg-slate-300"
                                  : s.ok
                                    ? "bg-[#0D9488]"
                                    : "bg-[#DC2626]"
                              }`}
                              style={{ width: `${Math.max(latestSkd ? 6 : 0, pct)}%` }}
                            />
                          </div>
                          {latestSkd && diff !== null ? (
                            <p
                              className={`mt-1 text-[11px] font-semibold ${
                                diff >= 0 ? "text-[#0D9488]" : "text-[#DC2626]"
                              }`}
                            >
                              {diff >= 0 ? `Aman +${diff} poin di atas PG` : `Kurang ${Math.abs(diff)} poin ke PG`}
                            </p>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => switchTab("buku-salah")}
                    className="mt-4 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-[#FAFBFD] text-[12px] font-semibold text-ink transition-colors hover:bg-slate-100/80"
                  >
                    Review Buku Salah <ArrowRight aria-hidden className="size-3.5 text-slate-500" />
                  </button>
                </div>

                {/* 3. Pintasan Alat CPNS */}
                <div className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <h3 className="text-[13.5px] font-bold tracking-[-0.015em] text-ink">
                      Alat Riset CPNS
                    </h3>
                    <span className="text-[10.5px] font-medium text-slate-400">Akses cepat</span>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {[
                      {
                        href: "/cari",
                        title: "Cari Formasi 2026",
                        sub: "28.683 lowongan 1-to-1 ijazah",
                        icon: Compass,
                      },
                      {
                        href: "/statistik",
                        title: "Statistik & Rasio BKN",
                        sub: "Pantau persaingan pelamar vs kuota",
                        icon: Target,
                      },
                      {
                        href: "/informasi",
                        title: "Edaran 23 Instansi",
                        sub: "Syarat khusus & batas usia resmi",
                        icon: FileCheck2,
                      },
                    ].map((tool) => {
                      const ToolIcon = tool.icon;
                      return (
                        <Link
                          key={tool.href}
                          href={tool.href}
                          className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[#FAFAFB]"
                        >
                          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-[#FAFBFD] text-ink">
                            <ToolIcon aria-hidden className="size-3.5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[12.5px] font-semibold text-ink">
                              {tool.title}
                            </span>
                            <span className="block truncate text-[11px] text-slate-500">{tool.sub}</span>
                          </span>
                          <ArrowUpRight
                            aria-hidden
                            className="size-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
                          />
                        </Link>
                      );
                    })}
                  </div>

                  {user.activeTier === "FREE" ? (
                    <div className="border-t border-slate-100 p-3.5">
                      <button
                        type="button"
                        onClick={() => switchTab("transaksi")}
                        className="flex w-full items-center justify-between gap-2 rounded-xl bg-[#0F172A] px-3.5 py-2.5 text-left text-white transition-colors hover:bg-slate-800"
                      >
                        <span className="min-w-0">
                          <span className="block text-[12px] font-bold">Buka Semua Tryout CAT</span>
                          <span className="block text-[10.5px] text-white/70">Upgrade ke CASN Pro</span>
                        </span>
                        <ArrowRight aria-hidden className="size-3.5 shrink-0 text-white/80" />
                      </button>
                    </div>
                  ) : savedIds.length > 0 ? (
                    <div className="border-t border-slate-100 p-3.5">
                      <button
                        type="button"
                        onClick={() => switchTab("tersimpan")}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-3.5 py-2.5 text-left transition-colors hover:bg-slate-100/80"
                      >
                        <span className="min-w-0">
                          <span className="block text-[12px] font-bold text-ink">
                            {savedIds.length} Formasi Tersimpan
                          </span>
                          <span className="block text-[10.5px] text-slate-500">Lihat shortlist &amp; bandingkan</span>
                        </span>
                        <ArrowRight aria-hidden className="size-3.5 shrink-0 text-slate-500" />
                      </button>
                    </div>
                  ) : null}
                </div>
              </aside>
            </div>
          ) : null}

          {/* ================= TAB 2: KATALOG TRYOUT ================= */}
          {activeTab === "tryout" ? (
            <div className="space-y-4 sm:space-y-5">
              {renderSubTabHeader(
                "Katalog Tryout CAT",
                "Pilih simulasi SKD & SKB sesuai paket aktif. Urutan dimulai dari paket gratis.",
                [
                  { id: "tryout", label: "Katalog Tryout", count: packages.length },
                  { id: "buku-salah", label: "Buku Salah" },
                ],
              )}

              <TryoutCatalog
                quota={quota}
                packages={packages}
                unlockedCount={unlockedCount}
                pkgFilter={pkgFilter}
                setPkgFilter={setPkgFilter}
                pkgQuery={pkgQuery}
                setPkgQuery={setPkgQuery}
                pkgStats={pkgStats}
                switchTab={switchTab}
              />
            </div>
          ) : null}

          {/* ================= TAB 3: RIWAYAT & RAPOR ================= */}
          {activeTab === "riwayat" ? (
            <div className="space-y-4 sm:space-y-5">
              {renderSubTabHeader("Riwayat & Rapor Tryout", "Arsip seluruh simulasi, rincian skor sub-tes, dan sertifikat formal.")}

              <AttemptHistory
                userAttempts={userAttempts}
                bestScore={bestScore}
                trendSummary={trendSummary}
                histFilter={histFilter}
                setHistFilter={setHistFilter}
                histQuery={histQuery}
                setHistQuery={setHistQuery}
                nextTryoutPkg={nextTryoutPkg}
                packageTitles={packageTitles}
              />
            </div>
          ) : null}

          {/* ================= TAB 4: BUKU SALAH ================= */}
          {activeTab === "buku-salah" ? (
            <div className="space-y-4">
              {renderSubTabHeader(
                "Buku Salah Pribadi",
                "Pelajari kembali soal yang pernah salah agar tidak terulang.",
                [
                  { id: "tryout", label: "Katalog Tryout", count: packages.length },
                  { id: "buku-salah", label: "Buku Salah" },
                ],
              )}
              <MistakeNotebook storageScope={emailLower} />
            </div>
          ) : null}

          {/* ================= TAB 4B: FORMASI TERSIMPAN ================= */}
          {activeTab === "tersimpan" ? (
            <div className="space-y-4">
              {renderSubTabHeader(
                "Formasi Tersimpan",
                "Daftar shortlist formasi CASN 2026 yang tersimpan di akunmu.",
                [
                  { id: "tersimpan", label: "Tersimpan", count: savedIds.length },
                  { id: "bandingkan", label: "Bandingkan", count: compareIds.length },
                ],
              )}
              <TersimpanPage embedded userEmail={emailLower} />
            </div>
          ) : null}

          {/* ================= TAB 4C: BANDINGKAN FORMASI ================= */}
          {activeTab === "bandingkan" ? (
            <div className="space-y-4">
              {renderSubTabHeader(
                "Bandingkan Formasi",
                "Sandingkan kuota, gaji, syarat usia, dan dokumen hingga 4 formasi.",
                [
                  { id: "tersimpan", label: "Tersimpan", count: savedIds.length },
                  { id: "bandingkan", label: "Bandingkan", count: compareIds.length },
                ],
              )}
              <BandingkanPage embedded userEmail={emailLower} />
            </div>
          ) : null}

          {/* ================= TAB 5: PAKET & TAGIHAN ================= */}
          {activeTab === "transaksi" ? (
            <div className="space-y-5">
              {renderSubTabHeader(
                "Paket & Tagihan",
                "Kelola akses paket belajarmu, upgrade selisih harga, dan pantau transaksi.",
                [
                  { id: "profil", label: "Profil & Target" },
                  { id: "transaksi", label: "Paket & Tagihan" },
                ],
              )}

              <BillingPanel
                unlockedCount={unlockedCount}
                packages={packages}
                tierMeta={tierMeta}
                userOrders={userOrders}
                products={products}
                user={user}
                orderFilter={orderFilter}
                setOrderFilter={setOrderFilter}
                getOrderCheckoutHref={getOrderCheckoutHref}
              />
            </div>
          ) : null}

          {/* ================= TAB 6: PROFIL & TARGET ================= */}
          {activeTab === "profil" ? (
            <div className="space-y-4 sm:space-y-5">
              {renderSubTabHeader(
                "Profil & Target",
                "Kelola biodata, target instansi & lowongan 2026, preferensi belajar, dan keamanan akun.",
                [
                  { id: "profil", label: "Profil & Target" },
                  { id: "transaksi", label: "Paket & Tagihan" },
                ],
              )}
              <DashboardProfileHub
                user={user}
                tierShort={tierMeta.short}
                tierLabel={tierMeta.label}
                instansiOptions={instansiOptions}
                prodiOptions={prodiOptions}
                seatInfo={seatInfo}
                initialSection={profileSection}
                onProfileUpdated={(patch) => {
                  if (patch.name !== undefined) setName(patch.name);
                  if (patch.avatarUrl !== undefined) setAvatarUrl(patch.avatarUrl);
                  if (patch.jalurKebutuhan !== undefined) setJalur(patch.jalurKebutuhan);
                  if (patch.targetInstansiSlug !== undefined) setTargetInstansiSlug(patch.targetInstansiSlug);
                }}
                onRequestLogout={() => setConfirmLogout(true)}
              />
            </div>
          ) : null}
        </div>
      </div>

      {/* Fixed Mobile Bottom Navigation Bar (5 Tujuan Inti) */}
      <nav
        aria-label="Navigasi bawah mobile"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 backdrop-blur-md pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1">
          {[
            {
              id: "ringkasan" as TabId,
              label: "Beranda",
              icon: LayoutDashboard,
              active: activeTab === "ringkasan",
            },
            {
              id: "tryout" as TabId,
              label: "Tryout",
              icon: Play,
              active: activeTab === "tryout" || activeTab === "buku-salah",
            },
            {
              id: "riwayat" as TabId,
              label: "Riwayat",
              icon: History,
              active: activeTab === "riwayat",
            },
            {
              id: "tersimpan" as TabId,
              label: "Formasi",
              icon: Bookmark,
              active: activeTab === "tersimpan" || activeTab === "bandingkan",
              badge: savedIds.length,
            },
            {
              id: "profil" as TabId,
              label: "Akun",
              icon: UserCog,
              active: activeTab === "profil" || activeTab === "transaksi",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                aria-current={item.active ? "page" : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10.5px] font-semibold transition-colors ${
                  item.active ? "text-[#DC2626]" : "text-slate-500 hover:text-ink"
                }`}
              >
                <span className="relative inline-flex">
                  <Icon aria-hidden className="size-4.5" />
                  {item.badge ? (
                    <span className="absolute -right-2 -top-1 inline-flex min-w-[14px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[9px] font-bold leading-tight text-white tabular-nums">
                      {item.badge > 9 ? "9+" : item.badge}
                    </span>
                  ) : null}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modal Konfirmasi Logout */}
      {confirmLogout && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]"
          onClick={() => !logoutBusy && setConfirmLogout(false)}
        >
          <div
            className="w-full max-w-[380px] rounded-[24px] border border-slate-200/80 bg-white p-6 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.35)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-[#DC2626]">
                <LogOut aria-hidden className="size-5" />
              </span>
              <div className="min-w-0">
                <h3 id="logout-confirm-title" className="text-[16px] font-semibold text-[#0F172A]">
                  Keluar dari Akun?
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-[#64748B]">
                  Kamu akan keluar dari sesi <strong className="font-semibold text-[#0F172A]">{user.email}</strong>. Riwayat tryout dan formasi tersimpan tetap aman.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={logoutBusy}
                onClick={() => setConfirmLogout(false)}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-[13px] font-semibold text-[#0F172A] transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={logoutBusy}
                onClick={() => void logout()}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-50"
              >
                <LogOut aria-hidden className="size-3.5" />
                <span>{logoutBusy ? "Keluar…" : "Ya, Keluar"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
