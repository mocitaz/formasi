import crypto from "node:crypto";
import { and, desc, eq, gt, isNull, lt, ne, or, sql } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { sendOrderPaidEmail } from "@/lib/email/brevo";
import { TIER_RANK, tierDurationDays, type PaidTier } from "./access";
import { calculateVoucherDiscount } from "./analytics";
import { readBankStore } from "./bank";
import { computeUpgradePricing } from "./upgrade";
import type { Tier } from "./access";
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

export type OrderTotals = {
  count: Record<SandboxOrder["status"], number>;
  revenueIdr: number;
  /** Pendapatan 14 hari terakhir menurut tanggal lunas (WIB), terlama lebih dulu. */
  daily: { date: string; revenueIdr: number }[];
};

const wibDate = (d: Date) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);

/** Dihitung dari seluruh order, bukan dari baris terbaru yang dimuat tabel admin. */
export async function getOrderTotals(now = new Date()): Promise<OrderTotals> {
  const dates = Array.from({ length: 14 }, (_, i) => wibDate(new Date(now.getTime() - (13 - i) * DAY_MS)));
  const totals: OrderTotals = { count: { PENDING: 0, PAID: 0, EXPIRED: 0, CANCELLED: 0 }, revenueIdr: 0, daily: [] };
  const byDate = new Map<string, number>();
  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    const t = schema.appOrders;
    const day = sql<string>`to_char(${t.paidAt} AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD')`;
    const [groups, days] = await Promise.all([
      getDb().select({ status: t.status, n: sql<string>`count(*)`, sum: sql<string>`coalesce(sum(${t.amountIdr}), 0)` }).from(t).groupBy(t.status),
      getDb()
        .select({ day, sum: sql<string>`sum(${t.amountIdr})` })
        .from(t)
        .where(and(eq(t.status, "PAID"), gt(t.paidAt, new Date(now.getTime() - 15 * DAY_MS))))
        .groupBy(sql`1`),
    ]);
    for (const g of groups) {
      totals.count[g.status] = Number(g.n);
      if (g.status === "PAID") totals.revenueIdr = Number(g.sum);
    }
    for (const d of days) byDate.set(d.day, Number(d.sum));
  } else {
    for (const o of (await readRuntimeStore()).orders) {
      totals.count[o.status] += 1;
      if (o.status !== "PAID") continue;
      totals.revenueIdr += o.amountIdr;
      const key = wibDate(new Date(o.paidAt ?? o.createdAt));
      byDate.set(key, (byDate.get(key) ?? 0) + o.amountIdr);
    }
  }
  totals.daily = dates.map((date) => ({ date, revenueIdr: byDate.get(date) ?? 0 }));
  return totals;
}

/* ------------------------------ Buat order ------------------------------ */

export const VOUCHER_USED = "Kode voucher ini sudah pernah Anda pakai. Setiap akun hanya bisa memakainya satu kali.";

