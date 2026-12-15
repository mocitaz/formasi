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
    label: "Tiket Tryout Nasional",
    short: "Tiket Tryout",
    desc: "Akses 1× Tryout Nasional SKD dengan peringkat simulasi Tie-Breaker dan rapor skor PNG.",
    perks: ["1× Tryout Nasional Terjadwal", "Ranking Instansi Target", "Rapor Permanen & Kartu Skor PNG"],
  },
  SKD_INTENSIF: {
    label: "SKD Intensif 2026",
    short: "SKD Intensif",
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

  // Streak state (terisolasi per akun)
  const [streak, setStreak] = useState<DailyStreakData>({
    lastDate: "",
    streakDays: 0,
    todayAnswered: 0,
    dailyGoal: 10,
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`${STREAK_KEY_PREFIX}:${emailLower}`);
      if (raw) {
        const parsed = JSON.parse(raw) as DailyStreakData;
        const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
        setStreak({
          ...parsed,
          todayAnswered: parsed.lastDate === today ? parsed.todayAnswered : 0,
        });
      }
    } catch {
      /* abaikan */
    }
  }, [emailLower]);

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
    router.replace(url, { scroll: false });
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

  // Clean Minimal Sub-Tab Header (khusus sub-tab page user — bersih tanpa blok merah berulang)
  const renderSubTabHeader = (title: string, subtitle: string) => (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Buka navigasi"
          className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F172A] shadow-[0_4px_14px_-10px_rgba(15,23,42,0.18)] lg:hidden"
        >
          <Menu className="size-4" />
        </button>
        <div>
          <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#94A3B8]">
            <button
              type="button"
              onClick={() => switchTab("ringkasan")}
              className="transition-colors hover:text-[#0F172A]"
            >
              Beranda
            </button>
            <ChevronRight aria-hidden className="size-3" />
            <span className="text-[#475569]">{title}</span>
          </div>
          <h1 className="mt-0.5 text-[20px] font-semibold tracking-[-0.02em] text-[#0F172A] sm:text-[22px]">
            {title}
          </h1>
          <p className="mt-0.5 text-[13px] text-[#64748B]">{subtitle}</p>
        </div>
      </div>
    </header>
  );

  return (
    <div className="flex min-h-dvh bg-[#F3F5F9] text-[#0F172A]">
      {/* Fixed Left Sidebar (Desktop) */}
      <aside className="sticky top-0 hidden h-dvh w-[252px] shrink-0 border-r border-black/[0.04] bg-white lg:block">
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
          <aside className="relative z-10 flex h-full w-[260px] max-w-[82vw] flex-col bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Tutup menu"
              className="absolute right-3 top-4 inline-flex size-8 items-center justify-center rounded-full bg-[#F3F5F9] text-[#475569]"
            >
              <X className="size-4" />
            </button>
            {renderSidebar()}
          </aside>
        </div>
      ) : null}

      {/* Main Content Canvas */}
      <div className="min-w-0 flex-1 bg-[#F4F5F7] px-4 py-5 sm:px-7 sm:py-7">
        <div className="mx-auto w-full max-w-[1320px] space-y-6">
          {/* ================= TAB 1: BERANDA / CLASSROOM LEARNING HUB ================= */}
          {activeTab === "ringkasan" ? (
            <div className="grid grid-cols-1 items-start gap-7 xl:grid-cols-[minmax(0,1fr)_310px]">
              {/* KOLOM TENGAH: RUANG BELAJAR UTAMA */}
              <div className="min-w-0 space-y-6">
                {/* 1. TOP UTILITY BAR (Mobile Menu + Search + Date) */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileOpen(true)}
                    aria-label="Buka navigasi"
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F172A] shadow-[0_4px_14px_-10px_rgba(15,23,42,0.16)] lg:hidden"
                  >
                    <Menu className="size-4" />
                  </button>

                  <form onSubmit={handleHeroSearch} className="relative min-w-[200px] flex-1">
                    <Search
                      aria-hidden
                      className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#94A3B8]"
                    />
                    <input
                      type="search"
                      value={heroSearch}
                      onChange={(e) => setHeroSearch(e.target.value)}
                      placeholder="Cari tryout SKD, SKB, atau materi latihan…"
                      className="h-10 w-full rounded-full bg-white pl-10 pr-4 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] shadow-[0_4px_16px_-12px_rgba(15,23,42,0.12)] ring-1 ring-black/[0.03] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15"
                    />
                  </form>
                </div>

                {/* 2. CLASSROOM WELCOME BANNER (Soft & Crisp ala LearnThru) */}
                <section className="relative overflow-hidden rounded-[24px] bg-white shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.03]">
                  <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[1.3fr_0.7fr]">
                    <div className="p-6 sm:p-7">
                      <h1 className="text-[21px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#0F172A] sm:text-[24px]">
                        Halo, {firstName}
                      </h1>
                      <p className="mt-2 max-w-[400px] text-[13.5px] leading-[1.6] text-[#64748B]">
                        {announcement.isActive && announcement.message ? (
                          <>
                            <span className="font-medium text-[#0F172A]">{announcement.title}</span> —{" "}
                            {announcement.message}
                          </>
                        ) : selectedInstansi ? (
                          <>
                            Target aktifmu{" "}
                            <span className="font-medium text-[#0F172A]">{selectedInstansi.nama}</span> ({pgRule.label}
                            ). Lanjutkan latihanmu hari ini.
                          </>
                        ) : (
                          <>
                            Siap latihan hari ini? Pilih simulasi CAT 110 soal atau mini-drill cepat untuk menjaga ritme
                            belajarmu.
                          </>
                        )}
                      </p>

                      <div className="mt-5 flex flex-wrap items-center gap-2.5">
                        <Link
                          href="/tryout/skd-2026-diagnostik-1"
                          className="inline-flex h-10 items-center gap-2 rounded-full bg-[#DC2626] px-5 text-[13px] font-medium text-white shadow-[0_10px_22px_-12px_rgba(220,38,38,0.65)] transition-all hover:-translate-y-0.5 hover:bg-[#B91C1C]"
                        >
                          <Play aria-hidden className="size-3.5 fill-current" />
                          Mulai Tryout
                        </Link>
                        <Link
                          href="/latihan"
                          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#F4F7FB] px-4.5 text-[13px] font-medium text-[#334155] transition-colors hover:bg-[#E9EFF8] hover:text-[#0F172A]"
                        >
                          Latihan Harian
                          <ArrowRight aria-hidden className="size-3.5" />
                        </Link>
                      </div>
                    </div>

                    {/* 3D Isometric Classroom Illustration */}
                    <div className="hidden items-center justify-center p-4 sm:flex sm:pr-6">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/dashboard/classroom-hero-3d.webp"
                        alt="Ilustrasi ruang belajar CPNS 2026"
                        draggable={false}
                        className="h-[168px] w-auto select-none object-contain transition-transform duration-500 hover:scale-[1.03]"
                      />
                    </div>
                  </div>
                </section>

                {/* Pending Payment Alert (jika ada transaksi PENDING) */}
                {pendingOrders.length > 0 && (
                  <section className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-[#FFFBEB] px-5 py-3.5 ring-1 ring-amber-200/80">
                    <div className="min-w-0">
                      <p className="text-[11.5px] font-semibold text-amber-800">
                        Menunggu Pembayaran ({pendingOrders.length})
                      </p>
                      <p className="mt-0.5 truncate text-[13px] font-medium text-[#0F172A]">
                        {pendingOrders[0].productName} ·{" "}
                        <span className="tabular-nums text-[#DC2626]">Rp {num(pendingOrders[0].amountIdr)}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        href={getOrderCheckoutHref(pendingOrders[0])}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#DC2626] px-4 text-[12.5px] font-medium text-white transition-colors hover:bg-[#B91C1C]"
                      >
                        Lanjutkan Bayar <ArrowRight aria-hidden className="size-3.5" />
                      </Link>
                      {pendingOrders.length > 1 && (
                        <button
                          type="button"
                          onClick={() => switchTab("transaksi")}
                          className="inline-flex h-9 items-center rounded-full bg-white px-3.5 text-[12px] font-medium text-amber-900 ring-1 ring-amber-200 hover:bg-amber-50"
                        >
                          Semua
                        </button>
                      )}
                    </div>
                  </section>
                )}

                {/* 3. RINGKASAN PROGRES (Uniform Soft Neutral + Crimson/Ink Accents) */}
                <section>
                  <div className="mb-3 flex items-center justify-between px-0.5">
                    <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                      Ringkasan Progres
                    </h2>
                    <button
                      type="button"
                      onClick={() => switchTab("riwayat")}
                      className="text-[12.5px] font-medium text-[#64748B] transition-colors hover:text-[#DC2626]"
                    >
                      Lihat rapor →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                    {/* Card 1: Skor Terbaik */}
                    <button
                      type="button"
                      onClick={() => switchTab("riwayat")}
                      className="group relative flex min-h-[152px] flex-col justify-between overflow-hidden rounded-[22px] bg-white p-4.5 text-left text-[#0F172A] shadow-[0_8px_24px_-18px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04] transition-all hover:-translate-y-0.5 hover:ring-slate-300"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F5F7] px-2.5 py-1 text-[11px] font-medium text-[#334155]">
                          <Award aria-hidden className="size-3 text-[#DC2626]" />
                          {bestPassed ? "Lolos PG" : userAttempts.length ? "Belum PG" : "Skor SKD"}
                        </span>
                        <span className="inline-flex size-7 items-center justify-center rounded-full bg-[#F4F5F7] text-[#0F172A] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-[#0F172A] group-hover:text-white">
                          <ArrowUpRight aria-hidden className="size-3.5" />
                        </span>
                      </div>

                      <div className="mt-4">
                        <p className="text-[12px] font-medium text-[#64748B]">Skor Terbaik</p>
                        <div className="mt-1 flex items-baseline gap-1.5">
                          <span className="text-[26px] font-semibold leading-none tracking-[-0.03em] text-[#0F172A] tabular-nums">
                            {bestScore > 0 ? bestScore : "0"}
                          </span>
                          <span className="text-[12px] text-[#64748B]">/ 550</span>
                        </div>
                        <div className="mt-3 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F1F3F5]">
                            <div
                              className="h-full rounded-full bg-[#DC2626] transition-all"
                              style={{ width: `${Math.min(100, Math.round((bestScore / 550) * 100))}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-medium tabular-nums text-[#475569]">
                            {Math.min(100, Math.round((bestScore / 550) * 100))}%
                          </span>
                        </div>
                      </div>
                    </button>

                    {/* Card 2: Latihan Harian */}
                    <Link
                      href="/latihan"
                      className="group relative flex min-h-[152px] flex-col justify-between overflow-hidden rounded-[22px] bg-white p-4.5 text-left text-[#0F172A] shadow-[0_8px_24px_-18px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04] transition-all hover:-translate-y-0.5 hover:ring-slate-300"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F5F7] px-2.5 py-1 text-[11px] font-medium text-[#334155]">
                          <Flame aria-hidden className="size-3 text-[#DC2626]" />
                          {streak.streakDays} hari streak
                        </span>
                        <span className="inline-flex size-7 items-center justify-center rounded-full bg-[#F4F5F7] text-[#0F172A] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-[#0F172A] group-hover:text-white">
                          <ArrowUpRight aria-hidden className="size-3.5" />
                        </span>
                      </div>

                      <div className="mt-4">
                        <p className="text-[12px] font-medium text-[#64748B]">Latihan Harian</p>
                        <div className="mt-1 flex items-baseline gap-1.5">
                          <span className="text-[26px] font-semibold leading-none tracking-[-0.03em] text-[#0F172A] tabular-nums">
                            {streak.todayAnswered}
                          </span>
                          <span className="text-[12px] text-[#64748B]">/ {streak.dailyGoal} soal</span>
                        </div>
                        <div className="mt-3 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F1F3F5]">
                            <div
                              className="h-full rounded-full bg-[#DC2626] transition-all"
                              style={{
                                width: `${Math.min(100, Math.round((streak.todayAnswered / Math.max(1, streak.dailyGoal)) * 100))}%`,
                              }}
                            />
                          </div>
                          <span className="text-[11px] font-medium tabular-nums text-[#475569]">
                            {Math.min(100, Math.round((streak.todayAnswered / Math.max(1, streak.dailyGoal)) * 100))}%
                          </span>
                        </div>
                      </div>
                    </Link>

                    {/* Card 3: Sub-Tes SKD */}
                    <button
                      type="button"
                      onClick={() => switchTab("tryout")}
                      className="group relative flex min-h-[152px] flex-col justify-between overflow-hidden rounded-[22px] bg-white p-4.5 text-left text-[#0F172A] shadow-[0_8px_24px_-18px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04] transition-all hover:-translate-y-0.5 hover:ring-slate-300"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F5F7] px-2.5 py-1 text-[11px] font-medium text-[#334155]">
                          <Target aria-hidden className="size-3 text-[#DC2626]" />
                          {userAttempts.length} simulasi
                        </span>
                        <span className="inline-flex size-7 items-center justify-center rounded-full bg-[#F4F5F7] text-[#0F172A] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-[#0F172A] group-hover:text-white">
                          <ArrowUpRight aria-hidden className="size-3.5" />
                        </span>
                      </div>

                      <div className="mt-4">
                        <p className="text-[12px] font-medium text-[#64748B]">Sub-Tes SKD</p>
                        <div className="mt-1 flex items-baseline gap-1.5">
                          <span className="text-[26px] font-semibold leading-none tracking-[-0.03em] text-[#0F172A] tabular-nums">
                            {latestSkd ? `${subtestPassedCount}/3` : "0/3"}
                          </span>
                          <span className="text-[12px] text-[#64748B]">lolos PG</span>
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-1.5">
                          {subtestChecks.map((s) => (
                            <span
                              key={s.code}
                              className={`rounded-lg py-0.5 text-center text-[10.5px] font-semibold ${
                                !latestSkd
                                  ? "bg-[#F4F5F7] text-[#64748B]"
                                  : s.ok
                                    ? "bg-[#059669] text-white"
                                    : "bg-[#FEF2F2] text-[#DC2626]"
                              }`}
                            >
                              {s.code}
                            </span>
                          ))}
                        </div>
                      </div>
                    </button>
                  </div>
                </section>

                {/* Radar Formasi (hanya muncul bila ada perubahan pada formasi tersimpan) */}
                <RadarFormasi email={emailLower} />

                {/* 4. SIMULASI & TRYOUT (Soft Airy Rows ala My Courses) */}
                <section className="rounded-[24px] bg-white p-5 shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.03] sm:p-6">
                  <div className="mb-3.5 flex items-center justify-between gap-2">
                    <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                      Simulasi &amp; Tryout
                    </h2>
                    <button
                      type="button"
                      onClick={() => switchTab("tryout")}
                      className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-[#DC2626] hover:underline"
                    >
                      Lihat semua <ChevronRight aria-hidden className="size-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2">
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
                      const thumbBg = isSkb
                        ? "bg-[#F3F4F6]"
                        : pkg.isFree
                          ? "bg-[#ECFDF5]"
                          : "bg-[#FEF2F2]";

                      return (
                        <Link
                          key={pkg.id}
                          href={pkg.unlocked ? `/tryout/${pkg.slug}` : "/paket"}
                          className="group flex items-center gap-3.5 rounded-2xl bg-[#F8FAFC] px-4 py-3 transition-all hover:bg-[#F1F5FB]"
                        >
                          <span
                            className={`inline-flex size-11 shrink-0 items-center justify-center rounded-xl ${thumbBg} p-1.5`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={iconSrc} alt="" className="size-7 object-contain" />
                          </span>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13.5px] font-semibold text-[#0F172A] group-hover:text-[#DC2626]">
                              {pkg.title}
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#64748B] tabular-nums">
                              {pkg.questionCount} soal · {pkg.durationMinutes} menit
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                !pkg.unlocked
                                  ? "bg-white text-[#64748B] ring-1 ring-[#E2E8F0]"
                                  : st
                                    ? "bg-emerald-50 text-emerald-700"
                                    : pkg.isFree
                                      ? "bg-emerald-50 text-emerald-700"
                                      : "bg-[#FEF2F2] text-[#DC2626]"
                              }`}
                            >
                              {!pkg.unlocked ? "Premium" : st ? `Skor ${st.best}` : pkg.isFree ? "Gratis" : "Terbuka"}
                            </span>
                            <ChevronRight
                              aria-hidden
                              className="size-4 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F172A]"
                            />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>

                {/* 5. PERKEMBANGAN SKOR (Soft Interactive Column Chart) */}
                {trendPoints.length > 0 ? (
                  <section className="rounded-[24px] bg-white p-5 shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.03] sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                          Perkembangan Skor
                        </h2>
                        <p className="mt-0.5 text-[12px] text-[#64748B]">
                          Klik atau arahkan kursor ke batang untuk detail sub-tes
                        </p>
                      </div>

                      {/* Mini Stat Pills */}
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="rounded-xl bg-[#F4F5F7] px-3 py-1 text-center">
                          <p className="text-[10px] text-[#64748B]">Rata-rata</p>
                          <p className="text-[13px] font-semibold tabular-nums text-[#0F172A]">
                            {trendSummary.avg}
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#FEF2F2] px-3 py-1 text-center">
                          <p className="text-[10px] text-[#DC2626]">Tertinggi</p>
                          <p className="text-[13px] font-semibold tabular-nums text-[#DC2626]">
                            {trendSummary.max}
                          </p>
                        </div>
                        {trendSummary.delta !== null ? (
                          <div
                            className={`rounded-xl px-3 py-1 text-center ${
                              trendSummary.delta >= 0 ? "bg-[#ECFDF5]" : "bg-[#FFF1F2]"
                            }`}
                          >
                            <p
                              className={`text-[10px] ${
                                trendSummary.delta >= 0 ? "text-[#047857]" : "text-[#DC2626]"
                              }`}
                            >
                              Tren
                            </p>
                            <p
                              className={`text-[13px] font-semibold tabular-nums ${
                                trendSummary.delta >= 0 ? "text-[#059669]" : "text-[#DC2626]"
                              }`}
                            >
                              {trendSummary.delta >= 0 ? `+${trendSummary.delta}` : trendSummary.delta}
                            </p>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* Interactive Rounded Bar Chart */}
                    <div className="relative mt-6">
                      {/* Garis Ambang 311 */}
                      <div
                        className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                        style={{ bottom: `${Math.round((311 / 550) * 144) + 26}px` }}
                      >
                        <div className="h-px flex-1 border-t border-dashed border-[#DC2626]/40" />
                        <span className="ml-2 rounded-full bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-medium text-[#DC2626]">
                          PG 311
                        </span>
                      </div>

                      <div
                        className="grid items-end gap-2.5 sm:gap-3"
                        style={{
                          gridTemplateColumns: `repeat(${Math.max(trendPoints.length, 4)}, minmax(0, 1fr))`,
                        }}
                      >
                        {trendPoints.map((a, idx) => {
                          const isActive = activeTrendAttempt?.id === a.id;
                          const heightPx = Math.max(20, Math.round((Math.min(550, Math.max(0, a.scoreTotal)) / 550) * 144));
                          return (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => setSelectedTrendIdx(idx)}
                              onMouseEnter={() => setSelectedTrendIdx(idx)}
                              className="group flex flex-col items-center focus:outline-none"
                            >
                              <div className="relative flex h-[170px] w-full flex-col items-center justify-end">
                                <span
                                  className={`mb-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums transition-all ${
                                    isActive
                                      ? a.passedPg
                                        ? "bg-[#059669] text-white"
                                        : "bg-[#0F172A] text-white"
                                      : "bg-transparent text-[#64748B] group-hover:text-[#0F172A]"
                                  }`}
                                >
                                  {a.scoreTotal}
                                </span>

                                <div className="relative flex h-[144px] w-full max-w-[40px] items-end rounded-2xl bg-[#F4F5F7] p-1">
                                  <div
                                    className={`w-full rounded-xl transition-all duration-300 ${
                                      isActive
                                        ? a.passedPg
                                          ? "bg-gradient-to-t from-[#059669] to-[#34D399]"
                                          : "bg-gradient-to-t from-[#DC2626] to-[#F87171]"
                                        : a.passedPg
                                          ? "bg-[#A7F3D0] group-hover:bg-[#6EE7B7]"
                                          : "bg-[#CBD5E1] group-hover:bg-[#94A3B8]"
                                    }`}
                                    style={{ height: `${heightPx}px` }}
                                  />
                                </div>
                              </div>

                              <span
                                className={`mt-2 text-[11px] font-medium tabular-nums ${
                                  isActive ? "text-[#0F172A]" : "text-[#94A3B8]"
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
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F5F6F8] px-4 py-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-[13px] font-semibold text-[#0F172A]">
                              {packageTitles[activeTrendAttempt.packageSlug] ?? activeTrendAttempt.packageSlug}
                            </p>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                                activeTrendAttempt.passedPg
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-[#FEE2E2] text-[#DC2626]"
                              }`}
                            >
                              {activeTrendAttempt.passedPg ? "Lolos PG" : "Belum PG"}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[12px] tabular-nums text-[#64748B]">
                            TWK {activeTrendAttempt.scoreTwk} · TIU {activeTrendAttempt.scoreTiu} · TKP{" "}
                            {activeTrendAttempt.scoreTkp}
                          </p>
                        </div>

                        <Link
                          href={`/dashboard/riwayat/${activeTrendAttempt.id}`}
                          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 text-[12px] font-medium text-[#0F172A] shadow-2xs ring-1 ring-[#E2E8F0] transition-colors hover:bg-[#F8FAFC]"
                        >
                          Buka Rapor <ArrowRight aria-hidden className="size-3 text-[#DC2626]" />
                        </Link>
                      </div>
                    ) : null}
                  </section>
                ) : null}
              </div>

              {/* KOLOM KANAN: CLEAN CLASSROOM STUDY RAIL */}
              <aside className="space-y-5 xl:sticky xl:top-7">
                {/* 1. Kartu Profil Peserta */}
                <div className="rounded-[24px] bg-white p-5 text-center shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.03]">
                  <div className="mx-auto flex justify-center">
                    <UserAvatar
                      name={name.trim() || user.name}
                      avatarUrl={avatarUrl}
                      size="lg"
                      className="size-16 ring-4 ring-[#F3F4F6]"
                    />
                  </div>
                  <h2 className="mt-3 truncate text-[15px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                    {name.trim() || user.name}
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[#64748B]">
                    {pgRule.label} · <span className="font-medium text-[#DC2626]">{tierMeta.short}</span>
                  </p>

                  {/* Target Instansi Ringkas */}
                  <button
                    type="button"
                    onClick={() => switchTab("profil")}
                    className="mt-4 flex w-full items-center gap-2.5 rounded-2xl bg-[#F5F6F8] px-3.5 py-2.5 text-left transition-colors hover:bg-[#ECEEF2]"
                  >
                    {selectedInstansi ? (
                      <InstansiLogo
                        logo={selectedInstansi.logo}
                        nama={selectedInstansi.nama}
                        singkatan={selectedInstansi.singkatan}
                        size={30}
                      />
                    ) : (
                      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#DC2626]">
                        <Target aria-hidden className="size-4" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] text-[#94A3B8]">Instansi Target</p>
                      <p className="truncate text-[12.5px] font-semibold text-[#0F172A]">
                        {selectedInstansi ? selectedInstansi.singkatan || selectedInstansi.nama : "Pilih target instansi"}
                      </p>
                    </div>
                    <Pencil aria-hidden className="size-3.5 shrink-0 text-[#94A3B8]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => switchTab("profil")}
                    className="mt-3 inline-flex h-9 w-full items-center justify-center rounded-full bg-[#0F172A] text-[12.5px] font-medium text-white transition-colors hover:bg-[#1E293B]"
                  >
                    Kelola Profil
                  </button>
                </div>

                {/* 2. Ambang Sub-Tes SKD */}
                <div className="rounded-[24px] bg-white p-5 shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.03]">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[14px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                      Ambang Sub-Tes SKD
                    </h3>
                    <span className="text-[11.5px] text-[#64748B]">{pgRule.label}</span>
                  </div>

                  <div className="mt-3.5 space-y-3">
                    {subtestChecks.map((s) => {
                      const pct = Math.min(100, Math.round((s.score / s.max) * 100));
                      const diff = s.pg > 0 ? s.score - s.pg : null;
                      return (
                        <div key={s.code}>
                          <div className="flex items-center justify-between text-[12px]">
                            <span className="font-medium text-[#0F172A]">
                              {s.code}{" "}
                              <span className="font-normal text-[#94A3B8]">
                                {s.pg > 0 ? `· PG ${s.pg}` : ""}
                              </span>
                            </span>
                            <span className="font-semibold tabular-nums text-[#0F172A]">
                              {latestSkd ? s.score : 0}
                              <span className="font-normal text-[#94A3B8]">/{s.max}</span>
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                            <div
                              className={`h-full rounded-full transition-all ${
                                !latestSkd
                                  ? "bg-[#CBD5E1]"
                                  : s.ok
                                    ? "bg-[#059669]"
                                    : "bg-[#DC2626]"
                              }`}
                              style={{ width: `${Math.max(latestSkd ? 6 : 0, pct)}%` }}
                            />
                          </div>
                          {latestSkd && diff !== null ? (
                            <p
                              className={`mt-1 text-[11px] font-medium ${
                                diff >= 0 ? "text-[#059669]" : "text-[#DC2626]"
                              }`}
                            >
                              {diff >= 0 ? `Aman +${diff} poin di atas PG` : `Kurang ${Math.abs(diff)} poin lagi ke PG`}
                            </p>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => switchTab("buku-salah")}
                    className="mt-4 flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-[#FFF1F2] text-[12px] font-medium text-[#DC2626] transition-colors hover:bg-[#FFE4E6]"
                  >
                    Review Buku Salah <ArrowRight aria-hidden className="size-3.5" />
                  </button>
                </div>

                {/* 3. Pintasan Alat CPNS (Konten Dinamis & Fungsional di Pojok Kanan Bawah) */}
                <div className="rounded-[24px] bg-white p-5 shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.03]">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[14px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                      Alat Riset CPNS
                    </h3>
                    <span className="text-[11px] font-medium text-[#94A3B8]">Akses cepat</span>
                  </div>

                  <div className="mt-3 space-y-2">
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
                          className="group flex items-center gap-3 rounded-2xl bg-[#F5F6F8] px-3 py-2.5 transition-colors hover:bg-[#ECEEF2]"
                        >
                          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F172A] shadow-2xs">
                            <ToolIcon aria-hidden className="size-3.5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[12.5px] font-semibold text-[#0F172A] group-hover:text-[#DC2626]">
                              {tool.title}
                            </span>
                            <span className="block truncate text-[11px] text-[#64748B]">{tool.sub}</span>
                          </span>
                          <ArrowUpRight
                            aria-hidden
                            className="size-3.5 shrink-0 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0F172A]"
                          />
                        </Link>
                      );
                    })}
                  </div>

                  {user.activeTier === "FREE" ? (
                    <button
                      type="button"
                      onClick={() => switchTab("transaksi")}
                      className="mt-3 flex w-full items-center justify-between gap-2 rounded-2xl bg-[#0F172A] px-3.5 py-2.5 text-left text-white transition-colors hover:bg-[#1E293B]"
                    >
                      <span className="min-w-0">
                        <span className="block text-[12px] font-semibold">Buka 8 Tryout Full CAT</span>
                        <span className="block text-[10.5px] text-white/70">Upgrade ke SKD Intensif</span>
                      </span>
                      <ArrowRight aria-hidden className="size-3.5 shrink-0 text-white/80" />
                    </button>
                  ) : savedIds.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => switchTab("tersimpan")}
                      className="mt-3 flex w-full items-center justify-between gap-2 rounded-2xl bg-[#FAFAFB] px-3.5 py-2.5 text-left ring-1 ring-slate-200/80 transition-colors hover:bg-[#F4F5F7]"
                    >
                      <span className="min-w-0">
                        <span className="block text-[12px] font-semibold text-[#0F172A]">
                          {savedIds.length} Formasi Tersimpan
                        </span>
                        <span className="block text-[10.5px] text-[#64748B]">Lihat shortlist &amp; bandingkan</span>
                      </span>
                      <ArrowRight aria-hidden className="size-3.5 shrink-0 text-[#64748B]" />
                    </button>
                  ) : null}
                </div>
              </aside>
            </div>
          ) : null}

          {/* ================= TAB 2: KATALOG TRYOUT ================= */}
          {activeTab === "tryout" ? (
            <div className="space-y-5">
              {renderSubTabHeader("Katalog Tryout CAT", "Pilih simulasi SKD & SKB sesuai paket aktif. Urutan dimulai dari paket gratis.")}

              {/* Toolbar Filter Segmented Pill + Search */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-white p-1 shadow-[0_4px_14px_-10px_rgba(15,23,42,0.12)] ring-1 ring-black/[0.04]">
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
                      className={`h-8 rounded-full px-3.5 text-[12px] font-medium transition-all ${
                        pkgFilter === key
                          ? "bg-[#DC2626] text-white"
                          : "text-[#64748B] hover:text-[#0F172A]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-[#94A3B8]" />
                  <input
                    type="search"
                    value={pkgQuery}
                    onChange={(e) => setPkgQuery(e.target.value)}
                    placeholder="Cari paket tryout…"
                    className="h-9.5 w-full rounded-full bg-white pl-9 pr-4 text-[12.5px] text-[#0F172A] shadow-[0_4px_14px_-10px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15"
                  />
                </div>
              </div>

              {/* Bold & Clean Tryout Cards Grid (selaras /tryout publik) */}
              {filteredPackages.length === 0 ? (
                <div className="rounded-[24px] bg-white px-6 py-12 text-center shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]">
                  <p className="text-[14.5px] font-semibold text-[#0F172A]">Tidak ada paket yang cocok</p>
                  <p className="mt-1 text-[12.5px] text-[#64748B]">Coba ganti filter atau kata kunci pencarian.</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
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
                    const thumbBg = isSkb
                      ? "bg-[#F3F4F6]"
                      : pkg.isFree
                        ? "bg-[#ECFDF5]"
                        : "bg-[#FEF2F2]";

                    return (
                      <article
                        key={pkg.id}
                        className="group flex flex-col justify-between rounded-[24px] bg-white p-5 shadow-[0_10px_28px_-22px_rgba(15,23,42,0.12)] ring-1 ring-black/[0.04] transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-22px_rgba(15,23,42,0.18)] hover:ring-slate-300 sm:p-6"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3.5">
                              <span
                                className={`inline-flex size-13 shrink-0 items-center justify-center rounded-2xl ${thumbBg} p-2`}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={iconSrc} alt="" className="size-9 object-contain" />
                              </span>
                              <div>
                                <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-semibold">
                                  <span className="text-[#64748B]">{pkg.examType}</span>
                                  <span aria-hidden className="text-[#CBD5E1]">·</span>
                                  <span
                                    className={
                                      pkg.isFree
                                        ? "text-emerald-700"
                                        : pkg.isScheduled
                                          ? "text-[#DC2626]"
                                          : "text-[#0F172A]"
                                    }
                                  >
                                    {pkg.isFree ? "Gratis" : pkg.isScheduled ? "Nasional" : "Premium"}
                                  </span>
                                </div>
                                <h2 className="mt-0.5 text-[16.5px] font-bold leading-snug tracking-[-0.02em] text-[#0F172A] group-hover:text-[#DC2626]">
                                  {pkg.title}
                                </h2>
                              </div>
                            </div>

                            {!pkg.unlocked ? (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F4F5F7] px-2.5 py-1 text-[11px] font-medium text-[#64748B]">
                                <Lock aria-hidden className="size-3" /> Terkunci
                              </span>
                            ) : st ? (
                              <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 tabular-nums">
                                Skor {st.best}
                              </span>
                            ) : null}
                          </div>

                          <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-[#64748B]">
                            {pkg.description}
                          </p>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                          <div className="flex items-center gap-3.5 text-[12px] font-medium text-[#64748B] tabular-nums">
                            <span className="inline-flex items-center gap-1.5">
                              <FileCheck2 aria-hidden className="size-3.5 text-[#94A3B8]" />
                              {pkg.questionCount} soal
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Clock aria-hidden className="size-3.5 text-[#94A3B8]" />
                              {pkg.durationMinutes} menit
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {st ? (
                              <>
                                <Link
                                  href={`/dashboard/riwayat/${st.latestId}`}
                                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 text-[12px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
                                >
                                  <CheckCircle2 aria-hidden className="size-3.5" />
                                  Rapor
                                </Link>
                                <Link
                                  href={`/tryout/${pkg.slug}`}
                                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F4F5F7] px-3.5 text-[12px] font-semibold text-[#0F172A] transition-colors hover:bg-[#E5E7EB]"
                                >
                                  Ulangi
                                </Link>
                              </>
                            ) : pkg.unlocked ? (
                              <Link
                                href={`/tryout/${pkg.slug}`}
                                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#DC2626] px-4.5 text-[12.5px] font-semibold text-white shadow-[0_8px_18px_-10px_rgba(220,38,38,0.65)] transition-colors hover:bg-[#B91C1C]"
                              >
                                <Play aria-hidden className="size-3 fill-current" />
                                Mulai Tryout
                              </Link>
                            ) : (
                              <Link
                                href="/dashboard?tab=transaksi"
                                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F172A] px-4.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
                              >
                                <Lock aria-hidden className="size-3" /> Buka Akses
                              </Link>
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
            <div className="space-y-5">
              {renderSubTabHeader("Riwayat & Rapor Tryout", "Arsip seluruh simulasi, rincian skor sub-tes, dan sertifikat formal.")}

              {/* 4 Ringkasan Stat Cards (selaras dengan Dashboard) */}
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                {[
                  {
                    label: "Total Percobaan",
                    val: String(userAttempts.length),
                    sub: "Simulasi tersimpan",
                  },
                  {
                    label: "Skor Terbaik",
                    val: bestScore > 0 ? String(bestScore) : "0",
                    sub: "Dari skala maks 550",
                  },
                  {
                    label: "Lolos Passing Grade",
                    val: String(userAttempts.filter((a) => a.passedPg).length),
                    sub: userAttempts.length
                      ? `${Math.round((userAttempts.filter((a) => a.passedPg).length / userAttempts.length) * 100)}% rasio lulus`
                      : "Belum ada data",
                  },
                  {
                    label: "Rata-Rata Skor",
                    val: trendSummary.avg > 0 ? String(trendSummary.avg) : "0",
                    sub: "Percobaan terakhir",
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-[20px] bg-white px-4 py-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]"
                  >
                    <p className="text-[12px] font-medium text-[#64748B]">{stat.label}</p>
                    <p className="mt-1.5 text-[24px] font-semibold leading-none tracking-[-0.03em] text-[#0F172A] tabular-nums">
                      {stat.val}
                    </p>
                    <p className="mt-1.5 truncate text-[11px] text-[#94A3B8]">{stat.sub}</p>
                  </div>
                ))}
              </div>

              {/* Filter Segmented Pill + Search */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-white p-1 shadow-[0_4px_14px_-10px_rgba(15,23,42,0.12)] ring-1 ring-black/[0.04]">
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
                      className={`h-8 rounded-full px-3.5 text-[12px] font-medium transition-all ${
                        histFilter === key
                          ? "bg-[#DC2626] text-white"
                          : "text-[#64748B] hover:text-[#0F172A]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-[#94A3B8]" />
                  <input
                    type="search"
                    value={histQuery}
                    onChange={(e) => setHistQuery(e.target.value)}
                    placeholder="Cari nama paket…"
                    className="h-9.5 w-full rounded-full bg-white pl-9 pr-4 text-[12.5px] text-[#0F172A] shadow-[0_4px_14px_-10px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15"
                  />
                </div>
              </div>

              {/* Daftar Riwayat & Rapor */}
              <div className="overflow-hidden rounded-[24px] bg-white shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]">
                {filteredAttempts.length === 0 ? (
                  <div className="px-6 py-12 text-center">
                    <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-[#F4F5F7] text-[#64748B]">
                      <History aria-hidden className="size-5.5" />
                    </span>
                    <p className="mt-3 text-[14.5px] font-semibold text-[#0F172A]">
                      {userAttempts.length === 0 ? "Belum ada riwayat tryout" : "Tidak ada hasil yang cocok"}
                    </p>
                    <p className="mt-1 text-[12.5px] text-[#64748B]">
                      {userAttempts.length === 0
                        ? "Selesaikan simulasi pertama untuk membuka rapor, analisis sub-tes, dan sertifikat PNG."
                        : "Ubah filter atau kata kunci pencarian."}
                    </p>
                    {userAttempts.length === 0 ? (
                      <Link
                        href="/tryout/skd-2026-diagnostik-1"
                        className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#DC2626] px-5 text-[13px] font-medium text-white hover:bg-[#B91C1C]"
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
                        className="flex flex-col gap-3.5 px-5 py-4 transition-colors hover:bg-[#FAFAFB] sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span
                            className={`inline-flex size-12 shrink-0 flex-col items-center justify-center rounded-2xl tabular-nums ${
                              a.passedPg ? "bg-emerald-50 text-emerald-800" : "bg-[#F4F5F7] text-[#0F172A]"
                            }`}
                          >
                            <span className="text-[15px] font-semibold leading-none">{a.scoreTotal}</span>
                            <span className="mt-0.5 text-[9.5px] font-medium opacity-70">skor</span>
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate text-[14px] font-semibold text-[#0F172A]">
                                {packageTitles[a.packageSlug] ?? a.packageSlug}
                              </p>
                              <span className="rounded-full bg-[#F4F5F7] px-2 py-0.5 text-[10.5px] font-medium text-[#64748B]">
                                {a.mode === "EXAM" ? "Mode BKN" : "Mode Belajar"}
                              </span>
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11.5px] tabular-nums text-[#64748B]">
                              <span>{fmtDateShort(a.submittedAt)}</span>
                              <span aria-hidden className="text-[#CBD5E1]">·</span>
                              <span className="rounded-md bg-[#F4F5F7] px-2 py-0.5 font-medium text-[#334155]">
                                TWK {a.scoreTwk}
                              </span>
                              <span className="rounded-md bg-[#F4F5F7] px-2 py-0.5 font-medium text-[#334155]">
                                TIU {a.scoreTiu}
                              </span>
                              <span className="rounded-md bg-[#F4F5F7] px-2 py-0.5 font-medium text-[#334155]">
                                TKP {a.scoreTkp}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-end">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                              a.passedPg ? "bg-emerald-50 text-emerald-700" : "bg-[#FEF2F2] text-[#DC2626]"
                            }`}
                          >
                            {a.passedPg ? "Lolos PG" : "Belum PG"}
                          </span>
                          <Link
                            href={`/dashboard/riwayat/${a.id}`}
                            className="inline-flex h-8.5 items-center gap-1.5 rounded-full bg-[#0F172A] px-4 text-[12px] font-medium text-white transition-colors hover:bg-[#1E293B]"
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
              {renderSubTabHeader("Buku Salah Pribadi", "Pelajari kembali soal yang pernah salah agar tidak terulang.")}
              <MistakeNotebook storageScope={emailLower} />
            </div>
          ) : null}

          {/* ================= TAB 4B: FORMASI TERSIMPAN ================= */}
          {activeTab === "tersimpan" ? (
            <div className="space-y-4">
              {renderSubTabHeader("Formasi Tersimpan", "Daftar shortlist formasi CASN 2026 yang tersimpan di akun Anda.")}
              <TersimpanPage embedded userEmail={emailLower} />
            </div>
          ) : null}

          {/* ================= TAB 4C: BANDINGKAN FORMASI ================= */}
          {activeTab === "bandingkan" ? (
            <div className="space-y-4">
              {renderSubTabHeader("Bandingkan Formasi", "Sandingkan kuota, gaji, syarat usia, dan dokumen hingga 4 formasi.")}
              <BandingkanPage embedded userEmail={emailLower} />
            </div>
          ) : null}

          {/* ================= TAB 5: PAKET & TAGIHAN ================= */}
          {/* ================= TAB 5: PAKET & RIWAYAT TRANSAKSI ================= */}
          {activeTab === "transaksi" ? (
            <div className="space-y-6">
              {renderSubTabHeader("Paket & Tagihan", "Kelola akses paket belajarmu, pilih upgrade, dan pantau riwayat transaksi.")}

              {/* 1. ACTIVE PLAN SUMMARY CARD (Putih bersih, presisi, tanpa blok gelap) */}
              <section className="rounded-[24px] bg-white p-5 shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04] sm:p-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                        <span className="size-1.5 rounded-full bg-emerald-500" />
                        Paket Aktif
                      </span>
                      <span className="text-[12px] text-[#64748B] tabular-nums">
                        {unlockedCount} dari {packages.length} simulasi terbuka
                      </span>
                    </div>
                    <h2 className="mt-2 text-[19px] font-semibold tracking-[-0.02em] text-[#0F172A] sm:text-[21px]">
                      {tierMeta.label}
                    </h2>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#64748B]">
                      {tierMeta.perks.join(" · ")}
                    </p>
                    <div className="mt-3.5 flex max-w-xs items-center gap-2.5">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F1F3F5]">
                        <div
                          className="h-full rounded-full bg-[#DC2626] transition-all"
                          style={{
                            width: `${Math.min(100, Math.round((unlockedCount / Math.max(1, packages.length)) * 100))}%`,
                          }}
                        />
                      </div>
                      <span className="text-[11px] font-medium tabular-nums text-[#64748B]">
                        {Math.min(100, Math.round((unlockedCount / Math.max(1, packages.length)) * 100))}% akses
                      </span>
                    </div>
                  </div>

                  <div className="grid shrink-0 grid-cols-2 gap-3 sm:w-auto">
                    <div className="rounded-2xl bg-[#F5F6F8] px-4 py-3 ring-1 ring-slate-200/60">
                      <p className="text-[11px] font-medium text-[#64748B]">Transaksi</p>
                      <p className="mt-1 text-[18px] font-semibold leading-none tabular-nums text-[#0F172A]">
                        {userOrders.length}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#F5F6F8] px-4 py-3 ring-1 ring-slate-200/60">
                      <p className="text-[11px] font-medium text-[#64748B]">Total Belanja</p>
                      <p className="mt-1 text-[18px] font-semibold leading-none tabular-nums text-[#0F172A]">
                        Rp {num(totalSpent)}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* 2. PILIHAN PAKET BELAJAR (Clean SaaS Pricing Cards selaras /paket) */}
              {products.length > 0 ? (
                <section className="space-y-3.5">
                  <div className="flex flex-wrap items-end justify-between gap-2 px-0.5">
                    <div>
                      <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                        Pilihan Paket Belajar
                      </h2>
                      <p className="mt-0.5 text-[12.5px] text-[#64748B]">
                        Sekali bayar tanpa perpanjangan otomatis · Aktivasi instan via QRIS &amp; Virtual Account
                      </p>
                    </div>
                  </div>

                  <div className="grid items-stretch gap-4 md:grid-cols-3">
                    {products.map((prod) => {
                      const isCurrent = user.activeTier === prod.tier;
                      const isPopular = prod.tier === "SKD_INTENSIF";
                      const perks = TIER_META[prod.tier].perks;
                      const savePct =
                        prod.strikePriceIdr && prod.strikePriceIdr > prod.priceIdr
                          ? Math.round(((prod.strikePriceIdr - prod.priceIdr) / prod.strikePriceIdr) * 100)
                          : 0;

                      return (
                        <article
                          key={prod.id}
                          className={`flex h-full flex-col rounded-[24px] bg-white p-5 shadow-[0_10px_28px_-22px_rgba(15,23,42,0.12)] transition-all hover:-translate-y-0.5 ${
                            isPopular
                              ? "ring-1.5 ring-[#DC2626]/40"
                              : "ring-1 ring-black/[0.05] hover:ring-slate-300"
                          }`}
                        >
                          <div className="px-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="rounded-full bg-[#F4F5F7] px-2.5 py-0.5 text-[11px] font-medium text-[#475569]">
                                Masa aktif {prod.durationDays} hari
                              </span>
                              {isCurrent ? (
                                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                                  Sedang Aktif
                                </span>
                              ) : isPopular ? (
                                <span className="rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-medium text-[#DC2626]">
                                  Paling Populer
                                </span>
                              ) : savePct > 0 ? (
                                <span className="rounded-full bg-[#F4F5F7] px-2.5 py-0.5 text-[11px] font-medium text-[#0F172A]">
                                  Hemat {savePct}%
                                </span>
                              ) : null}
                            </div>

                            <h3 className="mt-3.5 text-[16px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                              {prod.name}
                            </h3>
                            <p className="mt-1 line-clamp-2 min-h-[34px] text-[12px] leading-relaxed text-[#64748B]">
                              {prod.description}
                            </p>

                            <div className="mt-4 flex items-baseline gap-2">
                              <span className="text-[26px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-[#0F172A]">
                                Rp {num(prod.priceIdr)}
                              </span>
                              {prod.strikePriceIdr && prod.strikePriceIdr > prod.priceIdr ? (
                                <span className="text-[12px] tabular-nums text-[#94A3B8] line-through">
                                  Rp {num(prod.strikePriceIdr)}
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 text-[11px] text-[#94A3B8]">Sekali bayar · Akses langsung aktif</p>

                            <div className="mt-4">
                              {isCurrent ? (
                                <span className="inline-flex h-10 w-full items-center justify-center rounded-full bg-[#F4F5F7] text-[12.5px] font-medium text-[#64748B]">
                                  Paket Saat Ini
                                </span>
                              ) : (
                                <Link
                                  href={`/checkout/${prod.slug}`}
                                  className={`inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full text-[12.5px] font-medium transition-colors ${
                                    isPopular
                                      ? "bg-[#DC2626] text-white shadow-[0_8px_20px_-10px_rgba(220,38,38,0.65)] hover:bg-[#B91C1C]"
                                      : "bg-[#0F172A] text-white hover:bg-[#1E293B]"
                                  }`}
                                >
                                  Pilih Paket <ArrowRight aria-hidden className="size-3.5" />
                                </Link>
                              )}
                            </div>
                          </div>

                          {/* Soft Inner Feature Tray (ala /paket publik) */}
                          <div className="mt-4 flex-1 rounded-[18px] bg-[#F7F8FA] p-4">
                            <ul className="space-y-2.5 text-[12.5px] leading-snug text-[#334155]">
                              {perks.map((item) => (
                                <li key={item} className="flex items-start gap-2">
                                  <Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-[#0F172A]" />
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

              {/* 3. RIWAYAT TRANSAKSI (Simpel, Rapi, Presisi) */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                  <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                    Riwayat Transaksi
                  </h2>
                  <div className="inline-flex items-center gap-1 rounded-full bg-white p-1 shadow-[0_4px_14px_-10px_rgba(15,23,42,0.12)] ring-1 ring-black/[0.04]">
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
                        className={`h-7.5 rounded-full px-3.5 text-[12px] font-medium transition-all ${
                          orderFilter === key
                            ? "bg-[#DC2626] text-white"
                            : "text-[#64748B] hover:text-[#0F172A]"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-hidden rounded-[24px] bg-white shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]">
                  {filteredOrders.length === 0 ? (
                    <div className="px-6 py-11 text-center">
                      <span className="mx-auto inline-flex size-11 items-center justify-center rounded-2xl bg-[#F4F5F7] text-[#64748B]">
                        <CreditCard aria-hidden className="size-5" />
                      </span>
                      <p className="mt-3 text-[14px] font-semibold text-[#0F172A]">
                        {userOrders.length === 0 ? "Belum ada transaksi" : "Tidak ada transaksi pada filter ini"}
                      </p>
                      <p className="mt-1 text-[12.5px] text-[#64748B]">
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
                            className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-[#FAFAFB] sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="flex min-w-0 items-center gap-3.5">
                              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F4F5F7] text-[#334155]">
                                <CreditCard aria-hidden className="size-4.5" />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-[13.5px] font-semibold text-[#0F172A]">
                                  {o.productName}
                                </p>
                                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11.5px] text-[#64748B]">
                                  <span className="font-mono">{o.orderCode}</span>
                                  <span aria-hidden className="text-[#CBD5E1]">·</span>
                                  <span>{fmtDateShort(o.createdAt)}</span>
                                  <span aria-hidden className="text-[#CBD5E1]">·</span>
                                  <span>{o.paymentMethod}</span>
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 sm:justify-end sm:gap-3">
                              <span className="text-[14px] font-semibold tabular-nums text-[#0F172A]">
                                Rp {num(o.amountIdr)}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                  o.status === "PAID"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : o.status === "PENDING"
                                      ? "bg-amber-50 text-amber-800"
                                      : "bg-[#F4F5F7] text-[#64748B]"
                                }`}
                              >
                                {statusLabel}
                              </span>
                              {o.status === "PENDING" && (
                                <Link
                                  href={getOrderCheckoutHref(o)}
                                  className="inline-flex h-8 items-center gap-1 rounded-full bg-[#DC2626] px-3.5 text-[11.5px] font-medium text-white transition-colors hover:bg-[#B91C1C]"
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

          {/* ================= TAB 6: PROFIL & TARGET (MYSTUFF-INSPIRED SETTINGS HUB) ================= */}
          {activeTab === "profil" ? (
            <div className="space-y-5">
              {renderSubTabHeader(
                "Profil & Target",
                "Kelola biodata, target instansi & lowongan 2026, preferensi belajar, dan keamanan akun.",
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
