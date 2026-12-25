import { NextResponse } from "next/server";
import {
  getBorderPayPaymentStatus,
  verifyBorderPayWebhookSignature,
  verifyBorderPayWebhookToken,
  verifyMidtransSignature,
  verifyXenditCallbackToken,
} from "@/lib/payment/adapter";
import { findOrderByCode } from "@/lib/tryout/orders";
import { recordOrderEvent } from "@/lib/tryout/order-events";
import { applyGatewayStatus, PaymentMismatch } from "@/lib/payment/reconcile";
import type { PaymentProviderName } from "@/lib/payment/adapter";

async function confirm(code: string, provider: PaymentProviderName, status: "PAID" | "EXPIRED" | "CANCELLED", amount: number | null, referenceId = code) {
  const order = await findOrderByCode(code);
  if (!order) return NextResponse.json({ ok: true, ignored: "order_not_found" });
  await recordOrderEvent(order.orderCode, "WEBHOOK", `${provider} mengirim status ${status}${amount === null ? "" : `, Rp${amount}`}`, provider);
  try {
    await applyGatewayStatus(order, { provider, referenceId, status, amount }, "webhook:" + provider);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof PaymentMismatch) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}

function parseNumericAmount(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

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
    if (process.env.BORDERPAY_WEBHOOK_SECRET?.trim()) {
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

    let verifiedId = referenceId;
    let eventName = String(body.event ?? bpEventHeader ?? "").toLowerCase();
    let remoteStatus = String(dataObj.status ?? "").toLowerCase();
    let paidAmount = parseNumericAmount(dataObj.order_amount ?? dataObj.amount);

    // Tanpa BORDERPAY_WEBHOOK_TOKEN, isi & header request tidak bisa dipercaya: hanya status dari API BorderPay yang dipakai
    if (!hasConfiguredToken) {
      const verified = await getBorderPayPaymentStatus(referenceId);
      if (!verified) {
        return NextResponse.json({ error: "Gagal memverifikasi status transaksi ke BorderPay." }, { status: 401 });
      }
      remoteStatus = verified.status;
      eventName = "";
      paidAmount = verified.amount;
      verifiedId = verified.referenceId;
    }

    const isPaid = (!remoteStatus && eventName === "payment.paid") || remoteStatus === "paid";
    const isExpired = (!remoteStatus && eventName === "payment.expired") || remoteStatus === "expired";
    const isFailed = (!remoteStatus && eventName === "payment.failed") || remoteStatus === "failed";

    const next = isPaid ? "PAID" : isExpired ? "EXPIRED" : isFailed ? "CANCELLED" : null;
    return next ? confirm(referenceId, "borderpay", next, paidAmount, verifiedId) : NextResponse.json({ ok: true });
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
      txStatus === "settlement" || (txStatus === "capture" && body.fraud_status !== "challenge")
        ? "PAID"
        : txStatus === "expire"
          ? "EXPIRED"
          : txStatus === "cancel" || txStatus === "deny"
            ? "CANCELLED"
            : null;

    if (nextStatus) return confirm(body.order_id, "midtrans", nextStatus, parseNumericAmount(body.gross_amount));
    return NextResponse.json({ ok: true });
  }

  // 3. Xendit Webhook
  const xenditToken = req.headers.get("x-callback-token");
  if (xenditToken) {
    if (!verifyXenditCallbackToken(xenditToken)) {
      return NextResponse.json({ error: "Invalid Xendit callback token." }, { status: 401 });
    }
    const orderCode = String(body.external_id ?? "");
    const xStatus = String(body.status ?? "").toUpperCase();
    const nextStatus = xStatus === "PAID" || xStatus === "SETTLED" ? "PAID" : xStatus === "EXPIRED" ? "EXPIRED" : null;
    if (nextStatus && orderCode) return confirm(orderCode, "xendit", nextStatus, parseNumericAmount(body.paid_amount ?? body.amount));
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Format webhook tidak dikenali." }, { status: 400 });
}
