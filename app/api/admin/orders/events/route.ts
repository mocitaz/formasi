import { NextResponse } from "next/server";
import { z } from "zod";
import { badRequest, staffRoute } from "@/lib/auth/admin-api";
import { confirmAction } from "@/lib/auth/confirm";
import { listOrderEvents, recordOrderEvent } from "@/lib/tryout/order-events";
import { findOrderById } from "@/lib/tryout/orders";
import { appendAuditLog } from "@/lib/tryout/runtime";

export const dynamic = "force-dynamic";

const Refund = z.object({ orderId: z.string().min(1), amount: z.number().int().positive() });

export const GET = staffRoute("ADMIN", async ({ req }) => {
  const code = new URL(req.url).searchParams.get("code");
  if (!code) return badRequest("Kode pesanan diperlukan.");
  return NextResponse.json({ events: await listOrderEvents(code) }, { headers: { "Cache-Control": "private, no-store" } });
});

/** Hanya mencatat pengembalian dana yang sudah dilakukan di gateway. Tidak ada uang yang dipindahkan dari sini. */
export const POST = staffRoute("ADMIN", async ({ req, user }) => {
  const body = await req.json().catch(() => null);
  const parsed = Refund.safeParse(body);
  if (!parsed.success) return badRequest("Isi nominal pengembalian dana.");
  const order = await findOrderById(parsed.data.orderId);
  if (!order) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  if (!order.paidAt) return badRequest("Pesanan ini belum pernah lunas.");
  const refunded = (await listOrderEvents(order.orderCode))
    .filter((e) => e.kind === "REFUND")
    .reduce((sum, e) => sum + Number(e.detail.match(/^Rp(\d+)/)?.[1] ?? 0), 0);
  if (refunded + parsed.data.amount > order.amountIdr) return badRequest("Total pengembalian melebihi nilai pesanan.");
  const confirmed = await confirmAction(user, body);
  if (confirmed instanceof NextResponse) return confirmed;
  const detail = `Rp${parsed.data.amount} · ${confirmed.reason}`;
  await recordOrderEvent(order.orderCode, "REFUND", detail, user.email);
  await appendAuditLog(user.email, "REFUND_NOTE", order.orderCode, detail);
  return NextResponse.json({ events: await listOrderEvents(order.orderCode) });
});
