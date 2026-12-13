"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Check,
  ChevronRight,
  CreditCard,
  ExternalLink,
  Eye,
  FileCheck2,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { QuestionContent } from "./QuestionContent";
import { AdminUsersTab } from "./AdminUsersTab";
import { AdminAnalyticsTab } from "./AdminAnalyticsTab";
import { AdminGrowthTab, type QuestionReportItem } from "./AdminGrowthTab";
import { Logo } from "./Logo";
import { PaymentBrandLogo } from "./PaymentLogos";
import { UserAvatar } from "./UserAvatar";
import { invalidateShortlistAuth } from "@/lib/shortlist";
import type { PaymentProviderName } from "@/lib/payment/adapter";
import {
  SUBTOPICS_BY_CATEGORY,
  type BankQuestion,
  type ContentStatus,
  type Difficulty,
  type QuestionCategory,
  type QuestionOptionItem,
  type TryoutPackage,
} from "@/lib/tryout/taxonomy";
import type { AdminProduct } from "@/lib/tryout/bank";
import type { AdminAuditLog, AttemptRecord, DashboardAnnouncement, ManagedUser, SandboxOrder, VoucherRecord } from "@/lib/tryout/runtime";
import type { QualityFlag } from "@/lib/tryout/analytics";
import type { VisitorAnalyticsSummary } from "@/lib/analytics/store";
import { num } from "@/lib/format";

type TabId = "overview" | "analytics" | "users" | "questions" | "packages" | "quality" | "pricing" | "growth";

export type AdminGatewayPaymentMethod = {
  code: string;
  label: string;
  group: "qris" | "va" | "ewallet";
  gatewayEnabled: boolean;
  adminEnabled: boolean;
};

type Props = {
  mode: "db" | "local_preview";
  currentUserRole?: "ADMIN" | "EDITOR" | "USER";
  currentUserId?: string;
  currentUser?: { name: string; email: string; avatarUrl: string | null };
  initialAnalytics: VisitorAnalyticsSummary;
  initialQuestions: BankQuestion[];
  initialPackages: TryoutPackage[];
  initialProducts: AdminProduct[];
  gatewayPaymentMethods: AdminGatewayPaymentMethod[];
  paymentProvider: PaymentProviderName;
  paymentLiveMode: boolean;
  initialUsers: ManagedUser[];
  initialOrders: SandboxOrder[];
  initialAttempts: AttemptRecord[];
  initialReportsCount: number;
  initialVouchers: VoucherRecord[];
  initialAnnouncement: DashboardAnnouncement;
  initialAuditLogs: AdminAuditLog[];
  initialReports: QuestionReportItem[];
  qualityFlags: QualityFlag[];
};

const EMPTY_OPTIONS = (cat: QuestionCategory): QuestionOptionItem[] =>
  (["A", "B", "C", "D", "E"] as const).map((key, idx) => ({
    key,
    text: "",
    score: cat === "TKP" ? 5 - idx : idx === 0 ? 5 : 0,
    rationale: cat === "TKP" ? "" : undefined,
  }));

const SAMPLE_BULK_JSON = JSON.stringify(
  [
    {
      examType: "SKD",
      category: "TIU",
      subTopic: "Numerik — Berhitung & Pecahan",
      difficulty: "MEDIUM",
      stem: "Nilai dari $\\frac{2}{5} \\times 25 + \\sqrt{144}$ adalah...",
      options: [
        { key: "A", text: "$20$", score: 0 },
        { key: "B", text: "$22$", score: 5 },
        { key: "C", text: "$24$", score: 0 },
        { key: "D", text: "$25$", score: 0 },
        { key: "E", text: "$18$", score: 0 },
      ],
      explanation: "$\\frac{2}{5} \\times 25 = 10$ dan $\\sqrt{144} = 12$, maka $10 + 12 = 22$.",
      quickTip: "Coret 25 dengan 5 dapat 5, lalu $2 \\times 5 + 12 = 22$.",
      status: "PUBLISHED",
    },
  ],
  null,
  2,
);

