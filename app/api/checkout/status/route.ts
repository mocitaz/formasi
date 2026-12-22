import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimitAsync, clientIp } from "@/lib/cache/store";
import { PaymentMismatch, reconcileOrder } from "@/lib/payment/reconcile";
import { findOrderByCode } from "@/lib/tryout/orders";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const rl = await checkRateLimitAsync(`checkout:status:${user.email}:${clientIp(req)}`, 40, 60);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Terlalu banyak permintaan cek status. Coba beberapa detik lagi." }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const orderCode = searchParams.get("orderCode")?.trim();
  if (!orderCode) {
    return NextResponse.json({ error: "Parameter orderCode wajib diisi." }, { status: 400 });
  }

  const target = await findOrderByCode(orderCode);
  if (!target) {
    return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });
  }

  const isOwner = target.snapshot?.buyerId ? target.snapshot.buyerId === user.id : target.userEmail.toLowerCase() === user.email.toLowerCase();
  if (!isOwner && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses transaksi dibatasi." }, { status: 403 });
  }

  try {
    const updated = await reconcileOrder(target, "checkout:status");
    return NextResponse.json({ order: updated ?? target, synced: !!updated && updated.status !== target.status });
  } catch (error) {
    if (error instanceof PaymentMismatch) return NextResponse.json({ error: error.message }, { status: 400 });
    throw error;
  }
}
