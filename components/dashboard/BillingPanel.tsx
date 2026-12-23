import Link from "next/link";
import { ArrowRight, BookOpen, Check, Clock3, Crown, Layers3, ReceiptText, Ticket } from "lucide-react";
import { num } from "@/lib/format";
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

const planIcons = { ECERAN: BookOpen, SKD_INTENSIF: Layers3, ALL_ACCESS: Crown };

function PlanCard({ product }: { product: DashboardProductItem }) {
  const { pricing, tier, name, durationDays, strikePriceIdr, priceIdr, slug, description } = product;
  const { finalPriceIdr, creditIdr, isUpgrade, isCurrentTier, isCurrentOrLower } = pricing;
  const original = isUpgrade ? priceIdr : strikePriceIdr;
  const Icon = planIcons[tier];
  return (
    <article className={`flex min-w-0 flex-col rounded-[20px] bg-white p-4 sm:p-5 ${isCurrentTier ? "ring-2 ring-maroon-500" : "ring-1 ring-slate-200"}`}>
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-maroon-50 text-maroon-600">
          <Icon size={21} aria-hidden />
        </span>
        <div>
          <h3 className="font-semibold leading-snug tracking-tight">{name}</h3>
          <p className="mt-0.5 text-xs text-slate-500">Akses {durationDays} hari</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-baseline gap-x-2 tabular-nums">
        <span className="text-[22px] font-semibold tracking-tight">Rp{num(finalPriceIdr)}</span>
        {!!original && original > finalPriceIdr && <del className="text-xs text-slate-500">Rp{num(original)}</del>}
      </div>
      {isUpgrade && <p className="mt-1 text-xs font-medium text-emerald-700">Potongan paket aktif Rp{num(creditIdr)}</p>}
      <p className="mt-2 text-[13px] leading-5 text-slate-600">{description}</p>
      <ul className="mt-4 flex-1 space-y-2 border-t border-slate-100 pt-4 text-[13px] leading-5">
        {TIER_META[tier].perks.map(perk => (
          <li key={perk} className="flex items-start gap-2">
            <Check size={15} strokeWidth={2.5} aria-hidden className="mt-0.5 shrink-0 text-maroon-600" />{perk}
          </li>
        ))}
      </ul>
      {isCurrentOrLower ? (
        <p className="mt-5 grid min-h-11 place-items-center rounded-xl bg-surface text-sm font-medium text-slate-600">
          {isCurrentTier ? "Paket aktif" : "Sudah termasuk"}
        </p>
      ) : (
        <Link href={`/checkout/${slug}`} className="mt-5 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-maroon-600 px-3 text-sm font-semibold text-white transition-colors hover:bg-maroon-700">
          {isUpgrade ? "Upgrade paket" : "Pilih paket"} <ArrowRight size={16} aria-hidden />
        </Link>
      )}
    </article>
  );
}

