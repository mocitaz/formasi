import { NextResponse } from "next/server";
import {
  getBorderPayPaymentStatus,
  verifyBorderPayWebhookSignature,
  verifyBorderPayWebhookToken,
  verifyMidtransSignature,
  verifyXenditCallbackToken,
} from "@/lib/payment/adapter";
import { findOrderByCode, updateOrderStatus } from "@/lib/tryout/orders";
import { appendAuditLog } from "@/lib/tryout/runtime";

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

    let eventName = String(bpEventHeader ?? body.event ?? "").toLowerCase();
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
      if (verified.amount > 0) paidAmount = verified.amount;
    }

    const isPaid = eventName === "payment.paid" || remoteStatus === "paid";
    const isExpired = eventName === "payment.expired" || remoteStatus === "expired";
    const isFailed = eventName === "payment.failed" || remoteStatus === "failed";

    const target = await findOrderByCode(referenceId);
    if (!target) {
      return NextResponse.json({ ok: true, ignored: "order_not_found" });
    }

    // Sesuai dokumen BorderPay: jika sempat expired lalu paid, anggap paid sebagai status final
    if (isPaid) {
      if (paidAmount !== null && paidAmount < target.amountIdr) {
        await appendAuditLog(
          "webhook:borderpay",
          "PAYMENT_AMOUNT_MISMATCH",
          target.orderCode,
          `Paid=${paidAmount} < Expected=${target.amountIdr}`,
        );
        return NextResponse.json({ error: "Nominal pembayaran tidak sesuai dengan nilai order." }, { status: 400 });
      }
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
      txStatus === "settlement" || (txStatus === "capture" && body.fraud_status !== "challenge")
        ? "PAID"
        : txStatus === "expire"
          ? "EXPIRED"
          : txStatus === "cancel" || txStatus === "deny"
            ? "CANCELLED"
            : null;

    if (nextStatus) {
      const target = await findOrderByCode(body.order_id);
      if (target) {
        if (nextStatus === "PAID") {
          const gross = parseNumericAmount(body.gross_amount);
          if (gross !== null && gross < target.amountIdr) {
            await appendAuditLog(
              "webhook:midtrans",
              "PAYMENT_AMOUNT_MISMATCH",
              target.orderCode,
              `Gross=${gross} < Expected=${target.amountIdr}`,
            );
            return NextResponse.json({ error: "Nominal pembayaran Midtrans tidak sesuai." }, { status: 400 });
          }
        }
        await updateOrderStatus(target.id, nextStatus);
        await appendAuditLog("webhook:midtrans", "PAYMENT_WEBHOOK", target.orderCode, `Status -> ${nextStatus}`);
      }
    }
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
    if (nextStatus && orderCode) {
      const target = await findOrderByCode(orderCode);
      if (target) {
        if (nextStatus === "PAID") {
          const paid = parseNumericAmount(body.paid_amount ?? body.amount);
          if (paid !== null && paid < target.amountIdr) {
            await appendAuditLog(
              "webhook:xendit",
              "PAYMENT_AMOUNT_MISMATCH",
              target.orderCode,
              `Paid=${paid} < Expected=${target.amountIdr}`,
            );
            return NextResponse.json({ error: "Nominal pembayaran Xendit tidak sesuai." }, { status: 400 });
          }
        }
        await updateOrderStatus(target.id, nextStatus);
        await appendAuditLog("webhook:xendit", "PAYMENT_WEBHOOK", target.orderCode, `Status -> ${nextStatus}`);
      }
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Format webhook tidak dikenali." }, { status: 400 });
}
