"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock3, ReceiptText } from "lucide-react";
import { num } from "@/lib/format";
import { FITUR_SEMUA_PAKET, tierFeatures, type PremiumCounts } from "@/lib/tryout/offer";
import type { PackageQuota } from "@/lib/tryout/quota";
import type { SandboxOrder } from "@/lib/tryout/runtime";
import { TIER_META, fmtDateShort } from "./format";
import type { DashboardProductItem, OrderFilter } from "./types";

type Props = {
  unlockedCount: number;
  totalPackages: number;
  quota: PackageQuota;
  tierMeta: (typeof TIER_META)[keyof typeof TIER_META];
  userOrders: SandboxOrder[];
  products: DashboardProductItem[];
  premium: PremiumCounts;
  /** Diskon 30% pembelian pertama masih bisa dipakai. */
  firstBuyPromo: boolean;
  orderFilter: OrderFilter;
  setOrderFilter: (filter: OrderFilter) => void;
  getOrderCheckoutHref: (order: SandboxOrder) => string;
};

const statusLabels = {
  PAID: "Lunas",
  PENDING: "Menunggu",
  EXPIRED: "Kedaluwarsa",
  CANCELLED: "Dibatalkan",
};

const panel = "rounded-[20px] bg-white shadow-[0_3px_18px_#401a2008]";

function PlanCard({ product, premium }: { product: DashboardProductItem; premium: PremiumCounts }) {
  const { pricing, tier, name, durationDays, strikePriceIdr, priceIdr, slug } = product;
  const { finalPriceIdr, creditIdr, isUpgrade, isCurrentTier, isCurrentOrLower } = pricing;
  const original = isUpgrade ? priceIdr : strikePriceIdr;
  const off = original && original > finalPriceIdr ? Math.round((1 - finalPriceIdr / original) * 100) : 0;
  return (
    <article className={`flex min-w-0 flex-col overflow-hidden ${panel} ${isCurrentTier ? "ring-2 ring-maroon-500" : ""}`}>
      <div className="relative overflow-hidden bg-maroon-800 p-4 text-white sm:p-5">
        <div aria-hidden className="absolute inset-y-0 right-0 w-[44%] bg-maroon-600 [clip-path:polygon(34%_0,100%_0,100%_100%,0_100%)]" />
        <div className="relative">
          <h3 className="text-base leading-snug font-bold tracking-tight">{name}</h3>
          <p className="mt-0.5 text-xs text-maroon-100">Akses {durationDays} hari</p>
          <p className="mt-3 text-[28px] leading-none font-bold tracking-tight tabular-nums">Rp{num(finalPriceIdr)}</p>
          <p className="mt-1.5 min-h-4 text-xs text-maroon-100 tabular-nums">
            {off > 0 && <><del>Rp{num(original!)}</del> · hemat {off}%</>}
          </p>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {isUpgrade && <p className="mb-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">Potongan paket aktif Rp{num(creditIdr)}</p>}
        <ul className="flex-1 space-y-2 text-[13px] leading-5">
          {tierFeatures(tier, premium).map(perk => (
            <li key={perk} className="border-t border-slate-100 pt-2 first:border-t-0 first:pt-0">{perk}</li>
          ))}
        </ul>
        {isCurrentOrLower ? (
          <p className="mt-4 grid min-h-11 lg:min-h-9 place-items-center rounded-full bg-slate-100 text-[13px] font-semibold text-slate-500">
            {isCurrentTier ? "Paket aktif" : "Sudah termasuk"}
          </p>
        ) : (
          <Link href={`/checkout/${slug}`} className="mt-4 flex min-h-11 lg:min-h-9 items-center justify-center rounded-full bg-maroon-600 px-3 text-[13px] font-semibold text-white hover:bg-maroon-700">
            {isUpgrade ? "Upgrade paket" : "Pilih paket"}
          </Link>
        )}
      </div>
    </article>
  );
}

