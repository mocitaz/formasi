import { PaymentMismatch, reconcileOrder } from "@/lib/payment/reconcile";
import { NextResponse } from "next/server";
import { z } from "zod";
import { avatarsFor } from "@/lib/admin/avatars";
import { badRequest, staffRoute } from "@/lib/auth/admin-api";
import { confirmAction } from "@/lib/auth/confirm";
import { findOrderById, getOrderTotals, getProductSales, adminOrderPage, UnlinkedAccessError, updateOrderStatus } from "@/lib/tryout/orders";
import { appendAuditLog } from "@/lib/tryout/runtime";
import { recordOrderEvent } from "@/lib/tryout/order-events";

const PatchSchema = z.object({
  orderId: z.string().min(1),
  /** Status yang dilihat admin di layar. */
  from: z.enum(["PENDING", "PAID", "CANCELLED", "EXPIRED"]),
  status: z.enum(["PAID", "CANCELLED"]),
});

export const GET = staffRoute("ADMIN", async ({ req }) => {
  const [page, totals, sales] = await Promise.all([adminOrderPage(new URL(req.url).searchParams), getOrderTotals(), getProductSales()]);
  return NextResponse.json({ ...page, totals, sales, avatars: await avatarsFor(page.orders.map((o) => o.userEmail)) });
});

export const PATCH = staffRoute("ADMIN", async ({ req, staff, user }) => {
  const body = await req.json().catch(() => null);
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) return badRequest("Data pesanan tidak valid.");
  const { orderId, from, status } = parsed.data;
  const current = await findOrderById(orderId);
  if (!current) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  if (current.status !== from) {
    return NextResponse.json({ error: "Status pesanan ini sudah berubah sejak halaman dibuka. Datanya baru saja diperbarui, periksa lagi.", order: current }, { status: 409 });
  }
  const confirmed = await confirmAction(user, body);
  if (confirmed instanceof NextResponse) return confirmed;
  let order;
  try {
    order = await updateOrderStatus(orderId, status, { force: true, expected: from });
  } catch (error) {
    if (error instanceof UnlinkedAccessError) return NextResponse.json({ error: error.message }, { status: 409 });
    throw error;
  }
  if (!order) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  if (order.status !== status) return NextResponse.json({ error: "Status sudah berubah. Periksa pesanan kembali.", order }, { status: 409 });
  const revoked = from === "PAID" && status !== "PAID";
  await recordOrderEvent(order.orderCode, "ADMIN", `${from} → ${order.status}${revoked ? ", akses dicabut" : ""} · ${confirmed.reason}`, staff.email);
  await appendAuditLog(staff.email, "UPDATE_ORDER", order.orderCode, `${from} → ${order.status}${revoked ? ", akses paket dicabut" : ""} · alasan: ${confirmed.reason}`);
  return NextResponse.json({ order, totals: await getOrderTotals() });
});

export const POST = staffRoute("ADMIN", async ({ req, staff }) => {
  const parsed = PatchSchema.pick({ orderId: true }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest("Data pesanan tidak valid.");
  const current = await findOrderById(parsed.data.orderId);
  if (!current) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  try {
    const order = await reconcileOrder(current, staff.email);
    if (!order) return NextResponse.json({ error: "Gateway belum dapat dikonfirmasi." }, { status: 502 });
    return NextResponse.json({ order, totals: await getOrderTotals() });
  } catch (error) {
    if (error instanceof PaymentMismatch) return badRequest(error.message);
    throw error;
  }
});
