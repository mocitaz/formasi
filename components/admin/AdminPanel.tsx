"use client";

import { useEffect, useCallback, useState, useRef, useTransition } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity as Pulse,
  Bell,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  CircleAlert,
  CircleCheck,
  ClipboardCheck,
  CreditCard,
  Database,
  Flag,
  Footprints,
  HeartPulse,
  History,
  Layers,
  LayoutDashboard,
  Mail,
  MessageSquareText,
  Receipt,
  Search,
  Tag,
  TrendingUp,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { invalidateShortlistAuth } from "@/lib/shortlist";
import type { ManagedUser } from "@/lib/tryout/runtime";
import type { Proposal } from "@/lib/tryout/content";
import type { TryoutPackage } from "@/lib/tryout/taxonomy";
import type { panelData } from "@/lib/admin/panel";
import { EMPTY_FILTER, type QuestionFilter } from "@/lib/admin/question-filter";
import type { questionPage } from "@/lib/admin/questions";
import { RefreshBar } from "./Refresh";
import { useAdminPage } from "./useAdminPage";
import { CATEGORIES, STATUS_LABEL, ROLE_LABEL } from "./labels";
import { Overview } from "./Overview";
import { QuestionList } from "./QuestionList";
import { returnedItems, Review, reviewQueue } from "./Review";
import { AdminSidebar } from "./AdminSidebar";
import { AdminTopbar } from "./AdminTopbar";
import { FormLoading, PageLoading } from "./Loading";
import { ADMIN_ONLY, TAB_SLUG, type TabId } from "./tabs";
import { callApi, ConfirmDialog, type Notify } from "./ui";

const Analytics = dynamic(() => import("./Analytics").then(m => m.Analytics), { loading: PageLoading });
const AuditLog = dynamic(() => import("./AuditLog").then(m => m.AuditLog), { loading: PageLoading });
const BulkImport = dynamic(() => import("./BulkImport").then(m => m.BulkImport));
const ChatInsights = dynamic(() => import("./ChatInsights").then(m => m.ChatInsights), { loading: PageLoading });
const EmailCenter = dynamic(() => import("./EmailCenter").then(m => m.EmailCenter), { loading: PageLoading });
const Activity = dynamic(() => import("./Activity").then(m => m.Activity), { loading: PageLoading });
const Ranking = dynamic(() => import("./Ranking").then(m => m.Ranking), { loading: PageLoading });
const Broadcasts = dynamic(() => import("./Broadcasts").then(m => m.Broadcasts), { loading: PageLoading });
const Health = dynamic(() => import("./Health").then(m => m.Health), { loading: PageLoading });
const FormasiRadar = dynamic(() => import("./FormasiRadar").then(m => m.FormasiRadar), { loading: PageLoading });
const ItemAnalysis = dynamic(() => import("./ItemAnalysis").then(m => m.ItemAnalysis), { loading: PageLoading });
const Orders = dynamic(() => import("./Orders").then(m => m.Orders), { loading: PageLoading });
const Packages = dynamic(() => import("./Packages").then(m => m.Packages), { loading: PageLoading });
const Pricing = dynamic(() => import("./Pricing").then(m => m.Pricing), { loading: PageLoading });
const Promo = dynamic(() => import("./Promo").then(m => m.Promo), { loading: PageLoading });
const QuestionEditor = dynamic(() => import("./QuestionEditor").then(m => m.QuestionEditor), { loading: FormLoading });
const Reports = dynamic(() => import("./Reports").then(m => m.Reports), { loading: PageLoading });
const SeoMonitor = dynamic(() => import("./SeoMonitor").then(m => m.SeoMonitor), { loading: PageLoading });
const TryoutMonitor = dynamic(() => import("./TryoutMonitor").then(m => m.TryoutMonitor), { loading: PageLoading });
const UsersView = dynamic(() => import("./Users").then(m => m.UsersView), { loading: PageLoading });
const UserDetail = dynamic(() => import("./UserDetail").then(m => m.UserDetail), { loading: PageLoading });

