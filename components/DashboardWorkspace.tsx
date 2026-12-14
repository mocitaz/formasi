"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Armchair,
  ArrowRight,
  Award,
  Bell,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  CreditCard,
  Eye,
  EyeOff,
  FileCheck2,
  Flame,
  History,
  Home,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Pencil,
  Play,
  Save,
  Scale,
  Search,
  ShieldCheck,
  Target,
  Trash2,
  Upload,
  UserCog,
  X,
  Zap,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth/session";
import type { AttemptRecord, DashboardAnnouncement, SandboxOrder } from "@/lib/tryout/runtime";
import type { DailyStreakData } from "./InteractiveDrill";
import { BandingkanPage } from "./BandingkanPage";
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

export type DashboardProdiOption = {
  jenjang: string;
  label: string;
  nama: string;
  totalKuota: number;
};

type JenjangGroupId = "SLTA" | "D1_D2" | "D3" | "D4_S1" | "S2" | "S3" | "PROFESI";

const JENJANG_GROUPS: { id: JenjangGroupId; label: string; isCollege: boolean; match: string[] }[] = [
  { id: "SLTA", label: "SLTA / Sederajat", isCollege: false, match: ["SLTA"] },
  { id: "D1_D2", label: "Diploma I / II", isCollege: true, match: ["D-I", "D-II"] },
  { id: "D3", label: "Diploma III (D-III)", isCollege: true, match: ["D-III"] },
  { id: "D4_S1", label: "Sarjana (S-1 / D-IV)", isCollege: true, match: ["S-1", "D-IV"] },
  { id: "S2", label: "Magister (S-2)", isCollege: true, match: ["S-2"] },
  { id: "S3", label: "Doktor (S-3)", isCollege: true, match: ["S-3"] },
  {
    id: "PROFESI",
    label: "Profesi / Dokter",
    isCollege: true,
    match: ["PROFESI", "DOKTER", "SPESIALIS", "SUBSPESIALIS"],
  },
];

function inferJenjangGroup(prodiLabel: string | null | undefined): JenjangGroupId | "" {
  if (!prodiLabel) return "";
  const up = prodiLabel.trim().toUpperCase();
  if (!up) return "";
  if (up.startsWith("SLTA") || up.includes("SMA") || up.includes("SMK")) return "SLTA";
  if (up.startsWith("D-I ") || up.startsWith("D-II ")) return "D1_D2";
  if (up.startsWith("D-III")) return "D3";
  if (up.startsWith("S-1") || up.startsWith("D-IV")) return "D4_S1";
  if (up.startsWith("S-2")) return "S2";
  if (up.startsWith("S-3")) return "S3";
  if (
    up.startsWith("PROFESI") ||
    up.startsWith("DOKTER") ||
    up.startsWith("SPESIALIS") ||
    up.startsWith("SUBSPESIALIS")
  ) {
    return "PROFESI";
  }
  return "D4_S1";
}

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

