import { NextResponse } from "next/server";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/admin";
import { updateOrderStatus } from "@/lib/tryout/orders";
import { appendAuditLog, readRuntimeStore } from "@/lib/tryout/runtime";

const PatchSchema = z.object({
  orderId: z.string().min(1),
  status: z.enum(["PAID", "CANCELLED", "EXPIRED"]),
});

export async function GET() {
  const access = await checkAdminAccess({ adminOnly: true });
  if (!access.ok) return NextResponse.json({ error: "Khusus ADMIN." }, { status: access.reason === "unauthenticated" ? 401 : 403 });
  const runtime = await readRuntimeStore();
  return NextResponse.json({ orders: runtime.orders, reports: runtime.reports });
}

export async function PATCH(req: Request) {
  const access = await checkAdminAccess({ adminOnly: true });
  if (!access.ok) return NextResponse.json({ error: "Khusus ADMIN." }, { status: access.reason === "unauthenticated" ? 401 : 403 });
  const body = await req.json().catch(() => null);
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  const order = await updateOrderStatus(parsed.data.orderId, parsed.data.status, { force: true });
  if (!order) return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });
  await appendAuditLog(access.user.email, "UPDATE_ORDER", order.orderCode, `Status -> ${parsed.data.status}`);
  return NextResponse.json({ order });
}
