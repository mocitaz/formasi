"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Bookmark,
  BookmarkCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  CreditCard,
  FileCheck2,
  Flame,
  History,
  Home,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Pencil,
  Play,
  Scale,
  Search,
  ShieldCheck,
  Target,
  UserCog,
  X,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth/session";
import type { AttemptRecord, DashboardAnnouncement, SandboxOrder } from "@/lib/tryout/runtime";
import type { SeatStanding } from "@/lib/tryout/seat";
import { computeDailyStreak } from "@/lib/tryout/streak";
import type { DailyStreakData } from "./InteractiveDrill";
import { BandingkanPage } from "./BandingkanPage";
import { DashboardProfileHub } from "./DashboardProfileHub";
import { InstansiLogo } from "./InstansiLogo";
import { Logo } from "./Logo";
import { MistakeNotebook } from "./MistakeNotebook";
import { RadarFormasi } from "./RadarFormasi";
import { TersimpanPage } from "./TersimpanPage";
import { UserAvatar } from "./UserAvatar";
import { invalidateShortlistAuth, useShortlist } from "@/lib/shortlist";
import { num } from "@/lib/format";

export type DashboardInstansiOption = {
  slug: string;
  nama: string;
  singkatan: string;
  logo: string | null;
  totalKuota: number;
  jumlahFormasi: number;
};

export type DashboardPackageItem = {
  id: string;
  slug: string;
  title: string;
  description: string;
  examType: "SKD" | "SKB" | "DRILL";
  durationMinutes: number;
  questionCount: number;
  isFree: boolean;
  isScheduled: boolean;
  unlocked: boolean;
};

export type DashboardProductItem = {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceIdr: number;
  strikePriceIdr?: number;
  durationDays: number;
  tier: "ECERAN" | "SKD_INTENSIF" | "ALL_ACCESS";
};

export type DashboardSeatInfo = {
  formasiId: string;
  jabatan: string;
  instansiSlug: string;
  instansiNama: string;
  lokasi: string;
  kuota: number;
  gajiMin: number | null;
  gajiMax: number | null;
  standing: SeatStanding;
};

export type DashboardProdiOption = {
  jenjang: string;
  label: string;
  nama: string;
  totalKuota: number;
};

type TabId = "ringkasan" | "tryout" | "riwayat" | "buku-salah" | "tersimpan" | "bandingkan" | "transaksi" | "profil";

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

const TIER_META: Record<SessionUser["activeTier"], { label: string; short: string; desc: string; perks: string[] }> = {
  FREE: {
    label: "Starter (Gratis)",
    short: "Starter",
    desc: "Akses Tryout Diagnostik SKD/SKB, Latihan Harian, Buku Salah, dan pencarian Formasi CPNS.",
    perks: ["Tryout SKD & SKB Diagnostik", "Latihan Harian & Buku Salah", "Pencarian Formasi & Statistik"],
  },
  ECERAN: {
    label: "CASN Basic",
    short: "Tiket Tryout",
    desc: "Akses 1× Tryout Nasional SKD dengan peringkat simulasi Tie-Breaker dan rapor skor PNG.",
    perks: ["1× Tryout Nasional Terjadwal", "Ranking Instansi Target", "Rapor Permanen & Kartu Skor PNG"],
  },
  SKD_INTENSIF: {
    label: "CASN Pro 2026",
    short: "CASN Pro",
    desc: "Akses penuh seluruh paket Tryout SKD Full CAT, Radar Kelemahan, dan Prediktor Zona Aman 3×.",
    perks: ["Semua Paket SKD Full CAT", "Radar Kelemahan & Pace", "Prediktor Top 3× Kuota"],
  },
  ALL_ACCESS: {
    label: "All-Access CASN 2026",
    short: "All-Access",
    desc: "Akses penuh seluruh simulasi SKD Full CAT, SKB CAT lintas rumpun, Tryout Nasional, dan Kalkulator 40/60.",
    perks: ["Semua Paket SKD & SKB CAT", "Checklist SKB Non-CAT & 40/60", "Semua Tryout Nasional SKD"],
  },
};

function fmtDateShort(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
  } catch {
    return iso.slice(0, 10);
  }
}

function fmtDateCompact(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });
  } catch {
    return iso.slice(5, 10);
  }
}

