import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { activePaymentProvider } from "@/lib/payment/adapter";
import { createSandboxOrder, readRuntimeStore, updateOrderStatus } from "@/lib/tryout/runtime";

const CreateOrderSchema = z.object({
  productId: z.string().min(1),
  paymentMethod: z.string().min(1),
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

  try {
    const order = await createSandboxOrder({
      productId: parsed.data.productId,
      paymentMethod: parsed.data.paymentMethod,
      userName: user.name,
      userEmail: user.email,
      voucherCode: parsed.data.voucherCode ?? null,
    });
    return NextResponse.json({ order }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 404 });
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
  const runtime = await readRuntimeStore();
  const target = runtime.orders.find((o) => o.id === parsed.data.orderId);
  if (!target) return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });
  const isOwner = target.userEmail.toLowerCase() === user.email.toLowerCase();
  if (!isOwner && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Kamu tidak berhak mengubah transaksi ini." }, { status: 403 });
  }

  // Proteksi produksi: self-mark PAID hanya diizinkan pada mode SANDBOX
  if (parsed.data.status === "PAID" && activePaymentProvider() !== "sandbox" && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Konfirmasi pembayaran produksi diproses otomatis melalui webhook gateway." }, { status: 403 });
  }

  const order = await updateOrderStatus(parsed.data.orderId, parsed.data.status);
  return NextResponse.json({ order });
}
