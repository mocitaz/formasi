import { NextResponse } from "next/server";
import {
  getBorderPayPaymentStatus,
  verifyBorderPayWebhookSignature,
  verifyBorderPayWebhookToken,
  verifyMidtransSignature,
} from "@/lib/payment/adapter";
import { appendAuditLog, readRuntimeStore, updateOrderStatus } from "@/lib/tryout/runtime";

export async function POST(req: Request) {
  const rawBody = await req.text().catch(() => "");
  if (!rawBody) return NextResponse.json({ error: "Payload kosong." }, { status: 400 });

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  // 1. BorderPay Webhook
  const bpEventHeader = req.headers.get("x-borderpay-event");
  const bpTokenHeader = req.headers.get("x-borderpay-token");
  const bpSigHeader = req.headers.get("x-borderpay-signature");
  const isBorderPay =
    Boolean(bpEventHeader) ||
    Boolean(bpTokenHeader) ||
    (typeof body.event === "string" && body.event.startsWith("payment."));

  if (isBorderPay) {
    const hasConfiguredToken = Boolean(process.env.BORDERPAY_WEBHOOK_TOKEN?.trim());
    if (hasConfiguredToken && !verifyBorderPayWebhookToken(bpTokenHeader)) {
      return NextResponse.json({ error: "Invalid BorderPay webhook token." }, { status: 401 });
    }
    if (process.env.BORDERPAY_WEBHOOK_SECRET?.trim() && bpSigHeader) {
      if (!verifyBorderPayWebhookSignature(rawBody, bpSigHeader)) {
        return NextResponse.json({ error: "Invalid BorderPay webhook signature." }, { status: 401 });
      }
    }

    const dataObj =
      body.data && typeof body.data === "object" ? (body.data as Record<string, unknown>) : body;
    const referenceId = String(dataObj.reference_id ?? dataObj.order_id ?? "").trim();
    if (!referenceId) {
      return NextResponse.json({ ok: true, ignored: "missing_reference_id" });
    }

    const eventName = String(bpEventHeader ?? body.event ?? "").toLowerCase();
    let remoteStatus = String(dataObj.status ?? "").toLowerCase();

    // Zero-trust fallback: jika BORDERPAY_WEBHOOK_TOKEN belum disetel, verifikasi langsung ke BorderPay API
    if (!hasConfiguredToken) {
      const verified = await getBorderPayPaymentStatus(referenceId);
      if (!verified) {
        return NextResponse.json({ error: "Gagal memverifikasi status transaksi ke BorderPay." }, { status: 401 });
      }
      remoteStatus = verified.status;
    }

    const isPaid = eventName === "payment.paid" || remoteStatus === "paid";
    const isExpired = eventName === "payment.expired" || remoteStatus === "expired";
    const isFailed = eventName === "payment.failed" || remoteStatus === "failed";

    const runtime = await readRuntimeStore();
    const target = runtime.orders.find((o) => o.orderCode === referenceId);
    if (!target) {
      return NextResponse.json({ ok: true, ignored: "order_not_found" });
    }

    // Sesuai dokumen BorderPay: jika sempat expired lalu paid, anggap paid sebagai status final
    if (isPaid) {
      await updateOrderStatus(target.id, "PAID");
      await appendAuditLog("webhook:borderpay", "PAYMENT_WEBHOOK", target.orderCode, "Status -> PAID");
    } else if (isExpired && target.status !== "PAID") {
      await updateOrderStatus(target.id, "EXPIRED");
      await appendAuditLog("webhook:borderpay", "PAYMENT_WEBHOOK", target.orderCode, "Status -> EXPIRED");
    } else if (isFailed && target.status !== "PAID") {
      await updateOrderStatus(target.id, "CANCELLED");
      await appendAuditLog("webhook:borderpay", "PAYMENT_WEBHOOK", target.orderCode, "Status -> CANCELLED");
    }

    return NextResponse.json({ ok: true });
  }

  // 2. Midtrans Webhook
  if (typeof body.signature_key === "string" && typeof body.order_id === "string") {
    const valid = verifyMidtransSignature({
      orderId: body.order_id,
      statusCode: String(body.status_code ?? ""),
      grossAmount: String(body.gross_amount ?? ""),
      signatureKey: body.signature_key,
    });
    if (!valid) return NextResponse.json({ error: "Invalid Midtrans signature." }, { status: 401 });

    const txStatus = String(body.transaction_status ?? "");
    const nextStatus =
      txStatus === "settlement" || txStatus === "capture"
        ? "PAID"
        : txStatus === "expire"
          ? "EXPIRED"
          : txStatus === "cancel" || txStatus === "deny"
            ? "CANCELLED"
            : null;

    if (nextStatus) {
      const runtime = await readRuntimeStore();
      const target = runtime.orders.find((o) => o.orderCode === body.order_id);
      if (target) {
        await updateOrderStatus(target.id, nextStatus);
        await appendAuditLog("webhook:midtrans", "PAYMENT_WEBHOOK", target.orderCode, `Status -> ${nextStatus}`);
      }
    }
    return NextResponse.json({ ok: true });
  }

  // 3. Xendit Webhook
  const xenditToken = req.headers.get("x-callback-token");
  if (xenditToken) {
    if (xenditToken !== process.env.XENDIT_CALLBACK_TOKEN?.trim()) {
      return NextResponse.json({ error: "Invalid Xendit callback token." }, { status: 401 });
    }
    const orderCode = String(body.external_id ?? "");
    const xStatus = String(body.status ?? "").toUpperCase();
    const nextStatus = xStatus === "PAID" || xStatus === "SETTLED" ? "PAID" : xStatus === "EXPIRED" ? "EXPIRED" : null;
    if (nextStatus && orderCode) {
      const runtime = await readRuntimeStore();
      const target = runtime.orders.find((o) => o.orderCode === orderCode);
      if (target) {
        await updateOrderStatus(target.id, nextStatus);
        await appendAuditLog("webhook:xendit", "PAYMENT_WEBHOOK", target.orderCode, `Status -> ${nextStatus}`);
      }
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Format webhook tidak dikenali." }, { status: 400 });
}