/** Voucher berlaku sekali per akun. Yang dihitung hanya order lunas, jadi order yang batal atau belum dibayar tidak menghanguskannya. */
export async function hasUsedVoucher(email: string, voucherId: string): Promise<boolean> {
  const key = email.trim().toLowerCase();
  if (!isDbConfigured()) {
    return (await readRuntimeStore()).orders.some((o) => o.voucherId === voucherId && o.status === "PAID" && o.userEmail.toLowerCase() === key);
  }
  await ensureRuntimeSchema();
  const t = schema.appOrders;
  const rows = await getDb()
    .select({ id: t.id })
    .from(t)
    .where(and(eq(t.userEmail, key), eq(t.voucherId, voucherId), eq(t.status, "PAID")))
    .limit(1);
  return rows.length > 0;
}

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
  userActiveTier?: Tier;
}): Promise<SandboxOrder> {
  const bank = await readBankStore();
  const product = bank.products.find((p) => p.id === input.productId || p.slug === input.productId);
  if (!product || !product.isActive) throw new Error("Produk tidak ditemukan atau sudah tidak dijual.");

  const upgrade = computeUpgradePricing(input.userActiveTier, product, bank.products);
  let amountIdr = upgrade.finalPriceIdr;
  let voucherId: string | null = null;
  if (input.voucherCode?.trim()) {
    const voucher = await findVoucherByCode(input.voucherCode);
    if (!voucher) throw new Error("Kode voucher tidak ditemukan.");
    const calc = calculateVoucherDiscount(voucher, upgrade.finalPriceIdr);
    if (!calc.ok) throw new Error(calc.error);
    if (await hasUsedVoucher(input.userEmail, voucher.id)) throw new Error(VOUCHER_USED);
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

type Entitlement = { id: string; tier: PaidTier; createdAt: Date; expiresAt: Date };

/**
 * Masa aktif akses lain setelah satu akses dicabut. Akses yang dulu disambung di belakangnya dimajukan, sehingga hari
 * dari pesanan yang dibatalkan tidak ikut terpakai. Hanya mengembalikan akses yang berubah.
 */
export function expiriesWithout(all: Entitlement[], removedId: string): { id: string; expiresAt: Date }[] {
  const rows = [...all].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const start = (list: Entitlement[], e: Entitlement) =>
    list.filter((x) => TIER_RANK[x.tier] >= TIER_RANK[e.tier]).reduce((max, x) => Math.max(max, x.expiresAt.getTime()), e.createdAt.getTime());
  const before: Entitlement[] = [];
  const after: Entitlement[] = [];
  const changed: { id: string; expiresAt: Date }[] = [];
  for (const e of rows) {
    if (e.id !== removedId) {
      const shift = start(before, e) - start(after, e);
      const expiresAt = shift > 0 ? new Date(e.expiresAt.getTime() - shift) : e.expiresAt;
      if (shift > 0) changed.push({ id: e.id, expiresAt });
      after.push({ ...e, expiresAt });
    }
    before.push(e);
  }
  return changed;
}

/** Batalkan order yang sudah lunas dan cabut akses yang diaktifkannya, dalam satu transaksi. */
async function revokePaidOrderPg(orderId: string, status: "CANCELLED" | "EXPIRED"): Promise<void> {
  await getDb().transaction(async (tx) => {
    const [order] = await tx.select().from(schema.appOrders).where(eq(schema.appOrders.id, orderId)).limit(1).for("update");
    if (!order) return;
    await tx.update(schema.appOrders).set({ status }).where(eq(schema.appOrders.id, orderId));
    if (order.status !== "PAID") return;
    const [user] = await tx
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.email, order.userEmail.toLowerCase()))
      .limit(1)
      .for("update");
    if (!user) return;
    const t = schema.userEntitlements;
    const rows = await tx.select().from(t).where(eq(t.userId, user.id));
    // Akses dari sebelum kolom app_order_id ada dikenali lewat tier dan waktu lunasnya
    const paidAt = order.paidAt?.getTime() ?? 0;
    const target =
      rows.find((r) => r.appOrderId === order.id) ??
      rows.find((r) => !r.appOrderId && r.tier === order.tier && Math.abs(r.createdAt.getTime() - paidAt) < 60_000);
    if (!target) {
      console.error(`[orders] ${order.orderCode} dibatalkan, tetapi akses yang diaktifkannya tidak ditemukan. Periksa paket pengguna secara manual.`);
      return;
    }
    for (const c of expiriesWithout(rows, target.id)) await tx.update(t).set({ expiresAt: c.expiresAt }).where(eq(t.id, c.id));
    await tx.delete(t).where(eq(t.id, target.id));
  });
}

/**
 * Tandai order PAID dan aktifkan akses dalam satu transaksi. `paid_at IS NULL` menjadi kunci idempotensi:
 * webhook dan polling status yang datang bersamaan hanya mengaktifkan akses satu kali. Order lunas yang dibatalkan admin
 * tetap batal walau webhook lama datang lagi; hanya admin (`force`) yang bisa melunaskannya kembali.
 */
