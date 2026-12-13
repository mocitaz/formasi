import crypto from "node:crypto";
import { and, desc, eq, gt, isNull, lt, ne, or, sql } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { sendOrderPaidEmail } from "@/lib/email/brevo";
import { TIER_RANK, tierDurationDays, type PaidTier } from "./access";
import { calculateVoucherDiscount } from "./analytics";
import { readBankStore } from "./bank";
import { findVoucherByCode } from "./growth";
import {
  mapOrderRow,
  readRuntimeStore,
  writeRuntimeStore,
  type OrderPaymentData,
  type SandboxOrder,
} from "./runtime";

const DAY_MS = 24 * 60 * 60 * 1000;

/* ------------------------------ Baca order ------------------------------ */

export async function findOrderByCode(orderCode: string): Promise<SandboxOrder | null> {
  if (!isDbConfigured()) {
    return (await readRuntimeStore()).orders.find((o) => o.orderCode === orderCode) ?? null;
  }
  await ensureRuntimeSchema();
  const rows = await getDb().select().from(schema.appOrders).where(eq(schema.appOrders.orderCode, orderCode)).limit(1);
  return rows[0] ? mapOrderRow(rows[0]) : null;
}

export async function findOrderById(id: string): Promise<SandboxOrder | null> {
  if (!isDbConfigured()) {
    return (await readRuntimeStore()).orders.find((o) => o.id === id) ?? null;
  }
  await ensureRuntimeSchema();
  const rows = await getDb().select().from(schema.appOrders).where(eq(schema.appOrders.id, id)).limit(1);
  return rows[0] ? mapOrderRow(rows[0]) : null;
}

/** Order milik satu user, terbaru lebih dulu. */
export async function listOrdersForUser(email: string): Promise<SandboxOrder[]> {
  const key = email.trim().toLowerCase();
  if (!isDbConfigured()) {
    return (await readRuntimeStore()).orders.filter((o) => o.userEmail.toLowerCase() === key);
  }
  await ensureRuntimeSchema();
  const rows = await getDb()
    .select()
    .from(schema.appOrders)
    .where(eq(schema.appOrders.userEmail, key))
    .orderBy(desc(schema.appOrders.createdAt));
  return rows.map(mapOrderRow);
}

/** Seluruh order tanpa batas baris (ekspor CSV admin). */
export async function listAllOrders(): Promise<SandboxOrder[]> {
  if (!isDbConfigured()) return (await readRuntimeStore()).orders;
  await ensureRuntimeSchema();
  const rows = await getDb().select().from(schema.appOrders).orderBy(desc(schema.appOrders.createdAt));
  return rows.map(mapOrderRow);
}

/* ------------------------------ Buat order ------------------------------ */