function OrderHistory({ userOrders, orderFilter, setOrderFilter, getOrderCheckoutHref }:
  Pick<Props, "userOrders" | "orderFilter" | "setOrderFilter" | "getOrderCheckoutHref">) {
  const visible = userOrders.filter(o => orderFilter === "ALL" || o.status === orderFilter);
  return (
    <section id="riwayat-transaksi" className="scroll-mt-20 rounded-[18px] bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight">Riwayat transaksi <span className="text-sm font-normal text-slate-500">({visible.length})</span></h2>
        <div className="grid w-full grid-cols-[1fr_1fr_1.35fr] gap-1 rounded-xl bg-surface p-1 sm:flex sm:w-auto">
          {([["ALL","Semua"], ["PAID","Lunas"], ["PENDING","Menunggu"]] as const).map(([key,label]) => (
            <button type="button" key={key} onClick={() => setOrderFilter(key)} aria-pressed={orderFilter === key}
              className={`min-h-11 rounded-lg text-xs font-semibold sm:min-h-9 sm:px-4 sm:text-[13px] ${orderFilter === key ? "bg-maroon-600 text-white" : "text-slate-600 hover:bg-maroon-50"}`}>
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
            <button type="button" onClick={() => setOrderFilter("ALL")} className="mt-1 min-h-11 text-sm font-medium text-maroon-600">Lihat semua</button>
          ) : <p className="mt-1 text-[13px] text-slate-500">Pesanan dan status pembayaran akan muncul di sini.</p>}
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
          {visible.map(order => (
            <li key={order.id} className="flex flex-col gap-3 py-4 last:pb-0 md:flex-row md:items-center md:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-maroon-50 text-maroon-600 sm:grid"><ReceiptText size={19} aria-hidden /></span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold">{order.productName}{order.snapshot && ` · ${order.snapshot.product.durationDays} hari`}</h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{fmtDateShort(order.createdAt)} · {order.paymentMethod}</p>
                  <p className="break-all text-xs leading-5 tabular-nums text-slate-500">{order.orderCode}</p>
                  {order.paymentIssue && <p className="mt-1 text-xs text-amber-800">Hubungi admin untuk pemeriksaan pesanan.</p>}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 md:shrink-0 md:justify-end md:gap-4">
                <strong className="text-[15px] font-semibold tabular-nums">Rp{num(order.amountIdr)}</strong>
                <span className={`rounded-lg px-2 py-1 text-xs font-medium ${order.status === "PAID" ? "bg-emerald-50 text-emerald-700" : order.status === "PENDING" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>
                  {statusLabels[order.status]}
                </span>
                {order.status === "PENDING" && (
                  <Link href={getOrderCheckoutHref(order)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-maroon-50 px-4 text-[13px] font-semibold text-maroon-700 hover:bg-maroon-100 max-sm:w-full">
                    {order.paymentIssue ? "Detail pesanan" : "Lanjut bayar"} <ArrowRight size={15} aria-hidden />
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function BillingPanel(props: Props) {
  const { unlockedCount, totalPackages, quota, tierMeta, products, userOrders, setOrderFilter } = props;
  const paid = userOrders.filter(o => o.status === "PAID");
  const pending = userOrders.filter(o => o.status === "PENDING");
  const spent = paid.reduce((sum, order) => sum + order.amountIdr, 0);
  const access = totalPackages ? Math.round(unlockedCount / totalPackages * 100) : 0;
  return (
    <div className="space-y-5 [overflow-wrap:anywhere] sm:space-y-6">
      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr] xl:gap-5">
        <header className="relative isolate flex min-w-0 flex-col justify-center overflow-hidden rounded-[18px] bg-maroon-600 p-5 text-white sm:p-6">
          <div aria-hidden className="absolute -right-24 -bottom-32 -z-10 size-80 rounded-full bg-maroon-500 ring-[26px] ring-white/5" />
          <div className="flex items-center gap-2 text-[13px] font-medium text-maroon-50"><Ticket size={18} aria-hidden /> Paket aktif</div>
          <h1 className="mt-2 text-xl font-semibold tracking-tight sm:text-[24px]">{tierMeta.label}</h1>
          <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-maroon-50">{tierMeta.desc}</p>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <div className="min-w-36 flex-1">
              <p className="text-[13px] font-medium tabular-nums">{unlockedCount} dari {totalPackages} simulasi terbuka</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/25" aria-hidden><div className="h-full rounded-full bg-white" style={{ width: `${access}%` }} /></div>
            </div>
            <Link href="/dashboard?tab=tryout" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-4 text-[13px] font-semibold text-maroon-700 hover:bg-maroon-50 max-sm:w-full">
              Buka tryout <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
          {(quota.SKD || quota.SKB) && (
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 border-t border-white/20 pt-3 text-[13px] text-maroon-50">
              {(["SKD", "SKB"] as const).map(type => {
                const slot = quota[type];
                return slot && <p key={type}>Sisa {type} premium <strong className="text-white">{slot.left}/{slot.total}</strong></p>;
              })}
            </div>
          )}
        </header>

        <section className="flex min-w-0 flex-col justify-between gap-4 rounded-[18px] bg-white p-5 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold tracking-tight sm:text-lg">Ringkasan tagihan</h2>
            <ReceiptText className="text-maroon-600" size={20} aria-hidden />
          </div>
          <div>
            <p className="text-xs text-slate-500">Total pembayaran lunas</p>
            <p className="mt-1 text-[24px] leading-tight font-semibold tracking-tight tabular-nums">Rp{num(spent)}</p>
            <p className="mt-1 text-[13px] text-slate-500">{userOrders.length ? `${paid.length} lunas dari ${userOrders.length} transaksi` : "Belum ada transaksi"}</p>
          </div>
          <a href="#riwayat-transaksi" onClick={() => setOrderFilter(pending.length ? "PENDING" : "ALL")}
            className={`flex min-h-11 items-center gap-2 rounded-xl px-3 text-[13px] font-semibold ${pending.length ? "bg-amber-50 text-amber-900 hover:bg-amber-100" : "bg-maroon-50 text-maroon-700 hover:bg-maroon-100"}`}>
            {pending.length > 0 && <Clock3 size={16} aria-hidden />}
            {pending.length ? `${pending.length} menunggu pembayaran` : "Riwayat transaksi"}
            <ArrowRight className="ml-auto shrink-0" size={16} aria-hidden />
          </a>
        </section>
      </div>
      {pending.length > 0 && <OrderHistory {...props} />}
      {!!products.length && (
        <section>
          <h2 className="text-lg font-semibold tracking-tight sm:text-xl">Paket belajar</h2>
          <p className="mt-1 text-[13px] text-slate-500">Sekali bayar, tanpa perpanjangan otomatis.</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {products.map(product => <PlanCard key={product.id} product={product} />)}
          </div>
        </section>
      )}
      {!pending.length && <OrderHistory {...props} />}
    </div>
  );
}
