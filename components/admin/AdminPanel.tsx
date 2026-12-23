"use client";

import { useEffect, useCallback, useState, useRef } from "react";
import dynamic from "next/dynamic";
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
import { num } from "@/lib/format";
import { invalidateShortlistAuth } from "@/lib/shortlist";
import type { ManagedUser } from "@/lib/tryout/runtime";
import type { Proposal } from "@/lib/tryout/content";
import type { TryoutPackage } from "@/lib/tryout/taxonomy";
import type { panelData } from "@/lib/admin/panel";
import { EMPTY_FILTER, type questionPage, type QuestionFilter } from "@/lib/admin/questions";
import { useAdminPage } from "./useAdminPage";
import { CATEGORIES, STATUS_LABEL, ROLE_LABEL } from "./labels";
import { Overview } from "./Overview";
import { QuestionList } from "./QuestionList";
import { returnedItems, Review, reviewQueue } from "./Review";
import { ADMIN_ONLY, TAB_SLUG, type TabId } from "./tabs";
import { callApi, ConfirmDialog, type Notify } from "./ui";

const Analytics = dynamic(() => import("./Analytics").then(m => m.Analytics));
const AuditLog = dynamic(() => import("./AuditLog").then(m => m.AuditLog));
const BulkImport = dynamic(() => import("./BulkImport").then(m => m.BulkImport));
const ChatInsights = dynamic(() => import("./ChatInsights").then(m => m.ChatInsights));
const EmailCenter = dynamic(() => import("./EmailCenter").then(m => m.EmailCenter));
const FormasiRadar = dynamic(() => import("./FormasiRadar").then(m => m.FormasiRadar));
const ItemAnalysis = dynamic(() => import("./ItemAnalysis").then(m => m.ItemAnalysis));
const Orders = dynamic(() => import("./Orders").then(m => m.Orders));
const Packages = dynamic(() => import("./Packages").then(m => m.Packages));
const Pricing = dynamic(() => import("./Pricing").then(m => m.Pricing));
const Promo = dynamic(() => import("./Promo").then(m => m.Promo));
const QuestionEditor = dynamic(() => import("./QuestionEditor").then(m => m.QuestionEditor));
const Reports = dynamic(() => import("./Reports").then(m => m.Reports));
const SeoMonitor = dynamic(() => import("./SeoMonitor").then(m => m.SeoMonitor));
const TryoutMonitor = dynamic(() => import("./TryoutMonitor").then(m => m.TryoutMonitor));
const UsersView = dynamic(() => import("./Users").then(m => m.UsersView));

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
  const { mode, currentUser, tab, data } = props;
  const isAdmin = currentUser.role === "ADMIN";
  const router = useRouter();
  const params = useSearchParams();
  const questionId = tab === "questions" ? params.get("id") : null;

  const [products, setProducts] = useState(data.pricing?.products ?? []);
  const [methods, setMethods] = useState(data.pricing?.methods ?? []);
  const [vouchers, setVouchers] = useState(data.promo?.vouchers ?? []);
  const [announcement, setAnnouncement] = useState(data.promo?.announcement);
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

  const navigate = (next: TabId, id?: string, replace = false, extra = "") => {
    const url = next === "overview" ? "/admin" : `/admin?tab=${TAB_SLUG[next]}${id ? `&id=${encodeURIComponent(id)}` : ""}${extra}`;
    // Daftar dan editor berbagi filter. Tab lain meminta data baru dari Server Component.
    if (next === tab && tab === "questions") {
      window.history[replace ? "replaceState" : "pushState"](null, "", url);
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (next === tab) router.refresh();
    else router.push(url);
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

  const rail = (
    <div className="flex h-full flex-col bg-white px-3.5 py-4">
      <div className="flex h-9 shrink-0 items-center justify-between px-1 max-lg:pr-11">
        <div className="flex items-center gap-2">
          <Logo size="sm" />
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
            {ROLE_LABEL[currentUser.role]}
          </span>
        </div>
        <Link
          href="/"
          target="_blank"
          title="Lihat situs publik"
          className="inline-flex size-7.5 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-900"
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
                <p className="px-2.5 pb-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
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
                        className={`flex h-11 lg:h-8.5 w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-[12.5px] transition-all ${
                          active
                            ? "bg-maroon-600 font-medium text-white shadow-[0_6px_14px_-10px_rgba(15,23,42,0.5)]"
                            : "font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                      >
                        <Icon aria-hidden className="size-3.5 shrink-0" />
                        <span className="flex-1 truncate">{label}</span>
                        {Boolean(waiting[id]) && (
                          <span
                            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                              active ? "bg-white/15 text-white" : "bg-maroon-50 text-maroon-600"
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
          className="group flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-slate-100"
        >
          <UserAvatar name={currentUser.name} avatarUrl={currentUser.avatarUrl} size="sm" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[12px] font-semibold text-slate-900">{currentUser.name}</p>
            <p className="truncate text-[10.5px] text-slate-500">{currentUser.email}</p>
          </div>
          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors group-hover:bg-white group-hover:text-maroon-600">
            <LogOut aria-hidden className="size-3.5" />
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-surface text-slate-900">
      <aside className="sticky top-0 hidden h-dvh w-[238px] shrink-0 border-r border-black/[0.04] bg-white lg:block">{rail}</aside>

      <dialog ref={drawer} aria-label="Navigasi admin" className="mobile-drawer"
        onClick={event => { if (event.target === event.currentTarget) drawer.current?.close(); }}>
        <div className="relative h-full w-[282px] max-w-[90vw] shadow-xl">
          <button type="button" aria-label="Tutup menu" className="absolute right-2 top-[calc(.75rem+env(safe-area-inset-top))] grid size-11 place-items-center rounded-xl hover:bg-maroon-50" onClick={() => drawer.current?.close()}>
            <X size={18} />
          </button>
          {rail}
        </div>
      </dialog>

      <div className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-[1260px] px-4 pb-14 sm:px-6 lg:px-7">
          {questionId && bank.message ? bank.message : questionId && (editing || questionId === "baru") ? (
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
              <header className="flex flex-wrap items-center justify-between gap-3 px-0.5 pt-4.5 pb-4">
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => drawer.current?.showModal()}
                    aria-label="Buka menu"
                    className="mt-0.5 inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-slate-900 shadow-[0_4px_14px_-10px_rgba(15,23,42,0.18)] lg:hidden"
                  >
                    <Menu className="size-4" />
                  </button>
                  <div>
                    {tab === "overview" ? (
                      <>
                        <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-slate-900 sm:text-[22px]">
                          Halo, {currentUser.name.split(" ")[0]}
                        </h1>
                        <p className="mt-0.5 text-[12.5px] text-slate-500">
                          {isAdmin
                            ? "Pantau performa operasional, transaksi, dan bank soal Portal CPNS."
                            : "Kelola bank soal, tinjauan revisi, dan kualitas paket tryout."}
                        </p>
                      </>
                    ) : (
                      <>
                        <h1 className="text-[19px] font-semibold tracking-[-0.025em] text-slate-900 sm:text-[21px]">
                          {LABEL[tab]}
                        </h1>
                        <p className="mt-0.5 text-[12.5px] text-slate-500">{DESC[tab]}</p>
                      </>
                    )}
                  </div>
                </div>
                {tab === "overview" && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={openImport}
                      className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-black/[0.08] bg-white px-3 text-[12px] font-medium text-slate-900 shadow-[0_2px_8px_-6px_rgba(15,23,42,0.12)] transition-colors hover:bg-slate-50"
                    >
                      Impor Soal
                    </button>
                    <button
                      type="button"
                      onClick={() => openQuestion("baru")}
                      className="inline-flex h-8.5 items-center gap-1.5 rounded-xl bg-maroon-600 px-3.5 text-[12px] font-medium text-white shadow-[0_8px_18px_-10px_rgba(15,23,42,0.5)] transition-colors hover:bg-maroon-700"
                    >
                      + Tulis Soal
                    </button>
                  </div>
                )}
              </header>
              <div>
                {questionId && <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-2.5 text-[13.5px] text-amber-950">Soal {questionId} tidak ada lagi di bank soal.</p>}
                {data.summary && (
                  <Overview isAdmin={isAdmin} summary={data.summary}
                    go={(t) => navigate(t)}
                    showQuestions={showQuestions}
                    onImport={openImport}
                    onNewQuestion={() => openQuestion("baru")}
                  />
                )}
                {tab === "questions" && (bank.data && !questionId && !bank.data.result.siblings ? (
                  <QuestionList
                    isAdmin={isAdmin} result={bank.data.result} packages={bank.data.packages}
                    message={bank.message} filter={filter} onFilter={setFilter} onOpen={openQuestion}
                    onImport={openImport} onDeleted={refreshBank} onRestored={refreshBank} notify={notify}
                  />
                ) : bank.message ?? <button onClick={() => navigate("questions")}>Kembali ke daftar soal</button>)}
                {data.catalog && (
                  <Packages packages={data.catalog.packages} questions={data.catalog.items}
                    lockedIds={data.catalog.lockedQuestionIds ?? []} isAdmin={isAdmin}
                    onChange={refreshBank} onRestored={refreshBank} notify={notify} />
                )}
                {data.quality && (
                  <Reports reports={reports} questions={data.quality.questions} onReports={setReports} onOpenQuestion={openQuestion} notify={notify} />
                )}
                {data.review && (
                  <Review isAdmin={isAdmin} {...data.review} onOpenQuestion={openQuestion} onDecided={refreshBank} notify={notify} />
                )}
                {data.analysis && <ItemAnalysis initial={data.analysis} questions={data.items} onOpenQuestion={openQuestion} />}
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
                {tab === "promo" && announcement && <Promo vouchers={vouchers} announcement={announcement} onVouchers={setVouchers} onAnnouncement={setAnnouncement} notify={notify} />}
                {tab === "users" && <UsersView currentUserId={currentUser.id} notify={notify} />}
                {tab === "analytics" && data.analytics && <Analytics initial={data.analytics} notify={notify} />}
                {tab === "seo" && <SeoMonitor notify={notify} />}
                {tab === "formasiRadar" && <FormasiRadar notify={notify} />}
                {tab === "chatInsights" && <ChatInsights notify={notify} />}
                {tab === "emailCenter" && <EmailCenter notify={notify} />}
                {tab === "audit" && <AuditLog initial={data.auditLogs ?? []} />}
              </div>
            </>
          )}
        </div>
      </div>

      {importIds && <BulkImport isAdmin={isAdmin} questions={importIds} onClose={() => setImportIds(null)} onImported={refreshBank} notify={notify} />}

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
