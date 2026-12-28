"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { ArrowLeft, Check, Copy, ExternalLink, Loader2, RefreshCw, X } from "lucide-react";
import type { AdminProduct } from "@/lib/tryout/bank";
import type { SandboxOrder } from "@/lib/tryout/runtime";
import type { UpgradePricing } from "@/lib/tryout/upgrade";
import type {
  BorderPayPaymentResult,
  CheckoutPaymentOption,
  PaymentProviderName,
} from "@/lib/payment/adapter";
import { copyText } from "@/lib/copy-text";
import { num } from "@/lib/format";
import { Logo } from "./Logo";
import { PaymentBrandLogo } from "./PaymentLogos";

/** Data URL diurai langsung (tanpa fetch) agar izin ketukan untuk navigator.share tidak hangus. */
async function saveQrViaShare(dataUrl: string, name: string) {
  const bytes = Uint8Array.from(atob(dataUrl.split(",")[1]), (c) => c.charCodeAt(0));
  try {
    await navigator.share({ files: [new File([bytes], name, { type: "image/png" })] });
  } catch (e) {
    if ((e as Error).name === "AbortError") return; // pengguna menutup lembar Bagikan
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = name;
    a.click();
  }
}

type MethodTab = "qris" | "va" | "ewallet";

export function SandboxCheckoutClient({
  product: catalogProduct,
  canReorder = true,
  methods,
  paymentProvider = "sandbox",
  initialOrder = null,
  initialOrderCode = null,
  defaultUser,
  upgradePricing: catalogPricing = null,
  initialVoucher = null,
}: {
  product: AdminProduct;
  canReorder?: boolean;
  methods: CheckoutPaymentOption[];
  paymentProvider?: PaymentProviderName;
  initialOrder?: SandboxOrder | null;
  initialOrderCode?: string | null;
  defaultUser: { name: string; email: string; avatarUrl?: string | null } | null;
  upgradePricing?: UpgradePricing | null;
  /** Diskon pembelian pertama, sudah diperiksa server, jadi langsung terpasang. */
  initialVoucher?: { code: string; discountIdr: number; finalIdr: number } | null;
}) {
  const router = useRouter();


  const qrisMethods = methods.filter((m) => m.group === "qris");
  const vaMethods = methods.filter((m) => m.group === "va");
  const ewalletMethods = methods.filter((m) => m.group === "ewallet");

  const firstEnabled = methods.find((m) => m.enabled) ?? methods[0];
  const [activeTab, setActiveTab] = useState<MethodTab>(firstEnabled?.group ?? "qris");
  const [selectedMethod, setSelectedMethod] = useState<string>(firstEnabled?.code ?? "QRIS");
  const selectedMethodObj = methods.find((m) => m.code === selectedMethod);

  const [customerPhone, setCustomerPhone] = useState("");
  const [voucherOpen, setVoucherOpen] = useState(false);
  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; discountIdr: number; finalIdr: number } | null>(initialVoucher);
  const [voucherErr, setVoucherErr] = useState<string | null>(null);

  const [order, setOrder] = useState<SandboxOrder | null>(initialOrder);
  const provider = order?.snapshot?.provider ?? paymentProvider;
  const isBorderPay = provider === "borderpay";
  const isSandbox = provider === "sandbox";
  const product = order?.snapshot?.product ?? (order
    ? { ...catalogProduct, name: order.productName, tier: order.tier, priceIdr: order.amountIdr, strikePriceIdr: undefined, description: "" }
    : catalogProduct);
  const upgradePricing = order ? order.snapshot?.pricing : catalogPricing;
  const [bpPayment, setBpPayment] = useState<BorderPayPaymentResult | null>(() => {
    const pd = initialOrder?.paymentData;
    if (!initialOrder || !pd) return null;
    return {
      referenceId: initialOrder.orderCode,
      status: initialOrder.status.toLowerCase(),
      amount: initialOrder.amountIdr,
      customerPays: pd.customerPays ?? initialOrder.amountIdr,
      fee: 0,
      feeBorneBy: null,
      payUrl: pd.payUrl ?? null,
      qrString: pd.qrString ?? null,
      vaNumber: pd.vaNumber ?? null,
      vaBank: pd.vaBank ?? null,
      checkoutUrl: pd.checkoutUrl ?? null,
      expiresAt: pd.expiresAt ?? null,
    };
  });
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [shareQr, setShareQr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [initialSyncing, setInitialSyncing] = useState(Boolean(initialOrderCode && !initialOrder));
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [remainingLabel, setRemainingLabel] = useState<string | null>(null);

  const buyerName = defaultUser?.name ?? "Peserta Portal CPNS";
  const buyerEmail = defaultUser?.email ?? "peserta@portalcpns.com";
  const baseCheckoutPrice = upgradePricing?.isUpgrade ? upgradePricing.finalPriceIdr : product.priceIdr;
  const effectivePrice = order?.amountIdr ?? appliedVoucher?.finalIdr ?? baseCheckoutPrice;
  const fee = Math.max(0, (order?.paymentData?.customerPays ?? bpPayment?.customerPays ?? effectivePrice) - effectivePrice);

  const restartCheckout = () => {
    window.location.replace(canReorder ? `/checkout/${encodeURIComponent(catalogProduct.slug)}` : "/paket");
  };

  const switchTab = (next: MethodTab) => {
    setActiveTab(next);
    setErr(null);
    const groupList = next === "qris" ? qrisMethods : next === "va" ? vaMethods : ewalletMethods;
    const firstInGroup = groupList.find((m) => m.enabled);
    if (firstInGroup) {
      setSelectedMethod(firstInGroup.code);
    }
  };

  const syncOrderStatus = useCallback(
    async (orderCode: string, silent = false) => {
      if (!silent) setCheckingStatus(true);
      try {
        const res = await fetch(`/api/checkout/status?orderCode=${encodeURIComponent(orderCode)}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          if (!silent) setErr((await res.json()).error ?? "Gagal mengecek pembayaran.");
          return;
        }
        const d = (await res.json()) as { order?: SandboxOrder };
        if (d.order) {
          setOrder(d.order);
          if (d.order.paymentData) {
            const pd = d.order.paymentData;
            setBpPayment((prev) => ({
              referenceId: d.order!.orderCode,
              status: d.order!.status.toLowerCase(),
              amount: d.order!.amountIdr,
              customerPays: pd.customerPays ?? prev?.customerPays ?? d.order!.amountIdr,
              fee: prev?.fee ?? 0,
              feeBorneBy: prev?.feeBorneBy ?? null,
              payUrl: pd.payUrl ?? prev?.payUrl ?? null,
              qrString: pd.qrString ?? prev?.qrString ?? null,
              vaNumber: pd.vaNumber ?? prev?.vaNumber ?? null,
              vaBank: pd.vaBank ?? prev?.vaBank ?? null,
              checkoutUrl: pd.checkoutUrl ?? prev?.checkoutUrl ?? null,
              expiresAt: pd.expiresAt ?? prev?.expiresAt ?? null,
            }));
          }
          if (d.order.status === "PAID") {
            router.refresh();
          }
        }
      } catch {
        // abaikan error jaringan sementara saat polling
      } finally {
        if (!silent) setCheckingStatus(false);
        setInitialSyncing(false);
      }
    },
    [router],
  );

  useEffect(() => {
    if (initialOrderCode) {
      void syncOrderStatus(initialOrderCode, false);
    }
  }, [initialOrderCode, syncOrderStatus]);

  useEffect(() => {
    if (!bpPayment?.qrString) {
      setQrDataUrl(null);
      return;
    }
    let alive = true;
    QRCode.toDataURL(bpPayment.qrString, {
      width: 520,
      margin: 4, // zona kosong standar QR, dibutuhkan saat gambar dibaca dari galeri
      errorCorrectionLevel: "M",
      color: { dark: "#0F172A", light: "#FFFFFF" },
    })
      .then((url) => {
        if (alive) setQrDataUrl(url);
      })
      .catch(() => {
        if (alive) setQrDataUrl(null);
      });
    return () => {
      alive = false;
    };
  }, [bpPayment?.qrString]);

  useEffect(() => {
    if (!isBorderPay || !order || order.status !== "PENDING") return;
    const timer = setInterval(() => {
      void syncOrderStatus(order.orderCode, true);
    }, 5000);
    return () => clearInterval(timer);
  }, [isBorderPay, order, syncOrderStatus]);

  useEffect(() => {
    const expIso = bpPayment?.expiresAt ?? order?.paymentData?.expiresAt ?? null;
    if (!expIso || !order || order.status !== "PENDING") {
      setRemainingLabel(null);
      return;
    }
    const target = new Date(expIso).getTime();
    if (!Number.isFinite(target)) {
      setRemainingLabel(null);
      return;
    }
    const tick = () => {
      const diff = Math.max(0, Math.floor((target - Date.now()) / 1000));
      if (diff <= 0) {
        setRemainingLabel("00:00");
        return;
      }
      const h = Math.floor(diff / 3600);
      const m = Math.floor((diff % 3600) / 60);
      const s = diff % 60;
      const pad = (n: number) => String(n).padStart(2, "0");
      setRemainingLabel(h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [bpPayment?.expiresAt, order]);

  // Di iPhone, unduhan masuk ke app File dan tidak muncul di galeri. Lembar Bagikan punya "Simpan Gambar".
  useEffect(() => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const probe = new File([], "qris.png", { type: "image/png" });
    setShareQr(ios && Boolean(navigator.canShare?.({ files: [probe] })));
  }, []);

  const copy = async (key: string, value: string) => {
    if (!(await copyText(value))) return setErr("Belum tersalin. Tekan lama teksnya untuk menyalin.");
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const checkVoucher = async () => {
    if (!voucherInput.trim()) return;
    setVoucherErr(null);
    try {
      const res = await fetch("/api/checkout/voucher", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: voucherInput.trim(), amountIdr: baseCheckoutPrice }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAppliedVoucher(null);
        setVoucherErr(d.error ?? "Kode voucher tidak valid.");
        return;
      }
      setAppliedVoucher(d);
      setVoucherOpen(false);
    } catch {
      setAppliedVoucher(null);
      setVoucherErr("Gagal terhubung ke server untuk cek voucher.");
    }
  };

  const createOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMethodObj?.enabled) {
      setErr("Pilih metode pembayaran yang tersedia.");
      return;
    }
    if (isBorderPay && selectedMethodObj.requiresPhone) {
      const cleanPhone = customerPhone.replace(/\D/g, "");
      if (cleanPhone.length < 9) {
        setErr("Masukkan nomor HP yang terdaftar di OVO (minimal 9 digit).");
        return;
      }
    }

    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          productSlug: product.slug,
          paymentMethod: selectedMethod,
          customerPhone: selectedMethodObj.requiresPhone ? customerPhone.trim() : null,
          userName: buyerName,
          userEmail: buyerEmail,
          voucherCode: appliedVoucher?.code ?? null,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(d.error ?? "Gagal membuat transaksi pembayaran.");
        return;
      }
      setOrder(d.order);
      if (d.payment) {
        setBpPayment(d.payment as BorderPayPaymentResult);
      }
      if (d.order?.orderCode && typeof window !== "undefined") {
        window.history.replaceState(
          null,
          "",
          `/checkout/${encodeURIComponent(product.slug)}?order=${encodeURIComponent(d.order.orderCode)}`,
        );
      }
      if (d.order?.status === "PAID") {
        router.refresh();
      }
    } catch {
      setErr("Gagal terhubung ke server. Periksa koneksi internetmu lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  const simulatePayment = async (status: "PAID" | "CANCELLED") => {
    if (!order) return;
    setBusy(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, status }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.order) {
        setOrder(d.order);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const payRedirectUrl =
    bpPayment?.payUrl ||
    bpPayment?.checkoutUrl ||
    (isBorderPay && order ? `https://borderpay.id/pay/${encodeURIComponent(order.orderCode)}` : null);

  const total = order ? bpPayment?.customerPays ?? effectivePrice + fee : effectivePrice + fee;
  const tabs = ([["qris", "QRIS", qrisMethods], ["va", "Virtual Account", vaMethods], ["ewallet", "E-wallet", ewalletMethods]] as const).filter(([, , list]) => list.length > 0);
  const activeMethods = tabs.find(([id]) => id === activeTab)?.[2] ?? [];

  return (
    <div className="min-h-dvh bg-white">
      <header className="border-b border-slate-200">
        <div className="mx-auto flex h-16 w-full max-w-[1040px] items-center justify-between px-4 sm:px-6">
          <Logo size="sm" />
          <Link href="/paket" className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-slate-500 hover:text-ink">
            <ArrowLeft aria-hidden className="size-4" /> Kembali ke paket
          </Link>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-[1040px] grid-cols-1 items-start gap-x-16 gap-y-8 px-4 pt-7 pb-32 sm:px-6 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:pb-16">
        <aside aria-label="Ringkasan pesanan" className={`min-w-0 rounded-2xl border border-slate-200 p-5 sm:p-6 lg:sticky lg:top-8 ${order ? "order-last" : "lg:order-last"}`}>
          <p className="text-[12.5px] text-slate-500">{upgradePricing?.isUpgrade ? "Upgrade paket" : "Paket"}</p>
          <p className="mt-1 text-[17px] font-semibold tracking-tight text-ink">{product.name}</p>
          <p className="mt-1 text-[13px] text-slate-500">Sekali bayar{(!order || order.snapshot) && `, aktif ${product.durationDays} hari`}</p>

          <dl className="mt-5 space-y-3 border-t border-slate-100 pt-5 text-[13.5px] tabular-nums">
            <Baris label="Harga" value={`Rp${num(product.priceIdr)}`}
              coret={!upgradePricing?.isUpgrade && !order && !appliedVoucher && product.strikePriceIdr && product.strikePriceIdr > product.priceIdr ? `Rp${num(product.strikePriceIdr)}` : undefined} />
            {upgradePricing?.isUpgrade && <Baris label={`Potongan dari ${upgradePricing.fromTierName}`} value={`-Rp${num(upgradePricing.creditIdr)}`} />}
            {!!order?.snapshot?.voucherDiscountIdr && <Baris label={`Voucher ${order.snapshot.voucherCode}`} value={`-Rp${num(order.snapshot.voucherDiscountIdr)}`} />}
            {!order && appliedVoucher && (
              <div className="flex items-center justify-between gap-3">
                <dt className="flex min-w-0 items-center gap-1 text-slate-500">
                  <span className="truncate">Voucher {appliedVoucher.code}</span>
                  <button type="button" onClick={() => { setAppliedVoucher(null); setVoucherInput(""); }} aria-label="Hapus kode promo"
                    className="grid size-7 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-ink">
                    <X aria-hidden className="size-3.5" />
                  </button>
                </dt>
                <dd className="shrink-0 font-medium text-ink">-Rp{num(appliedVoucher.discountIdr)}</dd>
              </div>
            )}
            <Baris label="Biaya layanan" value={fee ? `Rp${num(fee)}` : "Gratis"} />
          </dl>

          {!order && !appliedVoucher && (
            <div className="mt-3">
              {!voucherOpen ? (
                <button type="button" onClick={() => setVoucherOpen(true)} className="min-h-9 text-[13px] font-medium text-maroon-700 hover:underline">
                  Punya kode promo?
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <input type="text" value={voucherInput} autoFocus aria-label="Kode promo" placeholder="Kode promo"
                    onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void checkVoucher(); } }}
                    className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-3.5 text-[14px] uppercase placeholder:text-slate-400 placeholder:normal-case focus:border-maroon-600 focus:outline-none" />
                  <button type="button" onClick={() => void checkVoucher()} className="h-11 shrink-0 rounded-full border border-slate-300 px-4 text-[13px] font-medium hover:bg-slate-50">
                    Pakai
                  </button>
                  <button type="button" onClick={() => { setVoucherOpen(false); setVoucherErr(null); }} aria-label="Tutup kode promo"
                    className="grid size-9 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-ink">
                    <X aria-hidden className="size-4" />
                  </button>
                </div>
              )}
              {voucherOpen && voucherErr && <p role="alert" className="mt-2 text-[12.5px] text-maroon-700">{voucherErr}</p>}
            </div>
          )}

          <div className="mt-5 flex items-baseline justify-between border-t border-slate-200 pt-4">
            <span className="text-[14px] font-semibold text-ink">Total</span>
            <span className="text-[22px] font-semibold tracking-tight text-ink tabular-nums">Rp{num(total)}</span>
          </div>
        </aside>

        <main className="min-w-0">
          {initialSyncing && !order ? (
            <div role="status" className="py-16 text-center">
              <Loader2 aria-hidden className="mx-auto size-7 animate-spin text-maroon-600" />
              <p className="mt-4 text-[15px] font-semibold text-ink">Memeriksa pembayaran</p>
              <p className="mt-1 text-[13px] text-slate-500">Pesanan {initialOrderCode}</p>
            </div>
          ) : !order ? (
            <form id="checkout-pay-form" onSubmit={createOrder}>
              <h1 className="text-[22px] font-semibold tracking-tight text-ink sm:text-[26px]">Pilih cara bayar</h1>
              <p className="mt-1.5 text-[13.5px] break-words text-slate-500">Paket aktif di akun {buyerEmail}.</p>

              <div className="mt-6 flex gap-7 overflow-x-auto overflow-y-hidden border-b border-slate-200 [scrollbar-width:none]">
                {tabs.map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={activeTab === id} onClick={() => switchTab(id)}
                    className={`min-h-11 shrink-0 border-b-2 text-[14px] font-semibold whitespace-nowrap transition-colors ${
                      activeTab === id ? "border-maroon-600 text-maroon-700" : "border-transparent text-slate-500 hover:text-ink"
                    }`}>
                    {label}
                  </button>
                ))}
              </div>

              <div role="radiogroup" aria-label="Cara bayar" className="divide-y divide-slate-100">
                {activeMethods.map((m) => {
                  const selected = selectedMethod === m.code;
                  return (
                    <button key={m.code} type="button" role="radio" aria-checked={selected} disabled={!m.enabled} onClick={() => setSelectedMethod(m.code)}
                      className="flex min-h-16 w-full items-center gap-4 py-3 text-left disabled:cursor-not-allowed disabled:opacity-50">
                      <PaymentBrandLogo code={m.group === "qris" ? "QRIS" : m.code} className="h-8 w-[76px] shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-medium text-ink">{m.label}</span>
                        {m.group === "qris" && m.enabled && <span className="mt-0.5 block text-[12.5px] text-slate-500">Bisa dari semua aplikasi bank dan e-wallet</span>}
                        {!m.enabled && <span className="mt-0.5 block text-[12.5px] text-slate-500">Belum tersedia</span>}
                      </span>
                      <span aria-hidden className={`grid size-5 shrink-0 place-items-center rounded-full border ${selected ? "border-maroon-600 bg-maroon-600 text-white" : "border-slate-300"}`}>
                        {selected && <Check className="size-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {isBorderPay && selectedMethodObj?.requiresPhone && (
                <label className="mt-4 block text-[13px] font-medium text-ink">
                  Nomor HP yang terdaftar di OVO
                  <input id="ovo-phone" type="tel" inputMode="numeric" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="081234567890"
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3.5 text-[14px] font-normal placeholder:text-slate-400 focus:border-maroon-600 focus:outline-none sm:max-w-sm" />
                  <span className="mt-1.5 block text-[12.5px] font-normal text-slate-500">Permintaan bayar dikirim ke aplikasi OVO kamu.</span>
                </label>
              )}

              {err && <p role="alert" className="mt-5 text-[13.5px] text-maroon-700">{err}</p>}

              <button type="submit" disabled={busy || !selectedMethodObj?.enabled} className={`mt-7 w-full max-lg:hidden ${PRIMARY}`}>
                {busy ? "Memproses…" : `Bayar Rp${num(total)}`}
              </button>
              <p className="mt-4 text-[12.5px] leading-relaxed text-slate-500 lg:text-center">
                Dengan membayar, kamu menyetujui{" "}
                <Link href="/syarat-ketentuan" className="text-ink underline decoration-slate-300 underline-offset-2">Syarat dan ketentuan</Link>.
                {!isSandbox && " Pembayaran diproses BorderPay."}
              </p>

              <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-slate-200 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
                <div className="min-w-0">
                  <p className="text-[12px] text-slate-500">Total</p>
                  <p className="truncate text-[17px] leading-tight font-semibold tracking-tight text-ink tabular-nums">Rp{num(total)}</p>
                </div>
                <button type="submit" disabled={busy || !selectedMethodObj?.enabled} className={`shrink-0 ${PRIMARY}`}>{busy ? "Memproses…" : "Bayar"}</button>
              </div>
            </form>
          ) : order.status === "PENDING" ? (
            <section aria-label="Menunggu pembayaran">
              <h1 className="text-[22px] font-semibold tracking-tight text-ink sm:text-[26px]">Selesaikan pembayaran</h1>
              <p className="mt-1.5 text-[13.5px] text-slate-500">
                {remainingLabel ? <>Sisa waktu <strong className="font-semibold text-ink tabular-nums">{remainingLabel}</strong></> : `Pesanan ${order.orderCode}`}
              </p>

              <div className="mt-6 flex items-center justify-between gap-4 border-y border-slate-200 py-4">
                <div className="min-w-0">
                  <p className="text-[12.5px] text-slate-500">Nominal</p>
                  <p className="mt-0.5 text-[22px] leading-tight font-semibold tracking-tight text-ink tabular-nums">Rp{num(total)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <PaymentBrandLogo code={order.paymentMethod} className="h-8 w-[76px] max-sm:hidden" />
                  {isBorderPay && <Salin copied={copiedKey === "amount"} onClick={() => void copy("amount", String(total))} label="Salin nominal" />}
                </div>
              </div>

              {isBorderPay ? (
                <>
                  {qrDataUrl ? (
                    <div className="mt-6 grid items-center gap-x-8 gap-y-5 sm:grid-cols-[auto_minmax(0,1fr)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={qrDataUrl} alt={`QRIS pembayaran ${order.orderCode}`} width={220} height={220}
                        className="mx-auto size-[220px] rounded-2xl border border-slate-200 object-contain p-2" />
                      <div className="text-[14px] leading-relaxed text-slate-600">
                        <ol className="list-decimal space-y-2 pl-5 marker:text-slate-400 lg:hidden">
                          <li>Ketuk Simpan QRIS{shareQr ? ", lalu pilih Simpan Gambar" : ""}.</li>
                          <li>Buka menu QRIS di aplikasi bank atau e-wallet, lalu pilih gambar tadi dari galeri.</li>
                          <li>Cocokkan nominalnya, bayar, lalu kembali ke halaman ini.</li>
                        </ol>
                        <ol className="hidden list-decimal space-y-2 pl-5 marker:text-slate-400 lg:block">
                          <li>Buka menu QRIS di aplikasi bank atau e-wallet.</li>
                          <li>Pindai kode ini dan cocokkan nominalnya.</li>
                          <li>Setelah lunas, paket aktif otomatis.</li>
                        </ol>
                      </div>
                    </div>
                  ) : !bpPayment?.vaNumber ? (
                    <p className="mt-6 text-[14px] leading-relaxed text-slate-600">Lanjutkan di halaman BorderPay. Setelah lunas, paket aktif otomatis.</p>
                  ) : null}

                  {bpPayment?.vaNumber && (
                    <div className="mt-6">
                      <p className="text-[12.5px] text-slate-500">Nomor Virtual Account {bpPayment.vaBank ?? ""}</p>
                      <div className="mt-1 flex items-center justify-between gap-4">
                        <p className="min-w-0 text-[20px] font-semibold tracking-wide break-all text-ink tabular-nums">{bpPayment.vaNumber}</p>
                        <Salin copied={copiedKey === "va"} onClick={() => void copy("va", bpPayment.vaNumber!)} label="Salin nomor Virtual Account" />
                      </div>
                      <p className="mt-2 text-[13px] text-slate-500">Transfer dengan nominal yang sama persis supaya terverifikasi otomatis.</p>
                    </div>
                  )}

                  {(err || order.paymentIssue) && <Masalah teks={err} />}

                  <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
                    {qrDataUrl ? (
                      <a href={qrDataUrl} download={`QRIS-${order.orderCode}.png`}
                        onClick={(e) => {
                          if (!shareQr) return;
                          e.preventDefault();
                          void saveQrViaShare(qrDataUrl, `QRIS-${order.orderCode}.png`);
                        }}
                        className={PRIMARY}>
                        Simpan QRIS
                      </a>
                    ) : payRedirectUrl ? (
                      <a href={payRedirectUrl} target="_blank" rel="noopener noreferrer" className={PRIMARY}>
                        Lanjut bayar <ExternalLink aria-hidden className="size-4" />
                      </a>
                    ) : null}
                    <button type="button" disabled={checkingStatus} onClick={() => void syncOrderStatus(order.orderCode, false)} className={SECONDARY}>
                      <RefreshCw aria-hidden className={`size-4 ${checkingStatus ? "animate-spin" : ""}`} />
                      {checkingStatus ? "Mengecek…" : "Cek status"}
                    </button>
                  </div>
                  <p className="mt-4 text-[12.5px] text-slate-500">Status dicek otomatis tiap 5 detik. Kode pesanan {order.orderCode}.</p>

                  <div className="mt-6 flex flex-wrap gap-x-6 border-t border-slate-100 pt-3 text-[13px]">
                    {qrDataUrl && payRedirectUrl && (
                      <a href={payRedirectUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 font-medium text-slate-500 hover:text-ink">
                        Buka halaman BorderPay <ExternalLink aria-hidden className="size-3.5" />
                      </a>
                    )}
                    <button type="button"
                      onClick={async () => {
                          const response = await fetch("/api/checkout", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ orderId: order.id, status: "CANCELLED" }),
                          }).catch(() => null);
                          const result = response?.ok ? await response.json().catch(() => null) : null;
                          if (result?.order?.status === "CANCELLED") restartCheckout();
                          else if (result?.order) setOrder(result.order);
                          else setErr("Pembatalan belum terkonfirmasi. Periksa status sebelum membuat tagihan baru.");
                        }}
                      className="min-h-11 font-medium text-slate-500 hover:text-ink">
                      Batalkan dan ganti cara bayar
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="mt-6 text-[14px] leading-relaxed text-slate-600">Mode uji lokal, tanpa uang sungguhan. Pilih hasil yang ingin dicoba.</p>
                  {(err || order.paymentIssue) && <Masalah teks={err} />}
                  <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                    <button type="button" disabled={busy} onClick={() => void simulatePayment("PAID")} className={PRIMARY}>Simulasikan lunas</button>
                    <button type="button" disabled={busy} onClick={() => void simulatePayment("CANCELLED")} className={SECONDARY}>Batalkan</button>
                  </div>
                </>
              )}
            </section>
          ) : order.status === "PAID" ? (
            <section aria-label="Pembayaran berhasil">
              <span className="grid size-11 place-items-center rounded-full bg-emerald-600 text-white"><Check aria-hidden className="size-5" /></span>
              <h1 className="mt-5 text-[22px] font-semibold tracking-tight text-ink sm:text-[26px]">Pembayaran berhasil</h1>
              <p className="mt-1.5 text-[14px] leading-relaxed text-slate-600">
                {order.paymentIssue === "BUYER_MISSING"
                  ? "Pembayaran diterima, tetapi akun pembeli belum ditemukan. Hubungi admin dengan kode pesanan ini."
                  : "Pembayaran diterima. Lihat status akses paket di dashboard."}
              </p>
              <dl className="mt-6 divide-y divide-slate-100 border-y border-slate-200 text-[13.5px]">
                <div className="flex min-h-12 items-center justify-between gap-4">
                  <dt className="text-slate-500">Kode pesanan</dt>
                  <dd className="flex min-w-0 items-center gap-2 font-medium text-ink">
                    <span className="truncate">{order.orderCode}</span>
                    <Salin copied={copiedKey === "receipt"} onClick={() => void copy("receipt", order.orderCode)} label="Salin kode pesanan" />
                  </dd>
                </div>
                <div className="flex min-h-12 items-center justify-between gap-4">
                  <dt className="text-slate-500">Cara bayar</dt>
                  <dd><PaymentBrandLogo code={order.paymentMethod} className="h-7 w-[68px]" /></dd>
                </div>
                <div className="flex min-h-12 items-center justify-between gap-4">
                  <dt className="text-slate-500">Status</dt>
                  <dd className="font-medium text-emerald-700">Lunas</dd>
                </div>
              </dl>
              <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
                <Link href="/tryout" className={PRIMARY}>Mulai tryout</Link>
                <Link href="/dashboard" className={SECONDARY}>Buka dashboard</Link>
              </div>
            </section>
          ) : (
            <section aria-label="Pesanan tidak aktif">
              <h1 className="text-[22px] font-semibold tracking-tight text-ink sm:text-[26px]">
                {order.status === "EXPIRED" ? "Waktu pembayaran habis" : "Pesanan dibatalkan"}
              </h1>
              <p className="mt-1.5 text-[14px] leading-relaxed text-slate-600">
                Pesanan {order.orderCode} {order.status === "EXPIRED" ? "kedaluwarsa sebelum pembayaran diterima." : "sudah dibatalkan."} Kamu bisa membuat pesanan baru kapan saja.
              </p>
              {(err || order.paymentIssue) && <Masalah teks={err} />}
              <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
                <button type="button" onClick={restartCheckout} className={PRIMARY}>Buat pesanan baru</button>
                <Link href="/paket" className={SECONDARY}>Pilih paket lain</Link>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

const PRIMARY = "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-maroon-600 px-7 text-sm font-medium text-white transition-colors hover:bg-maroon-700 disabled:opacity-50";
const SECONDARY = "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-slate-300 px-6 text-sm font-medium text-ink transition-colors hover:bg-slate-50 disabled:opacity-50";

function Baris({ label, value, coret }: { label: string; value: string; coret?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="min-w-0 text-slate-500">{label}</dt>
      <dd className="shrink-0 font-medium text-ink">{coret && <s className="mr-2 font-normal text-slate-400">{coret}</s>}{value}</dd>
    </div>
  );
}

function Salin({ copied, onClick, label }: { copied: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label}
      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-slate-300 px-3.5 text-[12.5px] font-medium text-ink hover:bg-slate-50">
      {copied ? <Check aria-hidden className="size-3.5 text-emerald-600" /> : <Copy aria-hidden className="size-3.5" />}
      {copied ? "Disalin" : "Salin"}
    </button>
  );
}

function Masalah({ teks }: { teks: string | null }) {
  return (
    <p role="alert" className="mt-5 text-[13.5px] leading-relaxed text-maroon-700">
      {teks || "Pembayaran perlu diperiksa. Jika sudah membayar, hubungi admin dan jangan membayar ulang."}
    </p>
  );
}