async function compressAvatarFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Pilih file gambar (JPG, PNG, atau WebP).");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Ukuran file maksimal 5 MB.");
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal membaca file gambar."));
      el.src = objectUrl;
    });
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Browser tidak mendukung pemrosesan gambar.");
    const minSide = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - minSide) / 2;
    const sy = (img.naturalHeight - minSide) / 2;
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
    const webp = canvas.toDataURL("image/webp", 0.84);
    if (webp.startsWith("data:image/webp")) return webp;
    return canvas.toDataURL("image/jpeg", 0.84);
  } finally {
    URL.revokeObjectURL(objectUrl);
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
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const tabParam = sp.get("tab") as TabId | null;
  const activeTab: TabId = tabParam && VALID_TABS.includes(tabParam) ? tabParam : "ringkasan";

  const emailLower = user.email.toLowerCase();
  const { saved: savedIds, compare: compareIds } = useShortlist(emailLower);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [studyGroupOpen, setStudyGroupOpen] = useState(true);
  const [portalGroupOpen, setPortalGroupOpen] = useState(true);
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

  // Form Profil & Target
  const [name, setName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.avatarUrl ?? null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarMsg, setAvatarMsg] = useState<{ type: "ok" | "err" | "info"; text: string } | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [jalur, setJalur] = useState<SessionUser["jalurKebutuhan"]>(user.jalurKebutuhan);
  const [targetInstansiSlug, setTargetInstansiSlug] = useState(user.targetInstansiSlug ?? "");
  const [eduGroup, setEduGroup] = useState<JenjangGroupId | "">(() => inferJenjangGroup(user.prodiLabel));
  const [eduDropdownOpen, setEduDropdownOpen] = useState(false);
  const [prodiLabel, setProdiLabel] = useState(user.prodiLabel ?? "");
  const [prodiSearch, setProdiSearch] = useState("");
  const [prodiDropdownOpen, setProdiDropdownOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Form Ganti Password & Sub-tab Profil
  const [profilSubTab, setProfilSubTab] = useState<"profil" | "target" | "keamanan">("profil");
  const [instansiSearch, setInstansiSearch] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showCurPwd, setShowCurPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ ok: boolean; text: string } | null>(null);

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

  const todayLabel = useMemo(() => {
    try {
      return new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        timeZone: "Asia/Jakarta",
      });
    } catch {
      return "Hari ini";
    }
  }, []);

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
  const passedCount = useMemo(() => userAttempts.filter((a) => a.passedPg).length, [userAttempts]);
  const trendPoints = useMemo(() => [...scoredPool].slice(0, 8).reverse(), [scoredPool]);
  const avgScore = trendPoints.length
    ? Math.round(trendPoints.reduce((acc, a) => acc + a.scoreTotal, 0) / trendPoints.length)
    : 0;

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
    return packages.filter((p) => {
      if (pkgFilter === "SKD" && p.examType !== "SKD") return false;
      if (pkgFilter === "SKB" && p.examType !== "SKB") return false;
      if (pkgFilter === "UNLOCKED" && !p.unlocked) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) return false;
      return true;
    });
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

  const activeEduMeta = useMemo(
    () => JENJANG_GROUPS.find((g) => g.id === eduGroup) ?? null,
    [eduGroup],
  );

  const filteredProdi = useMemo(() => {
    if (!activeEduMeta || !activeEduMeta.isCollege) return [];
    const allowed = new Set(activeEduMeta.match);
    const q = prodiSearch.trim().toLowerCase();
    const list = prodiOptions.filter((p) => {
      if (!allowed.has(p.jenjang)) return false;
      if (q && !p.label.toLowerCase().includes(q) && !p.nama.toLowerCase().includes(q)) return false;
      return true;
    });
    return list.slice(0, 40);
  }, [activeEduMeta, prodiOptions, prodiSearch]);

  const filteredInstansi = useMemo(() => {
    const q = instansiSearch.trim().toLowerCase();
    const list = q
      ? instansiOptions.filter(
          (i) => i.nama.toLowerCase().includes(q) || i.singkatan.toLowerCase().includes(q),
        )
      : [...instansiOptions].sort((a, b) => b.totalKuota - a.totalKuota);
    return list.slice(0, 6);
  }, [instansiOptions, instansiSearch]);

  const profileCompleteness = useMemo(() => {
    let score = 0;
    if (name.trim().length >= 2) score += 1;
    if (targetInstansiSlug) score += 1;
    if (prodiLabel.trim().length >= 2) score += 1;
    if (jalur) score += 1;
    return { done: score, total: 4, pct: Math.round((score / 4) * 100) };
  }, [name, targetInstansiSlug, prodiLabel, jalur]);

  const hasProfileChanges =
    name.trim() !== user.name ||
    jalur !== user.jalurKebutuhan ||
    (targetInstansiSlug || null) !== (user.targetInstansiSlug ?? null) ||
    (prodiLabel.trim() || null) !== (user.prodiLabel ?? null);

  const pwdStrength = useMemo(() => {
    if (!newPassword) return { level: 0, label: "", bar: "bg-[#E2E8F0]" };
    let pts = 0;
    if (newPassword.length >= 6) pts += 1;
    if (newPassword.length >= 10) pts += 1;
    if (/[0-9]/.test(newPassword)) pts += 1;
    if (/[A-Z]/.test(newPassword) || /[^A-Za-z0-9]/.test(newPassword)) pts += 1;
    if (pts <= 1) return { level: 1, label: "Lemah", bar: "bg-[#DC2626]" };
    if (pts === 2) return { level: 2, label: "Cukup", bar: "bg-amber-500" };
    if (pts === 3) return { level: 3, label: "Baik", bar: "bg-emerald-500" };
    return { level: 4, label: "Kuat", bar: "bg-emerald-600" };
  }, [newPassword]);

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

  // SVG chart coordinates
  const chartData = useMemo(() => {
    const W = 540;
    const H = 175;
    const padL = 34;
    const padR = 14;
    const padT = 16;
    const padB = 26;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const maxY = 550;
    const pgY = padT + innerH - (311 / maxY) * innerH;

    const pts = trendPoints.map((a, idx) => {
      const x =
        trendPoints.length === 1
          ? padL + innerW / 2
          : padL + (idx / Math.max(1, trendPoints.length - 1)) * innerW;
      const clamped = Math.min(maxY, Math.max(0, a.scoreTotal));
      const y = padT + innerH - (clamped / maxY) * innerH;
      return { x, y, attempt: a };
    });

    const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    const areaPath =
      pts.length > 0
        ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + innerH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
        : "";

    return { W, H, padL, padR, padT, padB, innerW, innerH, pgY, pts, linePath, areaPath };
  }, [trendPoints]);

  const activeTrendPoint =
    selectedTrendIdx !== null && chartData.pts[selectedTrendIdx]
      ? chartData.pts[selectedTrendIdx]
      : chartData.pts[chartData.pts.length - 1] ?? null;

  // Task board items — ringkas, seragam 1-2 baris, tanpa label duplikat
  const taskCards = [
    {
      id: "target",
      group: "Target 2026",
      dotClass: "bg-[#DC2626]",
      title: selectedInstansi ? selectedInstansi.singkatan || selectedInstansi.nama : "Pilih Instansi Target",
      desc: selectedInstansi
        ? `${num(selectedInstansi.totalKuota)} kuota · ${pgRule.label}`
        : "Atur instansi tujuan untuk simulasi Zona Aman 3×.",
      done: Boolean(targetInstansiSlug),
      actionLabel: selectedInstansi ? "Ubah Target" : "Atur Target",
      onClick: () => switchTab("profil"),
    },
    {
      id: "diag",
      group: "Simulasi CAT",
      dotClass: "bg-[#0F172A]",
      title: userAttempts.length > 0 ? `${userAttempts.length} Simulasi Selesai` : "Diagnostik SKD Gratis",
      desc:
        userAttempts.length > 0
          ? `Skor terbaik ${bestScore} · Rata-rata ${avgScore}`
          : "Ukur baseline TWK, TIU, dan TKP dalam 15 menit.",
      done: userAttempts.length > 0,
      actionLabel: userAttempts.length > 0 ? "Buka Katalog" : "Mulai Gratis",
      href: userAttempts.length > 0 ? undefined : "/tryout/skd-2026-diagnostik-1",
      onClick: userAttempts.length > 0 ? () => switchTab("tryout") : undefined,
    },
    {
      id: "daily",
      group: "Latihan Harian",
      dotClass: "bg-emerald-500",
      title: `Target ${streak.todayAnswered}/${streak.dailyGoal} Soal`,
      desc:
        streak.todayAnswered >= streak.dailyGoal
          ? `Target hari ini selesai · Streak ${streak.streakDays} hari.`
          : `Selesaikan ${Math.max(0, streak.dailyGoal - streak.todayAnswered)} soal lagi hari ini.`,
      done: streak.todayAnswered >= streak.dailyGoal,
      actionLabel: "Mulai Drill",
      href: "/latihan",
    },
    {
      id: "review",
      group: "Evaluasi",
      dotClass: "bg-amber-500",
      title: "Review Buku Salah",
      desc: "Ulangi butir soal keliru agar tidak terulang saat CAT.",
      done: false,
      actionLabel: "Buka Buku Salah",
      onClick: () => switchTab("buku-salah"),
    },
  ];

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    setSaved(false);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          jalurKebutuhan: jalur,
          targetInstansiSlug: targetInstansiSlug || null,
          prodiLabel: prodiLabel.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error ?? "Gagal menyimpan perubahan.");
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setErr("Koneksi bermasalah. Coba lagi.");
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdBusy(true);
    setPwdMsg(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwdMsg({ ok: false, text: data.error ?? "Gagal memperbarui password." });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setPwdMsg({ ok: true, text: "Password berhasil diperbarui." });
    } catch {
      setPwdMsg({ ok: false, text: "Koneksi bermasalah." });
    } finally {
      setPwdBusy(false);
    }
  };

  const [confirmLogout, setConfirmLogout] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);

  const updateAvatar = async (nextUrl: string | null, successText: string) => {
    setAvatarBusy(true);
    setAvatarMsg(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: nextUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAvatarMsg({ type: "err", text: data.error ?? "Gagal memperbarui foto profil." });
        return;
      }
      setAvatarUrl(data.user?.avatarUrl ?? nextUrl);
      setAvatarMsg({ type: "ok", text: successText });
      router.refresh();
    } catch {
      setAvatarMsg({ type: "err", text: "Gagal terhubung ke server." });
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setAvatarBusy(true);
    setAvatarMsg(null);
    try {
      const dataUrl = await compressAvatarFile(file);
      await updateAvatar(dataUrl, "Foto profil diperbarui & aktif di semua halaman.");
    } catch (err) {
      setAvatarMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal memproses foto.",
      });
      setAvatarBusy(false);
    }
  };

  const handleUseGoogleAvatar = async () => {
    if (user.googleAvatarUrl) {
      await updateAvatar(user.googleAvatarUrl, "Foto profil Google berhasil dipasang.");
      return;
    }
    setAvatarMsg({
      type: "info",
      text: "Foto Google otomatis tersedia saat akun masuk menggunakan login Google.",
    });
  };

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
    <div className="flex h-full flex-col bg-white px-3.5 py-4">
      {/* Top Brand + Back Home */}
      <div className="flex h-10 items-center justify-between px-1.5">
        <Link href="/" className="flex items-center gap-2 rounded-lg">
          <Logo size="sm" />
        </Link>
        <Link
          href="/"
          title="Kembali ke beranda"
          className="inline-flex size-8 items-center justify-center rounded-full bg-[#F3F5F9] text-[#64748B] transition-colors hover:bg-[#E7EBF3] hover:text-[#0F172A]"
        >
          <Home aria-hidden className="size-3.5" />
        </Link>
      </div>

      {/* Navigation */}
      <nav aria-label="Navigasi Dashboard" className="mt-5 flex-1 space-y-1 overflow-y-auto">
        {/* Primary Home Pill */}
        <button
          type="button"
          onClick={() => switchTab("ringkasan")}
          className={`flex h-9 w-full items-center gap-2.5 rounded-full px-3 text-left text-[13px] transition-all ${
            activeTab === "ringkasan"
              ? "bg-[#DC2626] font-medium text-white shadow-[0_4px_12px_rgba(220,38,38,0.18)]"
              : "text-[#475569] hover:bg-[#F3F5F9] hover:text-[#0F172A]"
          }`}
        >
          <LayoutDashboard aria-hidden className="size-4 shrink-0" />
          <span className="truncate">Beranda</span>
        </button>

        <Link
          href="/dashboard/kursi-saya"
          className="flex h-9 w-full items-center gap-2.5 rounded-full px-3 text-[13px] text-[#475569] transition-all hover:bg-[#F3F5F9] hover:text-[#0F172A]"
        >
          <Armchair aria-hidden className="size-4 shrink-0" />
          <span className="truncate">Kursi Saya</span>
        </Link>

        {/* Buku Salah */}
        <button
          type="button"
          onClick={() => switchTab("buku-salah")}
          className={`flex h-9 w-full items-center gap-2.5 rounded-full px-3 text-left text-[13px] transition-all ${
            activeTab === "buku-salah"
              ? "bg-[#DC2626] font-medium text-white shadow-[0_4px_12px_rgba(220,38,38,0.18)]"
              : "text-[#475569] hover:bg-[#F3F5F9] hover:text-[#0F172A]"
          }`}
        >
          <BookmarkCheck aria-hidden className="size-4 shrink-0" />
          <span className="truncate">Buku Salah</span>
        </button>

        {/* Collapsible Group: Tryout & Nilai */}
        <div className="pt-1.5">
          <button
            type="button"
            onClick={() => setStudyGroupOpen((v) => !v)}
            className="flex h-9 w-full items-center justify-between gap-2 rounded-full px-3 text-left text-[13px] font-medium text-[#334155] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A]"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <FileCheck2 aria-hidden className="size-4 shrink-0 text-[#64748B]" />
              <span className="truncate">Tryout &amp; Nilai</span>
            </span>
            <ChevronDown
              aria-hidden
              className={`size-3.5 shrink-0 text-[#94A3B8] transition-transform ${studyGroupOpen ? "rotate-0" : "-rotate-90"}`}
            />
          </button>

          {studyGroupOpen ? (
            <ul className="ml-5 mt-1 space-y-0.5 border-l border-[#ECEFF4] pl-2.5">
              <li>
                <button
                  type="button"
                  onClick={() => switchTab("tryout")}
                  className={`flex h-8 w-full items-center justify-between gap-2 rounded-full px-3 text-left text-[12.5px] transition-all ${
                    activeTab === "tryout"
                      ? "bg-[#DC2626] font-medium text-white shadow-[0_4px_12px_rgba(220,38,38,0.18)]"
                      : "text-[#64748B] hover:bg-[#F3F5F9] hover:text-[#0F172A]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Play aria-hidden className="size-3.5 shrink-0" />
                    <span className="truncate">Katalog Tryout</span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                      activeTab === "tryout" ? "bg-white/20 text-white" : "bg-[#F3F5F9] text-[#475569]"
                    }`}
                  >
                    {packages.length}
                  </span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => switchTab("riwayat")}
                  className={`flex h-8 w-full items-center justify-between gap-2 rounded-full px-3 text-left text-[12.5px] transition-all ${
                    activeTab === "riwayat"
                      ? "bg-[#DC2626] font-medium text-white shadow-[0_4px_12px_rgba(220,38,38,0.18)]"
                      : "text-[#64748B] hover:bg-[#F3F5F9] hover:text-[#0F172A]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <History aria-hidden className="size-3.5 shrink-0" />
                    <span className="truncate">Riwayat &amp; Rapor</span>
                  </span>
                  {userAttempts.length > 0 ? (
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                        activeTab === "riwayat" ? "bg-white/20 text-white" : "bg-[#FEE2E2] text-[#DC2626]"
                      }`}
                    >
                      {userAttempts.length}
                    </span>
                  ) : null}
                </button>
              </li>
              <li>
                <Link
                  href="/latihan"
                  className="flex h-8 items-center gap-2 rounded-full px-3 text-[12.5px] text-[#64748B] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A]"
                >
                  <Zap aria-hidden className="size-3.5 shrink-0" />
                  <span className="truncate">Latihan Harian</span>
                </Link>
              </li>
            </ul>
          ) : null}
        </div>

        {/* Account Items */}
        <div className="space-y-1 pt-2">
          <button
            type="button"
            onClick={() => switchTab("transaksi")}
            className={`flex h-9 w-full items-center justify-between gap-2 rounded-full px-3 text-left text-[13px] transition-all ${
              activeTab === "transaksi"
                ? "bg-[#DC2626] font-medium text-white shadow-[0_4px_12px_rgba(220,38,38,0.18)]"
                : "text-[#475569] hover:bg-[#F3F5F9] hover:text-[#0F172A]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <CreditCard aria-hidden className="size-4 shrink-0" />
              <span className="truncate">Paket</span>
            </span>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                activeTab === "transaksi" ? "bg-white/20 text-white" : "bg-[#F3F5F9] text-[#64748B]"
              }`}
            >
              {tierMeta.short}
            </span>
          </button>

          <button
            type="button"
            onClick={() => switchTab("profil")}
            className={`flex h-9 w-full items-center gap-2.5 rounded-full px-3 text-left text-[13px] transition-all ${
              activeTab === "profil"
                ? "bg-[#DC2626] font-medium text-white shadow-[0_4px_12px_rgba(220,38,38,0.18)]"
                : "text-[#475569] hover:bg-[#F3F5F9] hover:text-[#0F172A]"
            }`}
          >
            <UserCog aria-hidden className="size-4 shrink-0" />
            <span className="truncate">Profil &amp; Target</span>
          </button>
        </div>

        {/* Collapsible Portal Links */}
        <div className="pt-1.5">
          <button
            type="button"
            onClick={() => setPortalGroupOpen((v) => !v)}
            className="flex h-9 w-full items-center justify-between gap-2 rounded-full px-3 text-left text-[13px] font-medium text-[#334155] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A]"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Compass aria-hidden className="size-4 shrink-0 text-[#64748B]" />
              <span className="truncate">Formasi CPNS</span>
            </span>
            <ChevronDown
              aria-hidden
              className={`size-3.5 shrink-0 text-[#94A3B8] transition-transform ${portalGroupOpen ? "rotate-0" : "-rotate-90"}`}
            />
          </button>
          {portalGroupOpen ? (
            <ul className="ml-5 mt-1 space-y-0.5 border-l border-[#ECEFF4] pl-2.5">
              <li>
                <Link
                  href="/cari"
                  className="flex h-8 items-center gap-2 rounded-full px-3 text-[12.5px] text-[#64748B] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A]"
                >
                  <Search aria-hidden className="size-3.5 shrink-0" />
                  <span className="truncate">Cari Formasi</span>
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => switchTab("tersimpan")}
                  className={`flex h-8 w-full items-center justify-between gap-2 rounded-full px-3 text-left text-[12.5px] transition-all ${
                    activeTab === "tersimpan"
                      ? "bg-[#DC2626] font-medium text-white shadow-[0_4px_12px_rgba(220,38,38,0.18)]"
                      : "text-[#64748B] hover:bg-[#F3F5F9] hover:text-[#0F172A]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Bookmark aria-hidden className="size-3.5 shrink-0" />
                    <span className="truncate">Tersimpan</span>
                  </span>
                  {savedIds.length > 0 ? (
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                        activeTab === "tersimpan" ? "bg-white/20 text-white" : "bg-[#FEE2E2] text-[#DC2626]"
                      }`}
                    >
                      {savedIds.length}
                    </span>
                  ) : null}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => switchTab("bandingkan")}
                  className={`flex h-8 w-full items-center justify-between gap-2 rounded-full px-3 text-left text-[12.5px] transition-all ${
                    activeTab === "bandingkan"
                      ? "bg-[#DC2626] font-medium text-white shadow-[0_4px_12px_rgba(220,38,38,0.18)]"
                      : "text-[#64748B] hover:bg-[#F3F5F9] hover:text-[#0F172A]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Scale aria-hidden className="size-3.5 shrink-0" />
                    <span className="truncate">Bandingkan</span>
                  </span>
                  {compareIds.length > 0 ? (
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                        activeTab === "bandingkan" ? "bg-white/20 text-white" : "bg-[#F3F5F9] text-[#0F172A]"
                      }`}
                    >
                      {compareIds.length}
                    </span>
                  ) : null}
                </button>
              </li>
              {(user.role === "ADMIN" || user.role === "EDITOR") ? (
                <li>
                  <Link
                    href="/admin"
                    className="flex h-8 items-center gap-2 rounded-full px-3 text-[12.5px] font-medium text-[#DC2626] transition-colors hover:bg-red-50"
                  >
                    <ShieldCheck aria-hidden className="size-3.5 shrink-0" />
                    <span className="truncate">Admin Panel</span>
                  </Link>
                </li>
              ) : null}
            </ul>
          ) : null}
        </div>
      </nav>

      {/* Bottom User Row */}
      <div className="mt-3 border-t border-[#F1F3F7] pt-3">
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#F6F7FA] px-2.5 py-2">
          <button
            type="button"
            onClick={() => switchTab("profil")}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
          >
            <UserAvatar name={name.trim() || user.name} avatarUrl={avatarUrl} size="sm" tone="dark" className="size-8" />
            <span className="min-w-0">
              <span className="block truncate text-[12.5px] font-semibold leading-tight text-[#0F172A]">
                {name.trim() || user.name}
              </span>
              <span className="block truncate text-[11px] text-[#64748B]">{tierMeta.short}</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            title="Keluar akun"
            aria-label="Keluar akun"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-white hover:text-[#DC2626]"
          >
            <LogOut aria-hidden className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );

  // Clean Minimal Sub-Tab Header (khusus sub-tab page user — bersih tanpa blok merah berulang)
  const renderSubTabHeader = (title: string, subtitle: string) => (
    <header className="flex flex-col gap-3 px-1 pb-1 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Buka navigasi"
          className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-[#0F172A] shadow-[0_1px_5px_rgba(15,23,42,0.05)] lg:hidden"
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
          <h1 className="mt-0.5 text-[22px] font-semibold tracking-[-0.025em] text-[#0F172A] sm:text-[24px]">
            {title}
          </h1>
          <p className="mt-0.5 text-[13px] text-[#64748B]">{subtitle}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <span
          suppressHydrationWarning
          className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#475569] shadow-[0_1px_5px_rgba(15,23,42,0.03)]"
        >
          <Calendar aria-hidden className="size-3.5 text-[#94A3B8]" />
          {todayLabel}
        </span>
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
      <div className="min-w-0 flex-1 px-4 py-4 sm:px-6 sm:py-5">
        <div className="mx-auto w-full max-w-[1220px] space-y-5">
          {/* ================= TAB 1: BERANDA / OVERVIEW ================= */}
          {activeTab === "ringkasan" ? (
            <>
              {/* SIGNATURE ROUNDED HERO COMMAND CARD — warna pastel mesh selaras page umum */}
              <section className="relative overflow-hidden rounded-[26px] border border-white/90 p-5 text-[#0F172A] shadow-[0_14px_34px_-18px_rgba(15,23,42,0.14)] sm:p-6">
                {/* Pastel Mesh Background (identik dengan Hero & PageBanner publik) */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(55% 80% at 6% 24%, rgba(217, 249, 157, 0.85) 0%, transparent 62%), radial-gradient(48% 75% at 96% 14%, rgba(167, 243, 208, 0.85) 0%, transparent 60%), radial-gradient(50% 70% at 86% 105%, rgba(196, 181, 253, 0.7) 0%, transparent 60%), radial-gradient(48% 60% at 50% 0%, rgba(224, 242, 254, 0.96) 0%, transparent 70%), linear-gradient(135deg, #f7fee7 0%, #f0f9ff 50%, #eef2ff 100%)",
                  }}
                />
                {/* Subtle Architectural Skyline Watermark (dark-ink tint halus untuk bg terang) */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/dashboard/civic-skyline.svg"
                  alt=""
                  aria-hidden
                  draggable={false}
                  className="pointer-events-none absolute bottom-0 right-0 hidden h-[215px] w-auto select-none object-contain object-right-bottom opacity-[0.14] brightness-0 sm:block"
                />

                {/* Top Integrated Glass Pill Bar */}
                <div className="relative flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileOpen(true)}
                    aria-label="Buka navigasi"
                    className="inline-flex size-9 items-center justify-center rounded-full border border-white bg-white/80 text-[#0F172A] shadow-xs backdrop-blur-sm lg:hidden"
                  >
                    <Menu className="size-4" />
                  </button>

                  {/* User Avatar */}
                  <button
                    type="button"
                    onClick={() => switchTab("profil")}
                    title={name.trim() || user.name}
                    className="inline-flex shrink-0 rounded-full border-2 border-white shadow-xs transition-transform hover:scale-105"
                  >
                    <UserAvatar name={name.trim() || user.name} avatarUrl={avatarUrl} size="md" tone="dark" />
                  </button>

                  {/* Date Pill */}
                  <span
                    suppressHydrationWarning
                    className="hidden items-center gap-1.5 rounded-full border border-white bg-white/80 px-3.5 py-2 text-[12px] font-medium text-[#334155] shadow-[0_2px_8px_rgba(15,23,42,0.04)] backdrop-blur-sm sm:inline-flex"
                  >
                    <Calendar aria-hidden className="size-3.5 text-[#64748B]" />
                    {todayLabel}
                  </span>

                  {/* Functional Pill Search */}
                  <form onSubmit={handleHeroSearch} className="relative min-w-[180px] flex-1">
                    <Search
                      aria-hidden
                      className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-[#64748B]"
                    />
                    <input
                      type="search"
                      value={heroSearch}
                      onChange={(e) => setHeroSearch(e.target.value)}
                      placeholder="Cari paket tryout SKD, SKB, atau simulasi…"
                      className="h-9 w-full rounded-full border border-white bg-white/85 pl-9 pr-4 text-[12.5px] text-[#0F172A] placeholder:text-[#64748B] shadow-[0_2px_8px_rgba(15,23,42,0.04)] backdrop-blur-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DC2626]/25"
                    />
                  </form>

                  {/* Edit Target Circle Button */}
                  <button
                    type="button"
                    onClick={() => switchTab("profil")}
                    title="Ubah profil & target"
                    aria-label="Ubah profil & target"
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-white bg-white/80 text-[#0F172A] shadow-[0_2px_8px_rgba(15,23,42,0.04)] backdrop-blur-sm transition-colors hover:bg-white hover:text-[#DC2626]"
                  >
                    <Pencil aria-hidden className="size-3.5" />
                  </button>
                </div>

                {/* Main Greeting */}
                <div className="relative mt-6">
                  <h1 className="text-[23px] font-semibold tracking-[-0.025em] text-[#0F172A] sm:text-[27px]">
                    Selamat datang, {firstName}. Siap tembus CAT 2026?
                  </h1>
                  <p className="mt-1 text-[13.5px] text-[#475569]">
                    {selectedInstansi
                      ? `Target aktif: ${selectedInstansi.nama} · Jalur ${pgRule.label}`
                      : `Jalur ${pgRule.label} · Atur instansi target untuk simulasi Zona Aman Top 3× kuota.`}
                  </p>
                </div>

                {/* Bottom Row: Reminder Left + Circular Quick Actions Right */}
                <div className="relative mt-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                  <div className="flex min-w-0 flex-1 items-center gap-2 text-[12.5px] text-[#334155]">
                    <Bell aria-hidden className="size-4 shrink-0 text-[#DC2626]" />
                    {announcement.isActive && announcement.message ? (
                      <span className="truncate">
                        <strong className="font-semibold text-[#0F172A]">{announcement.title}</strong> · {announcement.message}
                        {announcement.ctaHref && announcement.ctaLabel ? (
                          <>
                            {" "}
                            <Link
                              href={announcement.ctaHref}
                              className="font-semibold text-[#DC2626] underline decoration-[#DC2626]/40 underline-offset-2 hover:decoration-[#DC2626]"
                            >
                              {announcement.ctaLabel}
                            </Link>
                          </>
                        ) : null}
                      </span>
                    ) : (
                      <span className="truncate">
                        Pengingat harian:{" "}
                        <strong className="font-semibold text-[#0F172A]">
                          {streak.todayAnswered}/{streak.dailyGoal} soal
                        </strong>{" "}
                        selesai · Streak {streak.streakDays} hari.
                      </span>
                    )}
                  </div>

                  {/* Circular Quick Actions — selalu sejajar 1 baris */}
                  <div className="flex shrink-0 flex-nowrap items-center gap-3 overflow-x-auto pb-0.5 sm:gap-4">
                    {[
                      { label: "Tryout", icon: Play, href: "/tryout/skd-2026-diagnostik-1" },
                      { label: "Latihan", icon: Zap, href: "/latihan" },
                      { label: "Informasi", icon: BookOpen, href: "/informasi" },
                      { label: "Formasi", icon: Compass, href: "/cari" },
                      { label: "Buku Salah", icon: BookmarkCheck, onClick: () => switchTab("buku-salah") },
                      { label: "Target", icon: Target, onClick: () => switchTab("profil") },
                    ].map((act) => {
                      const Icon = act.icon;
                      const inner = (
                        <span className="group flex shrink-0 flex-col items-center gap-1.5">
                          <span className="inline-flex size-10 items-center justify-center rounded-full border border-white bg-white/85 text-[#0F172A] shadow-[0_4px_12px_rgba(15,23,42,0.06)] backdrop-blur-sm transition-all group-hover:scale-105 group-hover:bg-white group-hover:text-[#DC2626]">
                            <Icon aria-hidden className="size-4" />
                          </span>
                          <span className="whitespace-nowrap text-[10.5px] font-medium text-[#334155] group-hover:text-[#0F172A]">
                            {act.label}
                          </span>
                        </span>
                      );
                      return act.href ? (
                        <Link key={act.label} href={act.href} className="shrink-0">
                          {inner}
                        </Link>
                      ) : (
                        <button key={act.label} type="button" onClick={act.onClick} className="shrink-0">
                          {inner}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              <RadarFormasi email={emailLower} />

              {/* Banner Tagihan Menunggu Pembayaran (jika ada transaksi PENDING) */}
              {pendingOrders.length > 0 && (
                <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/90 bg-amber-50/70 px-4 py-3.5 sm:px-5">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                      Menunggu Pembayaran ({pendingOrders.length})
                    </p>
                    <p className="mt-0.5 truncate text-[13.5px] font-semibold text-[#0F172A]">
                      {pendingOrders[0].productName} ·{" "}
                      <span className="font-mono text-[12.5px] text-[#475569]">{pendingOrders[0].orderCode}</span> ·{" "}
                      <span className="tabular-nums text-[#DC2626]">Rp {num(pendingOrders[0].amountIdr)}</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      href={getOrderCheckoutHref(pendingOrders[0])}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                    >
                      Lanjutkan Bayar <ArrowRight aria-hidden className="size-3.5" />
                    </Link>
                    {pendingOrders.length > 1 && (
                      <button
                        type="button"
                        onClick={() => switchTab("transaksi")}
                        className="inline-flex h-9 items-center rounded-xl border border-amber-300/80 bg-white px-3 text-[12px] font-semibold text-amber-900 hover:bg-amber-50"
                      >
                        Lihat Semua
                      </button>
                    )}
                  </div>
                </section>
              )}

              {/* 4-COLUMN SYMMETRIC KPI STRIP (sejajar 1:1 dengan 4 kartu Fokus Hari Ini) */}
              <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                {[
                  {
                    label: "Skor Terbaik",
                    value: bestScore > 0 ? String(bestScore) : "0",
                    sub: bestPassed ? "Lolos PG" : userAttempts.length ? "Belum PG" : "Maks 550",
                    subTone: bestPassed ? "text-emerald-600" : "text-[#64748B]",
                    icon: Award,
                    onClick: () => switchTab("riwayat"),
                  },
                  {
                    label: "Simulasi Selesai",
                    value: String(userAttempts.length),
                    sub: avgScore > 0 ? `Rata-rata ${avgScore}` : "Belum ada tes",
                    subTone: passedCount > 0 ? "text-emerald-600" : "text-[#64748B]",
                    icon: FileCheck2,
                    onClick: () => switchTab("riwayat"),
                  },
                  {
                    label: "Target Harian",
                    value: `${streak.todayAnswered}/${streak.dailyGoal}`,
                    sub: `${streak.streakDays} hari streak`,
                    subTone: streak.todayAnswered >= streak.dailyGoal ? "text-emerald-600" : "text-[#DC2626]",
                    icon: Flame,
                    progress: Math.min(100, Math.round((streak.todayAnswered / Math.max(1, streak.dailyGoal)) * 100)),
                    href: "/latihan",
                  },
                  {
                    label: "Kesiapan Sub-Tes",
                    value: latestSkd ? `${subtestPassedCount}/3` : "0/3",
                    sub: latestSkd ? "SKD terakhir" : "TWK · TIU · TKP",
                    subTone: subtestPassedCount === 3 ? "text-emerald-600" : "text-[#64748B]",
                    icon: Target,
                    onClick: () => switchTab("tryout"),
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  const card = (
                    <div className="group flex h-full flex-col justify-between rounded-[18px] bg-white px-4 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-all hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(15,23,42,0.06)]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12px] font-medium text-[#64748B]">{kpi.label}</span>
                        <ChevronRight
                          aria-hidden
                          className="size-3.5 shrink-0 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F172A]"
                        />
                      </div>
                      <div className="mt-3 flex items-baseline justify-between gap-2">
                        <span className="flex items-center gap-2.5">
                          <span className="inline-flex size-7 items-center justify-center rounded-lg bg-[#F3F5F9] text-[#0F172A]">
                            <Icon aria-hidden className="size-3.5" />
                          </span>
                          <span className="text-[22px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-[#0F172A]">
                            {kpi.value}
                          </span>
                        </span>
                        <span className={`truncate text-[11px] font-medium ${kpi.subTone}`}>{kpi.sub}</span>
                      </div>
                      {kpi.progress !== undefined ? (
                        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-[#F1F3F7]">
                          <div
                            className="h-full rounded-full bg-[#DC2626] transition-all"
                            style={{ width: `${kpi.progress}%` }}
                          />
                        </div>
                      ) : null}
                    </div>
                  );
                  return kpi.href ? (
                    <Link key={kpi.label} href={kpi.href} className="block h-full">
                      {card}
                    </Link>
                  ) : (
                    <button key={kpi.label} type="button" onClick={kpi.onClick} className="block h-full text-left">
                      {card}
                    </button>
                  );
                })}
              </section>

              {/* SECTION: AKTIVITAS & PROGRES (3-COLUMN EQUAL-HEIGHT CARDS) */}
              <section className="space-y-3">
                <h2 className="px-1 text-[15.5px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                  Aktivitas &amp; Progres
                </h2>

                <div className="grid items-stretch gap-4 lg:grid-cols-3">
                  {/* Column 1: Tryout Pilihan */}
                  <div className="flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => switchTab("tryout")}
                      className="flex w-full items-center justify-between rounded-full bg-white px-4 py-2.5 text-[13px] font-medium text-[#0F172A] shadow-[0_1px_5px_rgba(15,23,42,0.03)] transition-colors hover:bg-[#FAFAFC]"
                    >
                      <span className="flex items-center gap-2">
                        <FileCheck2 aria-hidden className="size-4 text-[#64748B]" />
                        Tryout Pilihan
                      </span>
                      <ChevronRight aria-hidden className="size-4 text-[#94A3B8]" />
                    </button>

                    <div className="flex flex-1 flex-col justify-between divide-y divide-[#F3F5F9] rounded-[20px] bg-white px-4 py-1 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                      {packages.slice(0, 4).map((pkg, idx) => {
                        const st = pkgStats.get(pkg.slug);
                        const circleColors = [
                          "bg-red-50 text-[#DC2626]",
                          "bg-slate-100 text-[#0F172A]",
                          "bg-amber-50 text-amber-700",
                          "bg-emerald-50 text-emerald-700",
                        ];
                        return (
                          <Link
                            key={pkg.id}
                            href={pkg.unlocked ? `/tryout/${pkg.slug}` : "/paket"}
                            className="flex flex-1 items-center justify-between gap-3 py-3 transition-opacity hover:opacity-80"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                                  circleColors[idx % circleColors.length]
                                }`}
                              >
                                {pkg.examType}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-[13px] font-semibold text-[#0F172A]">{pkg.title}</p>
                                <p className="truncate text-[11.5px] text-[#64748B]">
                                  {pkg.questionCount} soal · {pkg.durationMinutes} mnt
                                </p>
                              </div>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${
                                !pkg.unlocked
                                  ? "bg-[#F3F5F9] text-[#64748B]"
                                  : st
                                    ? "bg-emerald-50 text-emerald-700"
                                    : pkg.isFree
                                      ? "bg-emerald-50 text-emerald-700"
                                      : "bg-red-50 text-[#DC2626]"
                              }`}
                            >
                              {!pkg.unlocked ? "Premium" : st ? `Skor ${st.best}` : pkg.isFree ? "Gratis" : "Buka"}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>

                  {/* Column 2: Riwayat Terakhir */}
                  <div className="flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => switchTab("riwayat")}
                      className="flex w-full items-center justify-between rounded-full bg-white px-4 py-2.5 text-[13px] font-medium text-[#0F172A] shadow-[0_1px_5px_rgba(15,23,42,0.03)] transition-colors hover:bg-[#FAFAFC]"
                    >
                      <span className="flex items-center gap-2">
                        <History aria-hidden className="size-4 text-[#64748B]" />
                        Riwayat Terakhir
                      </span>
                      <ChevronRight aria-hidden className="size-4 text-[#94A3B8]" />
                    </button>

                    <div className="flex flex-1 flex-col rounded-[20px] bg-white px-4 py-1 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                      {userAttempts.length === 0 ? (
                        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                          <span className="inline-flex size-10 items-center justify-center rounded-full bg-[#F3F5F9] text-[#64748B]">
                            <History aria-hidden className="size-4" />
                          </span>
                          <p className="mt-3 text-[13.5px] font-semibold text-[#0F172A]">Belum ada riwayat</p>
                          <p className="mt-1 max-w-[220px] text-[12px] leading-relaxed text-[#64748B]">
                            Mulai diagnostik gratis untuk melihat skor &amp; rapor di sini.
                          </p>
                          <Link
                            href="/tryout/skd-2026-diagnostik-1"
                            className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-full bg-[#DC2626] px-4 text-[12px] font-semibold text-white hover:bg-[#B91C1C]"
                          >
                            Mulai Sekarang <ArrowRight aria-hidden className="size-3" />
                          </Link>
                        </div>
                      ) : (
                        <div className="flex flex-1 flex-col divide-y divide-[#F3F5F9]">
                          {userAttempts.slice(0, 4).map((a) => (
                            <Link
                              key={a.id}
                              href={`/dashboard/riwayat/${a.id}`}
                              className="flex flex-1 items-center justify-between gap-3 py-3 transition-opacity hover:opacity-80"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F3F5F9] text-[12px] font-bold tabular-nums text-[#0F172A]">
                                  {a.scoreTotal}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-[13px] font-semibold text-[#0F172A]">
                                    {packageTitles[a.packageSlug] ?? a.packageSlug}
                                  </p>
                                  <p className="truncate text-[11.5px] tabular-nums text-[#64748B]">
                                    {fmtDateCompact(a.submittedAt)} · {a.scoreTwk}/{a.scoreTiu}/{a.scoreTkp}
                                  </p>
                                </div>
                              </div>
                              <span
                                className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${
                                  a.passedPg ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-[#DC2626]"
                                }`}
                              >
                                {a.passedPg ? "Lolos PG" : "Belum PG"}
                              </span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Column 3: Kesiapan & Target */}
                  <div className="flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => switchTab("profil")}
                      className="flex w-full items-center justify-between rounded-full bg-white px-4 py-2.5 text-[13px] font-medium text-[#0F172A] shadow-[0_1px_5px_rgba(15,23,42,0.03)] transition-colors hover:bg-[#FAFAFC]"
                    >
                      <span className="flex items-center gap-2">
                        <Target aria-hidden className="size-4 text-[#64748B]" />
                        Kesiapan &amp; Target
                      </span>
                      <ChevronRight aria-hidden className="size-4 text-[#94A3B8]" />
                    </button>

                    <div className="flex flex-1 flex-col justify-between divide-y divide-[#F3F5F9] rounded-[20px] bg-white px-4 py-1 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                      {subtestChecks.map((s) => {
                        const diff = s.score - s.pg;
                        return (
                          <div key={s.code} className="flex flex-1 items-center justify-between gap-3 py-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F3F5F9] text-[11px] font-bold text-[#0F172A]">
                                {s.code}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-[13px] font-semibold text-[#0F172A]">{s.label}</p>
                                <p className="text-[11.5px] tabular-nums text-[#64748B]">
                                  PG {s.pg} · {latestSkd ? `${s.score}/${s.max}` : "Belum tes"}
                                </p>
                              </div>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-semibold tabular-nums ${
                                !latestSkd
                                  ? "bg-[#F3F5F9] text-[#64748B]"
                                  : s.ok
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-red-50 text-[#DC2626]"
                              }`}
                            >
                              {!latestSkd ? "—" : diff >= 0 ? `Aman +${diff}` : `${diff} PG`}
                            </span>
                          </div>
                        );
                      })}

                      {/* Target Instansi Row */}
                      <button
                        type="button"
                        onClick={() => switchTab("profil")}
                        className="flex flex-1 w-full items-center justify-between gap-3 py-3 text-left transition-opacity hover:opacity-80"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {selectedInstansi ? (
                            <InstansiLogo
                              logo={selectedInstansi.logo}
                              nama={selectedInstansi.nama}
                              singkatan={selectedInstansi.singkatan}
                              size={36}
                            />
                          ) : (
                            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-red-50 text-[#DC2626]">
                              <Target aria-hidden className="size-4" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-[#0F172A]">
                              {selectedInstansi ? selectedInstansi.nama : "Pilih Instansi Target"}
                            </p>
                            <p className="truncate text-[11.5px] text-[#64748B]">
                              {selectedInstansi
                                ? `${num(selectedInstansi.totalKuota)} kuota · ${num(selectedInstansi.jumlahFormasi)} formasi`
                                : "Aktifkan ranking instansi 2026"}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#F3F5F9] px-2.5 py-1 text-[10.5px] font-semibold text-[#475569]">
                          {selectedInstansi ? "Ubah" : "Atur"}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* SECTION: FOKUS HARI INI (4-COLUMN SYMMETRIC BOARD) */}
              <section className="space-y-3">
                <h2 className="px-1 text-[15.5px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                  Fokus Hari Ini
                </h2>

                <div className="grid items-stretch gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                  {taskCards.map((t) => (
                    <div
                      key={t.id}
                      className="flex h-full flex-col justify-between rounded-[20px] bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 text-[11.5px] font-semibold text-[#64748B]">
                            <span className={`size-2 rounded-full ${t.dotClass}`} />
                            {t.group}
                          </span>
                          {t.done ? <CheckCircle2 aria-hidden className="size-4 text-emerald-500" /> : null}
                        </div>
                        <p className="mt-3 text-[14px] font-semibold text-[#0F172A]">{t.title}</p>
                        <p className="mt-1 text-[12px] leading-relaxed text-[#64748B]">{t.desc}</p>
                      </div>
                      <div className="mt-4 border-t border-[#F3F5F9] pt-3">
                        {t.href ? (
                          <Link
                            href={t.href}
                            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#DC2626] hover:underline"
                          >
                            {t.actionLabel} <ArrowRight aria-hidden className="size-3" />
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={t.onClick}
                            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#DC2626] hover:underline"
                          >
                            {t.actionLabel} <ArrowRight aria-hidden className="size-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Compact Trend Chart Card (only shown when user has attempts) */}
                {trendPoints.length > 0 ? (
                  <div className="rounded-[20px] bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-[14px] font-semibold text-[#0F172A]">Grafik Perkembangan Skor</h3>
                        <p className="text-[12px] text-[#64748B]">
                          {trendPoints.length} percobaan terakhir · Garis putus-putus = Ambang Kumulatif 311
                        </p>
                      </div>
                      {activeTrendPoint ? (
                        <Link
                          href={`/dashboard/riwayat/${activeTrendPoint.attempt.id}`}
                          className="inline-flex items-center gap-2 rounded-full bg-[#F3F5F9] px-3.5 py-1.5 text-[12px] font-medium text-[#0F172A] hover:bg-[#E7EBF3]"
                        >
                          <span className="truncate max-w-[180px]">
                            {packageTitles[activeTrendPoint.attempt.packageSlug] ??
                              activeTrendPoint.attempt.packageSlug}
                          </span>
                          <strong className="tabular-nums text-[#DC2626]">
                            {activeTrendPoint.attempt.scoreTotal}
                          </strong>
                          <ChevronRight aria-hidden className="size-3.5 text-[#64748B]" />
                        </Link>
                      ) : null}
                    </div>

                    <div className="mt-3 w-full overflow-x-auto">
                      <svg
                        viewBox={`0 0 ${chartData.W} ${chartData.H}`}
                        className="h-[175px] w-full min-w-[420px]"
                        role="img"
                        aria-label="Grafik perkembangan skor tryout"
                      >
                        <defs>
                          <linearGradient id="formasiScoreGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#DC2626" stopOpacity="0.16" />
                            <stop offset="100%" stopColor="#DC2626" stopOpacity="0.01" />
                          </linearGradient>
                        </defs>
                        {[0, 150, 300, 450, 550].map((val) => {
                          const y = chartData.padT + chartData.innerH - (val / 550) * chartData.innerH;
                          return (
                            <g key={val}>
                              <line
                                x1={chartData.padL}
                                x2={chartData.W - chartData.padR}
                                y1={y}
                                y2={y}
                                stroke="#F1F5F9"
                                strokeWidth="1"
                              />
                              <text
                                x={chartData.padL - 8}
                                y={y + 3.5}
                                textAnchor="end"
                                className="fill-[#94A3B8] text-[10px] tabular-nums"
                              >
                                {val}
                              </text>
                            </g>
                          );
                        })}
                        <line
                          x1={chartData.padL}
                          x2={chartData.W - chartData.padR}
                          y1={chartData.pgY}
                          y2={chartData.pgY}
                          stroke="#DC2626"
                          strokeWidth="1"
                          strokeDasharray="4 4"
                          strokeOpacity="0.55"
                        />
                        {chartData.pts.length > 1 ? (
                          <>
                            <path d={chartData.areaPath} fill="url(#formasiScoreGrad)" />
                            <path
                              d={chartData.linePath}
                              fill="none"
                              stroke="#DC2626"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </>
                        ) : null}
                        {chartData.pts.map((pt, idx) => {
                          const isSelected = activeTrendPoint?.attempt.id === pt.attempt.id;
                          return (
                            <g
                              key={pt.attempt.id}
                              className="cursor-pointer"
                              onClick={() => setSelectedTrendIdx(idx)}
                              onMouseEnter={() => setSelectedTrendIdx(idx)}
                            >
                              <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={isSelected ? "5" : "3.5"}
                                fill={pt.attempt.passedPg ? "#059669" : "#DC2626"}
                                stroke="#FFFFFF"
                                strokeWidth="2"
                              />
                              <text
                                x={pt.x}
                                y={chartData.H - 6}
                                textAnchor="middle"
                                className={`text-[10px] tabular-nums ${
                                  isSelected ? "fill-[#0F172A] font-semibold" : "fill-[#94A3B8]"
                                }`}
                              >
                                {fmtDateCompact(pt.attempt.submittedAt)}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>
                  </div>
                ) : null}
              </section>
            </>
          ) : null}

          {/* ================= TAB 2: KATALOG TRYOUT ================= */}
          {activeTab === "tryout" ? (
            <div className="space-y-4">
              {renderSubTabHeader("Katalog Tryout CAT", "Pilih simulasi SKD & SKB sesuai paket aktif Anda.")}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ["ALL", "Semua"],
                      ["SKD", "SKD"],
                      ["SKB", "SKB"],
                      ["UNLOCKED", "Bisa Diakses"],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPkgFilter(key)}
                      className={`h-9 rounded-full px-4 text-[12.5px] font-medium transition-all ${
                        pkgFilter === key
                          ? "bg-[#DC2626] text-white shadow-[0_4px_12px_rgba(220,38,38,0.22)]"
                          : "bg-white text-[#475569] shadow-[0_1px_4px_rgba(15,23,42,0.03)] hover:text-[#0F172A]"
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
                    className="h-9 w-full rounded-full bg-white pl-9 pr-4 text-[12.5px] text-[#0F172A] shadow-[0_1px_4px_rgba(15,23,42,0.03)] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#DC2626]/25"
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {filteredPackages.map((pkg) => {
                  const st = pkgStats.get(pkg.slug);
                  return (
                    <article
                      key={pkg.id}
                      className="flex flex-col justify-between rounded-[22px] bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_22px_rgba(15,23,42,0.06)]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-full bg-[#F3F5F9] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F172A]">
                              {pkg.examType}
                            </span>
                            {pkg.isFree ? (
                              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                Gratis
                              </span>
                            ) : pkg.isScheduled ? (
                              <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#DC2626]">
                                Tryout Nasional
                              </span>
                            ) : (
                              <span className="rounded-full bg-[#F3F5F9] px-2.5 py-0.5 text-[11px] font-medium text-[#64748B]">
                                Premium
                              </span>
                            )}
                          </div>
                          {!pkg.unlocked ? (
                            <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#94A3B8]">
                              <Lock aria-hidden className="size-3" /> Terkunci
                            </span>
                          ) : st ? (
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                              Terbaik {st.best} ({st.count}×)
                            </span>
                          ) : null}
                        </div>

                        <h2 className="mt-3 text-[15.5px] font-semibold leading-snug text-[#0F172A]">{pkg.title}</h2>
                        <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-[#64748B]">
                          {pkg.description}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#F3F5F9] pt-4">
                        <div className="flex items-center gap-3 text-[12px] text-[#64748B]">
                          <span className="inline-flex items-center gap-1">
                            <FileCheck2 aria-hidden className="size-3.5 text-[#94A3B8]" />
                            {pkg.questionCount} soal
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock aria-hidden className="size-3.5 text-[#94A3B8]" />
                            {pkg.durationMinutes} mnt
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {st ? (
                            <Link
                              href={`/dashboard/riwayat/${st.latestId}`}
                              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 text-[12px] font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              <CheckCircle2 aria-hidden className="size-3.5" />
                              Selesai · Lihat Rapor
                            </Link>
                          ) : pkg.unlocked ? (
                            <Link
                              href={`/tryout/${pkg.slug}`}
                              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#DC2626] px-4 text-[12px] font-semibold text-white hover:bg-[#B91C1C]"
                            >
                              <Play aria-hidden className="size-3 fill-current" />
                              Mulai
                            </Link>
                          ) : (
                            <Link
                              href="/paket"
                              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#0F172A] px-4 text-[12px] font-semibold text-white hover:bg-[#1E293B]"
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
            </div>
          ) : null}

          {/* ================= TAB 3: RIWAYAT & RAPOR ================= */}
          {activeTab === "riwayat" ? (
            <div className="space-y-4">
              {renderSubTabHeader("Riwayat & Rapor Tryout", "Arsip seluruh simulasi, rincian skor, dan sertifikat formal.")}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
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
                      className={`h-9 rounded-full px-4 text-[12.5px] font-medium transition-all ${
                        histFilter === key
                          ? "bg-[#DC2626] text-white shadow-[0_4px_12px_rgba(220,38,38,0.22)]"
                          : "bg-white text-[#475569] shadow-[0_1px_4px_rgba(15,23,42,0.03)] hover:text-[#0F172A]"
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
                    className="h-9 w-full rounded-full bg-white pl-9 pr-4 text-[12.5px] text-[#0F172A] shadow-[0_1px_4px_rgba(15,23,42,0.03)] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#DC2626]/25"
                  />
                </div>
              </div>

              <div className="rounded-[22px] bg-white p-2 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                {filteredAttempts.length === 0 ? (
                  <div className="px-6 py-12 text-center">
                    <p className="text-[14px] font-semibold text-[#0F172A]">
                      {userAttempts.length === 0 ? "Belum ada riwayat tryout" : "Tidak ada hasil yang cocok"}
                    </p>
                    <p className="mt-1 text-[12.5px] text-[#64748B]">
                      {userAttempts.length === 0
                        ? "Selesaikan simulasi pertama Anda untuk membuka rapor & sertifikat."
                        : "Ubah filter atau kata kunci pencarian."}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#F3F5F9]">
                    {filteredAttempts.map((a) => (
                      <div
                        key={a.id}
                        className="flex flex-col gap-3 rounded-2xl px-4 py-3.5 transition-colors hover:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#F3F5F9] text-[13px] font-bold tabular-nums text-[#0F172A]">
                            {a.scoreTotal}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-semibold text-[#0F172A]">
                              {packageTitles[a.packageSlug] ?? a.packageSlug}
                            </p>
                            <p className="mt-0.5 text-[12px] tabular-nums text-[#64748B]">
                              {fmtDateShort(a.submittedAt)} · TWK {a.scoreTwk} / TIU {a.scoreTiu} / TKP {a.scoreTkp} ·{" "}
                              {a.mode === "EXAM" ? "Mode BKN" : "Mode Belajar"}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                              a.passedPg ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-[#DC2626]"
                            }`}
                          >
                            {a.passedPg ? "Lolos PG" : "Belum PG"}
                          </span>
                          <Link
                            href={`/dashboard/riwayat/${a.id}`}
                            className="inline-flex h-8 items-center rounded-full bg-[#0F172A] px-3.5 text-[12px] font-semibold text-white hover:bg-[#1E293B]"
                          >
                            Lihat Rapor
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
          {activeTab === "transaksi" ? (
            <div className="space-y-5">
              {renderSubTabHeader("Paket", "Status langganan aktif, pilihan paket belajar, dan riwayat transaksi.")}

              {/* Single Clean Active Plan Bar (putih bersih, tanpa box gelap) */}
              <section className="flex flex-col gap-4 rounded-[22px] bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <span className="size-1.5 rounded-full bg-emerald-500" />
                      Aktif
                    </span>
                    <span className="text-[12px] text-[#64748B]">{unlockedCount}/{packages.length} simulasi terbuka</span>
                  </div>
                  <h2 className="mt-2 text-[18px] font-semibold tracking-[-0.02em] text-[#0F172A]">{tierMeta.label}</h2>
                  <p className="mt-0.5 text-[12.5px] text-[#64748B]">{tierMeta.perks.join(" · ")}</p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                  <div className="rounded-2xl bg-[#F3F5F9] px-4 py-2.5">
                    <p className="text-[11px] font-medium text-[#64748B]">Transaksi</p>
                    <p className="text-[15px] font-semibold tabular-nums text-[#0F172A]">{userOrders.length}</p>
                  </div>
                  <div className="rounded-2xl bg-[#F3F5F9] px-4 py-2.5">
                    <p className="text-[11px] font-medium text-[#64748B]">Total Belanja</p>
                    <p className="text-[15px] font-semibold tabular-nums text-[#0F172A]">Rp {num(totalSpent)}</p>
                  </div>
                </div>
              </section>

              {/* Pilihan Paket Belajar (3 kartu putih bersih & simetris) */}
              {products.length > 0 ? (
                <section className="space-y-3">
                  <h2 className="px-1 text-[15.5px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                    Pilihan Paket
                  </h2>

                  <div className="grid items-stretch gap-4 md:grid-cols-3">
                    {products.map((prod) => {
                      const isCurrent = user.activeTier === prod.tier;
                      const isPopular = prod.tier === "SKD_INTENSIF";
                      const perks = TIER_META[prod.tier].perks;
                      return (
                        <article
                          key={prod.id}
                          className={`flex h-full flex-col justify-between rounded-[22px] bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_22px_rgba(15,23,42,0.06)] ${
                            isPopular ? "ring-1 ring-[#DC2626]/25" : ""
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="rounded-full bg-[#F3F5F9] px-2.5 py-0.5 text-[11px] font-medium text-[#475569]">
                                {prod.durationDays} hari
                              </span>
                              {isCurrent ? (
                                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                  Aktif
                                </span>
                              ) : isPopular ? (
                                <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#DC2626]">
                                  Populer
                                </span>
                              ) : null}
                            </div>

                            <h3 className="mt-3 text-[15px] font-semibold text-[#0F172A]">{prod.name}</h3>

                            <div className="mt-2.5 flex items-baseline gap-2">
                              <span className="text-[22px] font-semibold tracking-[-0.03em] tabular-nums text-[#0F172A]">
                                Rp {num(prod.priceIdr)}
                              </span>
                              {prod.strikePriceIdr && prod.strikePriceIdr > prod.priceIdr ? (
                                <span className="text-[12px] tabular-nums text-[#94A3B8] line-through">
                                  Rp {num(prod.strikePriceIdr)}
                                </span>
                              ) : null}
                            </div>

                            <ul className="mt-4 space-y-2 border-t border-[#F3F5F9] pt-3.5 text-[12.5px] text-[#475569]">
                              {perks.map((item) => (
                                <li key={item} className="flex items-center gap-2">
                                  <Check aria-hidden className="size-3.5 shrink-0 text-emerald-600" />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="mt-5">
                            {isCurrent ? (
                              <span className="inline-flex h-9 w-full items-center justify-center rounded-full bg-[#F3F5F9] text-[12.5px] font-semibold text-[#64748B]">
                                Sedang Digunakan
                              </span>
                            ) : (
                              <Link
                                href={`/checkout/${prod.slug}`}
                                className={`inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full text-[12.5px] font-semibold transition-colors ${
                                  isPopular
                                    ? "bg-[#DC2626] text-white hover:bg-[#B91C1C]"
                                    : "bg-[#F3F5F9] text-[#0F172A] hover:bg-[#E7EBF3]"
                                }`}
                              >
                                Pilih Paket <ArrowRight aria-hidden className="size-3.5" />
                              </Link>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ) : null}

              {/* Billing History Section */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                    Riwayat Transaksi
                  </h2>
                  <div className="flex items-center gap-1.5">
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
                        className={`h-8 rounded-full px-3.5 text-[12px] font-medium transition-all ${
                          orderFilter === key
                            ? "bg-[#DC2626] text-white shadow-[0_4px_10px_rgba(220,38,38,0.2)]"
                            : "bg-white text-[#475569] shadow-[0_1px_4px_rgba(15,23,42,0.03)] hover:text-[#0F172A]"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-[22px] bg-white p-2 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                  {filteredOrders.length === 0 ? (
                    <div className="px-6 py-10 text-center">
                      <p className="text-[13.5px] font-semibold text-[#0F172A]">
                        {userOrders.length === 0 ? "Belum ada transaksi" : "Tidak ada transaksi pada filter ini"}
                      </p>
                      <p className="mt-1 text-[12px] text-[#64748B]">
                        Riwayat pembayaran paket Anda akan muncul otomatis di sini.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#F3F5F9]">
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
                            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3.5 transition-colors hover:bg-[#F8FAFC]"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[13.5px] font-semibold text-[#0F172A]">{o.productName}</p>
                              <p className="mt-0.5 text-[11.5px] text-[#64748B]">
                                <span className="font-mono">{o.orderCode}</span> · {fmtDateShort(o.createdAt)} · {o.paymentMethod}
                              </p>
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:gap-3">
                              <span className="text-[13.5px] font-semibold tabular-nums text-[#0F172A]">
                                Rp {num(o.amountIdr)}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                  o.status === "PAID"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : o.status === "PENDING"
                                      ? "bg-amber-50 text-amber-800"
                                      : "bg-red-50 text-[#DC2626]"
                                }`}
                              >
                                {statusLabel}
                              </span>
                              {o.status === "PENDING" && (
                                <Link
                                  href={getOrderCheckoutHref(o)}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#DC2626] px-3 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                                >
                                  Lanjutkan Bayar <ArrowRight aria-hidden className="size-3" />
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

          {/* ================= TAB 6: PROFIL & TARGET (TABBED SETTINGS HUB) ================= */}
          {activeTab === "profil" ? (
            <div className="space-y-4">
              {renderSubTabHeader("Profil & Target", "Atur biodata, target instansi 2026, dan keamanan akun.")}

              {/* Clean Sub-Tab Pill Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full bg-white p-1.5 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
                  {(
                    [
                      ["profil", "Profil", UserCog],
                      ["target", "Target 2026", Target],
                      ["keamanan", "Keamanan", KeyRound],
                    ] as const
                  ).map(([key, label, Icon]) => {
                    const active = profilSubTab === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setProfilSubTab(key)}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-full px-4 text-[12.5px] font-medium transition-all ${
                          active
                            ? "bg-[#DC2626] text-white shadow-[0_4px_12px_rgba(220,38,38,0.2)]"
                            : "text-[#475569] hover:text-[#0F172A]"
                        }`}
                      >
                        <Icon aria-hidden className="size-3.5" />
                        {label}
                      </button>
                    );
                  })}
                </div>

                {/* Compact Completeness Pill */}
                <div className="inline-flex items-center gap-2.5 rounded-full bg-white px-4 py-2 text-[12px] shadow-[0_1px_5px_rgba(15,23,42,0.03)]">
                  <span className="text-[#64748B]">Profil</span>
                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#F1F3F7]">
                    <div
                      className="h-full rounded-full bg-[#DC2626] transition-all duration-300"
                      style={{ width: `${profileCompleteness.pct}%` }}
                    />
                  </div>
                  <span className="font-semibold tabular-nums text-[#0F172A]">{profileCompleteness.pct}%</span>
                </div>
              </div>

              {/* SUB-TAB 1: PROFIL */}
              {profilSubTab === "profil" ? (
                <form
                  onSubmit={saveProfile}
                  className="rounded-[22px] bg-white p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
                >
                  {/* Identity & Photo Manager Row */}
                  <div className="border-b border-[#F3F5F9] pb-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-4">
                        <div className="relative shrink-0">
                          <UserAvatar
                            name={name.trim() || user.name}
                            avatarUrl={avatarUrl}
                            size="xl"
                            tone="crimson"
                            className="size-16 text-[20px] ring-2 ring-slate-100 sm:size-[72px]"
                          />
                          <button
                            type="button"
                            disabled={avatarBusy}
                            onClick={() => avatarInputRef.current?.click()}
                            title="Ganti foto profil"
                            aria-label="Ganti foto profil"
                            className="absolute -bottom-1 -right-1 inline-flex size-7 items-center justify-center rounded-full border-2 border-white bg-[#0F172A] text-white shadow-sm transition-colors hover:bg-[#DC2626] disabled:opacity-50"
                          >
                            <Camera aria-hidden className="size-3.5" />
                          </button>
                          <input
                            ref={avatarInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) => void handleAvatarFileChange(e)}
                            className="hidden"
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="truncate text-[17px] font-semibold text-[#0F172A]">
                              {name.trim() || user.name}
                            </h2>
                            <span className="rounded-full bg-[#F3F5F9] px-2.5 py-0.5 text-[11px] font-semibold text-[#475569]">
                              {tierMeta.short}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                              <span className="size-1.5 rounded-full bg-emerald-500" />
                              {user.role === "ADMIN" ? "Admin" : user.role === "EDITOR" ? "Editor" : "Peserta"}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[12.5px] text-[#64748B]">{user.email}</p>
                          <p className="mt-1 text-[11.5px] text-[#94A3B8]">
                            Foto profil otomatis tampil di navigasi, ruang ujian CAT, dan papan peringkat.
                          </p>
                        </div>
                      </div>

                      {/* Tombol Aksi Foto Profil */}
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={avatarBusy}
                          onClick={() => avatarInputRef.current?.click()}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#1E293B] disabled:opacity-50"
                        >
                          <Upload aria-hidden className="size-3.5" />
                          <span>{avatarBusy ? "Mengunggah…" : "Unggah Foto"}</span>
                        </button>
                        <button
                          type="button"
                          disabled={avatarBusy}
                          onClick={() => void handleUseGoogleAvatar()}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-[12.5px] font-semibold text-[#0F172A] transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
                        >
                          <svg aria-hidden viewBox="0 0 24 24" className="size-3.5 shrink-0">
                            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.65Z" />
                            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.93H1.3v3.1A12 12 0 0 0 12 24Z" />
                            <path fill="#FBBC05" d="M5.3 14.31A7.22 7.22 0 0 1 4.92 12c0-.8.14-1.58.38-2.31V6.59H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.41l4-3.1Z" />
                            <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.3 6.59l4 3.1c.94-2.83 3.58-4.93 6.7-4.93Z" />
                          </svg>
                          <span>Foto Google</span>
                        </button>
                        {avatarUrl && (
                          <button
                            type="button"
                            disabled={avatarBusy}
                            onClick={() => void updateAvatar(null, "Foto profil dihapus, kembali ke inisial.")}
                            title="Hapus foto profil"
                            aria-label="Hapus foto profil"
                            className="inline-flex size-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#64748B] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626] disabled:opacity-50"
                          >
                            <Trash2 aria-hidden className="size-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {avatarMsg && (
                      <p
                        className={`mt-3 rounded-xl px-3.5 py-2 text-[12px] font-medium ${
                          avatarMsg.type === "ok"
                            ? "bg-emerald-50 text-emerald-700"
                            : avatarMsg.type === "err"
                              ? "bg-red-50 text-[#B91C1C]"
                              : "bg-slate-50 text-slate-600"
                        }`}
                      >
                        {avatarMsg.text}
                      </p>
                    )}
                  </div>

                  {/* Clean Fields */}
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="prof-name" className="block text-[12px] font-medium text-[#0F172A]">
                        Nama Lengkap
                      </label>
                      <input
                        id="prof-name"
                        type="text"
                        required
                        minLength={2}
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          setSaved(false);
                        }}
                        className="mt-1.5 h-10 w-full rounded-xl bg-[#F3F5F9] px-3.5 text-[13px] text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DC2626]/25"
                      />
                    </div>
                    <div>
                      <label htmlFor="prof-email" className="block text-[12px] font-medium text-[#0F172A]">
                        Email Akun
                      </label>
                      <input
                        id="prof-email"
                        type="email"
                        disabled
                        value={user.email}
                        className="mt-1.5 h-10 w-full rounded-xl bg-[#F3F5F9]/70 px-3.5 text-[13px] text-[#64748B]"
                      />
                    </div>
                    <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2">
                      {/* Custom Dropdown Jenjang Pendidikan Terakhir */}
                      <div className="relative">
                        <span className="block text-[12px] font-medium text-[#0F172A]">
                          Jenjang Pendidikan Terakhir
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEduDropdownOpen((v) => !v);
                            setProdiDropdownOpen(false);
                          }}
                          className={`mt-1.5 flex h-10 w-full items-center justify-between gap-2 rounded-xl px-3.5 text-left text-[13px] transition-all ${
                            eduDropdownOpen
                              ? "bg-white text-[#0F172A] ring-2 ring-[#DC2626]/25"
                              : "bg-[#F3F5F9] text-[#0F172A] hover:bg-[#EAEFF6]"
                          }`}
                        >
                          <span className={`truncate ${activeEduMeta ? "text-[#0F172A]" : "text-[#94A3B8]"}`}>
                            {activeEduMeta ? activeEduMeta.label : "Pilih jenjang pendidikan…"}
                          </span>
                          <ChevronDown
                            aria-hidden
                            className={`size-4 shrink-0 text-[#64748B] transition-transform ${
                              eduDropdownOpen ? "rotate-180" : ""
                            }`}
                          />
                        </button>

                        {eduDropdownOpen ? (
                          <div className="absolute left-0 right-0 z-20 mt-1.5 rounded-2xl border border-[#ECEFF4] bg-white p-1.5 shadow-[0_12px_28px_rgba(15,23,42,0.1)]">
                            {JENJANG_GROUPS.map((g) => {
                              const selected = eduGroup === g.id;
                              return (
                                <button
                                  key={g.id}
                                  type="button"
                                  onClick={() => {
                                    setEduGroup(g.id);
                                    setEduDropdownOpen(false);
                                    setSaved(false);
                                    setProdiSearch("");
                                    if (!g.isCollege) {
                                      setProdiLabel("SLTA / Sederajat");
                                      setProdiDropdownOpen(false);
                                    } else {
                                      if (inferJenjangGroup(prodiLabel) !== g.id) {
                                        setProdiLabel("");
                                      }
                                      setProdiDropdownOpen(true);
                                    }
                                  }}
                                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] transition-colors ${
                                    selected
                                      ? "bg-red-50 font-semibold text-[#DC2626]"
                                      : "text-[#0F172A] hover:bg-[#F3F5F9]"
                                  }`}
                                >
                                  <span>{g.label}</span>
                                  {selected ? <Check aria-hidden className="size-3.5 shrink-0 text-[#DC2626]" /> : null}
                                </button>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>

                      {/* Jika SLTA / Sederajat */}
                      {activeEduMeta && !activeEduMeta.isCollege ? (
                        <div className="flex items-end">
                          <div className="flex h-10 w-full items-center justify-between rounded-xl bg-[#F3F5F9]/70 px-3.5 text-[12.5px] text-[#64748B]">
                            <span>SLTA / Sederajat</span>
                            <span className="text-[11px]">Tanpa jurusan kuliah</span>
                          </div>
                        </div>
                      ) : null}

                      {/* Jika Kuliah -> munculkan dropdown jurusan dari database BKN */}
                      {activeEduMeta && activeEduMeta.isCollege ? (
                        <div className="relative">
                          <label htmlFor="prof-prodi-search" className="block text-[12px] font-medium text-[#0F172A]">
                            Jurusan / Program Studi
                          </label>

                          <div className="relative mt-1.5">
                            <Search
                              aria-hidden
                              className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-[#94A3B8]"
                            />
                            <input
                              id="prof-prodi-search"
                              type="text"
                              value={prodiDropdownOpen ? prodiSearch : prodiLabel}
                              onFocus={() => {
                                setProdiDropdownOpen(true);
                                setProdiSearch("");
                              }}
                              onChange={(e) => {
                                setProdiSearch(e.target.value);
                                setProdiDropdownOpen(true);
                              }}
                              placeholder={`Cari jurusan ${activeEduMeta.label}…`}
                              className="h-10 w-full rounded-xl bg-[#F3F5F9] pl-9 pr-9 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DC2626]/25"
                            />
                            <button
                              type="button"
                              onClick={() => setProdiDropdownOpen((v) => !v)}
                              aria-label="Toggle daftar jurusan"
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#64748B] hover:text-[#0F172A]"
                            >
                              <ChevronDown
                                className={`size-4 transition-transform ${prodiDropdownOpen ? "rotate-180" : ""}`}
                              />
                            </button>
                          </div>

                          {prodiDropdownOpen ? (
                            <div className="absolute left-0 right-0 z-20 mt-1.5 max-h-56 overflow-y-auto rounded-2xl border border-[#ECEFF4] bg-white p-1.5 shadow-[0_12px_28px_rgba(15,23,42,0.1)]">
                              {filteredProdi.length === 0 ? (
                                <p className="px-3 py-4 text-center text-[12px] text-[#64748B]">
                                  Jurusan tidak ditemukan di database {activeEduMeta.label}.
                                </p>
                              ) : (
                                filteredProdi.map((p) => {
                                  const selected = prodiLabel === p.label;
                                  return (
                                    <button
                                      key={p.label}
                                      type="button"
                                      onClick={() => {
                                        setProdiLabel(p.label);
                                        setProdiSearch("");
                                        setProdiDropdownOpen(false);
                                        setSaved(false);
                                      }}
                                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] transition-colors ${
                                        selected
                                          ? "bg-red-50 font-semibold text-[#DC2626]"
                                          : "text-[#0F172A] hover:bg-[#F3F5F9]"
                                      }`}
                                    >
                                      <span className="truncate">{p.label}</span>
                                      <span className="shrink-0 text-[11px] tabular-nums text-[#64748B]">
                                        {num(p.totalKuota)}
                                      </span>
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {err ? <p className="mt-3 text-[12.5px] font-medium text-[#DC2626]">{err}</p> : null}

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#F3F5F9] pt-4">
                    <span className="text-[12px] text-[#64748B]">
                      {saved ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                          <Check aria-hidden className="size-4" /> Tersimpan
                        </span>
                      ) : hasProfileChanges ? (
                        <span className="font-medium text-amber-700">Ada perubahan belum disimpan</span>
                      ) : (
                        "Data profil sudah sinkron"
                      )}
                    </span>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#DC2626] px-5 text-[12.5px] font-semibold text-white shadow-[0_6px_16px_rgba(220,38,38,0.2)] transition-colors hover:bg-[#B91C1C] disabled:opacity-60"
                    >
                      <Save aria-hidden className="size-3.5" />
                      {saving ? "Menyimpan…" : "Simpan Profil"}
                    </button>
                  </div>
                </form>
              ) : null}

              {/* SUB-TAB 2: TARGET 2026 */}
              {profilSubTab === "target" ? (
                <form
                  onSubmit={saveProfile}
                  className="space-y-5 rounded-[22px] bg-white p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
                >
                  {/* Live Selected Target Summary Bar */}
                  <div className="flex flex-col gap-3 rounded-2xl bg-[#F3F5F9] p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3.5">
                      {selectedInstansi ? (
                        <InstansiLogo
                          logo={selectedInstansi.logo}
                          nama={selectedInstansi.nama}
                          singkatan={selectedInstansi.singkatan}
                          size={42}
                        />
                      ) : (
                        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-[#DC2626]">
                          <Target aria-hidden className="size-5" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-[#0F172A]">
                          {selectedInstansi ? selectedInstansi.nama : "Mode Ranking Nasional"}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#64748B]">
                          {selectedInstansi
                            ? `${num(selectedInstansi.totalKuota)} kuota · ${num(selectedInstansi.jumlahFormasi)} formasi · `
                            : ""}
                          <span className="font-mono font-semibold text-[#DC2626]">{pgRule.pg}</span>
                        </p>
                      </div>
                    </div>
                    {selectedInstansi ? (
                      <Link
                        href={`/cari?instansi=${selectedInstansi.slug}`}
                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-white px-3.5 text-[12px] font-semibold text-[#0F172A] shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:text-[#DC2626]"
                      >
                        Lihat Formasi <ArrowRight aria-hidden className="size-3" />
                      </Link>
                    ) : null}
                  </div>

                  {/* Interactive Jalur Cards */}
                  <div>
                    <span className="block text-[12px] font-semibold text-[#0F172A]">Jalur Kebutuhan (PG 2026)</span>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                      {(Object.entries(JALUR_INFO) as [SessionUser["jalurKebutuhan"], (typeof JALUR_INFO)["UMUM"]][]).map(
                        ([key, info]) => {
                          const active = jalur === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => {
                                setJalur(key);
                                setSaved(false);
                              }}
                              className={`flex flex-col items-start rounded-2xl px-3.5 py-2.5 text-left transition-all ${
                                active ? "bg-red-50/80 ring-1.5 ring-[#DC2626]" : "bg-[#F3F5F9] hover:bg-[#EAEFF6]"
                              }`}
                            >
                              <span className="flex w-full items-center justify-between gap-1">
                                <span
                                  className={`text-[12px] font-semibold ${
                                    active ? "text-[#DC2626]" : "text-[#0F172A]"
                                  }`}
                                >
                                  {key === "UMUM"
                                    ? "Umum"
                                    : key === "CUMLAUDE"
                                      ? "Cumlaude"
                                      : key === "DIASPORA"
                                        ? "Diaspora"
                                        : key === "DISABILITAS"
                                          ? "Disabilitas"
                                          : "Papua"}
                                </span>
                                {active ? <Check aria-hidden className="size-3.5 text-[#DC2626]" /> : null}
                              </span>
                              <span className="mt-0.5 line-clamp-1 text-[10.5px] text-[#64748B]">{info.pg}</span>
                            </button>
                          );
                        },
                      )}
                    </div>
                  </div>

                  {/* Searchable Instansi Picker */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="prof-instansi-search" className="block text-[12px] font-semibold text-[#0F172A]">
                        Instansi Tujuan
                      </label>
                      {targetInstansiSlug ? (
                        <button
                          type="button"
                          onClick={() => {
                            setTargetInstansiSlug("");
                            setSaved(false);
                          }}
                          className="text-[11.5px] font-medium text-[#64748B] hover:text-[#DC2626]"
                        >
                          Reset ke Nasional
                        </button>
                      ) : null}
                    </div>

                    <div className="relative mt-1.5">
                      <Search
                        aria-hidden
                        className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-[#94A3B8]"
                      />
                      <input
                        id="prof-instansi-search"
                        type="search"
                        value={instansiSearch}
                        onChange={(e) => setInstansiSearch(e.target.value)}
                        placeholder="Cari instansi (mis. Keuangan, BPS, Kehutanan)…"
                        className="h-10 w-full rounded-xl bg-[#F3F5F9] pl-9 pr-3.5 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DC2626]/25"
                      />
                    </div>

                    <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {filteredInstansi.map((inst) => {
                        const active = targetInstansiSlug === inst.slug;
                        return (
                          <button
                            key={inst.slug}
                            type="button"
                            onClick={() => {
                              setTargetInstansiSlug(inst.slug);
                              setSaved(false);
                            }}
                            className={`flex items-center justify-between gap-2.5 rounded-2xl px-3 py-2.5 text-left transition-all ${
                              active ? "bg-red-50/80 ring-1.5 ring-[#DC2626]" : "bg-[#F3F5F9] hover:bg-[#EAEFF6]"
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <InstansiLogo
                                logo={inst.logo}
                                nama={inst.nama}
                                singkatan={inst.singkatan}
                                size={30}
                              />
                              <div className="min-w-0">
                                <p className="truncate text-[12px] font-semibold text-[#0F172A]">
                                  {inst.singkatan || inst.nama}
                                </p>
                                <p className="truncate text-[10.5px] text-[#64748B]">{num(inst.totalKuota)} kuota</p>
                              </div>
                            </div>
                            {active ? <Check aria-hidden className="size-4 shrink-0 text-[#DC2626]" /> : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {err ? <p className="text-[12.5px] font-medium text-[#DC2626]">{err}</p> : null}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F3F5F9] pt-4">
                    <span className="text-[12px] text-[#64748B]">
                      {saved ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                          <Check aria-hidden className="size-4" /> Target tersimpan
                        </span>
                      ) : hasProfileChanges ? (
                        <span className="font-medium text-amber-700">Ada perubahan belum disimpan</span>
                      ) : (
                        "Target sudah aktif di simulasi"
                      )}
                    </span>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#DC2626] px-5 text-[12.5px] font-semibold text-white shadow-[0_6px_16px_rgba(220,38,38,0.2)] transition-colors hover:bg-[#B91C1C] disabled:opacity-60"
                    >
                      <Save aria-hidden className="size-3.5" />
                      {saving ? "Menyimpan…" : "Simpan Target"}
                    </button>
                  </div>
                </form>
              ) : null}

              {/* SUB-TAB 3: KEAMANAN */}
              {profilSubTab === "keamanan" ? (
                <div className="grid items-start gap-4 lg:grid-cols-12">
                  <form
                    onSubmit={changePassword}
                    className="rounded-[22px] bg-white p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)] lg:col-span-7"
                  >
                    <h2 className="text-[15.5px] font-semibold text-[#0F172A]">Ubah Kata Sandi</h2>
                    <p className="mt-0.5 text-[12.5px] text-[#64748B]">
                      Gunakan kombinasi huruf &amp; angka minimal 8 karakter.
                    </p>

                    <div className="mt-5 space-y-4">
                      <div>
                        <label htmlFor="pwd-cur" className="block text-[12px] font-medium text-[#0F172A]">
                          Password Saat Ini
                        </label>
                        <div className="relative mt-1.5">
                          <input
                            id="pwd-cur"
                            type={showCurPwd ? "text" : "password"}
                            required
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            className="h-10 w-full rounded-xl bg-[#F3F5F9] pl-3.5 pr-10 text-[13px] text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DC2626]/25"
                          />
                          <button
                            type="button"
                            onClick={() => setShowCurPwd((v) => !v)}
                            aria-label={showCurPwd ? "Sembunyikan password" : "Lihat password"}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#64748B] hover:text-[#0F172A]"
                          >
                            {showCurPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="pwd-new" className="block text-[12px] font-medium text-[#0F172A]">
                          Password Baru
                        </label>
                        <div className="relative mt-1.5">
                          <input
                            id="pwd-new"
                            type={showNewPwd ? "text" : "password"}
                            required
                            minLength={8}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="h-10 w-full rounded-xl bg-[#F3F5F9] pl-3.5 pr-10 text-[13px] text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DC2626]/25"
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewPwd((v) => !v)}
                            aria-label={showNewPwd ? "Sembunyikan password baru" : "Lihat password baru"}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#64748B] hover:text-[#0F172A]"
                          >
                            {showNewPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                          </button>
                        </div>

                        {newPassword ? (
                          <div className="mt-2.5">
                            <div className="grid grid-cols-4 gap-1.5">
                              {[1, 2, 3, 4].map((seg) => (
                                <span
                                  key={seg}
                                  className={`h-1 rounded-full transition-colors ${
                                    seg <= pwdStrength.level ? pwdStrength.bar : "bg-[#E2E8F0]"
                                  }`}
                                />
                              ))}
                            </div>
                            <p className="mt-1 text-[11px] font-medium text-[#64748B]">
                              Kekuatan sandi: <strong className="text-[#0F172A]">{pwdStrength.label}</strong>
                            </p>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {pwdMsg ? (
                      <p
                        className={`mt-3 text-[12.5px] font-medium ${
                          pwdMsg.ok ? "text-emerald-600" : "text-[#DC2626]"
                        }`}
                      >
                        {pwdMsg.text}
                      </p>
                    ) : null}

                    <div className="mt-5 flex justify-end border-t border-[#F3F5F9] pt-4">
                      <button
                        type="submit"
                        disabled={pwdBusy}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#DC2626] px-5 text-[12.5px] font-semibold text-white shadow-[0_6px_16px_rgba(220,38,38,0.2)] transition-colors hover:bg-[#B91C1C] disabled:opacity-60"
                      >
                        <KeyRound aria-hidden className="size-3.5" />
                        {pwdBusy ? "Memperbarui…" : "Perbarui Password"}
                      </button>
                    </div>
                  </form>

                  <div className="rounded-[22px] bg-white p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)] lg:col-span-5">
                    <h2 className="text-[15.5px] font-semibold text-[#0F172A]">Sesi Akun</h2>
                    <p className="mt-0.5 text-[12.5px] text-[#64748B]">
                      Kelola sesi login aktif pada perangkat ini.
                    </p>
                    <div className="mt-4 space-y-2.5 rounded-2xl bg-[#F3F5F9] p-4 text-[12.5px]">
                      <div className="flex items-center justify-between">
                        <span className="text-[#64748B]">Email</span>
                        <span className="truncate font-medium text-[#0F172A]">{user.email}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#64748B]">Status</span>
                        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                          <span className="size-1.5 rounded-full bg-emerald-500" /> Aktif
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#64748B]">Paket</span>
                        <span className="font-semibold text-[#0F172A]">{tierMeta.short}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmLogout(true)}
                      className="mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-red-50 text-[12.5px] font-semibold text-[#DC2626] transition-colors hover:bg-red-100"
                    >
                      <LogOut aria-hidden className="size-3.5" />
                      Keluar dari Akun
                    </button>
                  </div>
                </div>
              ) : null}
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