export function generateOrderCode(now = new Date()): string {
  const day = now.toISOString().slice(0, 10).replace(/-/g, "");
  return `PC-${day}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export async function createOrder(input: {
  productId: string;
  paymentMethod: string;
  userName: string;
  userEmail: string;
  voucherCode?: string | null;
}): Promise<SandboxOrder> {
  const bank = await readBankStore();
  const product = bank.products.find((p) => p.id === input.productId || p.slug === input.productId);
  if (!product || !product.isActive) throw new Error("Produk tidak ditemukan atau sudah tidak dijual.");

  let amountIdr = product.priceIdr;
  let voucherId: string | null = null;
  if (input.voucherCode?.trim()) {
    const voucher = await findVoucherByCode(input.voucherCode);
    if (!voucher) throw new Error("Kode voucher tidak ditemukan.");
    const calc = calculateVoucherDiscount(voucher, product.priceIdr);
    if (!calc.ok) throw new Error(calc.error);
    amountIdr = calc.finalIdr;
    voucherId = voucher.id;
  }

  const order: SandboxOrder = {
    id: `ord-${crypto.randomBytes(8).toString("hex")}`,
    orderCode: generateOrderCode(),
    userEmail: input.userEmail.trim().toLowerCase(),
    userName: input.userName.trim() || "Peserta Portal CPNS",
    productId: product.id,
    productName: product.name,
    tier: product.tier,
    amountIdr,
    paymentMethod: input.paymentMethod,
    status: "PENDING",
    voucherId,
    createdAt: new Date().toISOString(),
    paidAt: null,
  };

  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    await getDb()
      .insert(schema.appOrders)
      .values({ ...order, paymentData: null, createdAt: new Date(order.createdAt), paidAt: null });
    return order;
  }

  const runtime = await readRuntimeStore();
  runtime.orders.unshift(order);
  await writeRuntimeStore(runtime);
  return order;
}

export async function attachOrderPaymentData(orderId: string, paymentData: OrderPaymentData): Promise<void> {
  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    await getDb().update(schema.appOrders).set({ paymentData }).where(eq(schema.appOrders.id, orderId));
    return;
  }
  const runtime = await readRuntimeStore();
  const idx = runtime.orders.findIndex((o) => o.id === orderId);
  if (idx >= 0) {
    runtime.orders[idx] = { ...runtime.orders[idx], paymentData };
    await writeRuntimeStore(runtime);
  }
}

/* ---------------------------- Status & akses ---------------------------- */

/**
 * Hitung masa berlaku akses baru. Masa aktif yang masih berjalan di tier yang sama atau lebih tinggi
 * disambung, sehingga perpanjangan tidak menghanguskan sisa hari dan pembelian tier lebih rendah
 * mulai terpakai setelah tier tinggi berakhir.
 */
export function computeEntitlementExpiry(
  active: { tier: PaidTier; expiresAt: Date }[],
  tier: PaidTier,
  days: number,
  now = new Date(),
): Date {
  const base = active
    .filter((e) => TIER_RANK[e.tier] >= TIER_RANK[tier])
    .reduce((max, e) => Math.max(max, e.expiresAt.getTime()), now.getTime());
  return new Date(base + days * DAY_MS);
}

/**
 * Tandai order PAID dan aktifkan akses dalam satu transaksi. `paid_at IS NULL` menjadi kunci idempotensi:
 * webhook dan polling status yang datang bersamaan hanya mengaktifkan akses satu kali.
 */
async function markOrderPaidPg(orderId: string): Promise<SandboxOrder | null> {
  const db = getDb();
  const current = await findOrderById(orderId);
  if (!current) return null;
  const days = await tierDurationDays(current.tier, current.productId);

  const result = await db.transaction(async (tx) => {
    const [claimed] = await tx
      .update(schema.appOrders)
      .set({ status: "PAID", paidAt: new Date() })
      .where(and(eq(schema.appOrders.id, orderId), isNull(schema.appOrders.paidAt)))
      .returning();

    if (!claimed) {
      const [again] = await tx
        .update(schema.appOrders)
        .set({ status: "PAID" })
        .where(eq(schema.appOrders.id, orderId))
        .returning();
      return { order: again, firstPaid: false, userFound: true };
    }

    if (claimed.voucherId) {
      // Kuota voucher dihitung saat order lunas. Order gratis (diskon 100%) ditolak bila kuota sudah habis;
      // order yang uangnya sudah masuk tetap dihormati.
      const quotaGuard =
        claimed.amountIdr <= 0
          ? or(eq(schema.appVouchers.maxUses, 0), lt(schema.appVouchers.usedCount, schema.appVouchers.maxUses))
          : undefined;
      const used = await tx
        .update(schema.appVouchers)
        .set({ usedCount: sql`${schema.appVouchers.usedCount} + 1` })
        .where(and(eq(schema.appVouchers.id, claimed.voucherId), quotaGuard))
        .returning({ id: schema.appVouchers.id });
      if (claimed.amountIdr <= 0 && used.length === 0) throw new Error("Kuota pemakaian kode voucher sudah habis.");
    }

    // Kunci baris user agar dua order lunas bersamaan tidak saling menimpa masa aktif
    const [user] = await tx
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.email, claimed.userEmail.toLowerCase()))
      .limit(1)
      .for("update");
    if (user) {
      const active = await tx
        .select({ tier: schema.userEntitlements.tier, expiresAt: schema.userEntitlements.expiresAt })
        .from(schema.userEntitlements)
        .where(and(eq(schema.userEntitlements.userId, user.id), gt(schema.userEntitlements.expiresAt, new Date())));
      await tx.insert(schema.userEntitlements).values({
        userId: user.id,
        tier: claimed.tier,
        expiresAt: computeEntitlementExpiry(active, claimed.tier, days),
      });
    }
    return { order: claimed, firstPaid: true, userFound: Boolean(user) };
  });

  const order = mapOrderRow(result.order);
  if (!result.userFound) {
    console.error(`[orders] ${order.orderCode} lunas, tetapi akun pembeli tidak ditemukan. Aktifkan akses manual.`);
  }
  if (result.firstPaid) {
    void sendOrderPaidEmail({
      toEmail: order.userEmail,
      toName: order.userName,
      orderCode: order.orderCode,
      productName: order.productName,
      amountIdr: order.amountIdr,
    });
  }
  return order;
}

/**
 * Ubah status order. Order yang sudah PAID tidak bisa diturunkan, kecuali `force` (aksi admin).
 * Selalu mengembalikan kondisi order terbaru.
 */
export async function updateOrderStatus(
  orderId: string,
  status: SandboxOrder["status"],
  opts: { force?: boolean } = {},
): Promise<SandboxOrder | null> {
  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    if (status === "PAID") return markOrderPaidPg(orderId);
    await getDb()
      .update(schema.appOrders)
      .set({ status })
      .where(and(eq(schema.appOrders.id, orderId), opts.force ? undefined : ne(schema.appOrders.status, "PAID")));
    return findOrderById(orderId);
  }

  const runtime = await readRuntimeStore();
  const idx = runtime.orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return null;
  const prev = runtime.orders[idx];
  if (status !== "PAID" && prev.status === "PAID" && !opts.force) return prev;

  const firstPaid = status === "PAID" && !prev.paidAt;
  const next: SandboxOrder = { ...prev, status, paidAt: firstPaid ? new Date().toISOString() : prev.paidAt };
  runtime.orders[idx] = next;
  if (firstPaid) {
    const voucher = runtime.vouchers.find((v) => v.id === next.voucherId);
    if (voucher) voucher.usedCount += 1;
    const user = runtime.users.find((u) => u.email.toLowerCase() === next.userEmail.toLowerCase());
    if (user && TIER_RANK[next.tier] > TIER_RANK[user.activeTier]) user.activeTier = next.tier;
  }
  await writeRuntimeStore(runtime);
  return next;
}