type Props = {
  mode: "db" | "local_preview";
  currentUser: { id: string; name: string; email: string; avatarUrl: string | null; role: ManagedUser["role"] };
  tab: TabId;
  data: Awaited<ReturnType<typeof panelData>>;
};

const NAV: { heading: string | null; items: { id: TabId; label: string; icon: typeof BookOpen }[] }[] = [
  { heading: null, items: [{ id: "overview", label: "Ringkasan", icon: LayoutDashboard }] },
  {
    heading: "Konten",
    items: [
      { id: "questions", label: "Bank soal", icon: BookOpen },
      { id: "review", label: "Tinjauan", icon: ClipboardCheck },
      { id: "packages", label: "Paket tryout", icon: Layers },
      { id: "sessions", label: "Pantau tryout", icon: Pulse },
      { id: "quality", label: "Kualitas soal", icon: Flag },
      { id: "ranking", label: "Peringkat", icon: Trophy },
    ],
  },
  {
    heading: "Penjualan",
    items: [
      { id: "orders", label: "Pesanan", icon: Receipt },
      { id: "pricing", label: "Harga & bayar", icon: CreditCard },
      { id: "promo", label: "Promo", icon: Tag },
    ],
  },
  {
    heading: "Situs",
    items: [
      { id: "users", label: "Pengguna", icon: Users },
      { id: "activity", label: "Aktivitas", icon: Footprints },
      { id: "notices", label: "Notifikasi", icon: Bell },
      { id: "analytics", label: "Pengunjung", icon: TrendingUp },
      { id: "seo", label: "Pantau SEO", icon: Search },
      { id: "formasiRadar", label: "Radar formasi", icon: Database },
      { id: "chatInsights", label: "Insight AI Chat", icon: MessageSquareText },
      { id: "emailCenter", label: "Email Center", icon: Mail },
      { id: "audit", label: "Riwayat tindakan", icon: History },
      { id: "health", label: "Kesehatan sistem", icon: HeartPulse },
    ],
  },
];
const SIDEBAR_KEY = "formasi_admin_sidebar_collapsed";

