"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, CircleCheck, Clock, Copy, TriangleAlert, Wallet } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { num, tanggal, tanggalJam, rupiahRingkas } from "@/lib/format";
import { PAGE_SIZE } from "@/lib/admin/page";
import { useAdminPage } from "./useAdminPage";
import type { adminOrderPage, OrderTotals, ProductSales } from "@/lib/tryout/orders";
import type { SandboxOrder } from "@/lib/tryout/runtime";
import { PageHeader, StatCards, StatusText, TabLabel, type StatusTone } from "./page";
import { ORDER_LABEL } from "./labels";
import type { OrderEvent } from "@/lib/tryout/order-events";
import { Button, buttonClass, callApi, ConfirmDialog, Dialog, Empty, Field, Input, Pagination, Panel, SearchInput, Segmented, Select, type Notify, EMPTY_PROOF, ProofFields, proofReady } from "./ui";

const issues = {
  BUYER_MISSING: "Akun pembeli tidak ditemukan",
  AMOUNT_MISMATCH: "Nominal tidak cocok",
  REFERENCE_MISMATCH: "Referensi tidak cocok",
  UNCONFIRMED: "Pembayaran belum terkonfirmasi",
};

const TONE: Record<SandboxOrder["status"], StatusTone> = { PAID: "green", PENDING: "amber", EXPIRED: "slate", CANCELLED: "slate" };
const COLUMNS = "grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.1fr)_minmax(0,1fr)_100px_110px]";