export function AdminPanelClient({
  mode,
  currentUserRole = "ADMIN",
  currentUserId,
  currentUser,
  initialAnalytics,
  initialQuestions,
  initialPackages,
  initialProducts,
  gatewayPaymentMethods,
  paymentProvider,
  paymentLiveMode,
  initialUsers,
  initialOrders,
  initialAttempts,
  initialReportsCount,
  initialVouchers,
  initialAnnouncement,
  initialAuditLogs,
  initialReports,
  qualityFlags,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [questions, setQuestions] = useState<BankQuestion[]>(initialQuestions);
  const [packages, setPackages] = useState<TryoutPackage[]>(initialPackages);
  const [products, setProducts] = useState<AdminProduct[]>(initialProducts);
  const [gwMethods, setGwMethods] = useState<AdminGatewayPaymentMethod[]>(gatewayPaymentMethods);
  const [togglingMethodCode, setTogglingMethodCode] = useState<string | null>(null);
  const [users, setUsers] = useState<ManagedUser[]>(initialUsers);
  const [orders, setOrders] = useState<SandboxOrder[]>(initialOrders);
  const [vouchers, setVouchers] = useState<VoucherRecord[]>(initialVouchers);
  const [announcement, setAnnouncement] = useState<DashboardAnnouncement>(initialAnnouncement);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>(initialAuditLogs);
  const [reports, setReports] = useState<QuestionReportItem[]>(initialReports);

  // Filter Bank Soal (dengan debounce pencarian & paginasi agar DOM tetap ringan)
  const [catFilter, setCatFilter] = useState<"ALL" | QuestionCategory>("ALL");
  const [searchQ, setSearchQ] = useState("");
  const [debouncedSearchQ, setDebouncedSearchQ] = useState("");
  const [qPage, setQPage] = useState(1);
  const Q_PAGE_SIZE = 30;

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearchQ(searchQ);
      setQPage(1);
    }, 250);
    return () => window.clearTimeout(t);
  }, [searchQ]);

  useEffect(() => {
    setQPage(1);
  }, [catFilter]);
  const [previewQ, setPreviewQ] = useState<BankQuestion | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<BankQuestion | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState(SAMPLE_BULK_JSON);
  const [toast, setToast] = useState<string | null>(null);

  // Auto-assembly form
  const [pkgTitle, setPkgTitle] = useState("");
  const [pkgDesc, setPkgDesc] = useState("");
  const [pkgFree, setPkgFree] = useState(false);
  const [deletePkgTarget, setDeletePkgTarget] = useState<TryoutPackage | null>(null);
  const [busy, setBusy] = useState(false);
  const isSuperAdmin = currentUserRole === "ADMIN";

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const refreshStore = async () => {
    const res = await fetch("/api/admin/store");
    if (!res.ok) return;
    const d = await res.json();
    setQuestions(d.questions ?? []);
    setPackages(d.packages ?? []);
    setProducts(d.products ?? []);
    const overrides = new Map<string, boolean>(
      (d.paymentMethods ?? []).map((m: { code: string; enabled: boolean }) => [m.code, m.enabled]),
    );
    setGwMethods((prev) =>
      prev.map((m) => (overrides.has(m.code) ? { ...m, adminEnabled: Boolean(overrides.get(m.code)) } : m)),
    );
  };

  const counts = useMemo(() => {
    const c = { TWK: 0, TIU: 0, TKP: 0, SKB: 0 };
    for (const q of questions) c[q.category] = (c[q.category] ?? 0) + 1;
    return c;
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    const s = debouncedSearchQ.trim().toLowerCase();
    return questions.filter((q) => {
      if (catFilter !== "ALL" && q.category !== catFilter) return false;
      if (!s) return true;
      return (
        q.stem.toLowerCase().includes(s) ||
        q.subTopic.toLowerCase().includes(s) ||
        q.id.toLowerCase().includes(s)
      );
    });
  }, [questions, catFilter, debouncedSearchQ]);

  const totalQPages = Math.max(1, Math.ceil(filteredQuestions.length / Q_PAGE_SIZE));
  const safeQPage = Math.min(qPage, totalQPages);
  const pagedQuestions = useMemo(() => {
    const start = (safeQPage - 1) * Q_PAGE_SIZE;
    return filteredQuestions.slice(start, start + Q_PAGE_SIZE);
  }, [filteredQuestions, safeQPage]);

  const onDeleteQuestion = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/questions?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        notify(d.error ?? "Gagal menghapus soal.");
        return;
      }
      setQuestions((prev) => prev.filter((q) => q.id !== id));
      notify("Soal berhasil dihapus.");
    } catch {
      notify("Koneksi terputus saat menghapus soal.");
    }
  };

  const onBulkImport = async () => {
    setBusy(true);
    try {
      const parsed = JSON.parse(bulkText);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      const res = await fetch("/api/admin/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bulk: list }),
      });
      const d = await res.json();
      if (!res.ok) {
        notify(`Gagal import: ${d.error ?? "format salah"}`);
        return;
      }
      await refreshStore();
      setBulkOpen(false);
      notify(`Berhasil mengimpor ${d.imported} soal ke Bank Soal!`);
    } catch {
      notify("Format JSON tidak valid. Periksa tanda kutip & koma.");
    } finally {
      setBusy(false);
    }
  };

  const onAutoAssemble = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgTitle.trim() || !pkgDesc.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/packages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: pkgTitle, description: pkgDesc, isFree: pkgFree }),
      });
      const d = await res.json();
      if (!res.ok) {
        notify(d.error ?? "Gagal membuat paket.");
        return;
      }
      await refreshStore();
      setPkgTitle("");
      setPkgDesc("");
      setPkgFree(false);
      notify(`Paket "${d.package.title}" dibuat (${d.package.questionIds.length} soal ter-assemble).`);
    } finally {
      setBusy(false);
    }
  };

  const onPatchPackage = async (
    pkg: TryoutPackage,
    patch: { isFree?: boolean; status?: ContentStatus },
  ) => {
    const res = await fetch("/api/admin/packages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: pkg.id, ...patch }),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(d.error ?? "Gagal mengubah paket.");
      return;
    }
    setPackages((prev) => prev.map((x) => (x.id === pkg.id ? d.package : x)));
    notify(`Paket "${pkg.title}" diperbarui.`);
  };

  const onConfirmDeletePackage = async () => {
    if (!deletePkgTarget) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/packages?id=${encodeURIComponent(deletePkgTarget.id)}`, {
        method: "DELETE",
      });
      const d = await res.json();
      if (!res.ok) {
        notify(d.error ?? "Gagal menghapus paket.");
        return;
      }
      setPackages((prev) => prev.filter((x) => x.id !== deletePkgTarget.id));
      notify(`Paket "${deletePkgTarget.title}" dihapus.`);
    } finally {
      setBusy(false);
      setDeletePkgTarget(null);
    }
  };

  const onSaveProduct = async (p: AdminProduct) => {
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "product",
          id: p.id,
          priceIdr: Number(p.priceIdr),
          strikePriceIdr: p.strikePriceIdr ? Number(p.strikePriceIdr) : 0,
          durationDays: Number(p.durationDays),
          isActive: p.isActive,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        notify(d.error ?? `Gagal menyimpan paket "${p.name}".`);
        return;
      }
      notify(`Harga paket "${p.name}" disimpan.`);
    } catch {
      notify("Koneksi terputus saat menyimpan harga paket.");
    }
  };

  const onToggleMethod = async (code: string, label: string, enabled: boolean) => {
    setTogglingMethodCode(code);
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "payment_method", code, label, enabled }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        notify(d.error ?? `Gagal mengubah metode ${label}.`);
        return;
      }
      setGwMethods((prev) => prev.map((m) => (m.code === code ? { ...m, adminEnabled: enabled } : m)));
      notify(`${label} ${enabled ? "diaktifkan" : "dinonaktifkan"} di halaman checkout.`);
    } finally {
      setTogglingMethodCode(null);
    }
  };

  const onUpdateOrder = async (orderId: string, status: "PAID" | "CANCELLED") => {
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, status }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        notify(d.error ?? "Gagal memperbarui status order.");
        return;
      }
      const d = await res.json();
      setOrders((prev) => prev.map((o) => (o.id === orderId ? d.order : o)));
      notify(`Order ${d.order.orderCode} diubah menjadi ${status}.`);
    } catch {
      notify("Koneksi terputus saat memperbarui status order.");
    }
  };

  const paidRevenue = useMemo(
    () => orders.filter((o) => o.status === "PAID").reduce((a, o) => a + o.amountIdr, 0),
    [orders],
  );
  const unresolvedReportsCount = useMemo(
    () => reports.filter((r) => !r.resolved).length,
    [reports],
  );
  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => o.status === "PENDING").length,
    [orders],
  );
  const userAvatarByEmail = useMemo(() => {
    const map = new Map<string, string | null>();
    for (const u of users) {
      map.set(u.email.toLowerCase(), u.avatarUrl ?? null);
    }
    return map;
  }, [users]);

  const paidUsersCount = useMemo(
    () => users.filter((u) => u.activeTier !== "FREE").length,
    [users],
  );
  const passedAttemptsCount = useMemo(
    () => initialAttempts.filter((a) => a.passedPg).length,
    [initialAttempts],
  );
  const catDist = useMemo(() => {
    const counts = { TWK: 0, TIU: 0, TKP: 0, SKB: 0 };
    for (const q of questions) {
      if (q.category in counts) counts[q.category as keyof typeof counts] += 1;
    }
    return counts;
  }, [questions]);

  const publishedQuestionsCount = useMemo(
    () => questions.filter((q) => q.status === "PUBLISHED").length,
    [questions],
  );
  const draftReviewQuestionsCount = useMemo(
    () => questions.filter((q) => q.status !== "PUBLISHED").length,
    [questions],
  );

  const resolveReportDirectly = async (reportId: string) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/growth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "resolve_report", id: reportId }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(d.error ?? "Gagal menyelesaikan laporan.");
        return;
      }
      if (d.reports) setReports(d.reports);
      if (d.auditLogs) setAuditLogs(d.auditLogs);
      notify("Laporan soal ditandai selesai.");
    } finally {
      setBusy(false);
    }
  };

  const openQuestionById = (questionId: string) => {
    const found = questions.find((q) => q.id === questionId);
    if (!found) {
      notify("Soal tidak ditemukan di bank soal.");
      return;
    }
    setTab("questions");
    setEditing(found);
    setEditorOpen(true);
  };

  const handleLogout = async () => {
    setLogoutBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      invalidateShortlistAuth(null);
      router.push("/masuk");
      router.refresh();
    } finally {
      setLogoutBusy(false);
    }
  };

  const TAB_META: Record<TabId, { title: string; subtitle: string }> = {
    overview: isSuperAdmin
      ? {
          title: "Ringkasan Operasional",
          subtitle: "Pantau KPI pengguna, transaksi, simulasi CAT, dan kesehatan bank soal secara real-time.",
        }
      : {
          title: "Ringkasan Editor",
          subtitle: "Pantau status publikasi bank soal, antrian laporan peserta, dan kualitas butir soal CAT.",
        },
    analytics: {
      title: "Analytics Pengunjung Web",
      subtitle: "Pantau jumlah pengunjung unik, tayangan halaman, tren harian, halaman terpopuler, sumber trafik, dan perangkat.",
    },
    users: {
      title: "Manajemen Pengguna",
      subtitle: "Kelola akun peserta, peran RBAC (Admin/Editor/User), status paket, dan reset kredensial.",
    },
    questions: {
      title: "Bank Soal CAT",
      subtitle: "Tambah, sunting, impor bulk JSON, dan pratinjau soal SKD/SKB (KaTeX + Figural).",
    },
    packages: {
      title: "Paket & Auto-Assembly",
      subtitle: "Rakit paket tryout SKD/SKB otomatis, atur status publikasi, dan kelola katalog.",
    },
    quality: {
      title: "Laporan & Kualitas Soal",
      subtitle: "Tinjau laporan kendala soal dari peserta dan perbaiki butir soal beranomali.",
    },
    pricing: {
      title: "Pricing, Metode Bayar & Order",
      subtitle: "Atur harga paket, aktifkan metode pembayaran, dan verifikasi transaksi masuk.",
    },
    growth: {
      title: "Growth, Laporan Soal & Audit Log",
      subtitle: "Kelola voucher promo, banner pengumuman, antrian laporan soal, dan catatan audit admin.",
    },
  };

  const navGroups = [
    {
      heading: "Utama",
      items: [
        {
          id: "overview" as const,
          label: isSuperAdmin ? "Ringkasan & KPI" : "Ringkasan Editor",
          icon: BarChart3,
          badge: null,
          adminOnly: false,
        },
        {
          id: "analytics" as const,
          label: "Pengunjung Web",
          icon: Activity,
          badge: initialAnalytics.todayUnique > 0 ? num(initialAnalytics.todayUnique) : null,
          adminOnly: false,
        },
      ],
    },
    {
      heading: "Konten & Ujian",
      items: [
        { id: "questions" as const, label: "Bank Soal", icon: BookOpen, badge: String(questions.length), adminOnly: false },
        { id: "packages" as const, label: "Paket & Assembly", icon: Layers, badge: String(packages.length), adminOnly: false },
        {
          id: "quality" as const,
          label: "Laporan & Kualitas",
          icon: AlertCircle,
          badge: unresolvedReportsCount > 0 ? String(unresolvedReportsCount) : null,
          alert: unresolvedReportsCount > 0,
          adminOnly: false,
        },
      ],
    },
    {
      heading: "Operasional",
      items: [
        { id: "users" as const, label: "Manajemen User", icon: Users, badge: String(users.length), adminOnly: true },
        {
          id: "pricing" as const,
          label: "Pricing & Order",
          icon: CreditCard,
          badge: pendingOrdersCount > 0 ? `${pendingOrdersCount} pending` : String(orders.length),
          alert: pendingOrdersCount > 0,
          adminOnly: true,
        },
        {
          id: "growth" as const,
          label: "Growth & Audit",
          icon: Megaphone,
          badge: unresolvedReportsCount > 0 ? String(unresolvedReportsCount) : null,
          alert: unresolvedReportsCount > 0,
          adminOnly: true,
        },
      ],
    },
  ];

  const selectTab = (next: TabId) => {
    setTab(next);
    setMobileNavOpen(false);
  };

  const renderAdminRail = () => (
    <div className="flex h-full flex-col bg-[#0F172A] px-3.5 py-4 text-slate-300">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-2">
        <Link href="/admin" className="inline-flex items-center gap-2">
          <Logo size="sm" mono="white" />
        </Link>
        <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-400">
          {isSuperAdmin ? "Admin" : "Editor"}
        </span>
      </div>

      {/* Environment Indicator */}
      <div className="mt-3.5 flex items-center justify-between rounded-xl bg-white/[0.06] px-3 py-2 text-[11px]">
        <span className="inline-flex items-center gap-2 font-medium text-slate-300">
          <span className={`size-1.5 rounded-full ${mode === "db" ? "bg-emerald-400" : "bg-amber-400"}`} />
          {mode === "db" ? "PostgreSQL Live" : "Sandbox Lokal"}
        </span>
        <span className="font-mono text-[10px] text-slate-400">v2.0</span>
      </div>

      {/* Navigation Groups */}
      <nav aria-label="Menu Admin Console" className="mt-5 flex-1 space-y-5 overflow-y-auto pr-0.5">
        {navGroups.map((group) => {
          const visibleItems = group.items.filter((it) => isSuperAdmin || !it.adminOnly);
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.heading}>
              <p className="px-2.5 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500">
                {group.heading}
              </p>
              <ul className="mt-1.5 space-y-1">
                {visibleItems.map((it) => {
                  const Icon = it.icon;
                  const active = tab === it.id;
                  return (
                    <li key={it.id}>
                      <button
                        type="button"
                        onClick={() => selectTab(it.id)}
                        className={`relative flex h-9 w-full items-center justify-between gap-2 rounded-xl px-2.5 text-left text-[13px] transition-colors ${
                          active
                            ? "bg-white/12 font-semibold text-white"
                            : "text-slate-400 hover:bg-white/[0.06] hover:text-white"
                        }`}
                      >
                        {active && (
                          <span
                            aria-hidden
                            className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#DC2626]"
                          />
                        )}
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Icon aria-hidden className={`size-4 shrink-0 ${active ? "text-red-400" : "text-slate-500"}`} />
                          <span className="truncate">{it.label}</span>
                        </span>
                        {it.badge && (
                          <span
                            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                              "alert" in it && it.alert
                                ? "bg-[#DC2626] text-white"
                                : active
                                  ? "bg-white/15 text-white"
                                  : "bg-white/[0.07] text-slate-400"
                            }`}
                          >
                            {it.badge}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Quick Switch Links */}
      <div className="mt-4 space-y-1 border-t border-white/10 pt-3">
        <Link
          href="/dashboard"
          className="flex h-8 items-center justify-between rounded-lg px-2.5 text-[12px] text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white"
        >
          <span className="inline-flex items-center gap-2">
            <LayoutDashboard aria-hidden className="size-3.5" />
            <span>Dashboard Peserta</span>
          </span>
          <ExternalLink aria-hidden className="size-3 opacity-60" />
        </Link>
        <Link
          href="/"
          className="flex h-8 items-center justify-between rounded-lg px-2.5 text-[12px] text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white"
        >
          <span className="inline-flex items-center gap-2">
            <ArrowUpRight aria-hidden className="size-3.5" />
            <span>Lihat Website</span>
          </span>
          <ExternalLink aria-hidden className="size-3 opacity-60" />
        </Link>
      </div>

      {/* Staff Profile & Logout */}
      <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-white/[0.06] p-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <UserAvatar
            name={currentUser?.name ?? "Admin"}
            avatarUrl={currentUser?.avatarUrl}
            size="sm"
            tone="crimson"
            className="size-8"
          />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[12.5px] font-semibold text-white">{currentUser?.name ?? "Staff Admin"}</p>
            <p className="truncate text-[10.5px] text-slate-400">{currentUser?.email ?? currentUserRole}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setConfirmLogout(true)}
          title="Keluar akun"
          aria-label="Keluar akun"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-red-400"
        >
          <LogOut aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-[#F3F5F9] text-[#0F172A]">
      {/* Dark Slate Sidebar (Desktop) */}
      <aside className="sticky top-0 hidden h-dvh w-[252px] shrink-0 lg:block">
        {renderAdminRail()}
      </aside>

      {/* Mobile Slide-Over Rail */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F172A]/60 backdrop-blur-[2px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 h-dvh w-[270px] shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Tutup menu admin"
              className="absolute right-3 top-3.5 z-20 inline-flex size-8 items-center justify-center rounded-lg bg-white/10 text-white"
            >
              <X className="size-4" />
            </button>
            {renderAdminRail()}
          </div>
        </div>
      )}

      {/* Main Operations Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Crisp White Operations Topbar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Buka menu admin"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-ink lg:hidden"
              >
                <Menu className="size-4" />
              </button>
              <div className="flex min-w-0 items-center gap-1.5 text-[12.5px]">
                <span className="hidden font-semibold text-slate-400 sm:inline">
                  {isSuperAdmin ? "Admin Console" : "Editor Console"}
                </span>
                <ChevronRight aria-hidden className="hidden size-3.5 text-slate-300 sm:inline" />
                <span className="truncate font-semibold text-ink">{TAB_META[tab].title}</span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {tab === "questions" && (
                <>
                  <button
                    type="button"
                    onClick={() => setBulkOpen(true)}
                    className="hidden h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-slate-50 sm:inline-flex"
                  >
                    <Upload aria-hidden className="size-3.5" />
                    <span>Bulk JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(null);
                      setEditorOpen(true);
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#DC2626] px-3 text-[12px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                  >
                    <Plus aria-hidden className="size-3.5" />
                    <span>Soal Baru</span>
                  </button>
                </>
              )}
              {tab === "overview" && (
                <button
                  type="button"
                  onClick={() => {
                    setTab("questions");
                    setEditing(null);
                    setEditorOpen(true);
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 text-[12px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
                >
                  <Plus aria-hidden className="size-3.5" />
                  <span>Tambah Soal</span>
                </button>
              )}
              <span className="hidden items-center gap-1.5 rounded-full border border-slate-200/80 bg-[#F8F9FB] px-3 py-1 text-[11.5px] font-semibold text-slate-600 md:inline-flex">
                <ShieldCheck aria-hidden className="size-3.5 text-[#DC2626]" />
                {isSuperAdmin ? "Super Admin" : "Editor"}
              </span>
            </div>
          </div>
        </header>

        {/* Main Content Container */}
        <div className="mx-auto w-full max-w-[1320px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
          {/* Page Heading Strip */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink sm:text-[24px]">
                {TAB_META[tab].title}
              </h1>
              <p className="mt-0.5 text-[13px] text-slate-500">{TAB_META[tab].subtitle}</p>
            </div>
            {unresolvedReportsCount > 0 && tab !== "quality" && tab !== "growth" && (
              <button
                type="button"
                onClick={() => setTab("quality")}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 text-[12px] font-semibold text-[#DC2626] transition-colors hover:bg-red-100"
              >
                <AlertCircle aria-hidden className="size-3.5" />
                <span>{unresolvedReportsCount} laporan soal perlu ditinjau</span>
              </button>
            )}
          </div>

          {/* TAB 0: DASHBOARD ADMIN / EDITOR OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-5">
              {/* 4 KPI Operasional (Admin) atau 4 KPI Editorial (Editor) */}
              {isSuperAdmin ? (
                <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => setTab("users")}
                    className="group rounded-2xl border border-slate-200/80 bg-white p-5 text-left transition-all hover:border-slate-300 hover:shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium text-slate-500">Total User</span>
                      <span className="inline-flex size-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition-colors group-hover:bg-[#0F172A] group-hover:text-white">
                        <Users aria-hidden className="size-4" />
                      </span>
                    </div>
                    <p className="mt-3 text-[28px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums">
                      {num(users.length)}
                    </p>
                    <p className="mt-2 text-[12px] font-medium text-emerald-700 tabular-nums">
                      {paidUsersCount} akun berbayar
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab("pricing")}
                    className="group rounded-2xl border border-slate-200/80 bg-white p-5 text-left transition-all hover:border-slate-300 hover:shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium text-slate-500">Pendapatan Lunas</span>
                      <span className="inline-flex size-8 items-center justify-center rounded-xl bg-red-50 text-[#DC2626] transition-colors group-hover:bg-[#DC2626] group-hover:text-white">
                        <CreditCard aria-hidden className="size-4" />
                      </span>
                    </div>
                    <p className="mt-3 text-[26px] font-bold leading-none tracking-[-0.03em] text-[#DC2626] tabular-nums">
                      Rp{num(paidRevenue)}
                    </p>
                    <p className="mt-2 text-[12px] text-slate-500 tabular-nums">
                      {orders.filter((o) => o.status === "PAID").length} lunas · {pendingOrdersCount} pending
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab("packages")}
                    className="group rounded-2xl border border-slate-200/80 bg-white p-5 text-left transition-all hover:border-slate-300 hover:shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium text-slate-500">Pengerjaan Tryout</span>
                      <span className="inline-flex size-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition-colors group-hover:bg-[#0F172A] group-hover:text-white">
                        <FileCheck2 aria-hidden className="size-4" />
                      </span>
                    </div>
                    <p className="mt-3 text-[28px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums">
                      {num(initialAttempts.length)}
                    </p>
                    <p className="mt-2 text-[12px] text-slate-500 tabular-nums">
                      {passedAttemptsCount} lolos PG · {packages.length} paket aktif
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab("questions")}
                    className="group rounded-2xl border border-slate-200/80 bg-white p-5 text-left transition-all hover:border-slate-300 hover:shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium text-slate-500">Bank Soal</span>
                      <span className="inline-flex size-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition-colors group-hover:bg-[#0F172A] group-hover:text-white">
                        <BookOpen aria-hidden className="size-4" />
                      </span>
                    </div>
                    <p className="mt-3 text-[28px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums">
                      {num(questions.length)}
                    </p>
                    <p className={`mt-2 text-[12px] tabular-nums ${unresolvedReportsCount > 0 ? "font-semibold text-[#DC2626]" : "text-slate-500"}`}>
                      {unresolvedReportsCount > 0 ? `${unresolvedReportsCount} laporan perlu review` : `${initialReportsCount} laporan aktif`}
                    </p>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => setTab("questions")}
                    className="group rounded-2xl border border-slate-200/80 bg-white p-5 text-left transition-all hover:border-slate-300 hover:shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium text-slate-500">Soal Tayang</span>
                      <span className="inline-flex size-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                        <BookOpen aria-hidden className="size-4" />
                      </span>
                    </div>
                    <p className="mt-3 text-[28px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums">
                      {num(publishedQuestionsCount)}
                    </p>
                    <p className="mt-2 text-[12px] text-slate-500 tabular-nums">
                      dari {num(questions.length)} total bank soal
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab("questions")}
                    className="group rounded-2xl border border-slate-200/80 bg-white p-5 text-left transition-all hover:border-slate-300 hover:shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium text-slate-500">Draft &amp; Review</span>
                      <span className="inline-flex size-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700 transition-colors group-hover:bg-amber-500 group-hover:text-white">
                        <Pencil aria-hidden className="size-4" />
                      </span>
                    </div>
                    <p className="mt-3 text-[28px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums">
                      {num(draftReviewQuestionsCount)}
                    </p>
                    <p className="mt-2 text-[12px] text-slate-500">Menunggu publikasi</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab("packages")}
                    className="group rounded-2xl border border-slate-200/80 bg-white p-5 text-left transition-all hover:border-slate-300 hover:shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium text-slate-500">Paket Tryout</span>
                      <span className="inline-flex size-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition-colors group-hover:bg-[#0F172A] group-hover:text-white">
                        <Layers aria-hidden className="size-4" />
                      </span>
                    </div>
                    <p className="mt-3 text-[28px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums">
                      {num(packages.length)}
                    </p>
                    <p className="mt-2 text-[12px] text-slate-500 tabular-nums">
                      {packages.filter((p) => p.isFree).length} gratis · {packages.filter((p) => !p.isFree).length} premium
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab("quality")}
                    className="group rounded-2xl border border-slate-200/80 bg-white p-5 text-left transition-all hover:border-slate-300 hover:shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium text-slate-500">Laporan &amp; Anomali</span>
                      <span className="inline-flex size-8 items-center justify-center rounded-xl bg-red-50 text-[#DC2626] transition-colors group-hover:bg-[#DC2626] group-hover:text-white">
                        <AlertCircle aria-hidden className="size-4" />
                      </span>
                    </div>
                    <p className="mt-3 text-[28px] font-bold leading-none tracking-[-0.03em] text-[#DC2626] tabular-nums">
                      {num(unresolvedReportsCount)}
                    </p>
                    <p className="mt-2 text-[12px] text-slate-500 tabular-nums">
                      {qualityFlags.length} deteksi kualitas soal
                    </p>
                  </button>
                </div>
              )}

              {/* Ringkasan Trafik Pengunjung Web */}
              <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Activity aria-hidden className="size-4 text-[#DC2626]" />
                    <h2 className="text-[14px] font-semibold text-ink">Trafik Pengunjung Web</h2>
                    <span className="text-[11.5px] text-slate-400">· Real-time (WIB)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab("analytics")}
                    className="text-[12px] font-semibold text-[#DC2626] hover:underline"
                  >
                    Lihat Detail Analytics →
                  </button>
                </div>
                <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-100 bg-[#F8F9FB] px-3.5 py-3">
                    <p className="text-[11px] font-semibold text-slate-500">Aktif (5 Menit)</p>
                    <p className="mt-1 text-[20px] font-bold leading-none text-emerald-700 tabular-nums">
                      {num(initialAnalytics.activeNow5m)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-[#F8F9FB] px-3.5 py-3">
                    <p className="text-[11px] font-semibold text-slate-500">Hari Ini</p>
                    <p className="mt-1 text-[20px] font-bold leading-none text-[#DC2626] tabular-nums">
                      {num(initialAnalytics.todayUnique)}
                      <span className="ml-1 text-[11px] font-normal text-slate-400">
                        ({num(initialAnalytics.todayViews)} views)
                      </span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-[#F8F9FB] px-3.5 py-3">
                    <p className="text-[11px] font-semibold text-slate-500">7 Hari Terakhir</p>
                    <p className="mt-1 text-[20px] font-bold leading-none text-ink tabular-nums">
                      {num(initialAnalytics.last7dUnique)}
                      <span className="ml-1 text-[11px] font-normal text-slate-400">unik</span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-[#F8F9FB] px-3.5 py-3">
                    <p className="text-[11px] font-semibold text-slate-500">30 Hari Terakhir</p>
                    <p className="mt-1 text-[20px] font-bold leading-none text-ink tabular-nums">
                      {num(initialAnalytics.last30dUnique)}
                      <span className="ml-1 text-[11px] font-normal text-slate-400">
                        ({num(initialAnalytics.allTimeViews)} total)
                      </span>
                    </p>
                  </div>
                </div>
              </section>

              {/* Distribusi Bank Soal + Aksi Cepat */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.15fr_1fr]">
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[14px] font-semibold text-ink">Distribusi Bank Soal</h2>
                    <button
                      type="button"
                      onClick={() => setTab("questions")}
                      className="text-[12px] font-semibold text-[#DC2626] hover:underline"
                    >
                      Kelola soal →
                    </button>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {(["TWK", "TIU", "TKP", "SKB"] as const).map((cat) => (
                      <div key={cat} className="rounded-xl border border-slate-100 bg-[#F8F9FB] px-3.5 py-3">
                        <p className="text-[11px] font-bold text-slate-400">{cat}</p>
                        <p className="mt-1 text-[20px] font-bold leading-none text-ink tabular-nums">
                          {catDist[cat]}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
                  <h2 className="text-[14px] font-semibold text-ink">
                    {isSuperAdmin ? "Aksi Cepat Operasional" : "Aksi Cepat Editorial"}
                  </h2>
                  <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setTab("questions");
                        setEditing(null);
                        setEditorOpen(true);
                      }}
                      className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-[#FAFAFB] px-3.5 py-2.5 text-left text-[12.5px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-white"
                    >
                      <Plus aria-hidden className="size-4 text-[#DC2626]" />
                      <span>Tambah Soal</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("packages")}
                      className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-[#FAFAFB] px-3.5 py-2.5 text-left text-[12.5px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-white"
                    >
                      <Layers aria-hidden className="size-4 text-slate-600" />
                      <span>Rakit Paket</span>
                    </button>
                    {isSuperAdmin ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setTab("pricing")}
                          className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-[#FAFAFB] px-3.5 py-2.5 text-left text-[12.5px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-white"
                        >
                          <CreditCard aria-hidden className="size-4 text-slate-600" />
                          <span>Verifikasi Order</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setTab("growth")}
                          className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-[#FAFAFB] px-3.5 py-2.5 text-left text-[12.5px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-white"
                        >
                          <Megaphone aria-hidden className="size-4 text-slate-600" />
                          <span>Voucher &amp; Banner</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setTab("questions");
                            setBulkOpen(true);
                          }}
                          className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-[#FAFAFB] px-3.5 py-2.5 text-left text-[12.5px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-white"
                        >
                          <Upload aria-hidden className="size-4 text-slate-600" />
                          <span>Impor Bulk JSON</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setTab("quality")}
                          className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-[#FAFAFB] px-3.5 py-2.5 text-left text-[12.5px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-white"
                        >
                          <AlertCircle aria-hidden className="size-4 text-[#DC2626]" />
                          <span>Review Laporan</span>
                        </button>
                      </>
                    )}
                  </div>
                </section>
              </div>

              {/* 2-Column Live Feed: Admin (Transaksi + Hasil) vs Editor (Laporan Soal + Kualitas Soal) */}
              {isSuperAdmin ? (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
                    <div className="flex items-center justify-between pb-3">
                      <h2 className="text-[14.5px] font-semibold text-ink">Transaksi Terbaru</h2>
                      <button
                        type="button"
                        onClick={() => setTab("pricing")}
                        className="text-[12px] font-semibold text-[#DC2626] hover:underline"
                      >
                        Kelola semua →
                      </button>
                    </div>
                    <ul className="divide-y divide-slate-100 text-[13px]">
                      {orders.slice(0, 5).map((o) => (
                        <li key={o.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">
                              {o.userName} · {o.productName}
                            </p>
                            <p className="font-mono text-[11px] text-slate-400">
                              {o.orderCode} · {o.paymentMethod}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-semibold text-ink tabular-nums">Rp{num(o.amountIdr)}</p>
                            <span
                              className={`inline-block rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold ${
                                o.status === "PAID"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : o.status === "PENDING"
                                    ? "bg-amber-100 text-amber-900"
                                    : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {o.status}
                            </span>
                          </div>
                        </li>
                      ))}
                      {orders.length === 0 && (
                        <li className="py-6 text-center text-[12.5px] text-slate-400">Belum ada transaksi.</li>
                      )}
                    </ul>
                  </section>

                  <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
                    <div className="flex items-center justify-between pb-3">
                      <h2 className="text-[14.5px] font-semibold text-ink">Hasil Tryout Terbaru</h2>
                      <button
                        type="button"
                        onClick={() => setTab("users")}
                        className="text-[12px] font-semibold text-[#DC2626] hover:underline"
                      >
                        Lihat user →
                      </button>
                    </div>
                    <ul className="divide-y divide-slate-100 text-[13px]">
                      {initialAttempts.slice(0, 5).map((a) => (
                        <li key={a.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <UserAvatar
                              name={a.userName}
                              avatarUrl={userAvatarByEmail.get(a.userEmail.toLowerCase())}
                              size="sm"
                              tone="soft"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink">{a.userName}</p>
                              <p className="truncate text-[11.5px] text-slate-500 tabular-nums">
                                {a.instansiNama ?? "Nasional"} · TWK {a.scoreTwk} / TIU {a.scoreTiu} / TKP {a.scoreTkp}
                              </p>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-bold text-ink tabular-nums">{a.scoreTotal}</p>
                            <span
                              className={`inline-block rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold ${
                                a.passedPg ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-[#DC2626]"
                              }`}
                            >
                              {a.passedPg ? "Lolos PG" : "Belum PG"}
                            </span>
                          </div>
                        </li>
                      ))}
                      {initialAttempts.length === 0 && (
                        <li className="py-6 text-center text-[12.5px] text-slate-400">Belum ada hasil tryout.</li>
                      )}
                    </ul>
                  </section>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
                    <div className="flex items-center justify-between pb-3">
                      <h2 className="text-[14.5px] font-semibold text-ink">Antrian Laporan Soal</h2>
                      <button
                        type="button"
                        onClick={() => setTab("quality")}
                        className="text-[12px] font-semibold text-[#DC2626] hover:underline"
                      >
                        Lihat semua →
                      </button>
                    </div>
                    <ul className="divide-y divide-slate-100 text-[13px]">
                      {reports.filter((r) => !r.resolved).slice(0, 5).map((r) => (
                        <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{r.reason}</p>
                            <p className="font-mono text-[11px] text-slate-400">Soal ID: {r.questionId}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => openQuestionById(r.questionId)}
                            className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11.5px] font-semibold text-ink hover:bg-slate-50"
                          >
                            Edit Soal
                          </button>
                        </li>
                      ))}
                      {reports.filter((r) => !r.resolved).length === 0 && (
                        <li className="py-6 text-center text-[12.5px] text-slate-400">
                          Tidak ada laporan soal yang belum selesai.
                        </li>
                      )}
                    </ul>
                  </section>

                  <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
                    <div className="flex items-center justify-between pb-3">
                      <h2 className="text-[14.5px] font-semibold text-ink">Deteksi Kualitas Soal</h2>
                      <button
                        type="button"
                        onClick={() => setTab("quality")}
                        className="text-[12px] font-semibold text-[#DC2626] hover:underline"
                      >
                        Detail →
                      </button>
                    </div>
                    <ul className="divide-y divide-slate-100 text-[13px]">
                      {qualityFlags.slice(0, 5).map((f) => (
                        <li key={f.questionId} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">
                              {f.category} · {f.subTopic}
                            </p>
                            <p className="truncate text-[11.5px] text-slate-500">{f.reason}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => openQuestionById(f.questionId)}
                            className="shrink-0 rounded-lg bg-red-50 px-2.5 py-1 text-[11.5px] font-semibold text-[#DC2626] hover:bg-red-100"
                          >
                            Perbaiki
                          </button>
                        </li>
                      ))}
                      {qualityFlags.length === 0 && (
                        <li className="py-6 text-center text-[12.5px] text-slate-400">
                          Semua soal terdeteksi sehat.
                        </li>
                      )}
                    </ul>
                  </section>
                </div>
              )}
            </div>
          )}

          {/* TAB ANALYTICS PENGUNJUNG WEB */}
          {tab === "analytics" && <AdminAnalyticsTab initialData={initialAnalytics} />}

          {/* TAB KUALITAS & LAPORAN SOAL (UNTUK ADMIN & EDITOR) */}
          {tab === "quality" && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
                <div className="flex items-center justify-between pb-3">
                  <div>
                    <h2 className="text-[15px] font-semibold text-ink">
                      Antrian Laporan Soal ({unresolvedReportsCount} belum selesai)
                    </h2>
                    <p className="text-[12px] text-slate-500">Laporan kendala soal dari peserta ujian CAT.</p>
                  </div>
                </div>
                <ul className="divide-y divide-slate-100 text-[13px]">
                  {reports.map((r) => (
                    <li key={r.id} className="flex items-start justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-bold ${
                              r.resolved ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-[#DC2626]"
                            }`}
                          >
                            {r.resolved ? "Selesai" : "Perlu Review"}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400">{r.questionId}</span>
                        </div>
                        <p className="mt-1 font-medium text-ink">{r.reason}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openQuestionById(r.questionId)}
                          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[11.5px] font-semibold text-ink hover:bg-slate-50"
                        >
                          Edit Soal
                        </button>
                        {!r.resolved && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void resolveReportDirectly(r.id)}
                            className="h-8 rounded-lg bg-emerald-600 px-2.5 text-[11.5px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            Tandai Selesai
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                  {reports.length === 0 && (
                    <li className="py-8 text-center text-[13px] text-slate-400">Belum ada laporan soal masuk.</li>
                  )}
                </ul>
              </section>

              <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
                <div className="pb-3">
                  <h2 className="text-[15px] font-semibold text-ink">
                    Deteksi Kualitas Soal Otomatis ({qualityFlags.length})
                  </h2>
                  <p className="text-[12px] text-slate-500">
                    Butir soal yang terdeteksi terlalu ekstrem atau sering dilaporkan peserta.
                  </p>
                </div>
                <ul className="divide-y divide-slate-100 text-[13px]">
                  {qualityFlags.map((f) => (
                    <li key={f.questionId} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-bold text-ink">
                            {f.category}
                          </span>
                          <span className="truncate font-semibold text-ink">{f.subTopic}</span>
                        </div>
                        <p className="mt-1 text-[12px] text-slate-500">{f.reason}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openQuestionById(f.questionId)}
                        className="h-8 shrink-0 rounded-lg bg-[#0F172A] px-3 text-[11.5px] font-semibold text-white hover:bg-[#1E293B]"
                      >
                        Buka &amp; Edit
                      </button>
                    </li>
                  ))}
                  {qualityFlags.length === 0 && (
                    <li className="py-8 text-center text-[13px] text-slate-400">
                      Tidak ada anomali kualitas soal saat ini.
                    </li>
                  )}
                </ul>
              </section>
            </div>
          )}

      {/* TAB 1: BANK SOAL CMS */}
      {tab === "questions" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EDEDF0] bg-white p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["ALL", "TWK", "TIU", "TKP", "SKB"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCatFilter(c)}
                  className={`h-8 rounded-lg px-3 text-[12px] font-semibold transition-colors ${
                    catFilter === c ? "bg-ink text-white" : "bg-[#F5F5F7] text-muted hover:text-ink"
                  }`}
                >
                  {c === "ALL" ? `Semua (${questions.length})` : `${c} (${counts[c]})`}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex h-9 items-center gap-2 rounded-xl bg-[#F5F5F7] px-3">
                <Search aria-hidden className="size-3.5 text-muted" />
                <input
                  type="text"
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Cari soal / sub-topik…"
                  className="w-44 bg-transparent text-[12.5px] text-ink placeholder:text-muted focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setBulkOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#F5F5F7] px-3.5 text-[12.5px] font-semibold text-ink hover:bg-[#EDEDF0]"
              >
                <Upload aria-hidden className="size-3.5" /> Bulk Import JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setEditorOpen(true);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#DC2626] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#B91C1C]"
              >
                <Plus aria-hidden className="size-3.5" /> Tambah Soal
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-[24px] border border-[#EDEDF0] bg-white">
            {filteredQuestions.length === 0 ? (
              <p className="p-8 text-center text-[13.5px] text-muted">Belum ada soal yang cocok dengan filter.</p>
            ) : (
              <>
                <ul className="divide-y divide-[#F0F0F3]">
                  {pagedQuestions.map((q) => (
                  <li key={q.id} className="flex flex-wrap items-start justify-between gap-4 p-4 hover:bg-[#FAFAFB]">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                        <span
                          className={`rounded-md px-2 py-0.5 ${
                            q.category === "TWK"
                              ? "bg-blue-50 text-blue-700"
                              : q.category === "TIU"
                                ? "bg-purple-50 text-purple-700"
                                : q.category === "TKP"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {q.category}
                        </span>
                        <span className="rounded-md bg-[#F5F5F7] px-2 py-0.5 text-ink">{q.subTopic}</span>
                        <span className="rounded-md bg-[#F5F5F7] px-2 py-0.5 text-muted">{q.difficulty}</span>
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700">{q.status}</span>
                        {q.imageUrl && (
                          <span className="rounded-md bg-red-50 px-2 py-0.5 text-[#DC2626]">Ada Gambar/SVG</span>
                        )}
                      </div>
                      <div className="mt-2 line-clamp-2 text-[13.5px] text-ink">
                        <QuestionContent text={q.stem} />
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewQ(q)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#F5F5F7] px-2.5 text-[12px] font-medium text-ink hover:bg-[#EDEDF0]"
                      >
                        <Eye aria-hidden className="size-3.5" /> Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(q);
                          setEditorOpen(true);
                        }}
                        className="inline-flex size-8 items-center justify-center rounded-lg bg-[#F5F5F7] text-ink hover:bg-[#EDEDF0]"
                        aria-label="Edit soal"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteQuestion(q.id)}
                        className="inline-flex size-8 items-center justify-center rounded-lg bg-red-50 text-[#DC2626] hover:bg-red-100"
                        aria-label="Hapus soal"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </li>
                  ))}
                </ul>
                {totalQPages > 1 && (
                  <div className="flex items-center justify-between border-t border-[#F0F0F3] bg-[#FAFAFB] px-4 py-3 text-[12.5px] text-muted">
                    <span>
                      Menampilkan {(safeQPage - 1) * Q_PAGE_SIZE + 1}–{Math.min(safeQPage * Q_PAGE_SIZE, filteredQuestions.length)} dari {filteredQuestions.length} soal (Hal. {safeQPage}/{totalQPages})
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeQPage <= 1}
                        onClick={() => setQPage((p) => Math.max(1, p - 1))}
                        className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 font-medium text-ink transition hover:bg-[#F5F5F7] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Sebelumnya
                      </button>
                      <button
                        type="button"
                        disabled={safeQPage >= totalQPages}
                        onClick={() => setQPage((p) => Math.min(totalQPages, p + 1))}
                        className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 font-medium text-ink transition hover:bg-[#F5F5F7] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Berikutnya
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PAKET TRYOUT & AUTO-ASSEMBLY */}
      {tab === "packages" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-3">
            {packages.map((p) => (
              <div key={p.id} className="rounded-[24px] border border-[#EDEDF0] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${p.isFree ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-[#DC2626]"}`}>
                      {p.isFree ? "GRATIS" : "BERBAYAR"}
                    </span>
                    <span className="rounded-lg bg-[#F5F5F7] px-2.5 py-0.5 text-[11px] font-semibold text-muted">
                      {p.status}
                    </span>
                  </div>
                  <span className="text-[12px] font-medium text-muted tabular-nums">
                    {p.questionIds.length} soal · {p.durationMinutes} menit
                  </span>
                </div>
                <h3 className="mt-2.5 text-[16px] font-semibold text-ink">{p.title}</h3>
                <p className="mt-1 text-[13px] text-muted">{p.description}</p>
                <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#F0F0F3] pt-3">
                  <button
                    type="button"
                    onClick={() => void onPatchPackage(p, { isFree: !p.isFree })}
                    className="inline-flex h-8 items-center rounded-lg bg-[#F5F5F7] px-3 text-[12px] font-semibold text-ink hover:bg-[#EDEDF0]"
                  >
                    Ubah ke {p.isFree ? "Berbayar" : "Gratis"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void onPatchPackage(p, { status: p.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED" })
                    }
                    className="inline-flex h-8 items-center rounded-lg bg-[#F5F5F7] px-3 text-[12px] font-semibold text-ink hover:bg-[#EDEDF0]"
                  >
                    {p.status === "PUBLISHED" ? "Jadikan DRAFT" : "Publikasikan"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletePkgTarget(p)}
                    className="ml-auto inline-flex h-8 items-center gap-1 rounded-lg bg-red-50 px-3 text-[12px] font-semibold text-[#DC2626] hover:bg-red-100"
                  >
                    <Trash2 aria-hidden className="size-3.5" /> Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={onAutoAssemble} className="h-fit rounded-[24px] bg-[#F5F5F7] p-5">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-ink">
              <Layers aria-hidden className="size-4 text-[#DC2626]" /> Auto-Assembly Paket SKD
            </div>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              Otomatis menarik soal `PUBLISHED` sesuai proporsi PermenPANRB 18/2026 (maks 30 TWK · 35 TIU · 45 TKP).
            </p>
            <div className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={pkgTitle}
                onChange={(e) => setPkgTitle(e.target.value)}
                placeholder="Judul paket (mis. Tryout SKD #2)"
                className="h-10 w-full rounded-xl bg-white px-3 text-[13px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-ink/20"
              />
              <textarea
                rows={3}
                required
                value={pkgDesc}
                onChange={(e) => setPkgDesc(e.target.value)}
                placeholder="Deskripsi singkat paket tryout…"
                className="w-full rounded-xl bg-white p-3 text-[13px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-ink/20"
              />
              <label className="flex items-center gap-2 text-[13px] text-ink">
                <input
                  type="checkbox"
                  checked={pkgFree}
                  onChange={(e) => setPkgFree(e.target.checked)}
                  className="size-4 rounded accent-[#DC2626]"
                />
                Buka sebagai paket gratis (Starter)
              </label>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-ink text-[13px] font-semibold text-white hover:bg-ink/85 disabled:opacity-50"
              >
                <Layers aria-hidden className="size-4" /> Generate Paket SKD
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: PRICING & METODE PEMBAYARAN */}
      {tab === "pricing" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="space-y-3">
            {products.map((p, idx) => (
              <div key={p.id} className="rounded-[24px] border border-[#EDEDF0] bg-white p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[15px] font-semibold text-ink">{p.name}</h3>
                    <p className="text-[12px] text-muted">{p.description}</p>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={p.isActive}
                      onChange={(e) =>
                        setProducts((prev) => prev.map((x, i) => (i === idx ? { ...x, isActive: e.target.checked } : x)))
                      }
                      className="size-4 accent-[#DC2626]"
                    />
                    Aktif
                  </label>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Harga (Rp)</label>
                    <input
                      type="number"
                      value={p.priceIdr}
                      onChange={(e) =>
                        setProducts((prev) => prev.map((x, i) => (i === idx ? { ...x, priceIdr: Number(e.target.value) } : x)))
                      }
                      className="h-9 w-full rounded-lg bg-[#F5F5F7] px-2.5 text-[13px] tabular-nums text-ink"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Harga Coret (Rp)</label>
                    <input
                      type="number"
                      value={p.strikePriceIdr ?? 0}
                      onChange={(e) =>
                        setProducts((prev) => prev.map((x, i) => (i === idx ? { ...x, strikePriceIdr: Number(e.target.value) } : x)))
                      }
                      className="h-9 w-full rounded-lg bg-[#F5F5F7] px-2.5 text-[13px] tabular-nums text-ink"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">Masa Aktif (Hari)</label>
                    <input
                      type="number"
                      value={p.durationDays}
                      onChange={(e) =>
                        setProducts((prev) => prev.map((x, i) => (i === idx ? { ...x, durationDays: Number(e.target.value) } : x)))
                      }
                      className="h-9 w-full rounded-lg bg-[#F5F5F7] px-2.5 text-[13px] tabular-nums text-ink"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSaveProduct(p)}
                  className="mt-3 inline-flex h-9 items-center rounded-xl bg-ink px-4 text-[12.5px] font-semibold text-white hover:bg-ink/85"
                >
                  Simpan Perubahan
                </button>
              </div>
            ))}
          </div>

          <div className="h-fit rounded-[24px] bg-[#F5F5F7] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-semibold text-ink">Metode Pembayaran</h3>
                <p className="mt-0.5 text-[11.5px] text-muted">
                  {gwMethods.filter((m) => m.gatewayEnabled && m.adminEnabled).length} dari {gwMethods.length} kanal aktif di checkout
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${
                  paymentProvider === "borderpay" && paymentLiveMode
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {paymentProvider === "borderpay"
                  ? paymentLiveMode
                    ? "BORDERPAY LIVE"
                    : "BORDERPAY TEST"
                  : "SANDBOX"}
              </span>
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              {paymentProvider === "borderpay"
                ? "Kanal disinkronkan langsung dari API BorderPay. Matikan toggle untuk menyembunyikan kanal tertentu dari halaman checkout."
                : "Mode sandbox lokal aktif. Kanal berikut mencerminkan daftar metode pembayaran yang tersedia saat BorderPay diaktifkan."}
            </p>

            <div className="mt-4 space-y-4">
              {(
                [
                  { id: "qris", title: "QRIS" },
                  { id: "va", title: "Virtual Account" },
                  { id: "ewallet", title: "Dompet Digital" },
                ] as const
              ).map((section) => {
                const items = gwMethods.filter((m) => m.group === section.id);
                if (items.length === 0) return null;
                const activeInGroup = items.filter((m) => m.gatewayEnabled && m.adminEnabled).length;
                return (
                  <div key={section.id}>
                    <div className="mb-1.5 flex items-center justify-between px-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                        {section.title}
                      </span>
                      <span className="text-[11px] font-medium tabular-nums text-muted">
                        {activeInGroup}/{items.length} aktif
                      </span>
                    </div>
                    <ul className="space-y-1.5">
                      {items.map((m) => {
                        const effectiveOn = m.gatewayEnabled && m.adminEnabled;
                        const isBusy = togglingMethodCode === m.code;
                        return (
                          <li
                            key={m.code}
                            className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 transition-colors ${
                              m.gatewayEnabled ? "bg-white" : "bg-white/60 opacity-75"
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <PaymentBrandLogo code={m.code} className="h-6 w-[56px] shrink-0" />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <p className="truncate text-[13px] font-medium text-ink">{m.label}</p>
                                  {!m.gatewayEnabled && (
                                    <span className="rounded bg-[#EFEFF4] px-1.5 py-0.5 text-[10px] font-medium text-muted">
                                      Nonaktif di Gateway
                                    </span>
                                  )}
                                </div>
                                <p className="font-mono text-[10.5px] text-muted">{m.code}</p>
                              </div>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={effectiveOn}
                              aria-label={`Toggle ${m.label}`}
                              disabled={!m.gatewayEnabled || isBusy}
                              onClick={() => onToggleMethod(m.code, m.label, !m.adminEnabled)}
                              title={
                                !m.gatewayEnabled
                                  ? "Kanal ini sedang nonaktif di dashboard BorderPay"
                                  : effectiveOn
                                    ? "Nonaktifkan di halaman checkout"
                                    : "Aktifkan di halaman checkout"
                              }
                              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                                !m.gatewayEnabled
                                  ? "cursor-not-allowed bg-[#E5E5EA]"
                                  : effectiveOn
                                    ? "bg-emerald-500"
                                    : "bg-[#D1D1D6]"
                              } ${isBusy ? "opacity-60" : ""}`}
                            >
                              <span
                                className={`inline-block size-4 transform rounded-full bg-white shadow-sm transition-transform ${
                                  effectiveOn ? "translate-x-6" : "translate-x-1"
                                }`}
                              />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Daftar Order / Transaksi */}
          <div className="rounded-[24px] border border-[#EDEDF0] bg-white p-5 lg:col-span-2">
            <h3 className="text-[15px] font-semibold text-ink">Riwayat Transaksi &amp; Aktivasi Manual</h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-[#F0F0F3] text-[11px] font-semibold uppercase tracking-wider text-muted">
                  <tr>
                    <th className="py-2 pr-3">Invoice</th>
                    <th className="py-2 pr-3">Peserta</th>
                    <th className="py-2 pr-3">Paket</th>
                    <th className="py-2 pr-3">Metode</th>
                    <th className="py-2 pr-3 text-right">Nominal</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5F5F7]">
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 pr-3 font-mono text-[12px] text-ink">{o.orderCode}</td>
                      <td className="py-2.5 pr-3">
                        <span className="font-medium text-ink">{o.userName}</span>
                        <span className="block text-[11px] text-muted">{o.userEmail}</span>
                      </td>
                      <td className="py-2.5 pr-3 text-ink">{o.productName}</td>
                      <td className="py-2.5 pr-3 font-mono text-[12px] text-muted">{o.paymentMethod}</td>
                      <td className="py-2.5 pr-3 text-right font-semibold tabular-nums">Rp{num(o.amountIdr)}</td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                            o.status === "PAID"
                              ? "bg-emerald-50 text-emerald-700"
                              : o.status === "PENDING"
                                ? "bg-amber-100 text-amber-900"
                                : "bg-[#F5F5F7] text-muted"
                          }`}
                        >
                          {o.status}
                        </span>
                      </td>
                      <td className="py-2.5 text-right">
                        {o.status === "PENDING" ? (
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => void onUpdateOrder(o.id, "PAID")}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11.5px] font-semibold text-white hover:bg-emerald-700"
                            >
                              Tandai Lunas
                            </button>
                            <button
                              type="button"
                              onClick={() => void onUpdateOrder(o.id, "CANCELLED")}
                              className="rounded-lg bg-[#F5F5F7] px-2.5 py-1 text-[11.5px] font-medium text-muted hover:text-[#DC2626]"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11.5px] text-muted">–</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: MANAJEMEN USER & RBAC */}
      {tab === "users" && isSuperAdmin && (
        <AdminUsersTab users={users} currentUserId={currentUserId} onUsersChange={setUsers} onNotify={notify} />
      )}

      {/* Modal Konfirmasi Hapus Paket */}
      {deletePkgTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => !busy && setDeletePkgTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[16px] font-semibold text-ink">Hapus Paket Tryout?</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">
                  Paket <strong className="text-ink">{deletePkgTarget.title}</strong> akan dihapus dari daftar tryout. Soal-soal di dalam Bank Soal tetap tersimpan aman.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => setDeletePkgTarget(null)}
                aria-label="Tutup modal"
                className="rounded-lg p-1 text-muted hover:bg-[#F5F5F7] hover:text-ink"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setDeletePkgTarget(null)}
                className="h-9 rounded-xl bg-[#F5F5F7] px-4 text-[13px] font-semibold text-ink hover:bg-[#EDEDF0]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onConfirmDeletePackage()}
                className="h-9 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50"
              >
                {busy ? "Menghapus…" : "Ya, Hapus Paket"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: GROWTH, VOUCHER, BANNER, QUALITY FLAGS & AUDIT */}
      {tab === "growth" && (
        <AdminGrowthTab
          vouchers={vouchers}
          announcement={announcement}
          auditLogs={auditLogs}
          qualityFlags={qualityFlags}
          reports={reports}
          onUpdate={(patch) => {
            if (patch.vouchers) setVouchers(patch.vouchers);
            if (patch.announcement) setAnnouncement(patch.announcement);
            if (patch.auditLogs) setAuditLogs(patch.auditLogs);
            if (patch.reports) setReports(patch.reports);
          }}
          onNotify={notify}
        />
      )}

      {/* MODAL PREVIEW SOAL (Tampilan Persis CAT + Pembahasan) */}
      {previewQ && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-xs" onClick={() => setPreviewQ(null)}>
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#F0F0F3] pb-3">
              <div className="flex items-center gap-2 text-[12px] font-semibold">
                <span className="rounded-md bg-red-50 px-2 py-0.5 text-[#DC2626]">{previewQ.category}</span>
                <span className="text-muted">{previewQ.subTopic}</span>
              </div>
              <button type="button" onClick={() => setPreviewQ(null)} className="inline-flex size-8 items-center justify-center rounded-full bg-[#F5F5F7]">
                <X className="size-4" />
              </button>
            </div>
            <div className="mt-4 text-[15px] text-ink">
              <QuestionContent text={previewQ.stem} imageUrl={previewQ.imageUrl} />
            </div>
            <ul className="mt-4 space-y-2">
              {previewQ.options.map((opt) => (
                <li
                  key={opt.key}
                  className={`rounded-xl border p-3 text-[13.5px] ${
                    opt.score === 5 ? "border-emerald-300 bg-emerald-50/70" : "border-[#EDEDF0] bg-[#FAFAFB]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-white text-[12px] font-bold text-ink ring-1 ring-line">
                        {opt.key}
                      </span>
                      <QuestionContent text={opt.text} />
                    </div>
                    <span className="shrink-0 rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-ink tabular-nums ring-1 ring-line">
                      Poin {opt.score}
                    </span>
                  </div>
                  {opt.rationale && <p className="mt-1.5 pl-8 text-[12px] text-muted">{opt.rationale}</p>}
                </li>
              ))}
            </ul>
            <div className="mt-5 rounded-2xl bg-[#F5F5F7] p-4 text-[13px]">
              <p className="font-semibold text-ink">Pembahasan</p>
              <QuestionContent text={previewQ.explanation} className="mt-1.5 text-ink/90" />
              {previewQ.quickTip && (
                <div className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[12.5px] text-amber-950">
                  <strong>Trik Cepat:</strong> <QuestionContent text={previewQ.quickTip} className="inline" />
                </div>
              )}
              {previewQ.reference && (
                <p className="mt-2 text-[12px] text-muted">
                  <strong>Referensi:</strong> {previewQ.reference}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL BULK IMPORT JSON */}
      {bulkOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-xs" onClick={() => setBulkOpen(false)}>
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-semibold text-ink">Bulk Import Soal (JSON)</h3>
              <button type="button" onClick={() => setBulkOpen(false)} className="inline-flex size-8 items-center justify-center rounded-full bg-[#F5F5F7]">
                <X className="size-4" />
              </button>
            </div>
            <p className="mt-1 text-[12.5px] text-muted">
              Tempel array JSON soal SKD/SKB (mendukung rumus KaTeX `$...$` &amp; gambar `imageUrl`). Maksimal 200 soal per impor.
            </p>
            <textarea
              rows={14}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              className="mt-3 w-full rounded-2xl border border-line bg-[#FAFAFB] p-3 font-mono text-[12px] text-ink focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setBulkOpen(false)} className="h-10 rounded-xl bg-[#F5F5F7] px-4 text-[13px] font-medium text-ink">
                Batal
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onBulkImport}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#DC2626] px-5 text-[13px] font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50"
              >
                <Upload aria-hidden className="size-4" /> Import Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CREATE / EDIT SOAL + LIVE PREVIEW */}
      {editorOpen && (
        <QuestionEditorModal
          initial={editing}
          onClose={() => setEditorOpen(false)}
          onSaved={async () => {
            await refreshStore();
            setEditorOpen(false);
            notify(editing ? "Soal berhasil diperbarui." : "Soal baru berhasil ditambahkan!");
          }}
        />
      )}

      {/* Floating Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl bg-[#0F172A] px-4 py-3 text-[13px] font-medium text-white shadow-2xl ring-1 ring-white/10"
        >
          <Check aria-hidden className="size-4 text-emerald-400" />
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Tutup notifikasi" className="text-slate-400 hover:text-white">
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Modal Konfirmasi Logout Admin */}
      {confirmLogout && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4 backdrop-blur-[2px]"
          onClick={() => !logoutBusy && setConfirmLogout(false)}
        >
          <div
            className="w-full max-w-[380px] rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-[#DC2626]">
                <LogOut aria-hidden className="size-5" />
              </span>
              <div>
                <h3 className="text-[16px] font-semibold text-ink">Keluar dari Admin Console?</h3>
                <p className="mt-1 text-[13px] text-slate-500">
                  Sesi staf untuk <strong className="text-ink">{currentUser?.email ?? "Admin"}</strong> akan diakhiri.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={logoutBusy}
                onClick={() => setConfirmLogout(false)}
                className="h-9 rounded-xl border border-slate-200 bg-white px-4 text-[13px] font-semibold text-ink hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={logoutBusy}
                onClick={() => void handleLogout()}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50"
              >
                <LogOut aria-hidden className="size-3.5" />
                <span>{logoutBusy ? "Keluar…" : "Ya, Keluar"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}

function QuestionEditorModal({
  initial,
  onClose,
  onSaved,
}: {
  initial: BankQuestion | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [category, setCategory] = useState<QuestionCategory>(initial?.category ?? "TIU");
  const [subTopic, setSubTopic] = useState(initial?.subTopic ?? SUBTOPICS_BY_CATEGORY[initial?.category ?? "TIU"][0]);
  const [difficulty, setDifficulty] = useState<Difficulty>(initial?.difficulty ?? "MEDIUM");
  const [status, setStatus] = useState<ContentStatus>(initial?.status ?? "PUBLISHED");
  const [stem, setStem] = useState(initial?.stem ?? "");
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? "");
  const [options, setOptions] = useState<QuestionOptionItem[]>(initial?.options ?? EMPTY_OPTIONS(initial?.category ?? "TIU"));
  const [explanation, setExplanation] = useState(initial?.explanation ?? "");
  const [quickTip, setQuickTip] = useState(initial?.quickTip ?? "");
  const [reference, setReference] = useState(initial?.reference ?? "");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const onCategoryChange = (next: QuestionCategory) => {
    setCategory(next);
    setSubTopic(SUBTOPICS_BY_CATEGORY[next][0]);
    if (!initial) setOptions(EMPTY_OPTIONS(next));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: initial?.id,
          examType: category === "SKB" ? "SKB" : "SKD",
          category,
          subTopic,
          difficulty,
          status,
          stem,
          imageUrl: imageUrl.trim() || null,
          options,
          explanation,
          quickTip: quickTip.trim() || null,
          reference: reference.trim() || null,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error ?? "Gagal menyimpan soal.");
        return;
      }
      await onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-xs" onClick={onClose}>
      <div
        className="grid max-h-[92vh] w-full max-w-5xl grid-cols-1 gap-6 overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl lg:grid-cols-[1.2fr_1fr]"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={onSubmit} className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[18px] font-semibold text-ink">{initial ? "Edit Soal" : "Tambah Soal Baru"}</h3>
            <button type="button" onClick={onClose} className="inline-flex size-8 items-center justify-center rounded-full bg-[#F5F5F7] lg:hidden">
              <X className="size-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <select
              value={category}
              onChange={(e) => onCategoryChange(e.target.value as QuestionCategory)}
              className="h-9 rounded-lg bg-[#F5F5F7] px-2.5 text-[12.5px] font-semibold text-ink"
            >
              {(["TWK", "TIU", "TKP", "SKB"] as const).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={subTopic}
              onChange={(e) => setSubTopic(e.target.value)}
              className="col-span-2 h-9 rounded-lg bg-[#F5F5F7] px-2.5 text-[12.5px] text-ink sm:col-span-2"
            >
              {SUBTOPICS_BY_CATEGORY[category].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              className="h-9 rounded-lg bg-[#F5F5F7] px-2.5 text-[12.5px] text-ink"
            >
              <option value="EASY">EASY</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HOTS">HOTS</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11.5px] font-medium text-muted">
              Teks Soal (mendukung rumus KaTeX `$...$` / `$$...$$` &amp; `**tebal**`)
            </label>
            <textarea
              rows={4}
              required
              value={stem}
              onChange={(e) => setStem(e.target.value)}
              placeholder="Contoh: Hitunglah nilai $\frac{3}{4} \times 2{,}4$..."
              className="w-full rounded-xl border border-line bg-[#FAFAFB] p-3 text-[13px] text-ink focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11.5px] font-medium text-muted">URL Gambar / SVG Figural (opsional)</label>
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="/soal/figural-rotasi-1.svg atau https://..."
              className="h-9 w-full rounded-xl border border-line bg-[#FAFAFB] px-3 text-[12.5px] text-ink focus:bg-white focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <p className="text-[11.5px] font-medium text-muted">Opsi Jawaban A–E &amp; Bobot Poin</p>
            {options.map((o, i) => (
              <div key={o.key} className="flex items-center gap-2">
                <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#F5F5F7] text-[12px] font-bold text-ink">
                  {o.key}
                </span>
                <input
                  type="text"
                  required
                  value={o.text}
                  onChange={(e) =>
                    setOptions((prev) => prev.map((x, idx) => (idx === i ? { ...x, text: e.target.value } : x)))
                  }
                  placeholder={`Teks opsi ${o.key}`}
                  className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-[#FAFAFB] px-2.5 text-[12.5px] text-ink"
                />
                <input
                  type="number"
                  min={0}
                  max={5}
                  value={o.score}
                  onChange={(e) =>
                    setOptions((prev) => prev.map((x, idx) => (idx === i ? { ...x, score: Number(e.target.value) } : x)))
                  }
                  title="Poin"
                  className="h-9 w-14 rounded-lg border border-line bg-[#FAFAFB] px-2 text-center text-[12.5px] font-semibold tabular-nums text-ink"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-[11.5px] font-medium text-muted">Pembahasan Lengkap</label>
            <textarea
              rows={3}
              required
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              className="w-full rounded-xl border border-line bg-[#FAFAFB] p-2.5 text-[12.5px] text-ink"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={quickTip}
              onChange={(e) => setQuickTip(e.target.value)}
              placeholder="Trik cepat < 30 detik (opsional)"
              className="h-9 rounded-lg border border-line bg-[#FAFAFB] px-2.5 text-[12.5px] text-ink"
            />
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Referensi UU/Pasal (opsional)"
              className="h-9 rounded-lg border border-line bg-[#FAFAFB] px-2.5 text-[12.5px] text-ink"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ContentStatus)}
              className="h-9 rounded-lg bg-[#F5F5F7] px-3 text-[12px] font-semibold text-ink"
            >
              <option value="PUBLISHED">PUBLISHED</option>
              <option value="REVIEW">REVIEW</option>
              <option value="DRAFT">DRAFT</option>
            </select>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="h-10 rounded-xl bg-[#F5F5F7] px-4 text-[13px] font-medium text-ink">
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-10 rounded-xl bg-[#DC2626] px-5 text-[13px] font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50"
              >
                {saving ? "Menyimpan…" : "Simpan Soal"}
              </button>
            </div>
          </div>
          {err && <p className="text-[12.5px] text-[#DC2626]">{err}</p>}
        </form>

        {/* Live CAT Preview Pane */}
        <div className="flex flex-col rounded-2xl bg-[#F5F5F7] p-4">
          <div className="flex items-center justify-between border-b border-[#E5E5EA] pb-2.5">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-muted">Live Preview CAT</span>
            <button type="button" onClick={onClose} className="hidden size-7 items-center justify-center rounded-full bg-white lg:inline-flex">
              <X className="size-3.5" />
            </button>
          </div>
          <div className="mt-3 flex-1 rounded-xl bg-white p-4 text-[14px] text-ink">
            <div className="mb-2 flex gap-1.5 text-[11px] font-semibold">
              <span className="rounded bg-red-50 px-2 py-0.5 text-[#DC2626]">{category}</span>
              <span className="rounded bg-[#F5F5F7] px-2 py-0.5 text-muted">{subTopic}</span>
            </div>
            <QuestionContent text={stem || "Teks soal akan tampil di sini secara real-time…"} imageUrl={imageUrl || null} />
            <ul className="mt-4 space-y-1.5">
              {options.map((o) => (
                <li key={o.key} className="flex items-start gap-2 rounded-lg border border-[#F0F0F3] px-2.5 py-2 text-[13px]">
                  <span className="font-bold text-ink">{o.key}.</span>
                  <QuestionContent text={o.text || "…"} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
