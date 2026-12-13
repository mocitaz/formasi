import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { activePaymentProvider, getBorderPayPaymentStatus } from "@/lib/payment/adapter";
import { readRuntimeStore, updateOrderStatus } from "@/lib/tryout/runtime";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const orderCode = searchParams.get("orderCode")?.trim();
  if (!orderCode) {
    return NextResponse.json({ error: "Parameter orderCode wajib diisi." }, { status: 400 });
  }

  const runtime = await readRuntimeStore();
  const target = runtime.orders.find((o) => o.orderCode === orderCode);
  if (!target) {
    return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });
  }

  const isOwner = target.userEmail.toLowerCase() === user.email.toLowerCase();
  if (!isOwner && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses transaksi dibatasi." }, { status: 403 });
  }

  // Sinkronisasi aktif ke BorderPay jika status lokal masih PENDING
  if (target.status === "PENDING" && activePaymentProvider() === "borderpay") {
    const bpStatus = await getBorderPayPaymentStatus(target.orderCode);
    if (bpStatus) {
      if (bpStatus.status === "paid") {
        const updated = await updateOrderStatus(target.id, "PAID");
        return NextResponse.json({ order: updated ?? target, synced: true });
      }
      if (bpStatus.status === "expired") {
        const updated = await updateOrderStatus(target.id, "EXPIRED");
        return NextResponse.json({ order: updated ?? target, synced: true });
      }
      if (bpStatus.status === "failed") {
        const updated = await updateOrderStatus(target.id, "CANCELLED");
        return NextResponse.json({ order: updated ?? target, synced: true });
      }
    }
  }

  return NextResponse.json({ order: target, synced: false });
}