async function markOrderPaidPg(orderId: string, force: boolean): Promise<SandboxOrder | null> {
  const db = getDb();
  const current = await findOrderById(orderId);
  if (!current) return null;
  const days = await tierDurationDays(current.tier, current.productId);

  const result = await db.transaction(async (tx) => {
    const unpaid = isNull(schema.appOrders.paidAt);
    const [prev] = await tx.select().from(schema.appOrders).where(eq(schema.appOrders.id, orderId)).limit(1).for("update");
    const [claimed] = await tx
      .update(schema.appOrders)
      .set({ status: "PAID", paidAt: new Date() })
      .where(and(eq(schema.appOrders.id, orderId), force ? or(unpaid, ne(schema.appOrders.status, "PAID")) : unpaid))
      .returning();

    if (!claimed) return { order: prev, firstPaid: false, userFound: true };

    if (claimed.voucherId && !prev.paidAt) {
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
      // Baris voucher sudah terkunci oleh update di atas, jadi dua order gratis bersamaan tidak bisa lolos keduanya
      if (claimed.amountIdr <= 0) {
        const t = schema.appOrders;
        const [earlier] = await tx
          .select({ id: t.id })
          .from(t)
          .where(and(eq(t.userEmail, claimed.userEmail), eq(t.voucherId, claimed.voucherId), eq(t.status, "PAID"), ne(t.id, claimed.id)))
          .limit(1);
        if (earlier) throw new Error(VOUCHER_USED);
      }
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
        appOrderId: claimed.id,
        expiresAt: computeEntitlementExpiry(active, claimed.tier, days),
      });
    }
    return { order: claimed, firstPaid: !prev.paidAt, userFound: Boolean(user) };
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
 * Ubah status order. Order yang sudah PAID tidak bisa diturunkan, kecuali `force` (aksi admin) yang juga mencabut aksesnya.
 * Selalu mengembalikan kondisi order terbaru.
 */
export async function updateOrderStatus(
  orderId: string,
  status: SandboxOrder["status"],
  opts: { force?: boolean } = {},
): Promise<SandboxOrder | null> {
  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    if (status === "PAID") return markOrderPaidPg(orderId, Boolean(opts.force));
    if (opts.force && (status === "CANCELLED" || status === "EXPIRED")) {
      await revokePaidOrderPg(orderId, status);
      return findOrderById(orderId);
    }
    await getDb()
      .update(schema.appOrders)
      .set({ status })
      .where(and(eq(schema.appOrders.id, orderId), ne(schema.appOrders.status, "PAID")));
    return findOrderById(orderId);
  }

  const runtime = await readRuntimeStore();
  const idx = runtime.orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return null;
  const prev = runtime.orders[idx];
  if (status !== "PAID" && prev.status === "PAID" && !opts.force) return prev;

  if (status === "PAID" && prev.paidAt && prev.status !== "PAID" && !opts.force) return prev;

  const activates = status === "PAID" && prev.status !== "PAID";
  const firstPaid = activates && !prev.paidAt;
  const next: SandboxOrder = { ...prev, status, paidAt: activates ? new Date().toISOString() : prev.paidAt };
  runtime.orders[idx] = next;
  const email = next.userEmail.toLowerCase();
  const user = runtime.users.find((u) => u.email.toLowerCase() === email);
  if (status !== "PAID" && prev.status === "PAID" && user?.activeTier === prev.tier) {
    const stillPaid = runtime.orders.filter((o) => o.status === "PAID" && o.userEmail.toLowerCase() === email).map((o) => o.tier);
    user.activeTier = stillPaid.sort((a, b) => TIER_RANK[b] - TIER_RANK[a])[0] ?? "FREE";
  }
  if (activates) {
    const voucher = firstPaid ? runtime.vouchers.find((v) => v.id === next.voucherId) : undefined;
    if (voucher) voucher.usedCount += 1;
    if (user && TIER_RANK[next.tier] > TIER_RANK[user.activeTier]) user.activeTier = next.tier;
  }
  await writeRuntimeStore(runtime);
  return next;
}