export function AdminPanel(props: Props) {
  const { mode, currentUser, tab, data } = props;
  const isAdmin = currentUser.role === "ADMIN";
  const router = useRouter();
  const params = useSearchParams();
  const questionId = tab === "questions" ? params.get("id") : null;

  const [products, setProducts] = useState(data.pricing?.products ?? []);
  const [methods, setMethods] = useState(data.pricing?.methods ?? []);
  const [vouchers, setVouchers] = useState(data.promo?.vouchers ?? []);
  const [announcements, setAnnouncements] = useState(data.promo?.announcements);
  const [reports, setReports] = useState(data.quality?.reports ?? []);
  const [filter, setFilter] = useState<QuestionFilter>(() => ({
    ...EMPTY_FILTER,
    category: CATEGORIES.find(c => c === params.get("category")) ?? "ALL",
    status: (Object.keys(STATUS_LABEL) as QuestionFilter["status"][]).find(s => s === params.get("status")) ?? "",
  }));
  const query = new URLSearchParams({ ...filter, page: String(filter.page), id: questionId ?? "" });
  const bank = useAdminPage<{ result: ReturnType<typeof questionPage>; packages: TryoutPackage[]; proposal?: Proposal }>(
    tab === "questions" ? "/api/admin/store?" + query : null);
  const [importIds, setImportIds] = useState<{ id: string }[] | null>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const close = () => drawer.current?.close();
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, []);
  const [loggingOut, setLoggingOut] = useState<"ask" | "busy" | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: "ok" | "error" } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const notify: Notify = useCallback((message, tone = "ok") => {
    clearTimeout(toastTimer.current);
    setToast({ message, tone });
    toastTimer.current = setTimeout(() => setToast(null), tone === "error" ? 8000 : 4000);
  }, []);

  // Rangka halaman tujuan langsung tampil saat menu diklik, tanpa menunggu server
  const [moving, startMove] = useTransition();
  const [target, setTarget] = useState<TabId>(tab);
  const move = (url: string, next: TabId) => {
    setTarget(next);
    startMove(() => router.push(url));
  };
  const openUser = (id: string) => move(`/admin?tab=${TAB_SLUG.users}&user=${encodeURIComponent(id)}`, "users");

  const navigate = (next: TabId, id?: string, replace = false, extra = "") => {
    const url = next === "overview" ? "/admin" : `/admin?tab=${TAB_SLUG[next]}${id ? `&id=${encodeURIComponent(id)}` : ""}${extra}`;
    // Daftar dan editor berbagi filter. Tab lain meminta data baru dari Server Component.
    if (next === tab && tab === "questions") {
      window.history[replace ? "replaceState" : "pushState"](null, "", url);
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (next === tab) router.refresh();
    else move(url, next);
    drawer.current?.close();
  };
  const openQuestion = (id: string) => navigate("questions", id);
  const showQuestions = (f: Partial<QuestionFilter>) => {
    const query = new URLSearchParams({ category: f.category ?? "ALL", status: f.status ?? "" });
    navigate("questions", undefined, false, "&" + query);
  };
  const openImport = async () => {
    const r = await callApi<{ ids: string[] }>("/api/admin/store?ids=1");
    if (!r.ok) return notify(r.error, "error");
    setImportIds(r.data.ids.map(id => ({ id })));
  };
  const refreshBank = async () => {
    if (tab === "questions") bank.reload();
    else router.refresh();
  };
  const editing = bank.data?.result.rows.find(q => q.id === questionId);
  const siblings = bank.data?.result.siblings;
  const proposal = bank.data?.proposal;

  const logout = async () => {
    setLoggingOut("busy");
    const r = await callApi("/api/auth/logout", "POST");
    if (!r.ok) {
      setLoggingOut("ask");
      return notify(r.error, "error");
    }
    invalidateShortlistAuth(null);
    router.push("/masuk");
    router.refresh();
  };

  const waiting: Partial<Record<TabId, number>> = {
    quality: data.summary?.openReports ?? reports.filter(r => !r.resolved).length,
    review: data.review ? (isAdmin ? reviewQueue(data.review.questions, data.review.proposals) : returnedItems(data.review.questions, data.review.proposals)).length
      : isAdmin ? data.summary?.reviewCount : data.summary?.returnedCount,
    orders: data.summary?.business?.totals.count.PENDING,
  };

  const groups = NAV.map((g) => ({ ...g, items: g.items.filter((i) => isAdmin || !ADMIN_ONLY.includes(i.id)) })).filter((g) => g.items.length);
  const pending = Object.values(waiting).reduce((sum, n) => sum + (n ?? 0), 0);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    try { setCollapsed(localStorage.getItem(SIDEBAR_KEY) === "true"); } catch { /* terbuka bawaan */ }
  }, []);
  const toggleSidebar = () => {
    setCollapsed(!collapsed);
    try { localStorage.setItem(SIDEBAR_KEY, String(!collapsed)); } catch { /* hanya untuk sesi ini */ }
  };
  const sidebar = {
    groups, active: (moving ? target : tab) === "analysis" ? ("quality" as TabId) : moving ? target : tab, waiting, local: mode === "local_preview",
    onSelect: (id: TabId) => navigate(id), onLogout: () => { drawer.current?.close(); setLoggingOut("ask"); },
  };

  return (
    <div className="flex min-h-dvh bg-surface text-slate-900">
      <aside className={`sticky top-0 z-[31] hidden h-dvh shrink-0 bg-white shadow-[1px_0_0_var(--color-slate-100)] motion-safe:transition-[width] motion-safe:duration-300 lg:block ${collapsed ? "w-[76px]" : "w-[216px]"}`}>
        <AdminSidebar {...sidebar} compact={collapsed} />
        <button type="button" onClick={toggleSidebar} aria-label={collapsed ? "Perluas sidebar" : "Ringkas sidebar"} aria-expanded={!collapsed}
          className="absolute top-9 right-0 grid size-7 translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-xs hover:border-maroon-200 hover:text-maroon-600">
          {collapsed ? <ChevronRight aria-hidden size={14} /> : <ChevronLeft aria-hidden size={14} />}
        </button>
      </aside>

      <dialog ref={drawer} aria-label="Navigasi admin" className="mobile-drawer"
        onClick={event => { if (event.target === event.currentTarget) drawer.current?.close(); }}>
        <div className="relative h-full w-[280px] max-w-[88vw] shadow-xl">
          <button type="button" aria-label="Tutup menu" className="absolute right-2 top-[calc(.75rem+env(safe-area-inset-top))] grid size-11 place-items-center rounded-xl hover:bg-maroon-50" onClick={() => drawer.current?.close()}>
            <X size={18} />
          </button>
          <AdminSidebar {...sidebar} />
        </div>
      </dialog>

      <div className="min-w-0 flex-1">
        <AdminTopbar groups={groups} name={currentUser.name} avatarUrl={currentUser.avatarUrl} role={ROLE_LABEL[currentUser.role]} pending={pending}
          openMenu={() => drawer.current?.showModal()} onSelect={(id) => navigate(id)} onWrite={() => openQuestion("baru")}
          onFindUser={isAdmin ? (q) => move(`/admin?tab=${TAB_SLUG.users}&q=${encodeURIComponent(q)}`, "users") : undefined} />
        <div className="admin-content mx-auto w-full max-w-[1344px] px-3 pt-1 pb-14 sm:px-6">
          <RefreshBar />
          {moving ? <PageLoading /> : questionId && (bank.pending || bank.failed) ? (bank.pending ? <FormLoading /> : bank.failed) : questionId && (editing || questionId === "baru") ? (
            <QuestionEditor
              // Usulan yang baru terkirim menjadi titik awal editor, jadi formulirnya dibuka ulang
              key={`${questionId}:${isAdmin ? "" : (proposal?.id ?? "")}`}
              isAdmin={isAdmin}
              proposal={proposal}
              question={editing ?? null}
              packages={bank.data?.packages ?? []}
              prevId={siblings?.prev}
              nextId={siblings?.next}
              position={siblings?.position}
              onOpen={openQuestion}
              onBack={() => navigate("questions")}
              onReview={() => navigate("review")}
              onSaved={(q) => {
                if (q && questionId === "baru") navigate("questions", q.id, true);
                else if (q) bank.update(prev => ({ ...prev, result: { ...prev.result, rows: [q] } }));
                else bank.reload();
              }}
              notify={notify}
            />
          ) : (
            <>
              <div>
                {questionId && <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-2.5 text-[13.5px] text-amber-950">Soal {questionId} tidak ada lagi di bank soal.</p>}
                {data.summary && (
                  <Overview isAdmin={isAdmin} name={currentUser.name} summary={data.summary}
                    go={(t) => navigate(t)}
                    showQuestions={showQuestions}
                    onImport={openImport}
                    onNewQuestion={() => openQuestion("baru")}
                  />
                )}
                {tab === "questions" && (bank.data && !questionId && !bank.data.result.siblings ? (
                  <QuestionList
                    isAdmin={isAdmin} result={bank.data.result} packages={bank.data.packages}
                    refreshing={bank.refreshing} filter={filter} onFilter={setFilter} onOpen={openQuestion}
                    onImport={openImport} onDeleted={refreshBank} onRestored={refreshBank} notify={notify}
                  />
                ) : bank.pending ? <PageLoading /> : bank.failed ?? <button onClick={() => navigate("questions")}>Kembali ke daftar soal</button>)}
                {data.catalog && (
                  <Packages packages={data.catalog.packages} questions={data.catalog.items}
                    lockedIds={data.catalog.lockedQuestionIds ?? []} isAdmin={isAdmin}
                    onChange={refreshBank} onRestored={refreshBank} notify={notify} />
                )}
                {data.quality && (
                  <Reports onSwitch={() => navigate("analysis")} reports={reports} questions={data.quality.questions} onReports={setReports} onOpenQuestion={openQuestion} notify={notify} />
                )}
                {data.review && (
                  <Review isAdmin={isAdmin} {...data.review} onOpenQuestion={openQuestion} onDecided={refreshBank} notify={notify} />
                )}
                {data.analysis && <ItemAnalysis onSwitch={() => navigate("quality")} initial={data.analysis} questions={data.items} onOpenQuestion={openQuestion} />}
                {tab === "sessions" && <TryoutMonitor notify={notify} />}
                {tab === "orders" && <Orders notify={notify} />}
                {data.pricing && (
                  <Pricing
                    products={products}
                    methods={methods}
                    provider={data.pricing.provider}
                    live={data.pricing.live}
                    onProducts={setProducts}
                    onMethods={setMethods}
                    notify={notify}
                  />
                )}
                {tab === "promo" && announcements && <Promo vouchers={vouchers} announcements={announcements} usage={data.promo?.usage ?? {}} onVouchers={setVouchers} onAnnouncements={setAnnouncements} notify={notify} />}
                {tab === "users" && (params.get("user")
                  ? <UserDetail key={params.get("user")} id={params.get("user")!} currentUserId={currentUser.id} notify={notify} onBack={() => move(`/admin?tab=${TAB_SLUG.users}`, "users")} />
                  : <UsersView key={params.get("q") ?? ""} currentUserId={currentUser.id} notify={notify}
                      onDetail={openUser} />)}
                {tab === "analytics" && data.analytics && <Analytics initial={data.analytics} notify={notify} />}
                {tab === "seo" && <SeoMonitor notify={notify} />}
                {tab === "formasiRadar" && <FormasiRadar notify={notify} />}
                {tab === "chatInsights" && <ChatInsights notify={notify} />}
                {tab === "emailCenter" && <EmailCenter notify={notify} />}
                {tab === "audit" && <AuditLog />}
                {tab === "health" && <Health />}
                {tab === "ranking" && <Ranking notify={notify} />}
                {tab === "notices" && <Broadcasts notify={notify} />}
                {tab === "activity" && <Activity onUser={openUser} />}
              </div>
            </>
          )}
        </div>
      </div>

      {importIds && <BulkImport isAdmin={isAdmin} questions={importIds} onClose={() => setImportIds(null)} onImported={refreshBank} notify={notify} />}

      {loggingOut && (
        <ConfirmDialog title="Keluar dari akun?" confirmLabel="Keluar" busy={loggingOut === "busy"} onConfirm={() => void logout()} onClose={() => setLoggingOut(null)}>
          Kamu perlu masuk lagi untuk membuka halaman admin.
        </ConfirmDialog>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

/** popover="manual" menaruh notifikasi di lapisan teratas, jadi tetap terlihat di atas dialog yang terbuka. */
function Toast({ toast, onClose }: { toast: { message: string; tone: "ok" | "error" } | null; onClose: () => void }) {
  return (
    <div aria-live="polite" role="status">
      {toast && (
        <div
          key={toast.message}
          popover="manual"
          ref={(el) => {
            el?.showPopover?.();
          }}
          className={`fixed inset-auto right-4 bottom-4 m-0 flex max-w-[min(420px,calc(100vw-2rem))] items-start gap-2.5 rounded-2xl py-3 pr-2 pl-4 text-sm text-white shadow-xl ${
            toast.tone === "error" ? "bg-maroon-800" : "bg-ink"
          }`}
        >
          {toast.tone === "error" ? <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /> : <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-300" />}
          <span className="flex-1">{toast.message}</span>
          <button type="button" aria-label="Tutup pemberitahuan" onClick={onClose} className="rounded p-0.5 text-white/70 hover:text-white">
            <X className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
