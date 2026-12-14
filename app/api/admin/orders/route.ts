import { NextResponse } from "next/server";
import { z } from "zod";
import { badRequest, staffRoute } from "@/lib/auth/admin-api";
import { findOrderById, getOrderTotals, updateOrderStatus } from "@/lib/tryout/orders";
import { appendAuditLog, readRuntimeStore } from "@/lib/tryout/runtime";

const PatchSchema = z.object({
  orderId: z.string().min(1),
  /** Status yang dilihat admin di layar. */
  from: z.enum(["PENDING", "PAID", "CANCELLED", "EXPIRED"]),
  status: z.enum(["PAID", "CANCELLED"]),
});

export const GET = staffRoute("ADMIN", async () => {
  const [{ orders }, totals] = await Promise.all([readRuntimeStore({ attempts: false }), getOrderTotals()]);
  return NextResponse.json({ orders, totals });
});

export const PATCH = staffRoute("ADMIN", async ({ req, staff }) => {
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest("Data pesanan tidak valid.");
  const { orderId, from, status } = parsed.data;
  const current = await findOrderById(orderId);
  if (!current) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  if (current.status !== from) {
    return NextResponse.json({ error: "Status pesanan ini sudah berubah sejak halaman dibuka. Datanya baru saja diperbarui, periksa lagi.", order: current }, { status: 409 });
  }
  const order = await updateOrderStatus(orderId, status, { force: true });
  if (!order) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  const revoked = from === "PAID" && status !== "PAID";
  await appendAuditLog(staff.email, "UPDATE_ORDER", order.orderCode, `${from} → ${order.status}${revoked ? ", akses paket dicabut" : ""}`);
  return NextResponse.json({ order, totals: await getOrderTotals() });
});
