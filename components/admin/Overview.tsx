"use client";

import { BookOpen, ChartNoAxesColumn, ChevronRight, CircleCheck, ClipboardCheck, Flag, Layers, PenLine, Receipt, Tag, Upload, Users, Wallet, type LucideIcon } from "lucide-react";
import type { VisitorAnalyticsSummary } from "@/lib/analytics/store";
import { num, relatif } from "@/lib/format";
import type { OrderTotals } from "@/lib/tryout/orders";
import type { AttemptRecord, ManagedUser, SandboxOrder } from "@/lib/tryout/runtime";
import type { BankQuestion, TryoutPackage } from "@/lib/tryout/taxonomy";
import { DailyChart } from "./Analytics";
import { Figures, type Figure } from "./Figures";
import { CATEGORIES, ORDER_LABEL, ORDER_TONE } from "./labels";
import { describePackage } from "./Packages";
import type { QuestionFilter } from "./QuestionList";
import type { QuestionReport } from "./Reports";
import type { TabId } from "./tabs";
import { Badge, Button, Empty, Panel, PanelHeader } from "./ui";

export function Overview({
  isAdmin,
  questions,
  packages,
  reports,
  reviewCount,
  returnedCount,
  flagCount,
  users,
  orders,
  totals,
  attempts,
  analytics,
  go,
  showQuestions,
  onImport,
  onNewQuestion,
}: {
  isAdmin: boolean;
  questions: BankQuestion[];
  packages: TryoutPackage[];
  reports: QuestionReport[];
  reviewCount: number;
  returnedCount: number;
  flagCount: number;
  users: ManagedUser[];
  orders: SandboxOrder[];
  totals: OrderTotals | null;
  attempts: AttemptRecord[];
  analytics: VisitorAnalyticsSummary | null;
  go: (tab: TabId) => void;
  showQuestions: (f: Partial<QuestionFilter>) => void;
  onImport: () => void;
  onNewQuestion: () => void;
}) {
  const count = (status: BankQuestion["status"]) => questions.filter((q) => q.status === status).length;
  const byId = new Map(questions.map((q) => [q.id, q]));
  const openReports = reports.filter((r) => !r.resolved).length;
  const brokenPackages = packages.filter((p) => p.status === "PUBLISHED" && describePackage(p, byId).problems.length > 0).length;

  const todo = [
    { n: openReports, label: "laporan soal dari peserta belum ditinjau", act: () => go("quality") },
    ...(isAdmin
      ? [
          { n: reviewCount, label: "kiriman editor menunggu persetujuan", act: () => go("review") },
          { n: totals?.count.PENDING ?? 0, label: "pesanan menunggu pembayaran", act: () => go("orders") },
        ]
      : [{ n: returnedCount, label: "soal dikembalikan admin untuk diperbaiki", act: () => go("review") }]),
    { n: brokenPackages, label: "paket tayang perlu diperiksa isinya", act: () => go("packages") },
    { n: flagCount, label: "soal dengan hasil janggal", act: () => go("analysis") },
    { n: count("DRAFT"), label: "soal masih draf", act: () => showQuestions({ status: "DRAFT" }) },
  ].filter((t) => t.n > 0);

  const live = { label: "Soal tayang", value: num(count("PUBLISHED")), note: `dari ${num(questions.length)} soal`, icon: BookOpen, onClick: () => go("questions") };
  const figures: Figure[] = isAdmin
    ? [
        {
          label: "Pendapatan",
          value: `Rp${num(totals?.revenueIdr ?? 0)}`,
          note: `${num(totals?.count.PAID ?? 0)} pesanan lunas`,
          icon: Wallet,
          trend: totals?.daily.map((d) => d.revenueIdr),
          trendLabel: "Pendapatan 14 hari terakhir",
          onClick: () => go("orders"),
        },
        {
          label: "Peserta",
          value: num(users.filter((u) => u.role === "USER").length),
          note: `${num(users.filter((u) => u.role === "USER" && u.activeTier !== "FREE").length)} berbayar`,
          icon: Users,
          onClick: () => go("users"),
        },
        {
          label: "Pengunjung hari ini",
          value: num(analytics?.todayUnique ?? 0),
          note: `${num(analytics?.last7dUnique ?? 0)} dalam 7 hari`,
          icon: ChartNoAxesColumn,
          trend: analytics?.daily.map((d) => d.uniqueVisitors),
          trendLabel: "Pengunjung 14 hari terakhir",
          onClick: () => go("analytics"),
        },
        live,
      ]
    : [
        live,
        { label: "Menunggu admin", value: num(reviewCount), note: "soal dan usulan", icon: ClipboardCheck, onClick: () => go("review") },
        { label: "Paket tayang", value: num(packages.filter((p) => p.status === "PUBLISHED").length), note: `dari ${num(packages.length)} paket`, icon: Layers, onClick: () => go("packages") },
        { label: "Laporan selesai", value: num(reports.length - openReports), note: `dari ${num(reports.length)} laporan`, icon: Flag, onClick: () => go("quality") },
      ];

  const actions: { label: string; icon: LucideIcon; act: () => void }[] = [
    { label: "Tulis soal", icon: PenLine, act: onNewQuestion },
    { label: "Impor soal", icon: Upload, act: onImport },
    { label: "Tinjauan", icon: ClipboardCheck, act: () => go("review") },
    ...(isAdmin
      ? [
          { label: "Paket", icon: Layers, act: () => go("packages") },
          { label: "Pesanan", icon: Receipt, act: () => go("orders") },
          { label: "Promo", icon: Tag, act: () => go("promo") },
        ]
      : [
          { label: "Paket", icon: Layers, act: () => go("packages") },
          { label: "Laporan", icon: Flag, act: () => go("quality") },
          { label: "Analisis", icon: ChartNoAxesColumn, act: () => go("analysis") },
        ]),
  ];

  return (
    <div className="space-y-5">
      <Figures items={figures} />

      <div className="grid items-stretch gap-5 xl:grid-cols-[1.7fr_1fr]">
      <Panel>
        <PanelHeader title="Perlu dikerjakan" />
        {todo.length === 0 ? (
          <p className="flex items-center gap-2 px-5 py-5 text-sm text-ink">
            <CircleCheck aria-hidden className="size-4.5 text-emerald-700" /> Tidak ada yang menunggu.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {todo.map((t) => (
              <li key={t.label}>
                <button type="button" onClick={t.act} className="flex w-full items-center gap-3 px-5 py-3 text-left text-sm text-ink hover:bg-surface">
                  <span className="min-w-8 font-semibold tabular-nums">{num(t.n)}</span>
                  <span className="flex-1">{t.label}</span>
                  <ChevronRight aria-hidden className="size-4 text-slate-400" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
        <Panel>
          <PanelHeader title="Aksi cepat" />
          <div className="grid grid-cols-3 gap-y-5 px-4 py-5">
            {actions.map(({ label, icon: Icon, act }) => (
              <button key={label} type="button" onClick={act} className="group flex flex-col items-center gap-1.5">
                <span className="inline-flex size-11 items-center justify-center rounded-full bg-[#F3F5F9] text-[#0F172A] transition-colors group-hover:bg-[#DC2626] group-hover:text-white">
                  <Icon aria-hidden className="size-4" />
                </span>
                <span className="text-[12px] font-medium text-[#334155]">{label}</span>
              </button>
            ))}
          </div>
        </Panel>
      </div>

      {analytics && (
        <Panel>
          <PanelHeader
            title="Pengunjung harian"
            action={
              <Button variant="ghost" size="sm" onClick={() => go("analytics")}>
                Lihat rinciannya
              </Button>
            }
          />
          <DailyChart data={analytics} metric="unique" />
        </Panel>
      )}

      <div className={`grid items-start gap-5 ${isAdmin ? "xl:grid-cols-2" : ""}`}>
        {isAdmin ? (
          <Panel>
            <PanelHeader
              title="Pesanan terbaru"
              action={
                <Button variant="ghost" size="sm" onClick={() => go("orders")}>
                  Semua pesanan
                </Button>
              }
            />
            {orders.length === 0 ? (
              <Empty title="Belum ada pesanan" />
            ) : (
              <ul className="divide-y divide-line">
                {orders.slice(0, 6).map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm text-ink">{o.userName}</p>
                      <p className="truncate text-[13px] text-muted" suppressHydrationWarning>
                        {o.productName} · {relatif(o.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="text-sm text-ink tabular-nums">Rp{num(o.amountIdr)}</span>
                      <Badge tone={ORDER_TONE[o.status]}>{ORDER_LABEL[o.status]}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        ) : (
          <Panel>
            <PanelHeader title="Isi bank soal" />
            <ul className="divide-y divide-line">
              {CATEGORIES.map((c) => {
                const items = questions.filter((q) => q.category === c);
                return (
                  <li key={c}>
                    <button type="button" onClick={() => showQuestions({ category: c })} className="flex w-full justify-between px-5 py-3 text-sm text-ink hover:bg-surface">
                      <span>{c}</span>
                      <span className="text-muted tabular-nums">
                        <span className="text-ink">{num(items.filter((q) => q.status === "PUBLISHED").length)}</span> tayang dari {num(items.length)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Panel>
        )}
        {isAdmin && (
        <Panel>
          <PanelHeader title="Hasil tryout terbaru" />
          {attempts.length === 0 ? (
            <Empty title="Belum ada tryout yang selesai" />
          ) : (
            <ul className="divide-y divide-line">
              {attempts.slice(0, 6).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-ink">{a.userName}</p>
                    <p className="truncate text-[13px] text-muted tabular-nums">
                      {a.examType === "SKB" ? a.packageTitle : `TWK ${a.scoreTwk} · TIU ${a.scoreTiu} · TKP ${a.scoreTkp}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-sm font-semibold text-ink tabular-nums">{a.scoreTotal}</span>
                    {a.examType !== "SKB" && <Badge tone={a.passedPg ? "green" : "neutral"}>{a.passedPg ? "Lolos ambang batas" : "Belum lolos"}</Badge>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        )}
      </div>
    </div>
  );
}