function OrderHistory({ userOrders, orderFilter, setOrderFilter, getOrderCheckoutHref }:
  Pick<Props, "userOrders" | "orderFilter" | "setOrderFilter" | "getOrderCheckoutHref">) {
  const [showAll, setShowAll] = useState(false);
  const visible = userOrders.filter(o => orderFilter === "ALL" || o.status === orderFilter);
  const shown = showAll ? visible : visible.slice(0, 5);
  return (
    <section id="riwayat-transaksi" className={`scroll-mt-20 p-4 sm:p-5 ${panel}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold tracking-tight">Riwayat transaksi <span className="text-sm font-normal text-slate-500">({visible.length})</span></h2>
        <div className="grid w-full grid-cols-3 gap-1 rounded-full bg-slate-100 p-1 sm:flex sm:w-auto">
          {([["ALL","Semua"], ["PAID","Lunas"], ["PENDING","Menunggu"]] as const).map(([key,label]) => (
            <button type="button" key={key} onClick={() => setOrderFilter(key)} aria-pressed={orderFilter === key}
              className={`min-h-11 lg:min-h-9 rounded-full text-xs font-semibold sm:min-h-9 sm:px-4 sm:text-[13px] ${orderFilter === key ? "bg-maroon-600 text-white" : "text-slate-600 hover:bg-maroon-50"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {!visible.length ? (
        <div role="status" className="mt-4 rounded-2xl bg-slate-50 px-4 py-7 text-center">
          <ReceiptText className="mx-auto text-maroon-600" size={24} aria-hidden />
          <h3 className="mt-3 text-sm font-semibold">{userOrders.length ? "Tidak ada transaksi dengan status ini" : "Belum ada transaksi"}</h3>
          {userOrders.length ? (
            <button type="button" onClick={() => setOrderFilter("ALL")} className="mt-1 min-h-11 lg:min-h-9 text-sm font-medium text-maroon-600">Lihat semua</button>
          ) : <p className="mt-1 text-[13px] text-slate-500">Pesanan dan status pembayaran akan muncul di sini.</p>}
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {shown.map(order => (
            <li key={order.id} className="flex flex-col gap-2.5 rounded-2xl bg-slate-50 p-3 md:flex-row md:items-center md:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <span className={`grid size-11 shrink-0 place-items-center rounded-xl text-white ${order.status === "PAID" ? "bg-emerald-600" : order.status === "PENDING" ? "bg-maroon-600" : "bg-slate-400"}`}><ReceiptText size={19} aria-hidden /></span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold">{order.productName}{order.snapshot && ` · ${order.snapshot.product.durationDays} hari`}</h3>
                  <p className="mt-0.5 text-xs leading-5 text-slate-500">{fmtDateShort(order.createdAt)} · {order.paymentMethod}</p>
                  <p className="break-all text-[11px] leading-4 tabular-nums text-slate-400">{order.orderCode}</p>
                  {order.paymentIssue && <p className="mt-1 text-xs text-amber-800">Hubungi admin untuk pemeriksaan pesanan.</p>}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 md:shrink-0 md:justify-end md:gap-4">
                <strong className="text-[15px] font-semibold tabular-nums">Rp{num(order.amountIdr)}</strong>
                <span className={`text-xs font-semibold ${order.status === "PAID" ? "text-emerald-700" : order.status === "PENDING" ? "text-amber-700" : "text-slate-500"}`}>
                  {statusLabels[order.status]}
                </span>
                {order.status === "PENDING" && (
                  <Link href={getOrderCheckoutHref(order)} className="inline-flex min-h-11 lg:min-h-9 items-center justify-center gap-2 rounded-full bg-maroon-600 px-4 text-[13px] font-semibold text-white hover:bg-maroon-700 max-sm:w-full">
                    {order.paymentIssue ? "Detail pesanan" : "Lanjut bayar"} <ArrowRight size={15} aria-hidden />
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {visible.length > 5 && (
        <button type="button" aria-expanded={showAll} onClick={() => setShowAll(v => !v)} className="mt-2 min-h-11 lg:min-h-9 w-full rounded-full text-[13px] font-semibold text-maroon-700 hover:bg-maroon-50">
          {showAll ? "Ringkas" : `Lihat ${visible.length - 5} transaksi lainnya`}
        </button>
      )}
    </section>
  );
}

export function BillingPanel(props: Props) {
  const { unlockedCount, totalPackages, quota, tierMeta, products, premium, firstBuyPromo, userOrders, setOrderFilter } = props;
  const paid = userOrders.filter(o => o.status === "PAID");
  const pending = userOrders.filter(o => o.status === "PENDING");
  const spent = paid.reduce((sum, order) => sum + order.amountIdr, 0);
  const access = totalPackages ? Math.round(unlockedCount / totalPackages * 100) : 0;
  return (
    <div className="space-y-5 [overflow-wrap:anywhere] sm:space-y-6">
      <div className="grid gap-4 sm:gap-6 min-[80rem]:grid-cols-[minmax(0,1fr)_290px]">
        <header className="relative flex min-h-[168px] min-w-0 items-center overflow-hidden rounded-[20px] bg-maroon-800 p-4 text-white sm:p-6">
          <div aria-hidden className="absolute inset-y-0 right-0 w-[44%] bg-maroon-600 [clip-path:polygon(26%_0,100%_0,100%_100%,0_100%)]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hero/peserta-cpns.webp" alt="" className="pointer-events-none absolute right-0 bottom-0 h-[58%] w-[32%] object-contain object-bottom sm:right-4 sm:h-[92%]" />
          <div className="relative w-full min-w-0">
            <p className="text-xs font-medium text-maroon-100">Paket aktif</p>
            <h1 className="mt-1 w-[66%] text-xl leading-tight font-bold tracking-tight sm:text-[22px]">{tierMeta.label}</h1>
            <div className="mt-3 w-[62%] max-w-sm">
              <p className="text-xs text-maroon-50 tabular-nums">{unlockedCount} dari {totalPackages} simulasi terbuka</p>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/20" aria-hidden><div className="h-full rounded-full bg-white" style={{ width: `${access}%` }} /></div>
              {(quota.SKD || quota.SKB) && (
                <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-maroon-100 tabular-nums">
                  {(["SKD", "SKB"] as const).map(type => {
                    const slot = quota[type];
                    return slot && <span key={type}>Sisa {type} premium <strong className="text-white">{slot.left}/{slot.total}</strong></span>;
                  })}
                </p>
              )}
            </div>
            <Link href="/dashboard?tab=tryout" className="mt-3 inline-flex min-h-11 lg:min-h-9 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-semibold text-maroon-700 hover:bg-maroon-50">
              Buka tryout <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
        </header>

        <section className={`flex min-w-0 flex-col justify-between gap-3 p-3 sm:p-5 ${panel}`}>
          <h2 className="text-sm font-semibold tracking-tight max-sm:px-1 sm:text-base">Ringkasan tagihan</h2>
          <div className="text-center">
            <p className="text-[32px] leading-none font-bold tracking-tight text-maroon-700 tabular-nums">Rp{num(spent)}</p>
            <p className="mt-1 text-[11px] text-slate-500">total pembayaran lunas</p>
          </div>
          <dl className="grid grid-cols-3 divide-x divide-slate-100 text-center tabular-nums">
            {([["Lunas", paid.length], ["Menunggu", pending.length], ["Transaksi", userOrders.length]] as const).map(([label, value]) => (
              <div key={label}><dd className="text-lg leading-tight font-bold">{value}</dd><dt className="text-[11px] text-slate-500">{label}</dt></div>
            ))}
          </dl>
          <a href="#riwayat-transaksi" onClick={() => setOrderFilter(pending.length ? "PENDING" : "ALL")}
            className={`flex min-h-11 lg:min-h-9 items-center justify-center gap-2 rounded-full px-3 text-[13px] font-semibold ${pending.length ? "bg-amber-50 text-amber-900 hover:bg-amber-100" : "bg-maroon-50 text-maroon-700 hover:bg-maroon-100"}`}>
            {pending.length > 0 && <Clock3 size={16} aria-hidden />}
            {pending.length ? `${pending.length} menunggu pembayaran` : "Riwayat transaksi"}
            <ArrowRight className="shrink-0" size={16} aria-hidden />
          </a>
        </section>
      </div>
      {pending.length > 0 && <OrderHistory {...props} />}
      {!!products.length && (
        <section>
          <h2 className="text-base font-semibold tracking-tight sm:text-xl">Paket belajar</h2>
          <p className="mt-1 text-[13px] text-slate-500">{FITUR_SEMUA_PAKET}</p>
          {firstBuyPromo && !pending.length && <p className="mt-1 text-[13px] font-semibold text-maroon-700">Diskon 30% pembelian pertama terpasang otomatis di checkout.</p>}
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {products.map(product => <PlanCard key={product.id} product={product} premium={premium} />)}
          </div>
        </section>
      )}
      {!pending.length && <OrderHistory {...props} />}
    </div>
  );
}
