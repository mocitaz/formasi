"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Copy, Download, TriangleAlert } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { num, tanggal, tanggalJam, rupiahRingkas } from "@/lib/format";
import { PAGE_SIZE } from "@/lib/admin/page";
import { useAdminPage } from "./useAdminPage";
import type { adminOrderPage, OrderTotals, ProductSales } from "@/lib/tryout/orders";
import type { SandboxOrder } from "@/lib/tryout/runtime";
import { heroPrimary, heroSecondary, PageHero } from "./PageHero";
import { ORDER_LABEL, ORDER_TONE } from "./labels";
import type { OrderEvent } from "@/lib/tryout/order-events";
import { Badge, Button, callApi, ConfirmDialog, Dialog, Empty, Field, Input, Pagination, Panel, PanelHeader, SearchInput, Select, type Notify, EMPTY_PROOF, ProofFields, proofReady } from "./ui";

const issues = {
  BUYER_MISSING: "Akun pembeli tidak ditemukan",
  AMOUNT_MISMATCH: "Nominal tidak cocok",
  REFERENCE_MISMATCH: "Referensi tidak cocok",
  UNCONFIRMED: "Pembayaran belum terkonfirmasi",
};

export function Orders({ notify }: { notify: Notify }) {
  const [status, setStatus] = useState<"ACTIVE" | "ALL" | "REVIEW" | SandboxOrder["status"]>("ACTIVE");
  const [search, setSearch] = useState("");
  const [pageNo, setPageNo] = useState(1);
  const [pending, setPending] = useState<{ order: SandboxOrder; to: "PAID" | "CANCELLED" } | null>(null);
  const [proof, setProof] = useState(EMPTY_PROOF);
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const params = new URLSearchParams({ status, search, from, to, page: String(pageNo) });
  const { data, message, refreshing, reload } = useAdminPage<Awaited<ReturnType<typeof adminOrderPage>> & { totals: OrderTotals; sales: ProductSales[]; avatars: Record<string, string> }>("/api/admin/orders?" + params);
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

  const closed = totals.count.CANCELLED + totals.count.EXPIRED;
  const paidPct = all ? Math.round((totals.count.PAID * 100) / all) : 0;
  const last30 = totals.daily.reduce((sum, d) => sum + d.revenueIdr, 0);
  const peak = Math.max(1, ...totals.daily.map((d) => d.revenueIdr));
  const topSale = Math.max(1, ...sales.map((x) => x.revenueIdr));
  const pick = (next: typeof status) => {
    setStatus(status === next ? "ACTIVE" : next);
    setPageNo(1);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHero
        eyebrow="Pesanan"
        title={`${rupiahRingkas(totals.revenueIdr)} pendapatan`}
        detail={review ? `${num(review)} pembayaran perlu ditinjau.` : totals.count.PENDING ? `${num(totals.count.PENDING)} pesanan masih menunggu pembayaran.` : "Tidak ada pembayaran yang tertahan."}
        art="korpri-ngobrol"
        actions={
          <>
            {review > 0 && <button type="button" className={heroPrimary} onClick={() => pick("REVIEW")}><TriangleAlert aria-hidden className="size-4" /> Tinjau pembayaran</button>}
            <a href="/api/admin/orders/csv" download className={review > 0 ? heroSecondary : heroPrimary}><Download aria-hidden className="size-4" /> Unduh CSV</a>
          </>
        }
        stats={[
          { label: "Lunas", value: num(totals.count.PAID), note: `${paidPct}% dari semua pesanan`, active: status === "PAID", onClick: () => pick("PAID") },
          { label: "Menunggu bayar", value: num(totals.count.PENDING), note: "klik untuk melihat", active: status === "PENDING", onClick: () => pick("PENDING") },
          { label: "Perlu ditinjau", value: num(review), note: "pembayaran janggal", warn: review > 0, active: status === "REVIEW", onClick: () => pick("REVIEW") },
          { label: "Tidak jadi", value: num(closed), note: `${num(totals.count.EXPIRED)} lewat · ${num(totals.count.CANCELLED)} batal`, active: status === "CANCELLED", onClick: () => pick("CANCELLED") },
        ]}
      />

      <div className="grid items-stretch gap-4 sm:gap-5 xl:grid-cols-2">
        <Panel className="flex flex-col">
          <PanelHeader title="Pendapatan 30 hari" desc={`Rp${num(last30)} menurut tanggal lunas.`} />
          <div className="flex flex-1 flex-col justify-end px-5 pt-4 pb-4">
            <div className="flex h-36 items-end gap-1 border-b border-slate-100">
              {totals.daily.map((d) => (
                <span key={d.date} title={`${tanggal(d.date)} · Rp${num(d.revenueIdr)}`} className="flex h-full min-w-0 flex-1 items-end">
                  <span className={`w-full rounded-t ${d.revenueIdr ? "bg-maroon-600" : "bg-slate-100"}`} style={{ height: `${d.revenueIdr ? Math.max(6, (d.revenueIdr / peak) * 100) : 3}%` }} />
                </span>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-slate-400">
              <span>{totals.daily[0] && tanggal(totals.daily[0].date)}</span>
              <span>{totals.daily.length > 0 && tanggal(totals.daily[totals.daily.length - 1].date)}</span>
            </div>
          </div>
        </Panel>
        <Panel className="flex flex-col">
          <PanelHeader title="Penjualan per paket" desc="Dari pesanan lunas." />
          {sales.length === 0 ? <Empty title="Belum ada penjualan" /> : (
            <ul className="max-h-[230px] flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
              {sales.map((x) => (
                <li key={x.name}>
                  <span className="flex items-baseline justify-between gap-3 text-[12.5px]">
                    <span className="min-w-0 truncate font-medium text-slate-900">{x.name}</span>
                    <span className="shrink-0 text-slate-500 tabular-nums">{num(x.orders)}× · <b className="font-semibold text-slate-900">Rp{num(x.revenueIdr)}</b></span>
                  </span>
                  <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-maroon-600" style={{ width: `${(x.revenueIdr / topSale) * 100}%` }} /></span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel>
        <div className="space-y-2.5 border-b border-black/[0.05] p-4 sm:px-5">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPageNo(1); }} placeholder="Cari kode, nama, email, atau paket…" />
          <div className="grid gap-2.5 sm:grid-cols-3">
            <Select aria-label="Status pesanan" value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPageNo(1); }}>
              <option value="ACTIVE">Tanpa yang dibatalkan ({num(all - totals.count.CANCELLED)})</option>
              <option value="ALL">Semua status ({num(all)})</option>
              <option value="REVIEW">Perlu ditinjau ({num(review)})</option>
              <option value="PENDING">Menunggu ({num(totals.count.PENDING)})</option>
              <option value="PAID">Lunas ({num(totals.count.PAID)})</option>
              <option value="EXPIRED">Kedaluwarsa ({num(totals.count.EXPIRED)})</option>
              <option value="CANCELLED">Dibatalkan ({num(totals.count.CANCELLED)})</option>
            </Select>
            <Input type="date" aria-label="Dibuat dari tanggal" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPageNo(1); }} />
            <Input type="date" aria-label="Dibuat sampai tanggal" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPageNo(1); }} />
          </div>
        </div>

        <div className="admin-rows" data-stale={refreshing}>{rows.length === 0 ? (
          <Empty title={!all ? "Belum ada pesanan" : "Tidak ada pesanan yang cocok"} />
        ) : (
          <ul className="divide-y divide-black/[0.05]">
            {rows.map((o) => (
              <li key={o.id}>
                <button type="button" aria-label={`Detail ${o.orderCode}`} onClick={() => setOpened(o.id)}
                  className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-3 text-left hover:bg-slate-50 sm:px-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1fr)_7rem_7.5rem_1rem]">
                  <span className="flex min-w-0 items-center gap-3">
                    <UserAvatar name={o.userName} avatarUrl={data.avatars[o.userEmail.toLowerCase()]} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-semibold text-slate-900">{o.userName}</span>
                      <span className="block truncate text-[11.5px] text-slate-500">{o.userEmail}</span>
                    </span>
                  </span>
                  <span className="hidden min-w-0 lg:block">
                    <span className="block truncate text-[12.5px] text-slate-900">{o.productName}</span>
                    <span className="block truncate text-[11.5px] text-slate-500">{o.paymentMethod}{o.snapshot && ` · ${o.snapshot.product.durationDays} hari`}</span>
                  </span>
                  <span className="hidden min-w-0 lg:block">
                    <span className="block truncate font-mono text-[12px] text-slate-700">{o.orderCode}</span>
                    <span className={`block truncate text-[11.5px] ${o.paymentIssue ? "font-medium text-amber-800" : "text-slate-400"}`}>{o.paymentIssue ? issues[o.paymentIssue] : tanggalJam(o.createdAt)}</span>
                  </span>
                  <span className="text-right">
                    <b className="block text-[13px] font-semibold text-slate-900 tabular-nums">Rp{num(o.amountIdr)}</b>
                    <span className="block text-[11px] text-slate-500 lg:hidden">{ORDER_LABEL[o.status]}</span>
                  </span>
                  <span className="hidden justify-self-end lg:block"><Badge tone={ORDER_TONE[o.status]}>{ORDER_LABEL[o.status]}</Badge></span>
                  <ChevronRight aria-hidden className="hidden size-4 text-slate-300 group-hover:text-maroon-600 lg:block" />
                </button>
              </li>
            ))}
          </ul>
        )}</div>
        <Pagination page={page} pages={pages} total={total} size={PAGE_SIZE} unit="pesanan" onPage={setPageNo} />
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
          {o.status !== "PAID" ? <Button size="sm" variant="dark" onClick={() => onStatus("PAID")}>Tandai lunas</Button> : <Button size="sm" variant="dark" onClick={onClose}>Tutup</Button>}
        </>
      }
    >
      <div className="space-y-4">
        <div className="relative overflow-hidden rounded-2xl bg-maroon-800 p-5 text-white">
          <div aria-hidden className="absolute inset-y-0 right-0 w-[40%] bg-maroon-600 [clip-path:polygon(28%_0,100%_0,100%_100%,0_100%)]" />
          <div className="relative">
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 truncate text-[13px] font-medium text-maroon-50">{o.productName}</p>
              <span className="shrink-0 rounded-full bg-black/25 px-2.5 py-0.5 text-[11.5px] font-semibold">{ORDER_LABEL[o.status]}</span>
            </div>
            <p className="mt-1.5 text-[32px] leading-none font-bold tracking-[-0.04em] tabular-nums">Rp{num(o.amountIdr)}</p>
            <button type="button" onClick={() => void navigator.clipboard?.writeText(o.orderCode).then(() => notify("Kode pesanan disalin."))}
              className="mt-3 inline-flex items-center gap-1.5 font-mono text-[12px] text-maroon-50 hover:text-white">
              {o.orderCode} <Copy aria-hidden size={13} />
            </button>
          </div>
        </div>

        <ol className="grid grid-cols-3 gap-2">
          {steps.map((step) => (
            <li key={step.label}>
              <span className={`block h-1.5 rounded-full ${step.failed ? "bg-slate-400" : step.done ? "bg-maroon-600" : "bg-slate-200"}`} />
              <span className={`mt-1.5 block text-[12px] ${step.done || step.failed ? "font-semibold text-slate-900" : "text-slate-400"}`}>{step.label}</span>
            </li>
          ))}
        </ol>

        {o.paymentIssue && (
          <p className="flex items-center gap-2 rounded-2xl bg-amber-50 px-4 py-2.5 text-[12.5px] font-medium text-amber-950">
            <TriangleAlert aria-hidden className="size-4 shrink-0 text-amber-600" /> {issues[o.paymentIssue]}
          </p>
        )}

        <Link href={`/admin?tab=pengguna&q=${encodeURIComponent(o.userEmail)}`} className="group flex items-center gap-3 rounded-2xl border border-black/[0.06] p-3.5 hover:bg-slate-50">
          <UserAvatar name={o.userName} avatarUrl={avatarUrl} size="md" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13.5px] font-semibold text-slate-900">{o.userName}</span>
            <span className="block truncate text-[12px] text-slate-500">{o.userEmail}</span>
          </span>
          <ChevronRight aria-hidden className="size-4 text-slate-300 group-hover:text-maroon-600" />
        </Link>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-slate-100">
          {facts.map(([k, v]) => (
            <div key={k} className="bg-surface px-4 py-3">
              <dt className="text-[11.5px] text-slate-500">{k}</dt>
              <dd className="mt-0.5 text-[13px] font-semibold text-slate-900 wrap-anywhere">{v}</dd>
            </div>
          ))}
        </dl>

        <section>
          <h3 className="text-[13px] font-semibold text-slate-900">Linimasa</h3>
          <ol className="mt-3">
            {timeline.map((t) => (
              <li key={t.id} className="relative border-l border-black/[0.08] pb-4 pl-4 last:pb-0">
                <span aria-hidden className="absolute top-1.5 -left-[3.5px] size-1.5 rounded-full bg-maroon-600" />
                <p className="text-[13px] font-medium text-slate-900">{t.title}</p>
                <p className="text-[11.5px] text-slate-500">{tanggalJam(t.createdAt)}{t.actor && ` · ${t.actor}`}</p>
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
