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
import type {
  BorderPayPaymentResult,
  CheckoutPaymentOption,
  PaymentProviderName,
} from "@/lib/payment/adapter";
import { num } from "@/lib/format";
import { Logo } from "./Logo";
import { PaymentBrandLogo } from "./PaymentLogos";
import { UserAvatar } from "./UserAvatar";

type MethodTab = "qris" | "va" | "ewallet";

export function SandboxCheckoutClient({
  product,
  methods,
  paymentProvider = "sandbox",
  initialOrder = null,
  initialOrderCode = null,
  defaultUser,
}: {
  product: AdminProduct;
  methods: CheckoutPaymentOption[];
  paymentProvider?: PaymentProviderName;
  initialOrder?: SandboxOrder | null;
  initialOrderCode?: string | null;
  defaultUser: { name: string; email: string; avatarUrl?: string | null } | null;
}) {
  const router = useRouter();
  const isBorderPay = paymentProvider === "borderpay";
  const isSandbox = paymentProvider === "sandbox";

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
  const [busy, setBusy] = useState(false);
  const [initialSyncing, setInitialSyncing] = useState(Boolean(initialOrderCode && !initialOrder));
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const buyerName = defaultUser?.name ?? "Peserta Portal CPNS";
  const buyerEmail = defaultUser?.email ?? "peserta@portalcpns.com";
  const effectivePrice = appliedVoucher ? appliedVoucher.finalIdr : product.priceIdr;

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
        if (!res.ok) return;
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
      margin: 2,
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

  const copyText = (key: string, value: string) => {
    void navigator.clipboard?.writeText(value);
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
        body: JSON.stringify({ code: voucherInput.trim(), amountIdr: product.priceIdr }),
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
    <div className="min-h-dvh bg-[#F4F5F8] px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-[1040px]">
        {/* Split-Screen Stripe-Grade Checkout Card */}
        <div className="grid overflow-hidden rounded-[24px] border border-[#E5E7EB] bg-white shadow-[0_24px_60px_-34px_rgba(15,23,42,0.18)] lg:grid-cols-12">
          {/* KOLOM KIRI: Ringkasan Pesanan (Soft Cool Tint) */}
          <aside className="flex flex-col justify-between border-b border-[#EDEDF0] bg-[#FAFAFB] p-6 sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
            <div>
              {/* Breadcrumb & Logo */}
              <div className="flex items-center justify-between gap-3">
                <Link
                  href="/paket"
                  className="inline-flex items-center gap-2 text-[12.5px] font-medium text-slate-500 transition-colors hover:text-ink"
                >
                  <span className="inline-flex size-7 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-ink shadow-2xs">
                    <ArrowLeft aria-hidden className="size-3.5" />
                  </span>
                  <span>Paket Belajar</span>
                </Link>
                <Logo size="sm" />
              </div>

              <div className="mt-7 flex items-baseline justify-between gap-2">
                <h1 className="text-[18px] font-bold tracking-[-0.025em] text-ink">Ringkasan Pesanan</h1>
                <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-500 ring-1 ring-[#E5E7EB]">
                  1 item
                </span>
              </div>

              {/* Kartu Produk */}
              <div className="mt-4 rounded-2xl border border-[#E8E9EE] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="inline-block rounded-md bg-red-50 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-[#DC2626]">
                      {product.tier.replace("_", " ")}
                    </span>
                    <h2 className="mt-1.5 text-[15px] font-semibold text-ink">{product.name}</h2>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-slate-500">{product.description}</p>
                    <p className="mt-2.5 text-[11.5px] font-medium text-slate-500">
                      Masa aktif <strong className="text-ink">{product.durationDays} hari</strong> · Aktivasi instan
                    </p>
                  </div>
                  <p className="shrink-0 text-[15px] font-bold tabular-nums text-ink">
                    Rp{num(product.priceIdr)}
                  </p>
                </div>
              </div>

              {/* Kode Promo / Voucher */}
              {!order && (
                <div className="mt-4">
                  {appliedVoucher ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5">
                      <div className="flex min-w-0 items-center gap-2 text-[12.5px]">
                        <Tag aria-hidden className="size-3.5 shrink-0 text-emerald-700" />
                        <span className="truncate font-mono font-bold text-emerald-900">{appliedVoucher.code}</span>
                        <span className="text-emerald-700">(-Rp{num(appliedVoucher.discountIdr)})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedVoucher(null);
                          setVoucherInput("");
                        }}
                        aria-label="Hapus voucher"
                        className="inline-flex size-6 items-center justify-center rounded-md text-emerald-700 hover:bg-emerald-100"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  ) : !voucherOpen ? (
                    <button
                      type="button"
                      onClick={() => setVoucherOpen(true)}
                      className="flex w-full items-center justify-between rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-left transition-colors hover:border-slate-300"
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="inline-flex size-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                          <Tag aria-hidden className="size-3.5" />
                        </span>
                        <span>
                          <span className="block text-[12.5px] font-semibold text-ink">Kode Promo / Voucher</span>
                          <span className="block text-[11px] text-slate-400">Masukkan kode diskon jika tersedia</span>
                        </span>
                      </span>
                      <span className="rounded-lg border border-[#E2E8F0] bg-[#FAFAFB] px-2.5 py-1 text-[11.5px] font-semibold text-ink">
                        Tambah
                      </span>
                    </button>
                  ) : (
                    <div className="rounded-xl border border-[#E5E7EB] bg-white p-3">
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={voucherInput}
                          onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                          placeholder="Kode voucher"
                          className="h-9 min-w-0 flex-1 rounded-lg border border-[#E2E8F0] bg-[#FAFAFB] px-3 font-mono text-[12.5px] uppercase text-ink"
                        />
                        <button
                          type="button"
                          onClick={() => void checkVoucher()}
                          className="h-9 shrink-0 rounded-lg bg-[#0F172A] px-3.5 text-[12px] font-semibold text-white hover:bg-[#1E293B]"
                        >
                          Terapkan
                        </button>
                      </div>
                      {voucherErr && <p className="mt-1.5 text-[11.5px] text-[#DC2626]">{voucherErr}</p>}
                    </div>
                  )}
                </div>
              )}

              {/* Rincian Biaya */}
              <div className="mt-5 space-y-2.5 border-t border-[#E8E9EE] pt-5 text-[13px]">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-medium tabular-nums text-ink">Rp{num(product.priceIdr)}</span>
                </div>
                {appliedVoucher && (
                  <div className="flex items-center justify-between text-emerald-700">
                    <span>Diskon ({appliedVoucher.code})</span>
                    <span className="font-semibold tabular-nums">-Rp{num(appliedVoucher.discountIdr)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-slate-600">
                  <span>Biaya Layanan</span>
                  <span className="font-medium text-emerald-700">Gratis</span>
                </div>
                <div className="flex items-baseline justify-between border-t border-[#E8E9EE] pt-3.5">
                  <span className="text-[14px] font-bold text-ink">Total Pembayaran</span>
                  <span className="text-[22px] font-bold tracking-[-0.03em] tabular-nums text-ink">
                    Rp{num(effectivePrice)}
                  </span>
                </div>
              </div>
            </div>

            {/* Trust Footer di Kolom Kiri */}
            <div className="mt-7 flex items-start gap-2.5 rounded-xl border border-[#E8E9EE] bg-white px-3.5 py-3 text-[11.5px] leading-relaxed text-slate-500">
              <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              <span>
                Transaksi terenkripsi dan diproses otomatis 24/7. Akses paket langsung aktif begitu pembayaran terkonfirmasi.
              </span>
            </div>
          </aside>

          {/* KOLOM KANAN: Metode Pembayaran & Aksi (Pure White) */}
          <section className="flex flex-col justify-between bg-white p-6 sm:p-8 lg:col-span-7">
            <div>
              {/* Informasi Akun Pembeli */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#EDEDF0] bg-[#FAFAFB] px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <UserAvatar name={buyerName} avatarUrl={defaultUser?.avatarUrl} size="sm" tone="dark" className="size-8" />
                  <div className="min-w-0 leading-tight">
                    <p className="truncate text-[13px] font-semibold text-ink">{buyerName}</p>
                    <p className="truncate text-[11.5px] text-slate-500">{buyerEmail}</p>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] font-semibold text-emerald-700">
                  {isSandbox ? "Sandbox" : "Akun Terverifikasi"}
                </span>
              </div>

              {initialSyncing && !order ? (
                <div className="mt-10 flex flex-col items-center justify-center py-12 text-center">
                  <Loader2 aria-hidden className="size-8 animate-spin text-[#DC2626]" />
                  <p className="mt-3 text-[14px] font-semibold text-ink">Memverifikasi status pembayaran…</p>
                  <p className="mt-1 text-[12.5px] text-slate-500">
                    Menghubungkan ke BorderPay untuk kode <span className="font-mono">{initialOrderCode}</span>
                  </p>
                </div>
              ) : !order ? (
                <form onSubmit={createOrder} className="mt-6 space-y-5">
                  <div>
                    <p className="text-[12.5px] font-semibold text-ink">Metode Pembayaran</p>

                    {/* 3 Tab Kategori Pembayaran (QRIS · Virtual Account · Dompet Digital) */}
                    <div className="mt-2.5 grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: "qris" as const, label: "QRIS", icon: QrCode },
                          { id: "va" as const, label: "Virtual Account", icon: Building2 },
                          { id: "ewallet" as const, label: "Dompet Digital", icon: Smartphone },
                        ] as const
                      ).map((t) => {
                        const Icon = t.icon;
                        const active = activeTab === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => switchTab(t.id)}
                            className={`flex flex-col items-start gap-1.5 rounded-xl border px-3 py-2.5 text-left transition-all sm:px-3.5 ${
                              active
                                ? "border-[#0F172A] bg-[#F8FAFC] text-ink ring-1 ring-[#0F172A]"
                                : "border-[#E5E7EB] bg-white text-slate-600 hover:border-slate-300 hover:bg-[#FAFAFB]"
                            }`}
                          >
                            <Icon
                              aria-hidden
                              className={`size-4 ${active ? "text-[#DC2626]" : "text-slate-400"}`}
                            />
                            <span className="text-[12px] font-semibold leading-tight sm:text-[12.5px]">
                              {t.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Panel Pilihan Channel Sesuai Tab Aktif */}
                    <div className="mt-4">
                      {activeTab === "qris" && (
                        <div className="space-y-2">
                          {qrisMethods.map((m) => {
                            const selected = selectedMethod === m.code;
                            return (
                              <button
                                key={m.code}
                                type="button"
                                disabled={!m.enabled}
                                onClick={() => setSelectedMethod(m.code)}
                                className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all ${
                                  selected
                                    ? "border-[#0F172A] bg-[#F8FAFC] ring-1 ring-[#0F172A]"
                                    : "border-[#E5E7EB] bg-white hover:border-slate-300"
                                }`}
                              >
                                <div className="flex min-w-0 items-center gap-3">
                                  <PaymentBrandLogo code="QRIS" className="h-8 w-16 shrink-0" />
                                  <div className="min-w-0">
                                    <p className="text-[13.5px] font-semibold text-ink">QRIS Instan</p>
                                    <p className="text-[11.5px] text-slate-500">
                                      Scan dari BCA Mobile, Livin&apos;, BRImo, DANA, GoPay, OVO, atau ShopeePay
                                    </p>
                                  </div>
                                </div>
                                <span
                                  className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full border ${
                                    selected
                                      ? "border-[#0F172A] bg-[#0F172A] text-white"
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
                          <p className="mb-2 text-[11.5px] text-slate-500">
                            Pilih bank tujuan untuk mendapatkan nomor Virtual Account otomatis:
                          </p>
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {vaMethods.map((m) => {
                              const selected = selectedMethod === m.code;
                              return (
                                <button
                                  key={m.code}
                                  type="button"
                                  disabled={!m.enabled}
                                  onClick={() => setSelectedMethod(m.code)}
                                  className={`relative flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-all ${
                                    !m.enabled
                                      ? "cursor-not-allowed border-slate-100 bg-slate-50/70 opacity-55"
                                      : selected
                                        ? "border-[#0F172A] bg-[#F8FAFC] ring-1 ring-[#0F172A]"
                                        : "border-[#E5E7EB] bg-white hover:border-slate-300 hover:bg-[#FAFAFB]"
                                  }`}
                                >
                                  <div className="flex w-full items-center justify-between gap-2">
                                    <PaymentBrandLogo code={m.code} className="h-7 w-[68px] shrink-0" />
                                    {selected && m.enabled && (
                                      <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-white">
                                        <Check className="size-2.5" />
                                      </span>
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="truncate text-[12.5px] font-semibold text-ink">{m.label}</p>
                                    {!m.enabled && (
                                      <p className="text-[10.5px] text-slate-400">Tidak tersedia</p>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {activeTab === "ewallet" && (
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {ewalletMethods.map((m) => {
                              const selected = selectedMethod === m.code;
                              return (
                                <button
                                  key={m.code}
                                  type="button"
                                  disabled={!m.enabled}
                                  onClick={() => setSelectedMethod(m.code)}
                                  className={`relative flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-all ${
                                    !m.enabled
                                      ? "cursor-not-allowed border-slate-100 bg-slate-50/70 opacity-55"
                                      : selected
                                        ? "border-[#0F172A] bg-[#F8FAFC] ring-1 ring-[#0F172A]"
                                        : "border-[#E5E7EB] bg-white hover:border-slate-300 hover:bg-[#FAFAFB]"
                                  }`}
                                >
                                  <div className="flex w-full items-center justify-between gap-2">
                                    <PaymentBrandLogo code={m.code} className="h-7 w-[68px] shrink-0" />
                                    {selected && m.enabled && (
                                      <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-white">
                                        <Check className="size-2.5" />
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex w-full items-center justify-between gap-1">
                                    <p className="truncate text-[12.5px] font-semibold text-ink">{m.label}</p>
                                    {!m.enabled && (
                                      <span className="shrink-0 rounded bg-slate-200/70 px-1.5 py-0.5 text-[9.5px] font-semibold text-slate-500">
                                        Segera
                                      </span>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          {/* Input Nomor HP OVO */}
                          {isBorderPay && selectedMethodObj?.requiresPhone && (
                            <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFB] p-3.5">
                              <label htmlFor="ovo-phone" className="mb-1.5 block text-[12px] font-semibold text-ink">
                                Nomor HP Terdaftar di OVO
                              </label>
                              <input
                                id="ovo-phone"
                                type="tel"
                                inputMode="numeric"
                                value={customerPhone}
                                onChange={(e) => setCustomerPhone(e.target.value)}
                                placeholder="081234567890"
                                className="h-10 w-full rounded-lg border border-[#D8DCE3] bg-white px-3 text-[13.5px] text-ink"
                              />
                              <p className="mt-1 text-[11px] text-slate-500">
                                Permintaan pembayaran akan muncul langsung di notifikasi aplikasi OVO Anda.
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {err && (
                    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] text-[#B91C1C]">
                      {err}
                    </div>
                  )}

                  {/* Ringkasan Mini + Tombol Bayar Utama */}
                  <div className="space-y-3 border-t border-[#F0F0F3] pt-5">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-slate-500">Metode terpilih</span>
                      <span className="inline-flex items-center gap-2 font-semibold text-ink">
                        {selectedMethodObj && <PaymentBrandLogo code={selectedMethodObj.code} className="h-5 w-11" />}
                        <span>{selectedMethodObj?.label ?? selectedMethod}</span>
                      </span>
                    </div>

                    <button
                      type="submit"
                      disabled={busy || !selectedMethodObj?.enabled}
                      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-6 text-[14.5px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(220,38,38,0.65)] transition-colors hover:bg-[#B91C1C] disabled:opacity-50"
                    >
                      <Lock aria-hidden className="size-4" />
                      <span>{busy ? "Memproses Pembayaran…" : `Bayar Rp${num(effectivePrice)}`}</span>
                    </button>
                  </div>
                </form>
              ) : order.status === "PENDING" ? (
                isBorderPay ? (
                  <div className="mt-6 space-y-5">
                    <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAFB] p-5 text-center">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200/80">
                        <Clock aria-hidden className="size-3.5" />
                        Menunggu Pembayaran
                      </span>
                      <div className="mx-auto mt-3 flex justify-center">
                        <PaymentBrandLogo code={order.paymentMethod} className="h-8 w-[76px]" />
                      </div>
                      <p className="mt-2.5 font-mono text-[11.5px] text-slate-500">Kode Transaksi · {order.orderCode}</p>
                      <p className="mt-1 text-[28px] font-bold tracking-[-0.03em] text-ink tabular-nums">
                        Rp{num(bpPayment?.customerPays ?? order.amountIdr)}
                      </p>

                      {qrDataUrl ? (
                        <div className="mx-auto mt-4 flex flex-col items-center">
                          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-xs">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={qrDataUrl}
                              alt={`QRIS Pembayaran ${order.orderCode}`}
                              width={220}
                              height={220}
                              className="size-[200px] object-contain sm:size-[220px]"
                            />
                          </div>
                          <p className="mx-auto mt-2.5 max-w-xs text-[12px] leading-relaxed text-slate-500">
                            Scan langsung menggunakan BCA Mobile, Livin&apos;, BRImo, DANA, GoPay, OVO, atau ShopeePay.
                          </p>
                        </div>
                      ) : (
                        <p className="mx-auto mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-slate-500">
                          Selesaikan pembayaran melalui halaman resmi BorderPay. Paket Anda otomatis aktif setelah terverifikasi.
                        </p>
                      )}

                      {bpPayment?.vaNumber && (
                        <div className="mx-auto mt-4 max-w-sm rounded-xl border border-[#E2E8F0] bg-white p-3.5 text-left">
                          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                            Nomor Virtual Account {bpPayment.vaBank ?? ""}
                          </p>
                          <div className="mt-1 flex items-center justify-between gap-2">
                            <span className="font-mono text-[16px] font-bold tracking-wider text-ink">
                              {bpPayment.vaNumber}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyText("va", bpPayment.vaNumber!)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[11.5px] font-semibold text-ink hover:bg-slate-100"
                            >
                              {copiedKey === "va" ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                              {copiedKey === "va" ? "Disalin" : "Salin"}
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
                        {qrDataUrl ? (
                          <a
                            href={qrDataUrl}
                            download={`QRIS-${order.orderCode}.png`}
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
                          >
                            <Download aria-hidden className="size-4" />
                            <span>Simpan QRIS</span>
                          </a>
                        ) : payRedirectUrl ? (
                          <a
                            href={payRedirectUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-6 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                          >
                            <span>Lanjut Bayar Sekarang</span>
                            <ExternalLink aria-hidden className="size-4" />
                          </a>
                        ) : null}
                        <button
                          type="button"
                          disabled={checkingStatus}
                          onClick={() => void syncOrderStatus(order.orderCode, false)}
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-5 text-[13px] font-semibold text-ink transition-colors hover:bg-slate-50 disabled:opacity-50"
                        >
                          <RefreshCw aria-hidden className={`size-4 ${checkingStatus ? "animate-spin" : ""}`} />
                          <span>{checkingStatus ? "Mengecek..." : "Cek Status"}</span>
                        </button>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px]">
                        {qrDataUrl && payRedirectUrl && (
                          <a
                            href={payRedirectUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-ink"
                          >
                            <span>Buka di halaman BorderPay</span>
                            <ExternalLink aria-hidden className="size-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            if (order) {
                              await fetch("/api/checkout", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ orderId: order.id, status: "CANCELLED" }),
                              }).catch(() => {});
                            }
                            if (typeof window !== "undefined") {
                              window.history.replaceState(null, "", `/checkout/${encodeURIComponent(product.slug)}`);
                            }
                            setOrder(null);
                            setBpPayment(null);
                          }}
                          className="font-medium text-slate-400 underline decoration-slate-300 underline-offset-4 hover:text-ink"
                        >
                          Batalkan &amp; ubah metode
                        </button>
                      </div>
                    </div>

                    <p className="text-center text-[11.5px] text-slate-400">
                      Status dicek otomatis setiap 5 detik. Sudah selesai bayar? Klik <strong>Cek Status</strong> di atas.
                    </p>
                  </div>
                ) : (
                  <div className="mt-6 space-y-5 text-center">
                    <div className="mx-auto inline-flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-[#FAFAFB] px-8 py-6">
                      <PaymentBrandLogo code={order.paymentMethod} className="h-8 w-[76px]" />
                      <p className="mt-3 font-mono text-[12px] text-slate-500">{order.orderCode}</p>
                      <p className="mt-1 text-[24px] font-bold text-ink tabular-nums">Rp{num(order.amountIdr)}</p>
                    </div>
                    <p className="text-[13px] text-slate-500">
                      Mode Sandbox lokal (tanpa transfer uang nyata). Klik tombol di bawah untuk menguji aktivasi paket.
                    </p>
                    <div className="flex flex-wrap justify-center gap-2.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void simulatePayment("PAID")}
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-600 px-6 text-[13.5px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 aria-hidden className="size-4" /> Simulasikan Bayar Lunas
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void simulatePayment("CANCELLED")}
                        className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-[13.5px] font-medium text-ink hover:bg-slate-50"
                      >
                        <XCircle aria-hidden className="size-4" /> Batalkan
                      </button>
                    </div>
                  </div>
                )
              ) : order.status === "PAID" ? (
                <div className="mt-6 space-y-5 text-center">
                  <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="size-8" />
                  </span>
                  <div>
                    <h2 className="text-[20px] font-bold tracking-[-0.02em] text-ink">
                      Pembayaran Berhasil &amp; Paket Aktif
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-[13px] leading-relaxed text-slate-500">
                      Seluruh akses paket sudah aktif otomatis di akun Anda. Bukti pembayaran juga telah dikirim ke email Anda.
                    </p>
                  </div>

                  <div className="mx-auto max-w-sm divide-y divide-[#F1F5F9] rounded-2xl border border-[#E5E7EB] bg-[#FAFAFB] text-left text-[12.5px]">
                    <div className="flex items-center justify-between px-4 py-2.5">
                      <span className="text-slate-500">Kode Transaksi</span>
                      <span className="font-mono font-bold text-ink">{order.orderCode}</span>
                    </div>
                    <div className="flex items-center justify-between px-4 py-2.5">
                      <span className="text-slate-500">Paket</span>
                      <span className="font-semibold text-ink">{order.productName}</span>
                    </div>
                    <div className="flex items-center justify-between px-4 py-2.5">
                      <span className="text-slate-500">Total Dibayar</span>
                      <span className="font-bold text-emerald-700 tabular-nums">Rp{num(order.amountIdr)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                    <Link
                      href="/tryout"
                      className="inline-flex h-11 items-center rounded-xl bg-[#DC2626] px-6 text-[13.5px] font-semibold text-white hover:bg-[#B91C1C]"
                    >
                      Mulai Tryout Sekarang
                    </Link>
                    <Link
                      href="/dashboard"
                      className="inline-flex h-11 items-center rounded-xl border border-slate-200 bg-white px-5 text-[13.5px] font-semibold text-ink hover:bg-slate-50"
                    >
                      Buka Dashboard Saya
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="mt-6 space-y-4 text-center">
                  <span
                    className={`mx-auto inline-flex size-14 items-center justify-center rounded-2xl ${
                      order.status === "EXPIRED" ? "bg-amber-50 text-amber-600" : "bg-red-50 text-[#DC2626]"
                    }`}
                  >
                    {order.status === "EXPIRED" ? <Clock className="size-7" /> : <XCircle className="size-7" />}
                  </span>
                  <div>
                    <h2 className="text-[19px] font-bold tracking-[-0.02em] text-ink">
                      {order.status === "EXPIRED" ? "Batas Waktu Pembayaran Berakhir" : "Transaksi Dibatalkan"}
                    </h2>
                    <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-slate-500">
                      Transaksi <strong className="font-mono text-ink">{order.orderCode}</strong>{" "}
                      {order.status === "EXPIRED"
                        ? "telah kedaluwarsa sebelum pembayaran diterima. Anda bisa membuat transaksi baru kapan saja."
                        : "tidak dilanjutkan atau dibatalkan. Silakan coba kembali dengan metode pembayaran pilihan Anda."}
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setOrder(null);
                        setBpPayment(null);
                      }}
                      className="inline-flex h-10 items-center rounded-xl bg-[#0F172A] px-5 text-[13px] font-semibold text-white hover:bg-[#1E293B]"
                    >
                      Coba Bayar Lagi
                    </button>
                    <Link
                      href="/paket"
                      className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-[13px] font-semibold text-ink hover:bg-slate-50"
                    >
                      Pilih Paket Lain
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Legal Minimalis ala Stripe Checkout */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-[#F1F5F9] pt-4 text-[11.5px] text-slate-400">
              <span>Pembayaran diproses aman via BorderPay</span>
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
      </div>
    </div>
  );
}
