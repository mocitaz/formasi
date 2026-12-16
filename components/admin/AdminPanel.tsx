"use client";

import { useCallback, useMemo, useState, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  BookOpen,
  ChartNoAxesColumn,
  CircleAlert,
  CircleCheck,
  ClipboardCheck,
  CreditCard,
  Database,
  ExternalLink,
  Flag,
  History,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquareText,
  Receipt,
  Search,
  Tag,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { UserAvatar } from "@/components/UserAvatar";
import type { VisitorAnalyticsSummary } from "@/lib/analytics/store";
import { num } from "@/lib/format";
import type { PaymentProviderName } from "@/lib/payment/adapter";
import { invalidateShortlistAuth } from "@/lib/shortlist";
import type { AdminProduct } from "@/lib/tryout/bank";
import type { Proposal } from "@/lib/tryout/content";
import type { ItemAnalysis as ItemAnalysisData } from "@/lib/tryout/item-analysis";
import type { OrderTotals } from "@/lib/tryout/orders";
import type { AdminAuditLog, AttemptRecord, DashboardAnnouncement, ManagedUser, SandboxOrder, VoucherRecord } from "@/lib/tryout/runtime";
import type { BankQuestion, TryoutPackage } from "@/lib/tryout/taxonomy";
import { Analytics } from "./Analytics";
import { AuditLog } from "./AuditLog";
import { BulkImport } from "./BulkImport";
import { ChatInsights } from "./ChatInsights";
import { EmailCenter } from "./EmailCenter";
import { FormasiRadar } from "./FormasiRadar";
import { ItemAnalysis } from "./ItemAnalysis";
import { ROLE_LABEL } from "./labels";
import { Orders } from "./Orders";
import { Overview } from "./Overview";
import { Packages } from "./Packages";
import { Pricing, type GatewayMethod } from "./Pricing";
import { Promo } from "./Promo";
import { QuestionEditor } from "./QuestionEditor";
import { EMPTY_FILTER, filterQuestions, QuestionList, type QuestionFilter } from "./QuestionList";
import { Reports, type QuestionReport } from "./Reports";
import { returnedItems, Review, reviewQueue } from "./Review";
import { SeoMonitor } from "./SeoMonitor";
import { TryoutMonitor } from "./TryoutMonitor";
import { ADMIN_ONLY, resolveTab, TAB_SLUG, type TabId } from "./tabs";
import { callApi, ConfirmDialog, IconButton, type Notify } from "./ui";
import { UsersView } from "./Users";

type Props = {
  mode: "db" | "local_preview";
  currentUser: { id: string; name: string; email: string; avatarUrl: string | null; role: ManagedUser["role"] };
  /** Null untuk editor: data pengunjung dan penjualan tidak dikirim ke browsernya. */
  initialAnalytics: VisitorAnalyticsSummary | null;
  initialQuestions: BankQuestion[];
  initialPackages: TryoutPackage[];
  initialLockedIds: string[];
  initialProposals: Proposal[];
  initialAnalysis: ItemAnalysisData;
  initialProducts: AdminProduct[];
  gatewayPaymentMethods: GatewayMethod[];
  paymentProvider: PaymentProviderName;
  paymentLiveMode: boolean;
  initialUsers: ManagedUser[];
  initialOrders: SandboxOrder[];
  initialOrderTotals: OrderTotals | null;
  initialAttempts: AttemptRecord[];
  initialVouchers: VoucherRecord[];
  initialAnnouncement: DashboardAnnouncement | null;
  initialAuditLogs: AdminAuditLog[];
  initialReports: QuestionReport[];
};

const NAV: { heading: string | null; items: { id: TabId; label: string; icon: typeof BookOpen }[] }[] = [
  { heading: null, items: [{ id: "overview", label: "Ringkasan", icon: LayoutDashboard }] },
  {
    heading: "Konten",
    items: [
      { id: "questions", label: "Bank soal", icon: BookOpen },
      { id: "review", label: "Tinjauan", icon: ClipboardCheck },
      { id: "packages", label: "Paket tryout", icon: Layers },
      { id: "sessions", label: "Pantau tryout", icon: Activity },
      { id: "quality", label: "Laporan soal", icon: Flag },
      { id: "analysis", label: "Analisis soal", icon: ChartNoAxesColumn },
    ],
  },
  {
    heading: "Penjualan",
    items: [
      { id: "orders", label: "Pesanan", icon: Receipt },
      { id: "pricing", label: "Harga dan pembayaran", icon: CreditCard },
      { id: "promo", label: "Promo", icon: Tag },
    ],
  },
  {
    heading: "Situs",
    items: [
      { id: "users", label: "Pengguna", icon: Users },
      { id: "analytics", label: "Pengunjung", icon: TrendingUp },
      { id: "seo", label: "Pantau SEO", icon: Search },
      { id: "formasiRadar", label: "Radar formasi", icon: Database },
      { id: "chatInsights", label: "Insight AI Chat", icon: MessageSquareText },
      { id: "emailCenter", label: "Email Center", icon: Mail },
      { id: "audit", label: "Riwayat tindakan", icon: History },
    ],
  },
];
const LABEL = Object.fromEntries(NAV.flatMap((g) => g.items.map((i) => [i.id, i.label]))) as Record<TabId, string>;

const DESC: Record<TabId, string> = {
  overview: "Yang perlu ditangani dan keadaan situs hari ini.",
  questions: "Cari, tulis, dan perbaiki soal.",
  review: "Soal baru dan usulan perubahan sebelum dilihat peserta.",
  packages: "Susunan tryout yang dikerjakan peserta.",
  quality: "Soal yang dilaporkan peserta.",
  analysis: "Soal yang hasil pengerjaannya janggal.",
  sessions: "Pantau peserta yang sedang ujian, hasil selesai, nilai, waktu pengerjaan, dan rincian soal salah.",
  orders: "Pembayaran dan akses paket peserta.",
  pricing: "Harga, masa aktif, dan metode bayar di checkout.",
  promo: "Voucher dan pengumuman di dashboard peserta.",
  users: "Akun peserta dan staf.",
  analytics: "Kunjungan ke situs.",
  seo: "Kesehatan indeks, sitemap, SERP preview, trafik organik, dan Google Search Console.",
  formasiRadar: "Status sinkronisasi dataset BKN, kelengkapan surat edaran instansi, dan pembaruan formasi.",
  chatInsights: "Pertanyaan peserta ke asisten AI Zoey untuk riset konten viral & artikel SEO.",
  emailCenter: "Pratinjau seluruh template email transaksional dan kirim uji coba via Brevo.",
  audit: "Siapa mengubah apa, dan kapan.",
};

export function AdminPanel(props: Props) {
  const { mode, currentUser } = props;
  const isAdmin = currentUser.role === "ADMIN";
  const router = useRouter();
  const params = useSearchParams();
  const tab = resolveTab(params.get("tab"), isAdmin);
  const questionId = tab === "questions" ? params.get("id") : null;

  const [questions, setQuestions] = useState(props.initialQuestions);
  const [packages, setPackages] = useState(props.initialPackages);
  const [lockedIds, setLockedIds] = useState(props.initialLockedIds);
  const [proposals, setProposals] = useState(props.initialProposals);
  const [products, setProducts] = useState(props.initialProducts);
  const [methods, setMethods] = useState(props.gatewayPaymentMethods);
  const [users, setUsers] = useState(props.initialUsers);
  const [orders, setOrders] = useState(props.initialOrders);
  const [orderTotals, setOrderTotals] = useState(props.initialOrderTotals);
  const [vouchers, setVouchers] = useState(props.initialVouchers);
  const [announcement, setAnnouncement] = useState(props.initialAnnouncement);
  const [reports, setReports] = useState(props.initialReports);

  const [filter, setFilter] = useState<QuestionFilter>(EMPTY_FILTER);
  const [importing, setImporting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState<"ask" | "busy" | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: "ok" | "error" } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const notify: Notify = useCallback((message, tone = "ok") => {
    clearTimeout(toastTimer.current);
    setToast({ message, tone });
    toastTimer.current = setTimeout(() => setToast(null), tone === "error" ? 8000 : 4000);
  }, []);

  // pushState langsung: data sudah ada di browser, jadi pindah menu tidak perlu meminta halaman lagi ke server
  const navigate = (next: TabId, id?: string, replace = false) => {
    const url = next === "overview" ? "/admin" : `/admin?tab=${TAB_SLUG[next]}${id ? `&id=${encodeURIComponent(id)}` : ""}`;
    window.history[replace ? "replaceState" : "pushState"](null, "", url);
    window.scrollTo({ top: 0, behavior: "instant" });
    setMenuOpen(false);
  };
  const openQuestion = (id: string) => navigate("questions", id);
  const showQuestions = (f: Partial<QuestionFilter>) => {
    setFilter({ ...EMPTY_FILTER, ...f });
    navigate("questions");
  };

  const refreshBank = async () => {
    const r = await callApi<{ questions: BankQuestion[]; packages: TryoutPackage[]; lockedQuestionIds?: string[]; proposals: Proposal[] }>("/api/admin/store");
    if (!r.ok) return notify(r.error, "error");
    setQuestions(r.data.questions);
    setPackages(r.data.packages);
    setLockedIds(r.data.lockedQuestionIds ?? []);
    setProposals(r.data.proposals);
  };
  const refreshOrders = async () => {
    const r = await callApi<{ orders: SandboxOrder[]; totals: OrderTotals }>("/api/admin/orders");
    if (!r.ok) return notify(r.error, "error");
    setOrders(r.data.orders);
    setOrderTotals(r.data.totals);
  };

  const editing = questionId && questionId !== "baru" ? questions.find((q) => q.id === questionId) : undefined;
  const siblings = useMemo(() => {
    if (!editing) return null;
    const inFilter = filterQuestions(questions, filter);
    const list = inFilter.some((q) => q.id === editing.id) ? inFilter : questions;
    const i = list.findIndex((q) => q.id === editing.id);
    return { prev: list[i - 1]?.id, next: list[i + 1]?.id, position: `${num(i + 1)} dari ${num(list.length)}` };
  }, [editing, questions, filter]);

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

  const queueSize = reviewQueue(questions, proposals).length;
  const returnedSize = returnedItems(questions, proposals).length;
  const proposal = editing ? proposals.find((p) => p.targetId === editing.id) : undefined;
  const waiting: Partial<Record<TabId, number>> = {
    quality: reports.filter((r) => !r.resolved).length,
    review: isAdmin ? queueSize : returnedSize,
    orders: orderTotals?.count.PENDING ?? 0,
  };

  const rail = (
    <div className="flex h-full flex-col bg-white px-3.5 py-4">
      <div className="flex h-9 shrink-0 items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Logo size="sm" />
          <span className="rounded-md bg-[#F4F5F7] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
            {ROLE_LABEL[currentUser.role]}
          </span>
        </div>
        <Link
          href="/"
          target="_blank"
          title="Lihat situs publik"
          className="inline-flex size-7.5 items-center justify-center rounded-lg bg-[#F4F5F7] text-[#64748B] transition-colors hover:bg-[#EAECEF] hover:text-[#0F172A]"
        >
          <ExternalLink aria-hidden className="size-3.5" />
        </Link>
      </div>

      <nav aria-label="Menu admin" className="mt-4 flex-1 space-y-3.5 overflow-y-auto pr-0.5">
        {NAV.map((g) => {
          const items = g.items.filter((i) => isAdmin || !ADMIN_ONLY.includes(i.id));
          if (items.length === 0) return null;
          return (
            <div key={g.heading ?? "utama"} className="space-y-0.5">
              {g.heading && (
                <p className="px-2.5 pb-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">
                  {g.heading}
                </p>
              )}
              <ul className="space-y-0.5">
                {items.map(({ id, label, icon: Icon }) => {
                  const active = tab === id;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        aria-current={active ? "page" : undefined}
                        onClick={() => navigate(id)}
                        className={`flex h-8.5 w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-[12.5px] transition-all ${
                          active
                            ? "bg-[#0F172A] font-medium text-white shadow-[0_6px_14px_-10px_rgba(15,23,42,0.5)]"
                            : "font-medium text-[#475569] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
                        }`}
                      >
                        <Icon aria-hidden className="size-3.5 shrink-0" />
                        <span className="flex-1 truncate">{label}</span>
                        {Boolean(waiting[id]) && (
                          <span
                            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                              active ? "bg-white/15 text-white" : "bg-[#FEF2F2] text-[#DC2626]"
                            }`}
                          >
                            {num(waiting[id])}
                            <span className="sr-only"> menunggu</span>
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

      <div className="mt-3 shrink-0 border-t border-black/[0.06] pt-3">
        {mode === "local_preview" && (
          <p className="mb-2 rounded-xl bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-900">
            Mode lokal · data tidak ke produksi
          </p>
        )}
        <button
          type="button"
          onClick={() => setLoggingOut("ask")}
          title="Klik untuk keluar dari akun"
          className="group flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-[#F4F5F7]"
        >
          <UserAvatar name={currentUser.name} avatarUrl={currentUser.avatarUrl} size="sm" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[12px] font-semibold text-[#0F172A]">{currentUser.name}</p>
            <p className="truncate text-[10.5px] text-[#64748B]">{currentUser.email}</p>
          </div>
          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] transition-colors group-hover:bg-white group-hover:text-[#DC2626]">
            <LogOut aria-hidden className="size-3.5" />
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-[#F5F6F8] text-[#0F172A] [--color-line:#EDF0F5]">
      <aside className="sticky top-0 hidden h-dvh w-[238px] shrink-0 border-r border-black/[0.04] bg-white lg:block">{rail}</aside>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" onKeyDown={(e) => e.key === "Escape" && setMenuOpen(false)}>
          <button type="button" aria-label="Tutup menu" className="absolute inset-0 bg-ink/45" onClick={() => setMenuOpen(false)} />
          <div className="relative h-full w-[260px] max-w-[82vw] bg-white shadow-2xl">
            <IconButton label="Tutup menu" className="!absolute top-2.5 right-2" onClick={() => setMenuOpen(false)}>
              <X />
            </IconButton>
            {rail}
          </div>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-[1260px] px-4 pb-14 sm:px-6 lg:px-7">
          {questionId && (editing || questionId === "baru") ? (
            <QuestionEditor
              // Usulan yang baru terkirim menjadi titik awal editor, jadi formulirnya dibuka ulang
              key={`${questionId}:${isAdmin ? "" : (proposal?.id ?? "")}`}
              isAdmin={isAdmin}
              proposal={proposal}
              question={editing ?? null}
              packages={packages}
              prevId={siblings?.prev}
              nextId={siblings?.next}
              position={siblings?.position}
              onOpen={openQuestion}
              onBack={() => navigate("questions")}
              onReview={() => navigate("review")}
              onSaved={(q) => {
                if (!q) return refreshBank();
                setQuestions((prev) => (prev.some((x) => x.id === q.id) ? prev.map((x) => (x.id === q.id ? q : x)) : [q, ...prev]));
                if (questionId === "baru") navigate("questions", q.id, true);
              }}
              notify={notify}
            />
          ) : (
            <>
              <header className="flex flex-wrap items-center justify-between gap-3 px-0.5 pt-4.5 pb-4">
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMenuOpen(true)}
                    aria-label="Buka menu"
                    className="mt-0.5 inline-flex size-8.5 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F172A] shadow-[0_4px_14px_-10px_rgba(15,23,42,0.18)] lg:hidden"
                  >
                    <Menu className="size-4" />
                  </button>
                  <div>
                    {tab === "overview" ? (
                      <>
                        <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-[#0F172A] sm:text-[22px]">
                          Halo, {currentUser.name.split(" ")[0]}
                        </h1>
                        <p className="mt-0.5 text-[12.5px] text-[#64748B]">
                          {isAdmin
                            ? "Pantau performa operasional, transaksi, dan bank soal Portal CPNS."
                            : "Kelola bank soal, tinjauan revisi, dan kualitas paket tryout."}
                        </p>
                      </>
                    ) : (
                      <>
                        <h1 className="text-[19px] font-semibold tracking-[-0.025em] text-[#0F172A] sm:text-[21px]">
                          {LABEL[tab]}
                        </h1>
                        <p className="mt-0.5 text-[12.5px] text-[#64748B]">{DESC[tab]}</p>
                      </>
                    )}
                  </div>
                </div>
                {tab === "overview" && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setImporting(true)}
                      className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-black/[0.08] bg-white px-3 text-[12px] font-medium text-[#0F172A] shadow-[0_2px_8px_-6px_rgba(15,23,42,0.12)] transition-colors hover:bg-[#F8F9FA]"
                    >
                      Impor Soal
                    </button>
                    <button
                      type="button"
                      onClick={() => openQuestion("baru")}
                      className="inline-flex h-8.5 items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 text-[12px] font-medium text-white shadow-[0_8px_18px_-10px_rgba(15,23,42,0.5)] transition-colors hover:bg-[#1E293B]"
                    >
                      + Tulis Soal
                    </button>
                  </div>
                )}
              </header>
              <div>
                {questionId && <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-2.5 text-[13.5px] text-amber-950">Soal {questionId} tidak ada lagi di bank soal.</p>}
                {tab === "overview" && (
                  <Overview
                    isAdmin={isAdmin}
                    questions={questions}
                    packages={packages}
                    reports={reports}
                    reviewCount={queueSize}
                    returnedCount={returnedSize}
                    flagCount={props.initialAnalysis.items.filter((i) => i.verdicts.length > 0).length}
                    users={users}
                    orders={orders}
                    totals={orderTotals}
                    attempts={props.initialAttempts}
                    analytics={props.initialAnalytics}
                    go={(t) => navigate(t)}
                    showQuestions={showQuestions}
                    onImport={() => setImporting(true)}
                    onNewQuestion={() => openQuestion("baru")}
                  />
                )}
                {tab === "questions" && (
                  <QuestionList
                    isAdmin={isAdmin}
                    onRestored={refreshBank}
                    questions={questions}
                    packages={packages}
                    filter={filter}
                    onFilter={setFilter}
                    onOpen={openQuestion}
                    onImport={() => setImporting(true)}
                    onDeleted={(id) => {
                      setQuestions((prev) => prev.filter((q) => q.id !== id));
                      setPackages((prev) => prev.map((p) => ({ ...p, questionIds: p.questionIds.filter((x) => x !== id) })));
                    }}
                    notify={notify}
                  />
                )}
                {tab === "packages" && (
                  <Packages
                    packages={packages}
                    questions={questions}
                    lockedIds={lockedIds}
                    isAdmin={isAdmin}
                    onChange={setPackages}
                    onRestored={refreshBank}
                    notify={notify}
                  />
                )}
                {tab === "quality" && (
                  <Reports reports={reports} questions={questions} onReports={setReports} onOpenQuestion={openQuestion} notify={notify} />
                )}
                {tab === "review" && (
                  <Review
                    isAdmin={isAdmin}
                    questions={questions}
                    proposals={proposals}
                    packages={packages}
                    onOpenQuestion={openQuestion}
                    onDecided={refreshBank}
                    notify={notify}
                  />
                )}
                {tab === "analysis" && <ItemAnalysis initial={props.initialAnalysis} questions={questions} onOpenQuestion={openQuestion} />}
                {tab === "sessions" && <TryoutMonitor notify={notify} />}
                {tab === "orders" && orderTotals && (
                  <Orders
                    orders={orders}
                    totals={orderTotals}
                    onChange={(o, t) => {
                      setOrders(o);
                      setOrderTotals(t);
                    }}
                    onRefresh={refreshOrders}
                    notify={notify}
                  />
                )}
                {tab === "pricing" && (
                  <Pricing
                    products={products}
                    methods={methods}
                    provider={props.paymentProvider}
                    live={props.paymentLiveMode}
                    onProducts={setProducts}
                    onMethods={setMethods}
                    notify={notify}
                  />
                )}
                {tab === "promo" && announcement && <Promo vouchers={vouchers} announcement={announcement} onVouchers={setVouchers} onAnnouncement={setAnnouncement} notify={notify} />}
                {tab === "users" && <UsersView users={users} currentUserId={currentUser.id} onChange={setUsers} notify={notify} />}
                {tab === "analytics" && props.initialAnalytics && <Analytics initial={props.initialAnalytics} notify={notify} />}
                {tab === "seo" && <SeoMonitor notify={notify} />}
                {tab === "formasiRadar" && <FormasiRadar notify={notify} />}
                {tab === "chatInsights" && <ChatInsights notify={notify} />}
                {tab === "emailCenter" && <EmailCenter notify={notify} />}
                {tab === "audit" && <AuditLog initial={props.initialAuditLogs} />}
              </div>
            </>
          )}
        </div>
      </div>

      {importing && <BulkImport isAdmin={isAdmin} questions={questions} onClose={() => setImporting(false)} onImported={refreshBank} notify={notify} />}

      {loggingOut && (
        <ConfirmDialog title="Keluar dari akun?" confirmLabel="Keluar" busy={loggingOut === "busy"} onConfirm={() => void logout()} onClose={() => setLoggingOut(null)}>
          Anda perlu masuk lagi untuk membuka halaman admin.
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
            toast.tone === "error" ? "bg-red-800" : "bg-ink"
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
