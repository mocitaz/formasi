"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, CreditCard, QrCode, ShieldCheck, XCircle } from "lucide-react";
import type { AdminProduct, PaymentMethodConfig } from "@/lib/tryout/bank";
import type { SandboxOrder } from "@/lib/tryout/runtime";
import { num } from "@/lib/format";

export function SandboxCheckoutClient({
  product,
  methods,
  defaultUser,
}: {
  product: AdminProduct;
  methods: PaymentMethodConfig[];
  defaultUser: { name: string; email: string } | null;
}) {
  const router = useRouter();
  const enabledMethods = methods.filter((m) => m.enabled);
  const [selectedMethod, setSelectedMethod] = useState(enabledMethods[0]?.code ?? "QRIS");
  const buyerName = defaultUser?.name ?? "Peserta Portal CPNS";
  const buyerEmail = defaultUser?.email ?? "peserta@portalcpns.com";
  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; discountIdr: number; finalIdr: number } | null>(null);
  const [voucherErr, setVoucherErr] = useState<string | null>(null);
  const [order, setOrder] = useState<SandboxOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const effectivePrice = appliedVoucher ? appliedVoucher.finalIdr : product.priceIdr;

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
    } catch {
      setAppliedVoucher(null);
      setVoucherErr("Gagal terhubung ke server untuk cek voucher.");
    }
  };

  const createOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          paymentMethod: selectedMethod,
          userName: buyerName,
          userEmail: buyerEmail,
          voucherCode: appliedVoucher?.code ?? null,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error ?? "Gagal membuat invoice.");
        return;
      }
      setOrder(d.order);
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

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link href="/paket" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" /> Kembali ke Daftar Paket
      </Link>

      <div className="rounded-[28px] border border-[#EDEDF0] bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0F0F3] pb-4">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
              SANDBOX MODE · Tanpa Registrasi Merchant
            </span>
            <h1 className="mt-2 text-[22px] font-semibold tracking-[-0.03em] text-ink">Checkout {product.name}</h1>
          </div>
          <div className="text-right">
            <p className="text-[24px] font-bold text-[#DC2626] tabular-nums">Rp{num(effectivePrice)}</p>
            {appliedVoucher && (
              <p className="text-[11.5px] font-semibold text-emerald-700">
                Hemat Rp{num(appliedVoucher.discountIdr)} ({appliedVoucher.code})
              </p>
            )}
            <p className="text-[12px] text-muted">Aktif {product.durationDays} hari</p>
          </div>
        </div>

        {!order ? (
          <form onSubmit={createOrder} className="mt-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EDEDF0] bg-[#FAFAFB] px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-ink text-[13px] font-bold text-white">
                  {buyerName.slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Akun Pembeli</p>
                  <p className="text-[13.5px] font-semibold text-ink">{buyerName}</p>
                  <p className="text-[12px] text-muted">{buyerEmail}</p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                Terverifikasi
              </span>
            </div>

            <div>
              <p className="mb-2 text-[12.5px] font-semibold text-ink">Pilih Metode Pembayaran</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {enabledMethods.map((m) => (
                  <button
                    key={m.code}
                    type="button"
                    onClick={() => setSelectedMethod(m.code)}
                    className={`flex items-center gap-2.5 rounded-xl border p-3 text-left text-[13px] transition-all ${
                      selectedMethod === m.code
                        ? "border-[#DC2626] bg-red-50/50 font-semibold text-ink ring-1 ring-[#DC2626]/20"
                        : "border-[#EDEDF0] bg-[#FAFAFB] text-ink hover:bg-white"
                    }`}
                  >
                    <CreditCard aria-hidden className="size-4 shrink-0 text-muted" />
                    <span className="truncate">{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-[12.5px] font-semibold text-ink">Kode Voucher / Promo (opsional)</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={voucherInput}
                  onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                  placeholder="Coba: CPNS2026 atau PEJUANGNIP"
                  className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-[#FAFAFB] px-3 font-mono text-[13px] uppercase text-ink"
                />
                <button
                  type="button"
                  onClick={() => void checkVoucher()}
                  className="h-10 rounded-xl bg-ink px-4 text-[12.5px] font-semibold text-white hover:bg-ink/85"
                >
                  Terapkan
                </button>
              </div>
              {voucherErr && <p className="mt-1 text-[12px] text-[#DC2626]">{voucherErr}</p>}
            </div>

            {err && <p className="text-[13px] text-[#DC2626]">{err}</p>}

            <button
              type="submit"
              disabled={busy || enabledMethods.length === 0}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#DC2626] text-[14px] font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50"
            >
              {busy ? "Membuat Invoice…" : `Buat Invoice Rp${num(effectivePrice)}`}
            </button>
          </form>
        ) : order.status === "PENDING" ? (
          <div className="mt-6 space-y-5 text-center">
            <div className="mx-auto inline-flex size-28 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-ink/25 bg-[#FAFAFB]">
              <QrCode aria-hidden className="size-14 text-ink" />
              <span className="mt-1 font-mono text-[10px] font-semibold text-muted">{order.paymentMethod}</span>
            </div>
            <div>
              <p className="font-mono text-[12px] text-muted">Invoice: {order.orderCode}</p>
              <p className="mt-1 text-[22px] font-bold text-ink tabular-nums">Rp{num(order.amountIdr)}</p>
              <p className="mt-1 text-[13px] text-muted">
                Ini adalah simulasi Sandbox (tanpa transfer uang sungguhan). Klik tombol di bawah untuk menguji aktivasi paket &amp; pencatatan order di Admin Panel.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => void simulatePayment("PAID")}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-600 px-6 text-[14px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckCircle2 aria-hidden className="size-4" /> Simulasikan Bayar Sukses
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void simulatePayment("CANCELLED")}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F5F5F7] px-5 text-[14px] font-medium text-ink hover:bg-[#EDEDF0]"
              >
                <XCircle aria-hidden className="size-4" /> Batalkan
              </button>
            </div>
          </div>
        ) : order.status === "PAID" ? (
          <div className="mt-6 space-y-4 text-center">
            <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <ShieldCheck className="size-8" />
            </span>
            <h2 className="text-[20px] font-semibold text-ink">Pembayaran Berhasil &amp; Paket Aktif!</h2>
            <p className="text-[13.5px] text-muted">
              Invoice <strong className="font-mono text-ink">{order.orderCode}</strong> senilai{" "}
              <strong className="text-ink">Rp{num(order.amountIdr)}</strong> telah tercatat lunas di Admin Panel.
            </p>
            <div className="flex flex-wrap justify-center gap-2.5 pt-2">
              <Link
                href="/tryout"
                className="inline-flex h-11 items-center rounded-xl bg-ink px-6 text-[14px] font-semibold text-white hover:bg-ink/85"
              >
                Mulai Tryout Sekarang
              </Link>
              <Link
                href="/admin"
                className="inline-flex h-11 items-center rounded-xl bg-[#F5F5F7] px-5 text-[14px] font-semibold text-ink hover:bg-[#EDEDF0]"
              >
                Lihat di Admin Panel
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-4 text-center">
            <p className="text-[15px] font-semibold text-[#DC2626]">Invoice {order.orderCode} dibatalkan.</p>
            <button
              type="button"
              onClick={() => setOrder(null)}
              className="inline-flex h-10 items-center rounded-xl bg-ink px-5 text-[13px] font-semibold text-white"
            >
              Buat Invoice Baru
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
