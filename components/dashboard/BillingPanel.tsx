import Link from "next/link";
import type { DashboardPackageItem, DashboardProductItem, OrderFilter } from "@/components/dashboard/types";
import { TIER_META, fmtDateShort } from "@/components/dashboard/format";
import type { SessionUser } from "@/lib/auth/session";
import type { SandboxOrder } from "@/lib/tryout/runtime";
import { useMemo } from "react";
import { num } from "@/lib/format";
import { ArrowRight, Check, CreditCard } from "lucide-react";

type Props = {
  unlockedCount: number;
  packages: DashboardPackageItem[];
  tierMeta: (typeof TIER_META)[SessionUser["activeTier"]];
  userOrders: SandboxOrder[];
  products: DashboardProductItem[];
  user: SessionUser;
  orderFilter: OrderFilter;
  setOrderFilter: (filter: OrderFilter) => void;
  getOrderCheckoutHref: (order: SandboxOrder) => string;
};

export function BillingPanel({
  unlockedCount, packages, tierMeta, userOrders, products,
  user, orderFilter, setOrderFilter, getOrderCheckoutHref,
}: Props) {
  const totalSpent = useMemo(
    () => userOrders.filter((o) => o.status === "PAID").reduce((sum, o) => sum + o.amountIdr, 0),
    [userOrders],
  );
  const filteredOrders = useMemo(() => {
    if (orderFilter === "ALL") return userOrders;
    return userOrders.filter((o) => o.status === orderFilter);
  }, [userOrders, orderFilter]);

  return (
    <>
      {/* 1. ACTIVE PLAN SUMMARY CARD (Flat Hairline) */}
      <section className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white">
        <div className="grid grid-cols-1 divide-y divide-slate-100 md:grid-cols-[1.4fr_0.6fr] md:divide-x md:divide-y-0">
          <div className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D9488] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                Paket Aktif
              </span>
              <span className="text-[12px] font-medium text-slate-500 tabular-nums">
                {unlockedCount} dari {packages.length} simulasi terbuka
              </span>
            </div>
            <h2 className="mt-2 text-[18px] font-bold tracking-[-0.02em] text-ink sm:text-[20px]">
              {tierMeta.label}
            </h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-slate-500">
              {tierMeta.perks.join(" · ")}
            </p>
            <div className="mt-3.5 flex max-w-xs items-center gap-2.5">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#0D9488] transition-all"
                  style={{
                    width: `${Math.min(100, Math.round((unlockedCount / Math.max(1, packages.length)) * 100))}%`,
                  }}
                />
              </div>
              <span className="text-[11px] font-semibold tabular-nums text-slate-500">
                {Math.min(100, Math.round((unlockedCount / Math.max(1, packages.length)) * 100))}% akses
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 divide-x divide-slate-100 bg-[#FAFBFD]/60">
            <div className="flex flex-col justify-center p-4 sm:p-5">
              <p className="text-[11px] font-medium text-slate-500">Transaksi</p>
              <p className="mt-1 text-[20px] font-bold leading-none tabular-nums text-ink">
                {userOrders.length}
              </p>
              <p className="mt-1 text-[10.5px] text-slate-400">Riwayat tercatat</p>
            </div>
            <div className="flex flex-col justify-center p-4 sm:p-5">
              <p className="text-[11px] font-medium text-slate-500">Total Belanja</p>
              <p className="mt-1 text-[18px] font-bold leading-none tabular-nums text-ink sm:text-[20px]">
                Rp {num(totalSpent)}
              </p>
              <p className="mt-1 text-[10.5px] text-slate-400">Pembayaran lunas</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PILIHAN PAKET BELAJAR (Flat Hairline + Prorated Upgrade Pricing) */}
      {products.length > 0 ? (
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-bold tracking-[-0.015em] text-ink">
                Pilihan Paket Belajar
              </h2>
              <p className="mt-0.5 text-[12px] text-slate-500">
                Sekali bayar tanpa perpanjangan otomatis · Upgrade dari paket aktif cukup bayar selisihnya
              </p>
            </div>
          </div>

          <div className="grid items-stretch gap-3.5 md:grid-cols-3">
            {products.map((prod) => {
              const tierRankMap: Record<SessionUser["activeTier"], number> = {
                FREE: 0,
                ECERAN: 1,
                SKD_INTENSIF: 2,
                ALL_ACCESS: 3,
              };
              const currentRank = tierRankMap[user.activeTier] ?? 0;
              const targetRank = tierRankMap[prod.tier] ?? 0;
              const isCurrent = user.activeTier === prod.tier;
              const isLower = currentRank > targetRank;
              const isPopular = prod.tier === "SKD_INTENSIF";
              const currentProd = products.find((p) => p.tier === user.activeTier);
              const creditIdr =
                currentRank > 0 && targetRank > currentRank && currentProd
                  ? Math.min(currentProd.priceIdr, Math.max(0, prod.priceIdr - 1000))
                  : 0;
              const isUpgrade = creditIdr > 0;
              const displayPrice = Math.max(0, prod.priceIdr - creditIdr);
              const perks = TIER_META[prod.tier].perks;
              const savePct =
                !isUpgrade && prod.strikePriceIdr && prod.strikePriceIdr > prod.priceIdr
                  ? Math.round(((prod.strikePriceIdr - prod.priceIdr) / prod.strikePriceIdr) * 100)
                  : 0;

              return (
                <article
                  key={prod.id}
                  className={`flex h-full flex-col overflow-hidden rounded-[20px] border bg-white transition-colors ${
                    isPopular
                      ? "border-[#DC2626]/55"
                      : "border-slate-200/85 hover:border-slate-300"
                  }`}
                >
                  <div className="p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600">
                        Aktif {prod.durationDays} hari
                      </span>
                      {isCurrent ? (
                        <span className="rounded-full bg-[#0D9488] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                          Sedang Aktif
                        </span>
                      ) : isUpgrade ? (
                        <span className="rounded-full bg-[#0D9488] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                          Harga Upgrade
                        </span>
                      ) : isPopular ? (
                        <span className="rounded-full bg-[#DC2626] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                          Paling Populer
                        </span>
                      ) : savePct > 0 ? (
                        <span className="rounded-full bg-[#2563EB] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                          Hemat {savePct}%
                        </span>
                      ) : null}
                    </div>

                    <h3 className="mt-3 text-[15.5px] font-bold tracking-[-0.015em] text-ink">
                      {prod.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 min-h-[34px] text-[12px] leading-relaxed text-slate-500">
                      {prod.description}
                    </p>

                    <div className="mt-3.5 flex items-baseline gap-2">
                      <span className="text-[24px] font-bold leading-none tracking-[-0.03em] tabular-nums text-ink">
                        Rp {num(displayPrice)}
                      </span>
                      {isUpgrade ? (
                        <span className="text-[12px] tabular-nums text-slate-400 line-through">
                          Rp {num(prod.priceIdr)}
                        </span>
                      ) : prod.strikePriceIdr && prod.strikePriceIdr > prod.priceIdr ? (
                        <span className="text-[12px] tabular-nums text-slate-400 line-through">
                          Rp {num(prod.strikePriceIdr)}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {isUpgrade
                        ? `Potongan Rp ${num(creditIdr)} dari paket aktif`
                        : "Sekali bayar · Akses langsung aktif"}
                    </p>

                    <div className="mt-4">
                      {isCurrent ? (
                        <span className="inline-flex h-9.5 w-full items-center justify-center rounded-xl bg-slate-100 text-[12px] font-semibold text-slate-500">
                          Paket Saat Ini
                        </span>
                      ) : isLower ? (
                        <span className="inline-flex h-9.5 w-full items-center justify-center rounded-xl bg-slate-100 text-[12px] font-semibold text-slate-500">
                          Sudah Tercakup
                        </span>
                      ) : (
                        <Link
                          href={`/checkout/${prod.slug}`}
                          className={`inline-flex h-9.5 w-full items-center justify-center gap-1.5 rounded-xl text-[12.5px] font-semibold transition-colors ${
                            isPopular || isUpgrade
                              ? "bg-[#DC2626] text-white hover:bg-[#B91C1C]"
                              : "bg-[#0F172A] text-white hover:bg-slate-800"
                          }`}
                        >
                          {isUpgrade ? "Upgrade Selisih" : "Pilih Paket"}
                          <ArrowRight aria-hidden className="size-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="flex-1 border-t border-slate-100 bg-[#FAFBFD]/70 p-4 sm:px-5">
                    <ul className="space-y-2 text-[12px] leading-snug text-slate-700">
                      {perks.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-[#0D9488]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* 3. RIWAYAT TRANSAKSI (Flat Hairline) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold tracking-[-0.015em] text-ink">
            Riwayat Transaksi
          </h2>
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/85 bg-white p-1">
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
                className={`h-7.5 rounded-lg px-3 text-[11.5px] font-semibold transition-colors ${
                  orderFilter === key
                    ? "bg-[#0F172A] text-white"
                    : "text-slate-600 hover:bg-[#FAFAFB] hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white">
          {filteredOrders.length === 0 ? (
            <div className="px-6 py-11 text-center">
              <span className="mx-auto inline-flex size-11 items-center justify-center rounded-xl border border-slate-200/80 bg-[#FAFBFD] text-slate-500">
                <CreditCard aria-hidden className="size-5" />
              </span>
              <p className="mt-3 text-[14px] font-bold text-ink">
                {userOrders.length === 0 ? "Belum ada transaksi" : "Tidak ada transaksi pada filter ini"}
              </p>
              <p className="mt-1 text-[12.5px] text-slate-500">
                Riwayat pembayaran paket belajarmu akan tampil otomatis di sini.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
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
                    className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[#FAFAFB] sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-[#FAFBFD] text-slate-700">
                        <CreditCard aria-hidden className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-bold text-ink">
                          {o.productName}{o.snapshot && ` · ${o.snapshot.product.durationDays} hari`}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11.5px] text-slate-500 tabular-nums">
                          <span className="font-semibold text-slate-600">{o.orderCode}</span>
                          <span aria-hidden className="text-slate-300">·</span>
                          <span>{fmtDateShort(o.createdAt)}
                          {o.paymentIssue && <span className="text-amber-800">Hubungi admin untuk pemeriksaan pesanan</span>}</span>
                          <span aria-hidden className="text-slate-300">·</span>
                          <span>{o.paymentMethod}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 sm:justify-end sm:gap-3">
                      <span className="text-[14px] font-bold tabular-nums text-ink">
                        Rp {num(o.amountIdr)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                          o.status === "PAID"
                            ? "bg-[#0D9488] text-white"
                            : o.status === "PENDING"
                              ? "bg-[#D97706] text-white"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {statusLabel}
                      </span>
                      {o.status === "PENDING" && (
                        <Link
                          href={getOrderCheckoutHref(o)}
                          className="inline-flex h-8 items-center gap-1 rounded-xl bg-[#DC2626] px-3.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                        >
                          Bayar <ArrowRight aria-hidden className="size-3" />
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
    </>
  );
}