export function Orders({ notify }: { notify: Notify }) {
  const [status, setStatus] = useState<"ACTIVE" | "ALL" | "REVIEW" | SandboxOrder["status"]>("ACTIVE");
  const [view, setView] = useState<"list" | "stats">("list");
  const [search, setSearch] = useState("");
  const [pageNo, setPageNo] = useState(1);
  const [pending, setPending] = useState<{ order: SandboxOrder; to: "PAID" | "CANCELLED" } | null>(null);
  const [proof, setProof] = useState(EMPTY_PROOF);
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const params = new URLSearchParams({ status, search, from, to, page: String(pageNo) });
  const { data, message, refreshing, reload } = useAdminPage<Awaited<ReturnType<typeof adminOrderPage>> & { totals: OrderTotals; sales: ProductSales[]; avatars: Record<string, string> }>("/api/admin/orders?" + params, "stats");
  if (!data) return message;
  const { orders: rows, review, total, page, pages, totals, sales } = data;
  const all = Object.values(totals.count).reduce((a, n) => a + n, 0);
  const detail = rows.find((o) => o.id === opened);

  const check = async (orderId: string) => {
    setBusy(true);
    try {
      const r = await callApi<{ order: SandboxOrder; totals: OrderTotals }>("/api/admin/orders", "POST", { orderId });
      if (!r.ok) {
        notify(r.error, "error");
        reload();
        return;
      }
      const { order } = r.data;
      reload();
      if (order.paymentIssue) notify(issues[order.paymentIssue], "error");
      else notify(`${order.orderCode} · ${ORDER_LABEL[order.status]}`);
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    if (!pending) return;
    setBusy(true);
    const r = await callApi<{ order: SandboxOrder; totals: OrderTotals }>("/api/admin/orders", "PATCH", {
      orderId: pending.order.id,
      from: pending.order.status,
      status: pending.to,
      ...proof,
    });
    setBusy(false);
    setProof((p) => ({ ...p, password: "" }));
    if (!r.ok) {
      // Dialog tetap terbuka supaya password atau alasan bisa diperbaiki
      notify(r.error, "error");
      return reload();
    }
    reload();
    notify(`Pesanan ${r.data.order.orderCode} sekarang ${ORDER_LABEL[r.data.order.status].toLowerCase()}.`);
    setPending(null);
    setProof(EMPTY_PROOF);
  };

  const paidPct = all ? Math.round((totals.count.PAID * 100) / all) : 0;
  const last30 = totals.daily.reduce((sum, d) => sum + d.revenueIdr, 0);
  const peak = Math.max(1, ...totals.daily.map((d) => d.revenueIdr));
  const pick = (next: typeof status) => {
    setStatus(status === next ? "ACTIVE" : next);
    setView("list");
    setPageNo(1);
  };

  return (
    <div className="mx-auto max-w-[1080px] space-y-6">
      <PageHeader title="Pesanan" desc={review ? `${num(review)} pembayaran perlu ditinjau.` : totals.count.PENDING ? `${num(totals.count.PENDING)} pesanan masih menunggu pembayaran.` : "Tidak ada pembayaran yang tertahan."}>
        <a href="/api/admin/orders/csv" download className={buttonClass("outline")}>Unduh CSV</a>
      </PageHeader>

      <StatCards items={[
        { label: "Pendapatan", value: rupiahRingkas(totals.revenueIdr), note: `${rupiahRingkas(last30)} dalam 30 hari`, icon: Wallet, tone: "green", active: view === "stats", onClick: () => setView(view === "stats" ? "list" : "stats") },
        { label: "Lunas", value: num(totals.count.PAID), note: `${paidPct}% dari semua pesanan`, icon: CircleCheck, tone: "blue", active: status === "PAID", onClick: () => pick("PAID") },
        { label: "Menunggu bayar", value: num(totals.count.PENDING), note: "belum dibayar", icon: Clock, tone: "amber", active: status === "PENDING", onClick: () => pick("PENDING") },
        { label: "Perlu ditinjau", value: num(review), note: "pembayaran janggal", icon: TriangleAlert, tone: "red", active: status === "REVIEW", onClick: () => pick("REVIEW") },
      ]} />

      <Panel>
        <div className="flex flex-wrap items-center gap-2 p-3.5 pb-3 sm:p-4 sm:pb-3">
          <Segmented label="Tampilan" value={view} onChange={setView} options={[
            { value: "list", label: <TabLabel n={num(all)}>Pesanan</TabLabel> },
            { value: "stats", label: "Statistik" },
          ]} />
          {view === "list" && (
            <>
              <SearchInput value={search} onChange={(v) => { setSearch(v); setPageNo(1); }} placeholder="Cari kode, nama, atau paket" className="w-full sm:ml-auto sm:w-64" />
              <div className="grid w-full grid-cols-2 gap-2 pt-1 sm:flex">
                <Select aria-label="Status pesanan" value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPageNo(1); }} className="max-sm:col-span-2 sm:w-60">
                  <option value="ACTIVE">Tanpa yang dibatalkan ({num(all - totals.count.CANCELLED)})</option>
                  <option value="ALL">Semua status ({num(all)})</option>
                  <option value="REVIEW">Perlu ditinjau ({num(review)})</option>
                  <option value="PENDING">Menunggu ({num(totals.count.PENDING)})</option>
                  <option value="PAID">Lunas ({num(totals.count.PAID)})</option>
                  <option value="EXPIRED">Kedaluwarsa ({num(totals.count.EXPIRED)})</option>
                  <option value="CANCELLED">Dibatalkan ({num(totals.count.CANCELLED)})</option>
                </Select>
                <Input type="date" aria-label="Dibuat dari tanggal" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPageNo(1); }} className="sm:w-40" />
                <Input type="date" aria-label="Dibuat sampai tanggal" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPageNo(1); }} className="sm:w-40" />
              </div>
            </>
          )}
        </div>

        {view === "stats" ? (
          <div className="grid gap-x-12 gap-y-7 px-4 pt-3 pb-6 sm:px-5 lg:grid-cols-2">
            <section>
              <h2 className="text-[12.5px] font-semibold text-slate-900">Pendapatan 30 hari</h2>
              <p className="mt-0.5 text-[12px] text-slate-500">Rp{num(last30)} menurut tanggal lunas</p>
              <div className="mt-5 flex h-32 items-end gap-1 border-b border-slate-100">
                {totals.daily.map((d) => (
                  <span key={d.date} title={`${tanggal(d.date)} · Rp${num(d.revenueIdr)}`} className="flex h-full min-w-0 flex-1 items-end">
                    <span className={`w-full rounded-t ${d.revenueIdr ? "bg-maroon-600" : "bg-slate-200"}`} style={{ height: `${d.revenueIdr ? Math.max(6, (d.revenueIdr / peak) * 100) : 1}%` }} />
                  </span>
                ))}
              </div>
              <div className="mt-2 flex justify-between text-[11px] text-slate-500">
                <span>{totals.daily[0] && tanggal(totals.daily[0].date)}</span>
                <span>{totals.daily.length > 0 && tanggal(totals.daily[totals.daily.length - 1].date)}</span>
              </div>
            </section>
            <section>
              <h2 className="text-[12.5px] font-semibold text-slate-900">Penjualan per paket</h2>
              {sales.length === 0 ? <Empty title="Belum ada penjualan" /> : (
                <ul className="mt-2 max-h-64 divide-y divide-slate-100 overflow-y-auto">
                  {sales.map((x) => (
                    <li key={x.name} className="flex items-center gap-4 py-2 text-[12px]">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-slate-900">{x.name}</span>
                        <span className="text-[11.5px] text-slate-500 tabular-nums">{num(x.orders)} pesanan lunas</span>
                      </span>
                      <b className="shrink-0 font-semibold text-slate-900 tabular-nums">Rp{num(x.revenueIdr)}</b>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : <>
        <div className="admin-rows px-3.5 pb-3 sm:px-4" data-stale={refreshing}>{rows.length === 0 ? (
          <Empty title={!all ? "Belum ada pesanan" : "Tidak ada pesanan yang cocok"} />
        ) : (
          <>
            <div className={`grid ${COLUMNS} min-h-8 items-center gap-x-4 rounded-lg bg-surface px-3 text-[11.5px] text-slate-500`}>
              <span>Peserta</span>
              <span className="hidden lg:block">Paket</span>
              <span className="hidden lg:block">Kode</span>
              <span className="max-lg:text-right">Nominal</span>
              <span className="hidden lg:block">Status</span>
            </div>
            <ul className="divide-y divide-slate-100">
              {rows.map((o) => {
                const state = <StatusText tone={TONE[o.status]}>{ORDER_LABEL[o.status]}</StatusText>;
                return (
                  <li key={o.id}>
                    <button type="button" aria-label={`Detail ${o.orderCode}`} onClick={() => setOpened(o.id)} className={`grid w-full ${COLUMNS} items-center gap-x-4 rounded-lg px-3 py-2.5 text-left text-[12px] text-slate-500 hover:bg-surface`}>
                      <span className="flex min-w-0 items-center gap-2.5">
                        <UserAvatar name={o.userName} avatarUrl={data.avatars[o.userEmail.toLowerCase()]} className="size-7!" />
                        <span className="min-w-0">
                          <span className="block truncate text-[12.5px] text-slate-900">{o.userName}</span>
                          <span className="block truncate text-[11.5px] text-slate-500 max-lg:hidden">{o.userEmail}</span>
                          <span className="block truncate text-[11.5px] text-slate-500 lg:hidden">{o.productName}</span>
                        </span>
                      </span>
                      <span className="hidden min-w-0 lg:block">
                        <span className="block truncate text-slate-700">{o.productName}</span>
                        <span className="block truncate text-[11.5px] text-slate-500">{o.paymentMethod}{o.snapshot && ` · ${o.snapshot.product.durationDays} hari`}</span>
                      </span>
                      <span className="hidden min-w-0 lg:block">
                        <span className="block truncate text-slate-700">{o.orderCode}</span>
                        <span className={`block truncate text-[11.5px] ${o.paymentIssue ? "text-amber-700" : "text-slate-500"}`}>{o.paymentIssue ? issues[o.paymentIssue] : tanggalJam(o.createdAt)}</span>
                      </span>
                      <span className="max-lg:text-right">
                        <span className="block text-[12.5px] font-medium text-slate-900 tabular-nums">Rp{num(o.amountIdr)}</span>
                        <span className="text-[11.5px] lg:hidden">{state}</span>
                      </span>
                      <span className="hidden lg:block">{state}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}</div>
        <Pagination page={page} pages={pages} total={total} size={PAGE_SIZE} unit="pesanan" onPage={setPageNo} />
        </>}
      </Panel>

      {detail && !pending && (
        <OrderDetail
          avatarUrl={data.avatars[detail.userEmail.toLowerCase()]}
          order={detail}
          busy={busy}
          notify={notify}
          onClose={() => setOpened(null)}
          onCheck={() => void check(detail.id)}
          onStatus={(to) => setPending({ order: detail, to })}
        />
      )}

      {pending && (
        <ConfirmDialog
          title={pending.to === "PAID" ? "Tandai pesanan lunas?" : "Batalkan pesanan?"}
          confirmLabel={pending.to === "PAID" ? "Tandai lunas" : "Batalkan pesanan"}
          danger={pending.to === "CANCELLED"}
          busy={busy}
          disabled={!proofReady(proof)}
          onConfirm={() => void confirm()}
          onClose={() => { setPending(null); setProof(EMPTY_PROOF); }}
        >
          <p className="font-medium text-slate-900">
            {pending.order.userName} · {pending.order.productName} · Rp{num(pending.order.amountIdr)}
          </p>
          <p className="mt-2">
            {pending.to === "PAID"
              ? "Akses paket langsung aktif untuk peserta ini. Pastikan dananya sudah diterima."
              : pending.order.status === "PAID"
                ? "Akses dari pesanan ini langsung dicabut dan masa aktif pembelian lain dihitung ulang. Uang tidak dikembalikan otomatis, jadi proses pengembalian dananya di BorderPay."
                : "Peserta perlu membuat pesanan baru kalau masih ingin membeli."}
          </p>
          <ProofFields value={proof} onChange={setProof} />
        </ConfirmDialog>
      )}
    </div>
  );
}

function OrderDetail({ order: o, avatarUrl, busy, notify, onClose, onCheck, onStatus }: {
  order: SandboxOrder;
  avatarUrl?: string;
  busy: boolean;
  notify: Notify;
  onClose: () => void;
  onCheck: () => void;
  onStatus: (to: "PAID" | "CANCELLED") => void;
}) {
  const { data, reload } = useAdminPage<{ events: OrderEvent[] }>(`/api/admin/orders/events?code=${encodeURIComponent(o.orderCode)}`);
  const [refunding, setRefunding] = useState(false);
  const [amount, setAmount] = useState("");
  const [proof, setProof] = useState(EMPTY_PROOF);
  const [saving, setSaving] = useState(false);
  const canCheck = !o.adminClosed && (o.status === "PAID" ? o.paymentIssue === "BUYER_MISSING" && o.snapshot?.buyerId
    : (!o.snapshot || o.snapshot.provider === "borderpay"));
  const timeline = [
    { id: "created", createdAt: o.createdAt, title: "Pesanan dibuat", actor: o.userEmail },
    ...(o.paidAt ? [{ id: "paid", createdAt: o.paidAt, title: "Lunas", actor: "" }] : []),
    ...(data?.events ?? []).map((e) => ({
      id: e.id, createdAt: e.createdAt, actor: e.actor,
      title: e.kind === "REFUND" ? `Dana dikembalikan: ${e.detail.replace(/^Rp(\d+)/, (_, n) => `Rp${num(Number(n))}`)}` : e.detail,
    })),
  ].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const days = o.snapshot?.product.durationDays;
  const until = o.status === "PAID" && o.paidAt && days ? new Date(Date.parse(o.paidAt) + days * 86_400_000).toISOString() : null;
  const failed = o.status === "CANCELLED" || o.status === "EXPIRED";
  const steps = [
    { label: "Dibuat", done: true },
    { label: failed ? ORDER_LABEL[o.status] : "Dibayar", done: o.status === "PAID", failed },
    { label: "Akses aktif", done: o.status === "PAID" && o.paymentIssue !== "BUYER_MISSING" },
  ];
  const refunded = (data?.events ?? []).filter((e) => e.kind === "REFUND").reduce((sum, e) => sum + Number(e.detail.match(/^Rp(\d+)/)?.[1] ?? 0), 0);
  const facts: [string, string][] = [
    ["Metode bayar", o.paymentMethod],
    ["Masa akses", days ? `${days} hari` : "Tidak tercatat"],
    ["Dibuat", tanggalJam(o.createdAt)],
    ["Dibayar", o.paidAt ? tanggalJam(o.paidAt) : "Belum"],
    ["Perkiraan akses habis", until ? tanggal(until) : "–"],
    ["Dana dikembalikan", refunded ? `Rp${num(refunded)}` : "Tidak ada"],
  ];

  const refund = async () => {
    setSaving(true);
    const r = await callApi("/api/admin/orders/events", "POST", { orderId: o.id, amount: Number(amount), ...proof });
    setSaving(false);
    if (!r.ok) return notify(r.error, "error");
    notify("Pengembalian dana dicatat.");
    setRefunding(false);
    setProof(EMPTY_PROOF);
    reload();
  };

  return (
    <Dialog
      side
      width="max-w-xl"
      title="Detail pesanan"
      onClose={onClose}
      footer={
        <>
          <span className="mr-auto flex flex-wrap gap-2">
            {(o.status === "PENDING" || o.status === "PAID") && <Button size="sm" variant="ghost" onClick={() => onStatus("CANCELLED")}>Batalkan</Button>}
            {o.paidAt && <Button size="sm" variant="ghost" onClick={() => setRefunding(true)}>Catat pengembalian</Button>}
          </span>
          {canCheck && <Button size="sm" disabled={busy} onClick={onCheck}>{o.status === "PAID" ? "Coba aktivasi" : "Cek pembayaran"}</Button>}
          {o.status !== "PAID" ? <Button size="sm" variant="primary" onClick={() => onStatus("PAID")}>Tandai lunas</Button> : <Button size="sm" onClick={onClose}>Tutup</Button>}
        </>
      }
    >
      <div className="space-y-6">
        <div>
          <div className="flex items-center justify-between gap-3 text-[12px]">
            <span className="min-w-0 truncate text-slate-500">{o.productName}</span>
            <StatusText tone={TONE[o.status]}>{ORDER_LABEL[o.status]}</StatusText>
          </div>
          <p className="mt-1.5 text-[21px] leading-none font-semibold tracking-[-0.03em] text-slate-900 tabular-nums">Rp{num(o.amountIdr)}</p>
          <button type="button" onClick={() => void navigator.clipboard?.writeText(o.orderCode).then(() => notify("Kode pesanan disalin."))}
            className="mt-2.5 inline-flex items-center gap-1.5 text-[12px] text-slate-500 hover:text-slate-900">
            {o.orderCode} <Copy aria-hidden size={13} />
          </button>
        </div>

        <ol className="grid grid-cols-3 gap-2">
          {steps.map((step) => (
            <li key={step.label}>
              <span className={`block h-1 rounded-full ${step.failed ? "bg-slate-400" : step.done ? "bg-maroon-600" : "bg-slate-200"}`} />
              <span className={`mt-1.5 block text-[11.5px] ${step.done || step.failed ? "text-slate-900" : "text-slate-500"}`}>{step.label}</span>
            </li>
          ))}
        </ol>

        {o.paymentIssue && (
          <p className="flex items-center gap-2 rounded-lg bg-amber-50 px-3.5 py-2 text-[12px] font-medium text-amber-950">
            <TriangleAlert aria-hidden className="size-4 shrink-0 text-amber-600" /> {issues[o.paymentIssue]}
          </p>
        )}

        <Link href={`/admin?tab=pengguna&q=${encodeURIComponent(o.userEmail)}`} className="group flex items-center gap-3 rounded-lg border border-slate-200/70 p-3.5 hover:bg-surface">
          <UserAvatar name={o.userName} avatarUrl={avatarUrl} size="md" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12.5px] font-semibold text-slate-900">{o.userName}</span>
            <span className="block truncate text-[11.5px] text-slate-500">{o.userEmail}</span>
          </span>
          <ChevronRight aria-hidden className="size-4 text-slate-300 group-hover:text-maroon-600" />
        </Link>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200/70 bg-slate-100">
          {facts.map(([k, v]) => (
            <div key={k} className="bg-white px-3.5 py-2.5">
              <dt className="text-[11px] text-slate-500">{k}</dt>
              <dd className="mt-0.5 text-[12.5px] text-slate-900 wrap-anywhere">{v}</dd>
            </div>
          ))}
        </dl>

        <section>
          <h3 className="text-[12.5px] font-semibold text-slate-900">Linimasa</h3>
          <ol className="mt-3">
            {timeline.map((t) => (
              <li key={t.id} className="relative border-l border-slate-200 pb-4 pl-4 last:pb-0">
                <span aria-hidden className="absolute top-1.5 -left-[3.5px] size-1.5 rounded-full bg-maroon-600" />
                <p className="text-[12.5px] text-slate-900">{t.title}</p>
                <p className="text-[11px] text-slate-500">{tanggalJam(t.createdAt)}{t.actor && ` · ${t.actor}`}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
      {refunding && (
        <ConfirmDialog title="Catat pengembalian dana" confirmLabel="Catat" busy={saving} disabled={!proofReady(proof) || !Number(amount)}
          onClose={() => { setRefunding(false); setProof(EMPTY_PROOF); }} onConfirm={() => void refund()}>
          <p>Ini hanya catatan. Kembalikan dananya di BorderPay lebih dulu.</p>
          <Field label="Nominal (Rp)" className="mt-3">
            <Input type="number" min={1} max={o.amountIdr} value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
          <ProofFields value={proof} onChange={setProof} />
        </ConfirmDialog>
      )}
    </Dialog>
  );
}
