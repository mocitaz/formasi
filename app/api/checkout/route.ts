import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimitAsync, clientIp } from "@/lib/cache/store";
import { activePaymentProvider, checkoutPaymentOptions, createBorderPayPayment, isSandboxSelfPayAllowed } from "@/lib/payment/adapter";
import { BankUnavailableError, readBankStore } from "@/lib/tryout/bank";
import { SITE_URL } from "@/lib/site";
import { appendAuditLog } from "@/lib/tryout/runtime";
import { attachOrderPaymentData, createOrder, findOrderById, updateOrderStatus } from "@/lib/tryout/orders";
import { sendOrderPendingEmail } from "@/lib/email/brevo";

const CreateOrderSchema = z.object({
  productId: z.string().min(1),
  productSlug: z.string().max(120).optional(),
  paymentMethod: z.string().min(1),
  customerPhone: z.string().max(24).nullable().optional(),
  userName: z.string().max(80).optional(),
  userEmail: z.string().email().optional(),
  voucherCode: z.string().max(40).nullable().optional(),
});

const PatchOrderSchema = z.object({
  orderId: z.string().min(1),
  status: z.enum(["PAID", "CANCELLED", "EXPIRED"]),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu sebelum melakukan checkout." }, { status: 401 });
  }
  const rl = await checkRateLimitAsync(`checkout:create:${user.email}:${clientIp(req)}`, 10, 300);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan checkout dalam waktu singkat. Coba lagi dalam beberapa menit." },
      { status: 429 },
    );
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON tidak valid." }, { status: 400 });
  }
  const parsed = CreateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data checkout tidak valid." }, { status: 400 });
  }

  let options: Awaited<ReturnType<typeof checkoutPaymentOptions>>;
  try {
    options = await checkoutPaymentOptions((await readBankStore({ required: true })).paymentMethods);
  } catch (e) {
    if (!(e instanceof BankUnavailableError)) throw e;
    return NextResponse.json({ error: e.message }, { status: 503, headers: { "Retry-After": "10" } });
  }
  if (!options.some((o) => o.enabled && o.code === parsed.data.paymentMethod)) {
    return NextResponse.json({ error: "Metode pembayaran ini sedang tidak tersedia. Pilih metode lain." }, { status: 422 });
  }

  const provider = activePaymentProvider();
  const isOvo = parsed.data.paymentMethod.toUpperCase() === "EWALLET_OVO" || parsed.data.paymentMethod.toUpperCase() === "OVO";
  if (provider === "borderpay" && isOvo) {
    const cleanPhone = (parsed.data.customerPhone ?? "").replace(/\D/g, "");
    if (cleanPhone.length < 9) {
      return NextResponse.json(
        { error: "Nomor HP OVO (minimal 9 digit) wajib diisi untuk pembayaran via OVO." },
        { status: 422 },
      );
    }
  }

  try {
    const order = await createOrder({
      productId: parsed.data.productId,
      paymentMethod: parsed.data.paymentMethod,
      userName: user.name,
      userEmail: user.email,
      voucherCode: parsed.data.voucherCode ?? null,
      userActiveTier: user.activeTier,
      buyerId: user.id,
      provider,
    });

    // Jika total 0 (voucher diskon 100%), langsung aktifkan tanpa perlu payment gateway
    if (order.amountIdr <= 0) {
      const paid = await updateOrderStatus(order.id, "PAID");
      return NextResponse.json({ order: paid ?? order, provider: "voucher_free" }, { status: 201 });
    }

    if (provider === "borderpay") {
      const baseUrl = SITE_URL.replace(/\/$/, "");
      const returnPath = parsed.data.productSlug
        ? `/checkout/${encodeURIComponent(parsed.data.productSlug)}?order=${encodeURIComponent(order.orderCode)}`
        : `/dashboard?order=${encodeURIComponent(order.orderCode)}`;
      const returnUrl = `${baseUrl}${returnPath}`;

      try {
        const payment = await createBorderPayPayment({
          orderCode: order.orderCode,
          amountIdr: order.amountIdr,
          paymentMethodCode: parsed.data.paymentMethod,
          customerPhone: parsed.data.customerPhone ?? null,
          returnUrl,
        });
        const paymentData = {
          payUrl: payment.payUrl,
          qrString: payment.qrString,
          vaNumber: payment.vaNumber,
          vaBank: payment.vaBank,
          checkoutUrl: payment.checkoutUrl,
          expiresAt: payment.expiresAt,
          customerPays: payment.customerPays,
        };
        await attachOrderPaymentData(order.id, paymentData);
        const methodLabel = options.find((o) => o.code === parsed.data.paymentMethod)?.label || parsed.data.paymentMethod;
        void sendOrderPendingEmail({
          toEmail: user.email,
          toName: user.name,
          orderCode: order.orderCode,
          productName: order.productName,
          amountIdr: order.amountIdr,
          paymentMethodLabel: methodLabel,
          checkoutUrl: payment.checkoutUrl || returnUrl,
          expiresAt: payment.expiresAt || undefined,
        });
        return NextResponse.json(
          { order: { ...order, paymentData }, provider: "borderpay", payment },
          { status: 201 },
        );
      } catch (err) {
        await updateOrderStatus(order.id, "CANCELLED");
        return NextResponse.json(
          { error: (err as Error).message || "Gagal membuat transaksi di BorderPay. Coba metode lain." },
          { status: 422 },
        );
      }
    }

    const methodLabel = options.find((o) => o.code === parsed.data.paymentMethod)?.label || parsed.data.paymentMethod;
    const baseUrl = SITE_URL.replace(/\/$/, "");
    const fallbackUrl = parsed.data.productSlug
      ? `${baseUrl}/checkout/${encodeURIComponent(parsed.data.productSlug)}?order=${encodeURIComponent(order.orderCode)}`
      : `${baseUrl}/dashboard?tab=paket`;
    void sendOrderPendingEmail({
      toEmail: user.email,
      toName: user.name,
      orderCode: order.orderCode,
      productName: order.productName,
      amountIdr: order.amountIdr,
      paymentMethodLabel: methodLabel,
      checkoutUrl: fallbackUrl,
    });

    return NextResponse.json({ order, provider }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 422 });
  }
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON tidak valid." }, { status: 400 });
  }
  const parsed = PatchOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Status order tidak valid." }, { status: 400 });
  }

  // Proteksi IDOR: hanya pemilik order atau ADMIN yang boleh mengubah order
  const target = await findOrderById(parsed.data.orderId);
  if (!target) return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });
  const isOwner = target.snapshot?.buyerId ? target.snapshot.buyerId === user.id : target.userEmail.toLowerCase() === user.email.toLowerCase();
  if (!isOwner && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Kamu tidak berhak mengubah transaksi ini." }, { status: 403 });
  }

  // Proteksi produksi: self-mark PAID hanya diizinkan pada mode SANDBOX di luar production
  if (parsed.data.status === "PAID" && (!isSandboxSelfPayAllowed() || (target.snapshot && target.snapshot.provider !== "sandbox")) && user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Konfirmasi pembayaran produksi diproses otomatis melalui webhook gateway." },
      { status: 403 },
    );
  }

  const order = await updateOrderStatus(parsed.data.orderId, parsed.data.status);
  if (!isOwner) await appendAuditLog(user.email, "UPDATE_ORDER", target.orderCode, `${target.status} → ${order?.status ?? parsed.data.status}`);
  return NextResponse.json({ order });
}
