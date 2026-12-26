"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Lock,
  Plus,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Tag,
  X,
  XCircle,
} from "lucide-react";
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
import { UserAvatar } from "./UserAvatar";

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
}: {
  product: AdminProduct;
  canReorder?: boolean;
  methods: CheckoutPaymentOption[];
  paymentProvider?: PaymentProviderName;
  initialOrder?: SandboxOrder | null;
  initialOrderCode?: string | null;
  defaultUser: { name: string; email: string; avatarUrl?: string | null } | null;
  upgradePricing?: UpgradePricing | null;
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
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; discountIdr: number; finalIdr: number } | null>(null);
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

  return (
    <div className="grid min-h-dvh bg-white lg:grid-cols-12">
      {/* KOLOM KIRI: Stripe / ChatGPT Style Order Summary (Soft Cool Surface) */}
      <aside className="flex flex-col justify-between border-b border-[#E6EAF0] bg-[#F7F9FC] px-4 py-5 sm:px-10 sm:py-12 lg:col-span-5 lg:border-b-0 lg:border-r lg:px-12 lg:py-14">
        <div className="mx-auto w-full max-w-[420px] lg:ml-auto lg:mr-0">
          {/* Top Bar: Back + Logo */}
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/paket"
              className="group inline-flex items-center gap-2 text-[13px] font-medium text-slate-500 transition-colors hover:text-ink"
            >
              <span className="inline-flex size-7 items-center justify-center rounded-full border border-[#DFE5EE] bg-white text-ink transition-transform group-hover:-translate-x-0.5">
                <ArrowLeft aria-hidden className="size-3.5" />
              </span>
              <Logo size="sm" />
            </Link>
            {isSandbox && (
              <span className="rounded-md bg-amber-100/80 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-amber-800">
                Test Mode
              </span>
            )}
          </div>

          {/* Hero Harga ala Stripe / ChatGPT Checkout */}
          <div className="mt-5 sm:mt-10">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[12.5px] font-medium text-slate-500 sm:text-[13px]">
                {upgradePricing?.isUpgrade ? `Upgrade ke ${product.name}` : `Beli ${product.name}`}
              </p>
              {upgradePricing?.isUpgrade && (
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.04em] text-emerald-700 ring-1 ring-emerald-200/80">
                  Harga Upgrade Spesial
                </span>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 sm:mt-2">
              <span className="text-[32px] font-bold leading-none tracking-[-0.04em] text-ink tabular-nums sm:text-[40px]">
                Rp{num(effectivePrice + fee)}
              </span>
              <span className="text-[12.5px] text-slate-500 sm:text-[13px]">
                sekali bayar{(!order || order.snapshot) && ` · ${product.durationDays} hari`}
              </span>
            </div>
            {upgradePricing?.isUpgrade ? (
              <p className="mt-1.5 text-[12px] text-emerald-700 tabular-nums">
                Harga normal <span className="line-through text-slate-400">Rp{num(product.priceIdr)}</span> · Potongan{" "}
                <strong>Rp{num(upgradePricing.creditIdr)}</strong> dari {upgradePricing.fromTierName} aktifmu
              </p>
            ) : (
              product.strikePriceIdr &&
              product.strikePriceIdr > product.priceIdr &&
              !appliedVoucher && (
                <p className="mt-1.5 text-[12px] text-slate-400 tabular-nums">
                  Harga normal <span className="line-through">Rp{num(product.strikePriceIdr)}</span>
                </p>
              )
            )}
          </div>

          {/* Itemized Product Card */}
          <div className="mt-4 rounded-2xl border border-[#E5E9F0] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:mt-7 sm:p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-[15px] font-semibold text-ink">{product.name}</h1>
                <p className="mt-1 text-[12.5px] leading-relaxed text-slate-500">{product.description}</p>
              </div>
              <span className="shrink-0 text-[14px] font-semibold tabular-nums text-ink">
                Rp{num(product.priceIdr)}
              </span>
            </div>
          </div>

          {/* Rincian Tagihan & Promo */}
          <div className="mt-6 space-y-3 text-[13.5px]">
            <div className="flex items-center justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-medium tabular-nums text-ink">Rp{num(product.priceIdr)}</span>
            </div>

            {upgradePricing?.isUpgrade && (
              <div className="flex items-center justify-between text-emerald-700">
                <span>Potongan Upgrade ({upgradePricing.fromTierName})</span>
                <span className="font-semibold tabular-nums">-Rp{num(upgradePricing.creditIdr)}</span>
              </div>
            )}

            {!!order?.snapshot?.voucherDiscountIdr && (
              <div className="flex justify-between text-emerald-700">
                <span>Voucher {order.snapshot.voucherCode}</span>
                <span>-Rp{num(order.snapshot.voucherDiscountIdr)}</span>
              </div>
            )}
            {!order && (
              <div>
                {appliedVoucher ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200/90 bg-emerald-50/70 px-3 py-2 text-[12.5px]">
                    <div className="flex min-w-0 items-center gap-2">
                      <Tag aria-hidden className="size-3.5 shrink-0 text-emerald-700" />
                      <span className="truncate font-mono font-bold text-emerald-900">{appliedVoucher.code}</span>
                      <span className="tabular-nums text-emerald-700">-Rp{num(appliedVoucher.discountIdr)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedVoucher(null);
                        setVoucherInput("");
                      }}
                      aria-label="Hapus kode promo"
                      className="inline-flex size-6 items-center justify-center rounded-md text-emerald-700 hover:bg-emerald-100"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ) : !voucherOpen ? (
                  <button
                    type="button"
                    onClick={() => setVoucherOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFE5EE] bg-white px-3 py-1.5 text-[12px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-slate-50"
                  >
                    <Plus aria-hidden className="size-3.5 text-slate-500" />
                    Tambah kode promo
                  </button>
                ) : (
                  <div className="rounded-xl border border-[#DFE5EE] bg-white p-2.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={voucherInput}
                        onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                        placeholder="Masukkan kode promo"
                        className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-[12.5px] uppercase text-ink focus:border-slate-900 focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void checkVoucher()}
                        className="h-9 shrink-0 rounded-lg bg-maroon-600 px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-maroon-700"
                      >
                        Terapkan
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setVoucherOpen(false);
                          setVoucherErr(null);
                        }}
                        aria-label="Tutup input promo"
                        className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-ink"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                    {voucherErr && <p className="mt-1.5 text-[11.5px] text-maroon-600">{voucherErr}</p>}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between text-slate-600">
              <span>Biaya layanan</span>
              <span className="font-medium text-emerald-700">{fee ? `Rp${num(fee)}` : "Gratis"}</span>
            </div>

            <div className="flex items-baseline justify-between border-t border-slate-200 pt-3.5">
              <span className="text-[14px] font-semibold text-ink">Total dibayar hari ini</span>
              <span className="text-[18px] font-bold tracking-[-0.02em] tabular-nums text-ink">
                Rp{num(effectivePrice + fee)}
              </span>
            </div>
          </div>

          {order && order.status !== "PAID" && (err || order.paymentIssue) && (
            <p role="alert" className="mt-3 text-sm text-amber-800">
              {err || "Pembayaran perlu diperiksa. Jika sudah membayar, hubungi admin dan jangan membayar ulang."}
            </p>
          )}
          {/* Jaminan singkat (disembunyikan di mobile agar langsung dekat metode bayar) */}
          <ul className="mt-8 hidden space-y-2 border-t border-[#E5E9F0] pt-6 text-[12px] text-slate-500 sm:block">
            <li className="flex items-center gap-2">
              <Check aria-hidden className="size-3.5 shrink-0 text-emerald-600" />
              Akses paket langsung terbuka otomatis setelah lunas
            </li>
            <li className="flex items-center gap-2">
              <Check aria-hidden className="size-3.5 shrink-0 text-emerald-600" />
              Sekali bayar, tidak ada tagihan otomatis / auto-debit
            </li>
          </ul>
        </div>

        {/* Footer Legal Kiri (Desktop) */}
        <div className="mx-auto mt-10 hidden w-full max-w-[420px] items-center gap-3 text-[11.5px] text-slate-400 lg:ml-auto lg:mr-0 lg:flex">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck aria-hidden className="size-3.5 text-emerald-600" />
            Diproses aman via BorderPay
          </span>
          <span aria-hidden>·</span>
          <Link href="/syarat-ketentuan" className="hover:text-ink">
            Syarat
          </Link>
          <span aria-hidden>·</span>
          <Link href="/privasi" className="hover:text-ink">
            Privasi
          </Link>
        </div>
      </aside>

      {/* KOLOM KANAN: Payment Form & Live Status (Pure White) */}
      <section className="flex flex-col justify-between bg-white px-4 pt-5 pb-28 sm:px-10 sm:py-12 lg:col-span-7 lg:px-14 lg:py-14">
        <div className="mx-auto w-full max-w-[480px] lg:ml-0 lg:mr-auto">
          {/* Bagian 1: Informasi Akun (Read-only sleek field) */}
          <div>
            <h2 className="text-[13px] font-semibold text-ink">Informasi akun</h2>
            <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#FAFAFB] px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <UserAvatar name={buyerName} avatarUrl={defaultUser?.avatarUrl} size="sm" tone="dark" className="size-8" />
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-[13px] font-semibold text-ink">{buyerName}</p>
                  <p className="truncate text-[12px] text-slate-500">{buyerEmail}</p>
                </div>
              </div>
              <span className="shrink-0 text-[11.5px] font-semibold text-emerald-700">Terverifikasi</span>
            </div>
          </div>

          {initialSyncing && !order ? (
            <div className="mt-12 flex flex-col items-center justify-center py-12 text-center">
              <Loader2 aria-hidden className="size-8 animate-spin text-maroon-600" />
              <p className="mt-3 text-[14.5px] font-semibold text-ink">Memverifikasi status pembayaran…</p>
              <p className="mt-1 text-[12.5px] text-slate-500">
                Menghubungkan ke sistem pembayaran untuk kode <span className="font-mono">{initialOrderCode}</span>
              </p>
            </div>
          ) : !order ? (
            <form id="checkout-pay-form" onSubmit={createOrder} className="mt-5 space-y-5 sm:mt-7 sm:space-y-6">
              <div>
                <h2 className="text-[13px] font-semibold text-ink">Metode pembayaran</h2>

                {/* Segmented Pill Selector (QRIS · Virtual Account · Dompet Digital) */}
                <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl bg-[#F3F5F8] p-1">
                  {(
                    [
                      { id: "qris" as const, label: "QRIS", shortLabel: "QRIS", icon: QrCode },
                      { id: "va" as const, label: "Virtual Account", shortLabel: "VA Bank", icon: Building2 },
                      { id: "ewallet" as const, label: "Dompet Digital", shortLabel: "E-Wallet", icon: Smartphone },
                    ] as const
                  ).map((t) => {
                    const Icon = t.icon;
                    const active = activeTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => switchTab(t.id)}
                        className={`flex flex-col items-center justify-center gap-1 rounded-[9px] px-1.5 py-2 text-[11.5px] font-semibold transition-all sm:flex-row sm:gap-1.5 sm:px-2 sm:text-[12.5px] ${
                          active
                            ? "bg-white text-ink shadow-[0_1px_3px_rgba(15,23,42,0.08)]"
                            : "text-slate-500 hover:text-ink"
                        }`}
                      >
                        <Icon
                          aria-hidden
                          className={`size-3.5 shrink-0 ${active ? "text-maroon-600" : "text-slate-400"}`}
                        />
                        <span className="sm:hidden">{t.shortLabel}</span>
                        <span className="hidden truncate sm:inline">{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Panel Pilihan Channel */}
                <div className="mt-4">
                  {activeTab === "qris" && (
                    <div className="space-y-2.5">
                      {qrisMethods.map((m) => {
                        const selected = selectedMethod === m.code;
                        return (
                          <button
                            key={m.code}
                            type="button"
                            disabled={!m.enabled}
                            onClick={() => setSelectedMethod(m.code)}
                            className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all sm:p-4 ${
                              selected
                                ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900"
                                : "border-[#E5E7EB] bg-white hover:border-slate-300"
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
                              <PaymentBrandLogo code="QRIS" className="h-7 w-[68px] shrink-0 sm:h-8 sm:w-[84px]" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="text-[14px] font-semibold text-ink">QRIS Instan</p>
                                  <span className="text-[11px] font-semibold text-emerald-700">Tercepat</span>
                                </div>
                                <p className="mt-0.5 text-[12px] leading-snug text-slate-500">
                                  <span className="lg:hidden">
                                    Simpan QRIS, lalu unggah dari galeri di aplikasi bank atau e-wallet
                                  </span>
                                  <span className="hidden lg:inline">
                                    Scan dari BCA Mobile, Livin&apos;, BRImo, GoPay, DANA, OVO, atau ShopeePay
                                  </span>
                                </p>
                              </div>
                            </div>
                            <span
                              className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full border ${
                                selected
                                  ? "border-slate-900 bg-slate-900 text-white"
                                  : "border-slate-300 bg-white"
                              }`}
                            >
                              {selected && <Check className="size-3" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {activeTab === "va" && (
                    <div>
                      <p className="mb-2.5 text-[12px] text-slate-500">
                        Pilih bank untuk mendapatkan nomor Virtual Account otomatis:
                      </p>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        {vaMethods.map((m) => {
                          const selected = selectedMethod === m.code;
                          return (
                            <button
                              key={m.code}
                              type="button"
                              disabled={!m.enabled}
                              onClick={() => setSelectedMethod(m.code)}
                              className={`relative flex flex-col items-start gap-2.5 rounded-xl border p-3 text-left transition-all ${
                                !m.enabled
                                  ? "cursor-not-allowed border-slate-100 bg-slate-50/70 opacity-50"
                                  : selected
                                    ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900"
                                    : "border-[#E5E7EB] bg-white hover:border-slate-300 hover:bg-[#FAFAFB]"
                              }`}
                            >
                              <div className="flex w-full items-center justify-between gap-2">
                                <PaymentBrandLogo code={m.code} className="h-7 w-[76px] shrink-0" />
                                {selected && m.enabled && (
                                  <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white">
                                    <Check className="size-2.5" />
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-[12.5px] font-semibold text-ink">{m.label}</p>
                                {!m.enabled && <p className="text-[10.5px] text-slate-400">Tidak tersedia</p>}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {activeTab === "ewallet" && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        {ewalletMethods.map((m) => {
                          const selected = selectedMethod === m.code;
                          return (
                            <button
                              key={m.code}
                              type="button"
                              disabled={!m.enabled}
                              onClick={() => setSelectedMethod(m.code)}
                              className={`relative flex flex-col items-start gap-2.5 rounded-xl border p-3 text-left transition-all ${
                                !m.enabled
                                  ? "cursor-not-allowed border-slate-100 bg-slate-50/70 opacity-50"
                                  : selected
                                    ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900"
                                    : "border-[#E5E7EB] bg-white hover:border-slate-300 hover:bg-[#FAFAFB]"
                              }`}
                            >
                              <div className="flex w-full items-center justify-between gap-2">
                                <PaymentBrandLogo code={m.code} className="h-7 w-[76px] shrink-0" />
                                {selected && m.enabled && (
                                  <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white">
                                    <Check className="size-2.5" />
                                  </span>
                                )}
                              </div>
                              <div className="flex w-full items-center justify-between gap-1">
                                <p className="truncate text-[12.5px] font-semibold text-ink">{m.label}</p>
                                {!m.enabled && (
                                  <span className="shrink-0 text-[10px] font-semibold text-slate-400">Segera</span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Input Nomor HP OVO */}
                      {isBorderPay && selectedMethodObj?.requiresPhone && (
                        <div className="rounded-xl border border-[#E5E7EB] bg-slate-50 p-4">
                          <label htmlFor="ovo-phone" className="mb-1.5 block text-[12.5px] font-semibold text-ink">
                            Nomor HP terdaftar di OVO
                          </label>
                          <input
                            id="ovo-phone"
                            type="tel"
                            inputMode="numeric"
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                            placeholder="081234567890"
                            className="h-10 w-full rounded-lg border border-[#D8DCE3] bg-white px-3 text-[13.5px] text-ink focus:border-slate-900 focus:outline-none"
                          />
                          <p className="mt-1.5 text-[11.5px] text-slate-500">
                            Notifikasi konfirmasi pembayaran akan dikirim langsung ke aplikasi OVO kamu.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {err && (
                <div
                  role="alert"
                  className="rounded-xl border border-maroon-200 bg-maroon-50 px-3.5 py-2.5 text-[12.5px] text-maroon-700"
                >
                  {err}
                </div>
              )}

              {/* Tombol Bayar Utama */}
              <div className="space-y-3 pt-1">
                <button
                  type="submit"
                  disabled={busy || !selectedMethodObj?.enabled}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-maroon-600 px-6 text-[14.5px] font-semibold text-white shadow-[0_12px_28px_-14px_rgba(166,51,60,0.75)] transition-colors hover:bg-maroon-700 disabled:opacity-50"
                >
                  <Lock aria-hidden className="size-4" />
                  <span>{busy ? "Memproses pembayaran…" : `Bayar Rp${num(effectivePrice)}`}</span>
                </button>

                <p className="text-center text-[11.5px] leading-relaxed text-slate-400">
                  Dengan menekan tombol bayar, kamu menyetujui{" "}
                  <Link href="/syarat-ketentuan" className="underline decoration-slate-300 underline-offset-2 hover:text-ink">
                    Syarat &amp; Ketentuan
                  </Link>{" "}
                  Portal CPNS. Pembayaran menggunakan{" "}
                  <span className="font-medium text-slate-600">{selectedMethodObj?.label ?? selectedMethod}</span>.
                </p>
              </div>

              {/* Sticky Mobile Pay Bar (khusus < lg:, desktop tetap pakai tombol form di atas) */}
              <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-[#E5E7EB] bg-white/95 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.12)] backdrop-blur-md lg:hidden">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-medium text-slate-500">Total bayar</p>
                  <p className="truncate text-[17px] font-bold leading-tight tracking-[-0.02em] text-ink tabular-nums">
                    Rp{num(effectivePrice + fee)}
                  </p>
                </div>
                <button
                  type="submit"
                  form="checkout-pay-form"
                  disabled={busy || !selectedMethodObj?.enabled}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-maroon-600 px-5 text-[13.5px] font-semibold text-white shadow-[0_10px_22px_-10px_rgba(166,51,60,0.7)] transition-colors hover:bg-maroon-700 disabled:opacity-50"
                >
                  <Lock aria-hidden className="size-3.5" />
                  <span>{busy ? "Memproses…" : "Bayar Sekarang"}</span>
                </button>
              </div>
            </form>
          ) : order.status === "PENDING" ? (
            isBorderPay ? (
              <div className="mt-7 space-y-5">
                <div className="overflow-hidden rounded-2xl border border-[#E5E9F0] bg-white shadow-[0_12px_36px_-24px_rgba(15,23,42,0.18)]">
                  {/* Status Header Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDF1F7] bg-slate-50 px-5 py-3.5">
                    <div className="flex items-center gap-2 text-[12.5px] font-semibold text-amber-800">
                      <span className="relative flex size-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                        <span className="relative inline-flex size-2 rounded-full bg-amber-500" />
                      </span>
                      <span>Menunggu pembayaran</span>
                    </div>
                    {remainingLabel ? (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[12px] font-semibold text-ink tabular-nums">
                        <Clock aria-hidden className="size-3.5 text-slate-400" />
                        {remainingLabel}
                      </span>
                    ) : (
                      <span className="font-mono text-[11.5px] text-slate-400">{order.orderCode}</span>
                    )}
                  </div>

                  {/* Body Pembayaran */}
                  <div className="p-6 text-center">
                    <div className="flex items-center justify-center gap-3">
                      <PaymentBrandLogo code={order.paymentMethod} className="h-9 w-[96px]" />
                    </div>

                    <div className="mt-4">
                      <p className="text-[11.5px] font-medium text-slate-500">Total yang harus dibayar</p>
                      <div className="mt-1 inline-flex items-center gap-2">
                        <span className="text-[32px] font-bold leading-none tracking-[-0.035em] text-ink tabular-nums">
                          Rp{num(bpPayment?.customerPays ?? order.amountIdr)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void copy("amount", String(bpPayment?.customerPays ?? order.amountIdr))}
                          aria-label="Salin nominal"
                          className="inline-flex size-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:bg-slate-100 hover:text-ink"
                        >
                          {copiedKey === "amount" ? (
                            <Check className="size-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="size-3.5" />
                          )}
                        </button>
                      </div>
                      <p className="mt-1.5 font-mono text-[11.5px] text-slate-400">Kode · {order.orderCode}</p>
                    </div>

                    {qrDataUrl ? (
                      <div className="mx-auto mt-5 flex flex-col items-center">
                        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_8px_24px_-16px_rgba(15,23,42,0.2)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={qrDataUrl}
                            alt={`QRIS Pembayaran ${order.orderCode}`}
                            width={220}
                            height={220}
                            className="size-[200px] object-contain sm:size-[220px]"
                          />
                        </div>
                        <div className="mx-auto mt-4 w-full max-w-xs text-left lg:hidden">
                          <p className="text-[12.5px] font-semibold text-ink">Bayar dari HP ini</p>
                          <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-[12.5px] leading-relaxed text-slate-600">
                            <li>Ketuk Simpan QRIS{shareQr ? ", lalu pilih Simpan Gambar" : ""}.</li>
                            <li>Buka menu QRIS di aplikasi bank atau e-wallet, lalu pilih gambar tadi dari galeri.</li>
                            <li>Cocokkan nominalnya, bayar, lalu kembali ke halaman ini.</li>
                          </ol>
                          <p className="mt-2 text-[12px] leading-relaxed text-slate-500">
                            Bisa juga dipindai dari HP lain. Paket aktif otomatis setelah lunas.
                          </p>
                        </div>
                        <p className="mx-auto mt-3 hidden max-w-xs text-[12px] leading-relaxed text-slate-500 lg:block">
                          Scan dari BCA Mobile, Livin&apos;, BRImo, GoPay, DANA, OVO, atau ShopeePay. Paket aktif otomatis
                          setelah lunas.
                        </p>
                      </div>
                    ) : !bpPayment?.vaNumber ? (
                      <p className="mx-auto mt-3 max-w-sm text-[12.5px] leading-relaxed text-slate-500">
                        Selesaikan pembayaran melalui halaman resmi BorderPay. Paketmu langsung aktif otomatis begitu
                        pembayaran terkonfirmasi.
                      </p>
                    ) : null}

                    {bpPayment?.vaNumber && (
                      <div className="mx-auto mt-5 max-w-sm rounded-xl border border-slate-200 bg-slate-50 p-4 text-left">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Nomor Virtual Account {bpPayment.vaBank ?? ""}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <span className="font-mono text-[18px] font-bold tracking-wider text-ink">
                            {bpPayment.vaNumber}
                          </span>
                          <button
                            type="button"
                            onClick={() => void copy("va", bpPayment.vaNumber!)}
                            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11.5px] font-semibold text-ink hover:bg-slate-50"
                          >
                            {copiedKey === "va" ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                            {copiedKey === "va" ? "Disalin" : "Salin"}
                          </button>
                        </div>
                        <p className="mt-2 text-[11.5px] text-slate-500">
                          Transfer sesuai nominal tepat hingga digit terakhir agar verifikasi berjalan otomatis.
                        </p>
                      </div>
                    )}

                    <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
                      {qrDataUrl ? (
                        <a
                          href={qrDataUrl}
                          download={`QRIS-${order.orderCode}.png`}
                          onClick={(e) => {
                            if (!shareQr) return;
                            e.preventDefault();
                            void saveQrViaShare(qrDataUrl, `QRIS-${order.orderCode}.png`);
                          }}
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-maroon-600 px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-maroon-700"
                        >
                          <Download aria-hidden className="size-4" />
                          <span>Simpan QRIS</span>
                        </a>
                      ) : payRedirectUrl ? (
                        <a
                          href={payRedirectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-maroon-600 px-6 text-[13.5px] font-semibold text-white transition-colors hover:bg-maroon-700"
                        >
                          <span>Lanjut Bayar Sekarang</span>
                          <ExternalLink aria-hidden className="size-4" />
                        </a>
                      ) : null}
                      <button
                        type="button"
                        disabled={checkingStatus}
                        onClick={() => void syncOrderStatus(order.orderCode, false)}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-[13px] font-semibold text-ink transition-colors hover:bg-slate-50 disabled:opacity-50"
                      >
                        <RefreshCw aria-hidden className={`size-4 ${checkingStatus ? "animate-spin" : ""}`} />
                        <span>{checkingStatus ? "Mengecek..." : "Cek Status"}</span>
                      </button>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-slate-100 pt-4 text-[12px]">
                      {qrDataUrl && payRedirectUrl && (
                        <a
                          href={payRedirectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-ink"
                        >
                          <span>Buka halaman BorderPay</span>
                          <ExternalLink aria-hidden className="size-3" />
                        </a>
                      )}
                      <button
                        type="button"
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
                        className="font-medium text-slate-400 underline decoration-slate-300 underline-offset-4 hover:text-ink"
                      >
                        Batalkan &amp; ubah metode
                      </button>
                    </div>
                  </div>
                </div>

                <p className="text-center text-[11.5px] text-slate-400">
                  Status dicek otomatis setiap 5 detik. Sudah selesai bayar? Klik <strong>Cek Status</strong> di atas.
                </p>
              </div>
            ) : (
              <div className="mt-7 overflow-hidden rounded-2xl border border-[#E5E9F0] bg-white shadow-[0_12px_36px_-24px_rgba(15,23,42,0.14)]">
                <div className="flex items-center justify-between gap-2 border-b border-[#EDF1F7] bg-slate-50 px-5 py-3.5">
                  <div className="flex items-center gap-2 text-[12.5px] font-semibold text-amber-800">
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                      <span className="relative inline-flex size-2 rounded-full bg-amber-500" />
                    </span>
                    <span>Menunggu konfirmasi (Sandbox)</span>
                  </div>
                  <span className="font-mono text-[11.5px] text-slate-400">{order.orderCode}</span>
                </div>

                <div className="p-6 text-center">
                  <div className="flex justify-center">
                    <PaymentBrandLogo code={order.paymentMethod} className="h-9 w-[96px]" />
                  </div>
                  <p className="mt-4 text-[30px] font-bold tracking-[-0.035em] text-ink tabular-nums">
                    Rp{num(order.amountIdr)}
                  </p>
                  <p className="mx-auto mt-2 max-w-sm text-[12.5px] leading-relaxed text-slate-500">
                    Mode Sandbox lokal (tanpa transfer uang nyata). Gunakan tombol di bawah untuk menguji alur sukses
                    atau batal.
                  </p>
                  <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void simulatePayment("PAID")}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-[13.5px] font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 aria-hidden className="size-4" /> Simulasikan Lunas
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void simulatePayment("CANCELLED")}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-[13.5px] font-semibold text-ink transition-colors hover:bg-slate-50"
                    >
                      <XCircle aria-hidden className="size-4" /> Batalkan
                    </button>
                  </div>
                </div>
              </div>
            )
          ) : order.status === "PAID" ? (
            <div className="mt-7 overflow-hidden rounded-2xl border border-[#E5E9F0] bg-white shadow-[0_12px_36px_-24px_rgba(15,23,42,0.14)]">
              <div className="border-b border-[#EDF1F7] bg-emerald-50/60 px-6 py-6 text-center">
                <span className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-[0_8px_20px_-8px_rgba(5,150,105,0.7)]">
                  <Check className="size-6 stroke-[2.5]" />
                </span>
                <h2 className="mt-3.5 text-[21px] font-bold tracking-[-0.025em] text-ink">
                  Pembayaran berhasil
                </h2>
                <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-slate-600">
                  {order.paymentIssue === "BUYER_MISSING"
                    ? "Pembayaran diterima. Akun pembeli belum ditemukan. Hubungi admin dengan kode pesanan ini."
                    : "Pembayaran diterima. Lihat status akses paket di dashboard."}
                </p>
              </div>

              <div className="p-6">
                <div className="divide-y divide-slate-100 rounded-xl border border-[#E5E9F0] bg-slate-50 text-[13px]">
                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <span className="text-slate-500">Kode transaksi</span>
                    <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-ink">
                      {order.orderCode}
                      <button
                        type="button"
                        onClick={() => void copy("receipt", order.orderCode)}
                        aria-label="Salin kode transaksi"
                        className="text-slate-400 hover:text-ink"
                      >
                        {copiedKey === "receipt" ? (
                          <Check className="size-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                      </button>
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <span className="text-slate-500">Metode bayar</span>
                    <PaymentBrandLogo code={order.paymentMethod} className="h-6 w-[64px]" />
                  </div>
                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <span className="text-slate-500">Paket</span>
                    <span className="font-semibold text-ink">{order.productName}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <span className="text-slate-500">Status</span>
                    <span className="font-semibold text-emerald-700">Lunas{order.snapshot && ` · Durasi paket ${product.durationDays} hari`}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <span className="text-slate-500">Total dibayar</span>
                    <span className="text-[14.5px] font-bold text-ink tabular-nums">Rp{num(order.amountIdr)}</span>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                  <Link
                    href="/tryout"
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-maroon-600 px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-maroon-700"
                  >
                    Mulai Tryout Sekarang
                  </Link>
                  <Link
                    href="/dashboard"
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-[13.5px] font-semibold text-ink transition-colors hover:bg-slate-50"
                  >
                    Buka Dashboard
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-7 overflow-hidden rounded-2xl border border-[#E5E9F0] bg-white p-6 text-center shadow-[0_12px_36px_-24px_rgba(15,23,42,0.12)]">
              <span
                className={`mx-auto inline-flex size-12 items-center justify-center rounded-full ${
                  order.status === "EXPIRED" ? "bg-amber-50 text-amber-600" : "bg-maroon-50 text-maroon-600"
                }`}
              >
                {order.status === "EXPIRED" ? <Clock className="size-6" /> : <XCircle className="size-6" />}
              </span>
              <h2 className="mt-4 text-[19px] font-bold tracking-[-0.02em] text-ink">
                {order.status === "EXPIRED" ? "Batas waktu pembayaran berakhir" : "Transaksi dibatalkan"}
              </h2>
              <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-relaxed text-slate-500">
                Transaksi <strong className="font-mono text-ink">{order.orderCode}</strong>{" "}
                {order.status === "EXPIRED"
                  ? "telah kedaluwarsa sebelum pembayaran diterima. Kamu bisa membuat transaksi baru kapan saja."
                  : "dibatalkan. Silakan pilih metode pembayaran kembali untuk melanjutkan."}
              </p>
              <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={restartCheckout}
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-maroon-600 px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-maroon-700"
                >
                  Buat Transaksi Baru
                </button>
                <Link
                  href="/paket"
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-[13.5px] font-semibold text-ink transition-colors hover:bg-slate-50"
                >
                  Pilih Paket Lain
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Footer Legal Mobile */}
        <div className="mx-auto mt-10 flex w-full max-w-[480px] flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-slate-100 pt-4 text-[11.5px] text-slate-400 lg:hidden">
          <span>Diproses aman via BorderPay</span>
          <span aria-hidden>·</span>
          <Link href="/syarat-ketentuan" className="hover:text-ink">
            Syarat &amp; Ketentuan
          </Link>
          <span aria-hidden>·</span>
          <Link href="/privasi" className="hover:text-ink">
            Privasi
          </Link>
        </div>
      </section>
    </div>
  );
}
