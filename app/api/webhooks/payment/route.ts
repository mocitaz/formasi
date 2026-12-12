import { NextResponse } from "next/server";
import { verifyMidtransSignature } from "@/lib/payment/adapter";
import { appendAuditLog, readRuntimeStore, updateOrderStatus } from "@/lib/tryout/runtime";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Payload kosong." }, { status: 400 });

  // 1. Midtrans Webhook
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

  // 2. Xendit Webhook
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