export function DashboardWorkspace({
  user,
  instansiOptions,
  prodiOptions,
  packages,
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
  const [pkgFilter, setPkgFilter] = useState<"ALL" | "SKD" | "SKB" | "UNLOCKED">("ALL");
  const [pkgQuery, setPkgQuery] = useState("");
  const [histFilter, setHistFilter] = useState<"ALL" | "SKD" | "SKB" | "LOLOS">("ALL");
  const [histQuery, setHistQuery] = useState("");
  const [orderFilter, setOrderFilter] = useState<"ALL" | "PAID" | "PENDING">("ALL");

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

  // Analitik performa (pisahkan SKD Full CAT 110 soal dari Diagnostik 30 soal & SKB)
  const skdAttempts = useMemo(
    () => userAttempts.filter((a) => !a.packageSlug.toLowerCase().includes("skb")),
    [userAttempts],
  );
  const fullSkdAttempts = useMemo(
    () => skdAttempts.filter((a) => !a.packageSlug.toLowerCase().includes("diagnostik")),
    [skdAttempts],
  );
  const scoredPool = fullSkdAttempts.length > 0 ? fullSkdAttempts : skdAttempts.length > 0 ? skdAttempts : userAttempts;
  const bestScore = useMemo(
    () => (scoredPool.length ? Math.max(...scoredPool.map((a) => a.scoreTotal)) : 0),
    [scoredPool],
  );
  const bestPassed = useMemo(() => userAttempts.some((a) => a.passedPg), [userAttempts]);
  const trendPoints = useMemo(() => [...scoredPool].slice(0, 8).reverse(), [scoredPool]);

  const latestSkd = fullSkdAttempts[0] ?? skdAttempts[0] ?? null;
  const subtestChecks = useMemo(() => {
    const twk = latestSkd?.scoreTwk ?? 0;
    const tiu = latestSkd?.scoreTiu ?? 0;
    const tkp = latestSkd?.scoreTkp ?? 0;
    const total = latestSkd?.scoreTotal ?? twk + tiu + tkp;
    if (jalur === "CUMLAUDE" || jalur === "DIASPORA") {
      return [
        { code: "TOTAL", label: "Kumulatif SKD", score: total, pg: 311, max: 550, ok: total >= 311 },
        { code: "TIU", label: "Intelegensia Umum", score: tiu, pg: 85, max: 175, ok: tiu >= 85 },
        { code: "TKP", label: "Karakteristik Pribadi", score: tkp, pg: 0, max: 225, ok: true },
      ];
    }
    if (jalur === "DISABILITAS" || jalur === "PAPUA") {
      return [
        { code: "TOTAL", label: "Kumulatif SKD", score: total, pg: 286, max: 550, ok: total >= 286 },
        { code: "TIU", label: "Intelegensia Umum", score: tiu, pg: 60, max: 175, ok: tiu >= 60 },
        { code: "TKP", label: "Karakteristik Pribadi", score: tkp, pg: 0, max: 225, ok: true },
      ];
    }
    return [
      { code: "TWK", label: "Wawasan Kebangsaan", score: twk, pg: 65, max: 150, ok: twk >= 65 },
      { code: "TIU", label: "Intelegensia Umum", score: tiu, pg: 80, max: 175, ok: tiu >= 80 },
      { code: "TKP", label: "Karakteristik Pribadi", score: tkp, pg: 166, max: 225, ok: tkp >= 166 },
    ];
  }, [latestSkd, jalur]);
  const subtestPassedCount = latestSkd ? subtestChecks.filter((s) => s.ok).length : 0;

  // Per-package stats
  const pkgStats = useMemo(() => {
    const map = new Map<string, { count: number; best: number; passed: boolean; latestId: string }>();
    for (const a of userAttempts) {
      const cur = map.get(a.packageSlug);
      if (!cur) {
        map.set(a.packageSlug, { count: 1, best: a.scoreTotal, passed: a.passedPg, latestId: a.id });
      } else {
        cur.count += 1;
        if (a.scoreTotal > cur.best) cur.best = a.scoreTotal;
        if (a.passedPg) cur.passed = true;
      }
    }
    return map;
  }, [userAttempts]);

  const filteredPackages = useMemo(() => {
    const q = pkgQuery.trim().toLowerCase();
    return packages
      .filter((p) => {
        if (pkgFilter === "SKD" && p.examType !== "SKD") return false;
        if (pkgFilter === "SKB" && p.examType !== "SKB") return false;
        if (pkgFilter === "UNLOCKED" && !p.unlocked) return false;
        if (q && !p.title.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => Number(b.isFree) - Number(a.isFree) || Number(b.unlocked) - Number(a.unlocked));
  }, [packages, pkgFilter, pkgQuery]);

  const unlockedCount = useMemo(() => packages.filter((p) => p.unlocked).length, [packages]);
  const totalSpent = useMemo(
    () => userOrders.filter((o) => o.status === "PAID").reduce((sum, o) => sum + o.amountIdr, 0),
    [userOrders],
  );
  const pendingOrders = useMemo(
    () => userOrders.filter((o) => o.status === "PENDING"),
    [userOrders],
  );

  const getOrderCheckoutHref = (o: SandboxOrder) => {
    const prod = products.find((p) => p.id === o.productId || p.tier === o.tier);
    const slug = prod?.slug ?? "eceran-tryout-akbar";
    return `/checkout/${encodeURIComponent(slug)}?order=${encodeURIComponent(o.orderCode)}`;
  };

  const filteredOrders = useMemo(() => {
    if (orderFilter === "ALL") return userOrders;
    return userOrders.filter((o) => o.status === orderFilter);
  }, [userOrders, orderFilter]);

  const filteredAttempts = useMemo(() => {
    const q = histQuery.trim().toLowerCase();
    return userAttempts.filter((a) => {
      const title = (packageTitles[a.packageSlug] ?? a.packageSlug).toLowerCase();
      const isSkb = a.packageSlug.toLowerCase().includes("skb");
      if (histFilter === "SKD" && isSkb) return false;
      if (histFilter === "SKB" && !isSkb) return false;
      if (histFilter === "LOLOS" && !a.passedPg) return false;
      if (q && !title.includes(q) && !a.packageSlug.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [userAttempts, packageTitles, histFilter, histQuery]);

  // Ringkasan tren untuk grafik kolom interaktif Perkembangan Skor
  const trendSummary = useMemo(() => {
    const scores = trendPoints.map((a) => a.scoreTotal);
    const avg = scores.length ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length) : 0;
    const max = scores.length ? Math.max(...scores) : 0;
    const delta =
      scores.length >= 2 ? scores[scores.length - 1] - scores[scores.length - 2] : null;
    return { avg, max, delta };
  }, [trendPoints]);

  const activeTrendAttempt =
    selectedTrendIdx !== null && trendPoints[selectedTrendIdx]
      ? trendPoints[selectedTrendIdx]
      : trendPoints[trendPoints.length - 1] ?? null;

  // Smart Next Tryout: pilih paket terbuka pertama yang belum dikerjakan (hindari hardcode ke diagnostik-1)
  const nextTryoutPkg = useMemo(() => {
    const attemptedSlugs = new Set(userAttempts.map((a) => a.packageSlug));
    const unlockedUntried = packages.find((p) => p.unlocked && p.questionCount > 0 && !attemptedSlugs.has(p.slug));
    if (unlockedUntried) return unlockedUntried;
    return packages.find((p) => p.unlocked && p.questionCount > 0) ?? packages[0] ?? null;
  }, [packages, userAttempts]);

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
    <div className="flex h-full flex-col bg-white px-4 py-5">
      {/* Top Brand + Back Home */}
      <div className="flex h-10 items-center justify-between px-1">
        <Link href="/" className="flex items-center gap-2 rounded-lg">
          <Logo size="sm" />
        </Link>
        <Link
          href="/"
          title="Kembali ke beranda publik"
          className="inline-flex size-8 items-center justify-center rounded-xl bg-[#F4F5F7] text-[#64748B] transition-colors hover:bg-[#EAECEF] hover:text-[#0F172A]"
        >
          <Home aria-hidden className="size-3.5" />
        </Link>
      </div>

      {/* Clean Flat Sectioned Navigation */}
      <nav aria-label="Navigasi Dashboard" className="mt-6 flex-1 space-y-5 overflow-y-auto pr-0.5">
        {/* Utama */}
        <div className="space-y-1">
          <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">
            Utama
          </p>
          <button
            type="button"
            onClick={() => switchTab("ringkasan")}
            className={`flex h-9.5 w-full items-center gap-2.5 rounded-xl px-3 text-left text-[13px] transition-all ${
              activeTab === "ringkasan"
                ? "bg-[#0F172A] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)]"
                : "font-medium text-[#475569] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            }`}
          >
            <LayoutDashboard aria-hidden className="size-4 shrink-0" />
            <span className="truncate">Beranda</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab("buku-salah")}
            className={`flex h-9.5 w-full items-center gap-2.5 rounded-xl px-3 text-left text-[13px] transition-all ${
              activeTab === "buku-salah"
                ? "bg-[#0F172A] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)]"
                : "font-medium text-[#475569] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            }`}
          >
            <BookmarkCheck aria-hidden className="size-4 shrink-0" />
            <span className="truncate">Buku Salah</span>
          </button>
        </div>

        {/* Tryout & Nilai */}
        <div className="space-y-1">
          <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">
            Tryout &amp; Nilai
          </p>
          <button
            type="button"
            onClick={() => switchTab("tryout")}
            className={`flex h-9.5 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-[13px] transition-all ${
              activeTab === "tryout"
                ? "bg-[#0F172A] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)]"
                : "font-medium text-[#475569] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Play aria-hidden className="size-4 shrink-0" />
              <span className="truncate">Katalog Tryout</span>
            </span>
            <span
              className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums ${
                activeTab === "tryout" ? "bg-white/15 text-white" : "bg-[#F4F5F7] text-[#64748B]"
              }`}
            >
              {packages.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => switchTab("riwayat")}
            className={`flex h-9.5 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-[13px] transition-all ${
              activeTab === "riwayat"
                ? "bg-[#0F172A] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)]"
                : "font-medium text-[#475569] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <History aria-hidden className="size-4 shrink-0" />
              <span className="truncate">Riwayat &amp; Rapor</span>
            </span>
            {userAttempts.length > 0 ? (
              <span
                className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums ${
                  activeTab === "riwayat" ? "bg-white/15 text-white" : "bg-[#F4F5F7] text-[#64748B]"
                }`}
              >
                {userAttempts.length}
              </span>
            ) : null}
          </button>
        </div>

        {/* Formasi */}
        <div className="space-y-1">
          <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">
            Formasi
          </p>
          <button
            type="button"
            onClick={() => switchTab("tersimpan")}
            className={`flex h-9.5 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-[13px] transition-all ${
              activeTab === "tersimpan"
                ? "bg-[#0F172A] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)]"
                : "font-medium text-[#475569] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Bookmark aria-hidden className="size-4 shrink-0" />
              <span className="truncate">Tersimpan</span>
            </span>
            {savedIds.length > 0 ? (
              <span
                className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums ${
                  activeTab === "tersimpan" ? "bg-white/15 text-white" : "bg-[#F4F5F7] text-[#64748B]"
                }`}
              >
                {savedIds.length}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => switchTab("bandingkan")}
            className={`flex h-9.5 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-[13px] transition-all ${
              activeTab === "bandingkan"
                ? "bg-[#0F172A] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)]"
                : "font-medium text-[#475569] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Scale aria-hidden className="size-4 shrink-0" />
              <span className="truncate">Bandingkan</span>
            </span>
            {compareIds.length > 0 ? (
              <span
                className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums ${
                  activeTab === "bandingkan" ? "bg-white/15 text-white" : "bg-[#F4F5F7] text-[#64748B]"
                }`}
              >
                {compareIds.length}
              </span>
            ) : null}
          </button>
        </div>

        {/* Akun */}
        <div className="space-y-1">
          <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">
            Akun
          </p>
          <button
            type="button"
            onClick={() => switchTab("transaksi")}
            className={`flex h-9.5 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-[13px] transition-all ${
              activeTab === "transaksi"
                ? "bg-[#0F172A] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)]"
                : "font-medium text-[#475569] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <CreditCard aria-hidden className="size-4 shrink-0" />
              <span className="truncate">Paket</span>
            </span>
            <span
              className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-medium ${
                activeTab === "transaksi" ? "bg-white/15 text-white" : "bg-[#F4F5F7] text-[#64748B]"
              }`}
            >
              {tierMeta.short}
            </span>
          </button>
          <button
            type="button"
            onClick={() => switchTab("profil")}
            className={`flex h-9.5 w-full items-center gap-2.5 rounded-xl px-3 text-left text-[13px] transition-all ${
              activeTab === "profil"
                ? "bg-[#0F172A] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)]"
                : "font-medium text-[#475569] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            }`}
          >
            <UserCog aria-hidden className="size-4 shrink-0" />
            <span className="truncate">Profil &amp; Target</span>
          </button>
          {(user.role === "ADMIN" || user.role === "EDITOR") ? (
            <Link
              href="/admin"
              className="flex h-9.5 items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium text-[#475569] transition-colors hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            >
              <ShieldCheck aria-hidden className="size-4 shrink-0" />
              <span className="truncate">Admin Panel</span>
            </Link>
          ) : null}
        </div>
      </nav>

      {/* Bottom Profile & Logout Trigger */}
      <div className="mt-4 border-t border-black/[0.06] pt-3.5">
        <button
          type="button"
          onClick={() => setConfirmLogout(true)}
          title="Klik untuk keluar dari akun"
          className="group flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-[#F4F5F7]"
        >
          <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-semibold text-[#0F172A]">{user.name}</p>
            <p className="truncate text-[11px] text-[#64748B]">{user.email}</p>
          </div>
          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] transition-colors group-hover:bg-white group-hover:text-[#DC2626]">
            <LogOut aria-hidden className="size-3.5" />
          </span>
        </button>
      </div>
    </div>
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
                          {bestPassed ? "Lolos PG" : userAttempts.length ? "Belum PG" : "Belum ujian"}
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
                  <section className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
                      <div>
                        <h2 className="text-[14.5px] font-bold tracking-[-0.015em] text-ink">
                          Perkembangan Skor
                        </h2>
                        <p className="mt-0.5 text-[11.5px] text-slate-500">
                          Ketuk batang grafik untuk rincian TWK · TIU · TKP
                        </p>
                      </div>

                      {/* Mini Stat Strip */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-[#FAFBFD] px-2.5 py-1 text-[11px] font-medium text-slate-500">
                          Rata-rata
                          <strong className="font-bold text-ink tabular-nums">{trendSummary.avg}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-[#FAFBFD] px-2.5 py-1 text-[11px] font-medium text-slate-500">
                          Tertinggi
                          <strong className="font-bold text-[#0D9488] tabular-nums">{trendSummary.max}</strong>
                        </span>
                        {trendSummary.delta !== null ? (
                          <span
                            className={`inline-flex items-center rounded-lg px-2.5 py-1 text-[11px] font-bold tabular-nums text-white ${
                              trendSummary.delta >= 0 ? "bg-[#0D9488]" : "bg-[#DC2626]"
                            }`}
                          >
                            {trendSummary.delta >= 0 ? `+${trendSummary.delta}` : trendSummary.delta}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="p-4 sm:p-5">
                      {/* Interactive Rounded Bar Chart */}
                      <div className="relative">
                        {/* Garis Ambang 311 */}
                        <div
                          className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                          style={{ bottom: `${Math.round((311 / 550) * 136) + 24}px` }}
                        >
                          <div className="h-px flex-1 border-t border-dashed border-[#DC2626]/40" />
                          <span className="ml-2 rounded-full bg-[#DC2626] px-2 py-0.5 text-[9.5px] font-bold text-white">
                            PG 311
                          </span>
                        </div>

                        <div
                          className="grid items-end gap-2 sm:gap-3"
                          style={{
                            gridTemplateColumns: `repeat(${Math.max(trendPoints.length, 4)}, minmax(0, 1fr))`,
                          }}
                        >
                          {trendPoints.map((a, idx) => {
                            const isActive = activeTrendAttempt?.id === a.id;
                            const heightPx = Math.max(
                              18,
                              Math.round((Math.min(550, Math.max(0, a.scoreTotal)) / 550) * 136),
                            );
                            return (
                              <button
                                key={a.id}
                                type="button"
                                onClick={() => setSelectedTrendIdx(idx)}
                                onMouseEnter={() => setSelectedTrendIdx(idx)}
                                className="group flex flex-col items-center focus:outline-none"
                              >
                                <div className="relative flex h-[160px] w-full flex-col items-center justify-end">
                                  <span
                                    className={`mb-1 rounded-full px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums transition-all ${
                                      isActive
                                        ? a.passedPg
                                          ? "bg-[#0D9488] text-white"
                                          : "bg-[#0F172A] text-white"
                                        : "bg-transparent text-slate-500 group-hover:text-ink"
                                    }`}
                                  >
                                    {a.scoreTotal}
                                  </span>

                                  <div className="relative flex h-[136px] w-full max-w-[36px] items-end rounded-xl bg-slate-100 p-1">
                                    <div
                                      className={`w-full rounded-lg transition-all duration-300 ${
                                        isActive
                                          ? a.passedPg
                                            ? "bg-[#0D9488]"
                                            : "bg-[#DC2626]"
                                          : a.passedPg
                                            ? "bg-[#5EEAD4] group-hover:bg-[#14B8A6]"
                                            : "bg-slate-300 group-hover:bg-slate-400"
                                      }`}
                                      style={{ height: `${heightPx}px` }}
                                    />
                                  </div>
                                </div>

                                <span
                                  className={`mt-1.5 text-[10.5px] font-medium tabular-nums ${
                                    isActive ? "font-semibold text-ink" : "text-slate-400"
                                  }`}
                                >
                                  {fmtDateCompact(a.submittedAt)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Detail Bar Aktif */}
                      {activeTrendAttempt ? (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-3.5 py-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="truncate text-[13px] font-bold text-ink">
                                {packageTitles[activeTrendAttempt.packageSlug] ?? activeTrendAttempt.packageSlug}
                              </p>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${
                                  activeTrendAttempt.passedPg ? "bg-[#0D9488]" : "bg-[#DC2626]"
                                }`}
                              >
                                {activeTrendAttempt.passedPg ? "Lolos PG" : "Belum PG"}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11.5px] font-medium tabular-nums text-slate-500">
                              TWK {activeTrendAttempt.scoreTwk} · TIU {activeTrendAttempt.scoreTiu} · TKP{" "}
                              {activeTrendAttempt.scoreTkp}
                            </p>
                          </div>

                          <Link
                            href={`/dashboard/riwayat/${activeTrendAttempt.id}`}
                            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-[11.5px] font-semibold text-ink transition-colors hover:bg-[#FAFAFB]"
                          >
                            Buka Rapor <ArrowRight aria-hidden className="size-3 text-slate-500" />
                          </Link>
                        </div>
                      ) : null}
                    </div>
                  </section>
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

              {/* Toolbar Filter + Search (Mobile Scrollable) */}
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/85 bg-white p-1">
                  {(
                    [
                      ["ALL", `Semua (${packages.length})`],
                      ["SKD", "SKD"],
                      ["SKB", "SKB"],
                      ["UNLOCKED", `Terbuka (${unlockedCount})`],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPkgFilter(key)}
                      className={`h-8 shrink-0 rounded-lg px-3 text-[12px] font-semibold transition-colors ${
                        pkgFilter === key
                          ? "bg-[#0F172A] text-white"
                          : "text-slate-600 hover:bg-[#FAFAFB] hover:text-ink"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={pkgQuery}
                    onChange={(e) => setPkgQuery(e.target.value)}
                    placeholder="Cari paket tryout…"
                    className="h-9.5 w-full rounded-xl border border-slate-200/85 bg-white pl-9 pr-3.5 text-[12.5px] text-ink placeholder:text-slate-400 transition-colors focus:border-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Clean Flat Hairline Tryout Cards Grid */}
              {filteredPackages.length === 0 ? (
                <div className="rounded-[20px] border border-slate-200/85 bg-white px-6 py-12 text-center">
                  <p className="text-[14.5px] font-bold text-ink">Tidak ada paket yang cocok</p>
                  <p className="mt-1 text-[12.5px] text-slate-500">Coba ganti filter atau kata kunci pencarian.</p>
                </div>
              ) : (
                <div className="grid gap-3.5 sm:grid-cols-2">
                  {filteredPackages.map((pkg) => {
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
                      <article
                        key={pkg.id}
                        className="group flex flex-col justify-between rounded-[20px] border border-slate-200/85 bg-white p-4 transition-colors hover:border-slate-300 hover:bg-[#FAFAFB]/60 sm:p-5"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-start gap-3">
                              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-2">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={iconSrc} alt="" className="size-7 object-contain" />
                              </span>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                    {pkg.examType}
                                  </span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${
                                      pkg.isFree
                                        ? "bg-[#0D9488]"
                                        : pkg.isScheduled
                                          ? "bg-[#DC2626]"
                                          : isSkb
                                            ? "bg-[#D97706]"
                                            : "bg-[#2563EB]"
                                    }`}
                                  >
                                    {pkg.isFree ? "Gratis" : pkg.isScheduled ? "Nasional" : "Premium"}
                                  </span>
                                </div>
                                <h2 className="mt-1.5 text-[15px] font-bold leading-snug tracking-[-0.015em] text-ink">
                                  {pkg.title}
                                </h2>
                              </div>
                            </div>

                            {!pkg.unlocked ? (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-600">
                                <Lock aria-hidden className="size-3" /> Terkunci
                              </span>
                            ) : st ? (
                              <span className="shrink-0 rounded-full bg-[#0D9488] px-2.5 py-0.5 text-[10.5px] font-bold text-white tabular-nums">
                                Skor {st.best}
                              </span>
                            ) : null}
                          </div>

                          <p className="mt-2.5 line-clamp-2 text-[12.5px] leading-relaxed text-slate-500">
                            {pkg.description}
                          </p>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-3.5">
                          <div className="flex items-center gap-3 text-[11.5px] font-medium text-slate-500 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <FileCheck2 aria-hidden className="size-3.5 text-slate-400" />
                              {pkg.questionCount} soal
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock aria-hidden className="size-3.5 text-slate-400" />
                              {pkg.durationMinutes} mnt
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {st ? (
                              <Link
                                href={`/dashboard/riwayat/${st.latestId}`}
                                className="inline-flex h-8.5 items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-slate-800"
                              >
                                <CheckCircle2 aria-hidden className="size-3.5 text-[#5EEAD4]" />
                                Buka Rapor
                              </Link>
                            ) : pkg.unlocked ? (
                              <Link
                                href={`/tryout/${pkg.slug}`}
                                className="inline-flex h-8.5 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                              >
                                <Play aria-hidden className="size-3 fill-current" />
                                Mulai Tryout
                              </Link>
                            ) : (
                              <button
                                type="button"
                                onClick={() => switchTab("transaksi")}
                                className="inline-flex h-8.5 items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-slate-800"
                              >
                                <Lock aria-hidden className="size-3" /> Buka Akses
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}

          {/* ================= TAB 3: RIWAYAT & RAPOR ================= */}
          {activeTab === "riwayat" ? (
            <div className="space-y-4 sm:space-y-5">
              {renderSubTabHeader("Riwayat & Rapor Tryout", "Arsip seluruh simulasi, rincian skor sub-tes, dan sertifikat formal.")}

              {/* 1 Flat Hairline 4-Col KPI Card (selaras /formasi/[id]) */}
              <section className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white">
                <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 sm:grid-cols-4 sm:divide-y-0">
                  {[
                    {
                      label: "Total Percobaan",
                      val: String(userAttempts.length),
                      sub: "Simulasi tersimpan",
                      tone: "text-ink",
                    },
                    {
                      label: "Skor Terbaik",
                      val: bestScore > 0 ? String(bestScore) : "0",
                      sub: "Dari skala maks 550",
                      tone: bestScore >= 311 ? "text-[#0D9488]" : "text-ink",
                    },
                    {
                      label: "Lolos Passing Grade",
                      val: String(userAttempts.filter((a) => a.passedPg).length),
                      sub: userAttempts.length
                        ? `${Math.round((userAttempts.filter((a) => a.passedPg).length / userAttempts.length) * 100)}% rasio lulus`
                        : "Belum ada data",
                      tone: "text-ink",
                    },
                    {
                      label: "Rata-Rata Skor",
                      val: trendSummary.avg > 0 ? String(trendSummary.avg) : "0",
                      sub: "Percobaan terakhir",
                      tone: "text-ink",
                    },
                  ].map((stat) => (
                    <div key={stat.label} className="p-3.5 sm:p-4">
                      <p className="text-[11px] font-medium text-slate-500">{stat.label}</p>
                      <p className={`mt-1 text-[22px] font-bold leading-none tracking-[-0.03em] tabular-nums ${stat.tone}`}>
                        {stat.val}
                      </p>
                      <p className="mt-1 truncate text-[11px] text-slate-400">{stat.sub}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Filter Bar + Search */}
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/85 bg-white p-1">
                  {(
                    [
                      ["ALL", "Semua"],
                      ["SKD", "SKD"],
                      ["SKB", "SKB"],
                      ["LOLOS", "Lolos PG"],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setHistFilter(key)}
                      className={`h-8 shrink-0 rounded-lg px-3 text-[12px] font-semibold transition-colors ${
                        histFilter === key
                          ? "bg-[#0F172A] text-white"
                          : "text-slate-600 hover:bg-[#FAFAFB] hover:text-ink"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={histQuery}
                    onChange={(e) => setHistQuery(e.target.value)}
                    placeholder="Cari nama paket…"
                    className="h-9.5 w-full rounded-xl border border-slate-200/85 bg-white pl-9 pr-3.5 text-[12.5px] text-ink placeholder:text-slate-400 transition-colors focus:border-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Daftar Riwayat & Rapor */}
              <div className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white">
                {filteredAttempts.length === 0 ? (
                  <div className="px-6 py-12 text-center">
                    <span className="mx-auto inline-flex size-11 items-center justify-center rounded-xl border border-slate-200/80 bg-[#FAFBFD] text-slate-500">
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
                        className="mt-4 inline-flex h-9.5 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                      >
                        Mulai Tryout Gratis <ArrowRight aria-hidden className="size-3.5" />
                      </Link>
                    ) : null}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredAttempts.map((a) => (
                      <div
                        key={a.id}
                        className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[#FAFAFB] sm:flex-row sm:items-center sm:justify-between sm:px-5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`inline-flex size-11 shrink-0 flex-col items-center justify-center rounded-xl border tabular-nums ${
                              a.passedPg
                                ? "border-[#0D9488]/25 bg-[#F0FDFA] text-[#0F766E]"
                                : "border-slate-200/80 bg-[#FAFBFD] text-ink"
                            }`}
                          >
                            <span className="text-[14.5px] font-bold leading-none">{a.scoreTotal}</span>
                            <span className="mt-0.5 text-[9px] font-medium opacity-75">skor</span>
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-[13.5px] font-bold text-ink">
                                {packageTitles[a.packageSlug] ?? a.packageSlug}
                              </p>
                              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                {a.mode === "EXAM" ? "Mode BKN" : "Mode Belajar"}
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums text-slate-500">
                              <span>{fmtDateShort(a.submittedAt)}</span>
                              <span aria-hidden className="text-slate-300">·</span>
                              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700">
                                TWK {a.scoreTwk}
                              </span>
                              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700">
                                TIU {a.scoreTiu}
                              </span>
                              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700">
                                TKP {a.scoreTkp}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-end">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold text-white ${
                              a.passedPg ? "bg-[#0D9488]" : "bg-[#DC2626]"
                            }`}
                          >
                            {a.passedPg ? "Lolos PG" : "Belum PG"}
                          </span>
                          <Link
                            href={`/dashboard/riwayat/${a.id}`}
                            className="inline-flex h-8.5 items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-slate-800"
                          >
                            Buka Rapor <ArrowRight aria-hidden className="size-3" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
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
                "Daftar shortlist formasi CASN 2026 yang tersimpan di akun Anda.",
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

              {/* 1. ACTIVE PLAN SUMMARY CARD (Flat Hairline) */}
              <section className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white">
                <div className="grid grid-cols-1 divide-y divide-slate-100 md:grid-cols-[1.4fr_0.6fr] md:divide-x md:divide-y-0">
                  <div className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D9488] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                        Paket Aktif
                      </span>
                      <span className="text-[12px] font-medium text-slate-500 tabular-nums">
                        {unlockedCount} dari {packages.length} simulasi terbuka
                      </span>
                    </div>
                    <h2 className="mt-2 text-[18px] font-bold tracking-[-0.02em] text-ink sm:text-[20px]">
                      {tierMeta.label}
                    </h2>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-slate-500">
                      {tierMeta.perks.join(" · ")}
                    </p>
                    <div className="mt-3.5 flex max-w-xs items-center gap-2.5">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#0D9488] transition-all"
                          style={{
                            width: `${Math.min(100, Math.round((unlockedCount / Math.max(1, packages.length)) * 100))}%`,
                          }}
                        />
                      </div>
                      <span className="text-[11px] font-semibold tabular-nums text-slate-500">
                        {Math.min(100, Math.round((unlockedCount / Math.max(1, packages.length)) * 100))}% akses
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 divide-x divide-slate-100 bg-[#FAFBFD]/60">
                    <div className="flex flex-col justify-center p-4 sm:p-5">
                      <p className="text-[11px] font-medium text-slate-500">Transaksi</p>
                      <p className="mt-1 text-[20px] font-bold leading-none tabular-nums text-ink">
                        {userOrders.length}
                      </p>
                      <p className="mt-1 text-[10.5px] text-slate-400">Riwayat tercatat</p>
                    </div>
                    <div className="flex flex-col justify-center p-4 sm:p-5">
                      <p className="text-[11px] font-medium text-slate-500">Total Belanja</p>
                      <p className="mt-1 text-[18px] font-bold leading-none tabular-nums text-ink sm:text-[20px]">
                        Rp {num(totalSpent)}
                      </p>
                      <p className="mt-1 text-[10.5px] text-slate-400">Pembayaran lunas</p>
                    </div>
                  </div>
                </div>
              </section>

              {/* 2. PILIHAN PAKET BELAJAR (Flat Hairline + Prorated Upgrade Pricing) */}
              {products.length > 0 ? (
                <section className="space-y-3">
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <h2 className="text-[15px] font-bold tracking-[-0.015em] text-ink">
                        Pilihan Paket Belajar
                      </h2>
                      <p className="mt-0.5 text-[12px] text-slate-500">
                        Sekali bayar tanpa perpanjangan otomatis · Upgrade dari paket aktif cukup bayar selisihnya
                      </p>
                    </div>
                  </div>

                  <div className="grid items-stretch gap-3.5 md:grid-cols-3">
                    {products.map((prod) => {
                      const tierRankMap: Record<SessionUser["activeTier"], number> = {
                        FREE: 0,
                        ECERAN: 1,
                        SKD_INTENSIF: 2,
                        ALL_ACCESS: 3,
                      };
                      const currentRank = tierRankMap[user.activeTier] ?? 0;
                      const targetRank = tierRankMap[prod.tier] ?? 0;
                      const isCurrent = user.activeTier === prod.tier;
                      const isLower = currentRank > targetRank;
                      const isPopular = prod.tier === "SKD_INTENSIF";
                      const currentProd = products.find((p) => p.tier === user.activeTier);
                      const creditIdr =
                        currentRank > 0 && targetRank > currentRank && currentProd
                          ? Math.min(currentProd.priceIdr, Math.max(0, prod.priceIdr - 1000))
                          : 0;
                      const isUpgrade = creditIdr > 0;
                      const displayPrice = Math.max(0, prod.priceIdr - creditIdr);
                      const perks = TIER_META[prod.tier].perks;
                      const savePct =
                        !isUpgrade && prod.strikePriceIdr && prod.strikePriceIdr > prod.priceIdr
                          ? Math.round(((prod.strikePriceIdr - prod.priceIdr) / prod.strikePriceIdr) * 100)
                          : 0;

                      return (
                        <article
                          key={prod.id}
                          className={`flex h-full flex-col overflow-hidden rounded-[20px] border bg-white transition-colors ${
                            isPopular
                              ? "border-[#DC2626]/55"
                              : "border-slate-200/85 hover:border-slate-300"
                          }`}
                        >
                          <div className="p-4 sm:p-5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600">
                                Aktif {prod.durationDays} hari
                              </span>
                              {isCurrent ? (
                                <span className="rounded-full bg-[#0D9488] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                                  Sedang Aktif
                                </span>
                              ) : isUpgrade ? (
                                <span className="rounded-full bg-[#0D9488] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                                  Harga Upgrade
                                </span>
                              ) : isPopular ? (
                                <span className="rounded-full bg-[#DC2626] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                                  Paling Populer
                                </span>
                              ) : savePct > 0 ? (
                                <span className="rounded-full bg-[#2563EB] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                                  Hemat {savePct}%
                                </span>
                              ) : null}
                            </div>

                            <h3 className="mt-3 text-[15.5px] font-bold tracking-[-0.015em] text-ink">
                              {prod.name}
                            </h3>
                            <p className="mt-1 line-clamp-2 min-h-[34px] text-[12px] leading-relaxed text-slate-500">
                              {prod.description}
                            </p>

                            <div className="mt-3.5 flex items-baseline gap-2">
                              <span className="text-[24px] font-bold leading-none tracking-[-0.03em] tabular-nums text-ink">
                                Rp {num(displayPrice)}
                              </span>
                              {isUpgrade ? (
                                <span className="text-[12px] tabular-nums text-slate-400 line-through">
                                  Rp {num(prod.priceIdr)}
                                </span>
                              ) : prod.strikePriceIdr && prod.strikePriceIdr > prod.priceIdr ? (
                                <span className="text-[12px] tabular-nums text-slate-400 line-through">
                                  Rp {num(prod.strikePriceIdr)}
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {isUpgrade
                                ? `Potongan Rp ${num(creditIdr)} dari paket aktif`
                                : "Sekali bayar · Akses langsung aktif"}
                            </p>

                            <div className="mt-4">
                              {isCurrent ? (
                                <span className="inline-flex h-9.5 w-full items-center justify-center rounded-xl bg-slate-100 text-[12px] font-semibold text-slate-500">
                                  Paket Saat Ini
                                </span>
                              ) : isLower ? (
                                <span className="inline-flex h-9.5 w-full items-center justify-center rounded-xl bg-slate-100 text-[12px] font-semibold text-slate-500">
                                  Sudah Tercakup
                                </span>
                              ) : (
                                <Link
                                  href={`/checkout/${prod.slug}`}
                                  className={`inline-flex h-9.5 w-full items-center justify-center gap-1.5 rounded-xl text-[12.5px] font-semibold transition-colors ${
                                    isPopular || isUpgrade
                                      ? "bg-[#DC2626] text-white hover:bg-[#B91C1C]"
                                      : "bg-[#0F172A] text-white hover:bg-slate-800"
                                  }`}
                                >
                                  {isUpgrade ? "Upgrade Selisih" : "Pilih Paket"}
                                  <ArrowRight aria-hidden className="size-3.5" />
                                </Link>
                              )}
                            </div>
                          </div>

                          <div className="flex-1 border-t border-slate-100 bg-[#FAFBFD]/70 p-4 sm:px-5">
                            <ul className="space-y-2 text-[12px] leading-snug text-slate-700">
                              {perks.map((item) => (
                                <li key={item} className="flex items-start gap-2">
                                  <Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-[#0D9488]" />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ) : null}

              {/* 3. RIWAYAT TRANSAKSI (Flat Hairline) */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[15px] font-bold tracking-[-0.015em] text-ink">
                    Riwayat Transaksi
                  </h2>
                  <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/85 bg-white p-1">
                    {(
                      [
                        ["ALL", "Semua"],
                        ["PAID", "Lunas"],
                        ["PENDING", "Menunggu"],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setOrderFilter(key)}
                        className={`h-7.5 rounded-lg px-3 text-[11.5px] font-semibold transition-colors ${
                          orderFilter === key
                            ? "bg-[#0F172A] text-white"
                            : "text-slate-600 hover:bg-[#FAFAFB] hover:text-ink"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white">
                  {filteredOrders.length === 0 ? (
                    <div className="px-6 py-11 text-center">
                      <span className="mx-auto inline-flex size-11 items-center justify-center rounded-xl border border-slate-200/80 bg-[#FAFBFD] text-slate-500">
                        <CreditCard aria-hidden className="size-5" />
                      </span>
                      <p className="mt-3 text-[14px] font-bold text-ink">
                        {userOrders.length === 0 ? "Belum ada transaksi" : "Tidak ada transaksi pada filter ini"}
                      </p>
                      <p className="mt-1 text-[12.5px] text-slate-500">
                        Riwayat pembayaran paket belajarmu akan tampil otomatis di sini.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {filteredOrders.map((o) => {
                        const statusLabel =
                          o.status === "PAID"
                            ? "Lunas"
                            : o.status === "PENDING"
                              ? "Menunggu"
                              : o.status === "EXPIRED"
                                ? "Kedaluwarsa"
                                : "Dibatalkan";
                        return (
                          <div
                            key={o.id}
                            className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[#FAFAFB] sm:flex-row sm:items-center sm:justify-between sm:px-5"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-[#FAFBFD] text-slate-700">
                                <CreditCard aria-hidden className="size-4" />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-[13.5px] font-bold text-ink">
                                  {o.productName}
                                </p>
                                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11.5px] text-slate-500 tabular-nums">
                                  <span className="font-semibold text-slate-600">{o.orderCode}</span>
                                  <span aria-hidden className="text-slate-300">·</span>
                                  <span>{fmtDateShort(o.createdAt)}</span>
                                  <span aria-hidden className="text-slate-300">·</span>
                                  <span>{o.paymentMethod}</span>
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 sm:justify-end sm:gap-3">
                              <span className="text-[14px] font-bold tabular-nums text-ink">
                                Rp {num(o.amountIdr)}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                                  o.status === "PAID"
                                    ? "bg-[#0D9488] text-white"
                                    : o.status === "PENDING"
                                      ? "bg-[#D97706] text-white"
                                      : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {statusLabel}
                              </span>
                              {o.status === "PENDING" && (
                                <Link
                                  href={getOrderCheckoutHref(o)}
                                  className="inline-flex h-8 items-center gap-1 rounded-xl bg-[#DC2626] px-3.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                                >
                                  Bayar <ArrowRight aria-hidden className="size-3" />
                                </Link>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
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
