import { logActivity } from "@/lib/activity";
import { PAGE_SIZE, pageInfo, searchPattern } from "@/lib/admin/page";
import crypto from "node:crypto";
import { and, desc, eq, gt, gte, ilike, inArray, count, getTableColumns, isNotNull, isNull, lt, ne, or, sql } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { activePaymentProvider, type PaymentProviderName } from "@/lib/payment/adapter";
import { sendOrderPaidEmail } from "@/lib/email/brevo";
import { TIER_RANK, tierDurationDays, type PaidTier } from "./access";
import { calculateVoucherDiscount } from "./analytics";
import { readBankStore } from "./bank";
import type { FirstBuyDiscount } from "./offer";
import { computeUpgradePricing } from "./upgrade";
import type { Tier } from "./access";
import { findVoucherByCode } from "./growth";
import {
  mapOrderRow,
  readRuntimeStore,
  writeRuntimeStore,
  type OrderPaymentData,
  type SandboxOrder,
  type VoucherRecord,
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
export async function listOrdersForUser(email: string, buyerId?: string): Promise<SandboxOrder[]> {
  const key = email.trim().toLowerCase();
  if (!isDbConfigured()) {
    return (await readRuntimeStore()).orders.filter((o) => o.userEmail.toLowerCase() === key && (!buyerId || !o.snapshot?.buyerId || o.snapshot.buyerId === buyerId));
  }
  await ensureRuntimeSchema();
  const rows = await getDb()
    .select()
    .from(schema.appOrders)
    .where(eq(schema.appOrders.userEmail, key))
    .orderBy(desc(schema.appOrders.createdAt));
  return rows.map(mapOrderRow).filter(o => !buyerId || !o.snapshot?.buyerId || o.snapshot.buyerId === buyerId);
}

/** Batas atas eksklusif supaya semua transaksi hari terakhir WIB tercakup. */
function dayBoundary(value: string | null, end = false) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return;
  const date = new Date(value + "T00:00:00+07:00");
  if (Number.isFinite(date.getTime())) return new Date(date.getTime() + (end ? DAY_MS : 0));
}

export async function adminOrderPage(params: URLSearchParams) {
  const requested = Number(params.get("page"));
  const status = params.get("status") || "ALL";
  const term = params.get("search")?.trim() ?? "";
  const from = dayBoundary(params.get("from"));
  const until = dayBoundary(params.get("to"), true);
  if (!isDbConfigured()) {
    const all = (await readRuntimeStore()).orders;
    const review = all.filter(o => o.paymentIssue).length;
    const filtered = all.filter(o =>
      (status === "ALL" || (status === "ACTIVE" ? o.status !== "CANCELLED" : status === "REVIEW" ? o.paymentIssue : o.status === status)) &&
      (!from || new Date(o.createdAt) >= from) && (!until || new Date(o.createdAt) < until) &&
      [o.orderCode, o.userName, o.userEmail, o.productName].some(v => v.toLowerCase().includes(term.toLowerCase())));
    const info = pageInfo(filtered.length, requested);
    const orders = filtered.slice(info.offset, info.offset + PAGE_SIZE).map(o => ({ ...o, paymentData: null }));
    return { ...info, review, orders };
  }
  await ensureRuntimeSchema();
  const t = schema.appOrders;
  const db = getDb();
  const pattern = searchPattern(term);
  const where = and(status === "ALL" ? undefined : status === "ACTIVE" ? sql`${t.status}::text <> 'CANCELLED'` : status === "REVIEW" ? isNotNull(t.paymentIssue) : sql`${t.status}::text = ${status}`,
    from && gte(t.createdAt, from), until && lt(t.createdAt, until),
    term ? or(ilike(t.orderCode, pattern), ilike(t.userName, pattern), ilike(t.userEmail, pattern), ilike(t.productName, pattern)) : undefined);
  const [counts] = await db.select({
    total: where ? sql<number>`count(*) filter (where ${where})::int` : count(),
    review: sql<number>`count(*) filter (where ${t.paymentIssue} is not null)::int`,
  }).from(t);
  const info = pageInfo(counts.total, requested);
  const rows = await db.select({ ...getTableColumns(t), paymentData: sql<null>`null` }).from(t)
    .where(where).orderBy(desc(t.createdAt), desc(t.id))
    .limit(PAGE_SIZE).offset(info.offset);
  return { ...info, review: counts.review, orders: rows.map(mapOrderRow) };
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

export type ProductSales = { name: string; orders: number; revenueIdr: number };

/** Pesanan lunas per produk, terbesar lebih dulu. */
export async function getProductSales(): Promise<ProductSales[]> {
  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    const t = schema.appOrders;
    const rows = await getDb()
      .select({ name: t.productName, orders: sql<number>`count(*)::int`, revenueIdr: sql<string>`coalesce(sum(${t.amountIdr}), 0)` })
      .from(t).where(eq(t.status, "PAID")).groupBy(t.productName);
    return rows.map((r) => ({ ...r, revenueIdr: Number(r.revenueIdr) })).sort((a, b) => b.revenueIdr - a.revenueIdr);
  }
  const sales = new Map<string, ProductSales>();
  for (const o of (await readRuntimeStore()).orders) {
    if (o.status !== "PAID") continue;
    const row = sales.get(o.productName) ?? { name: o.productName, orders: 0, revenueIdr: 0 };
    row.orders += 1;
    row.revenueIdr += o.amountIdr;
    sales.set(o.productName, row);
  }
  return [...sales.values()].sort((a, b) => b.revenueIdr - a.revenueIdr);
}

const wibDate = (d: Date) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);

/** Dihitung dari seluruh order, bukan dari baris terbaru yang dimuat tabel admin. */
export async function getOrderTotals(now = new Date()): Promise<OrderTotals> {
  const dates = Array.from({ length: 30 }, (_, i) => wibDate(new Date(now.getTime() - (29 - i) * DAY_MS)));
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
        .where(and(eq(t.status, "PAID"), gt(t.paidAt, new Date(now.getTime() - 31 * DAY_MS))))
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

export const VOUCHER_USED = "Kode voucher ini sudah pernah kamu pakai. Setiap akun hanya bisa memakainya satu kali.";
export const WELCOME_VOUCHER_CODE = "WELCOME30";
export const VOUCHER_FIRST_BUY_ONLY = "Kode WELCOME30 khusus untuk pembelian paket pertama kamu.";

/** Email yang sama bisa dipakai akun baru setelah akun lama dihapus, jadi ID pembeli ikut dicocokkan bila tercatat. */
const ownedBy = (o: { snapshot?: SandboxOrder["snapshot"] | null }, buyerId?: string) =>
  !buyerId || !o.snapshot?.buyerId || o.snapshot.buyerId === buyerId;

async function paidOrderExists(email: string, buyerId?: string, voucherId?: string): Promise<boolean> {
  const key = email.trim().toLowerCase();
  if (!isDbConfigured()) {
    return (await readRuntimeStore()).orders.some(
      (o) => o.status === "PAID" && o.userEmail.toLowerCase() === key && (!voucherId || o.voucherId === voucherId) && ownedBy(o, buyerId),
    );
  }
  await ensureRuntimeSchema();
  const t = schema.appOrders;
  const rows = await getDb()
    .select({ snapshot: t.snapshot })
    .from(t)
    .where(and(eq(t.userEmail, key), eq(t.status, "PAID"), voucherId ? eq(t.voucherId, voucherId) : undefined));
  return rows.some((r) => ownedBy(r, buyerId));
}

/** Cek apakah akun sudah pernah memiliki order lunas (untuk voucher khusus pembeli pertama). */
export const hasPaidOrder = (email: string, buyerId?: string) => paidOrderExists(email, buyerId);

/** Voucher berlaku sekali per akun. Yang dihitung hanya order lunas, jadi order yang batal atau belum dibayar tidak menghanguskannya. */
export const hasUsedVoucher = (email: string, voucherId: string, buyerId?: string) => paidOrderExists(email, buyerId, voucherId);

/** Popup menjanjikan diskon 30% untuk semua paket, jadi hanya tampil bila voucher benar-benar memberikannya saat ini. */
export function welcomeVoucherLive(voucher: VoucherRecord | null, prices: number[]): boolean {
  return Boolean(voucher && voucher.discountType === "PERCENT" && voucher.value === 30 && prices.length > 0 &&
    calculateVoucherDiscount(voucher, Math.min(...prices)).ok);
}

/** Tagihan tanpa batas waktu dari gateway dianggap masih bisa dibayar selama sehari. */
function stillPayable(o: Pick<SandboxOrder, "createdAt" | "paymentData">, now = Date.now()) {
  const expiry = Date.parse(o.paymentData?.expiresAt ?? "");
  return now < (Number.isFinite(expiry) ? expiry : Date.parse(o.createdAt) + DAY_MS);
}

/** Tolak voucher yang sudah dipakai atau masih menempel di tagihan lain, supaya dua tagihan tidak sama-sama dibayar. */
function assertVoucherFree(orders: SandboxOrder[], voucherId: string, email: string, buyerId?: string) {
  const mine = orders.filter((o) => o.voucherId === voucherId && o.userEmail.toLowerCase() === email && ownedBy(o, buyerId));
  if (mine.some((o) => o.status === "PAID")) throw new Error(VOUCHER_USED);
  // Order gratis sudah dijaga saat diaktifkan (markOrderPaidPg)
  const open = mine.find((o) => o.status === "PENDING" && o.amountIdr > 0 && stillPayable(o));
  if (open) throw new Error(`Kode ini masih dipakai di tagihan ${open.orderCode}. Bayar atau batalkan dulu lewat Riwayat transaksi di Dashboard.`);
}

/**
 * Diskon pembelian pertama untuk harga ini, atau null bila akun tidak berhak. Syaratnya sama dengan createOrder,
 * termasuk tagihan terbuka yang masih memegang kodenya, supaya diskon yang ditampilkan pasti diterima.
 */
export async function firstBuyDiscount(
  user: { id: string; email: string; activeTier: Tier },
  amountIdr: number,
): Promise<FirstBuyDiscount | null> {
  if (user.activeTier !== "FREE") return null;
  const voucher = await findVoucherByCode(WELCOME_VOUCHER_CODE);
  if (!voucher) return null;
  const calc = calculateVoucherDiscount(voucher, amountIdr);
  if (!calc.ok || calc.discountIdr <= 0) return null;
  const orders = await listOrdersForUser(user.email, user.id);
  if (orders.some((o) => o.status === "PAID" ||
    (o.voucherId === voucher.id && o.status === "PENDING" && o.amountIdr > 0 && stillPayable(o)))) return null;
  return {
    code: voucher.code,
    label: voucher.discountType === "PERCENT" ? `Diskon ${voucher.value}% pembelian pertama` : "Diskon pembelian pertama",
    discountIdr: calc.discountIdr,
    finalIdr: calc.finalIdr,
  };
}

export function generateOrderCode(now = new Date()): string {
  const day = now.toISOString().slice(0, 10).replace(/-/g, "");
  return `PC-${day}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

const logOrder = (kind: "order" | "paid", o: SandboxOrder) =>
  logActivity({ kind, email: o.userEmail, name: o.userName, detail: `${o.productName} · Rp${o.amountIdr.toLocaleString("id-ID")} · ${o.orderCode}` });

export async function createOrder(input: {
  productId: string;
  paymentMethod: string;
  userName: string;
  userEmail: string;
  voucherCode?: string | null;
  userActiveTier?: Tier;
  buyerId?: string;
  provider?: PaymentProviderName;
}): Promise<SandboxOrder> {
  const bank = await readBankStore({ required: true });
  const product = bank.products.find((p) => p.id === input.productId || p.slug === input.productId);
  if (!product || !product.isActive) throw new Error("Produk tidak ditemukan atau sudah tidak dijual.");

  const upgrade = computeUpgradePricing(input.userActiveTier, product, bank.products);
  let amountIdr = upgrade.finalPriceIdr;
  let voucherId: string | null = null;
  let voucherCode: string | null = null;
  if (input.voucherCode?.trim()) {
    const voucher = await findVoucherByCode(input.voucherCode);
    if (!voucher) throw new Error("Kode voucher tidak ditemukan.");
    const calc = calculateVoucherDiscount(voucher, upgrade.finalPriceIdr);
    if (!calc.ok) throw new Error(calc.error);
    if (await hasUsedVoucher(input.userEmail, voucher.id, input.buyerId)) throw new Error(VOUCHER_USED);
    if (
      voucher.code.toUpperCase() === WELCOME_VOUCHER_CODE &&
      ((input.userActiveTier && input.userActiveTier !== "FREE") || (await hasPaidOrder(input.userEmail, input.buyerId)))
    ) {
      throw new Error(VOUCHER_FIRST_BUY_ONLY);
    }
    amountIdr = calc.finalIdr;
    voucherId = voucher.id;
    voucherCode = voucher.code;
  }

  if (!Number.isSafeInteger(product.durationDays) || product.durationDays <= 0 ||
      !Number.isSafeInteger(amountIdr) || amountIdr < 0) throw new Error("Harga atau durasi produk tidak valid.");
  const provider = amountIdr === 0 ? "voucher_free" : input.provider ?? activePaymentProvider();
  const order: SandboxOrder = {
    snapshot: {
      version: 1, buyerId: input.buyerId ?? null, provider,
      testMode: provider === "sandbox" ||
        (provider === "borderpay" && !!process.env.BORDERPAY_API_KEY?.trim().startsWith("bp_test_")) ||
        (provider === "midtrans" && process.env.MIDTRANS_IS_PRODUCTION !== "1") ||
        (provider === "xendit" && !!process.env.XENDIT_SECRET_KEY?.trim().startsWith("xnd_development_")),
      product: { ...product }, pricing: upgrade, voucherCode,
      voucherDiscountIdr: upgrade.finalPriceIdr - amountIdr, amountIdr,
    },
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
    await getDb().transaction(async (tx) => {
      const t = schema.appOrders;
      if (voucherId) {
        // Kunci baris voucher, supaya dua checkout bersamaan tidak lolos keduanya
        const v = schema.appVouchers;
        await tx.select({ id: v.id }).from(v).where(eq(v.id, voucherId)).for("update");
        const rows = await tx.select().from(t)
          .where(and(eq(t.userEmail, order.userEmail), eq(t.voucherId, voucherId), inArray(t.status, ["PENDING", "PAID"])));
        assertVoucherFree(rows.map(mapOrderRow), voucherId, order.userEmail, input.buyerId);
      }
      await tx.insert(t).values({
        ...order, paymentData: null, createdAt: new Date(order.createdAt), paidAt: null,
        reconcileAt: provider === "borderpay" ? new Date(Date.now() + 120_000) : null,
      });
    });
    await logOrder("order", order);
    return order;
  }

  const runtime = await readRuntimeStore();
  if (voucherId) assertVoucherFree(runtime.orders, voucherId, order.userEmail, input.buyerId);
  runtime.orders.unshift(order);
  await writeRuntimeStore(runtime);
  await logOrder("order", order);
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

export class UnlinkedAccessError extends Error {}

/** Batalkan order yang sudah lunas dan cabut akses yang diaktifkannya, dalam satu transaksi. */
async function revokePaidOrderPg(orderId: string, status: "CANCELLED" | "EXPIRED", expected?: SandboxOrder["status"]): Promise<void> {
  await getDb().transaction(async (tx) => {
    const [order] = await tx.select().from(schema.appOrders).where(eq(schema.appOrders.id, orderId)).limit(1).for("update");
    if (!order || (expected && order.status !== expected)) return;
    await tx.update(schema.appOrders).set({ status, adminClosed: true, reconcileAt: null, paymentIssue: null })
      .where(eq(schema.appOrders.id, orderId));
    if (order.status !== "PAID" || order.paymentIssue === "BUYER_MISSING") return;
    const [user] = await tx
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(order.snapshot?.buyerId ? eq(schema.users.id, order.snapshot.buyerId) : eq(schema.users.email, order.userEmail.toLowerCase()))
      .limit(1)
      .for("update");
    const unlinked = new UnlinkedAccessError("Akses belum dapat dipastikan. Periksa akun dan tautan pesanan sebelum membatalkan.");
    if (!user) throw unlinked;
    const t = schema.userEntitlements;
    const rows = await tx.select().from(t).where(eq(t.userId, user.id));
    // Kedekatan waktu saja tidak membuktikan asal akses. Batalkan transaksi bila tautannya tidak pasti.
    const target = rows.find(r => r.appOrderId === order.id && r.tier === order.tier);
    if (!target) throw unlinked;
    for (const c of expiriesWithout(rows, target.id)) await tx.update(t).set({ expiresAt: c.expiresAt }).where(eq(t.id, c.id));
    await tx.delete(t).where(eq(t.id, target.id));
  });
}

type StatusOptions = { force?: boolean; expected?: SandboxOrder["status"] };

/** Satu penguncian per order untuk webhook, polling, rekonsiliasi dan tindakan admin. */
async function markOrderPaidPg(orderId: string, opts: StatusOptions): Promise<SandboxOrder | null> {
  const db = getDb();
  const current = await findOrderById(orderId);
  if (!current) return null;
  // Hanya pesanan lama yang belum memiliki salinan syarat pembelian.
  const days = current.snapshot?.product.durationDays ?? await tierDurationDays(current.tier, current.productId);
  const result = await db.transaction(async (tx) => {
    const orders = schema.appOrders;
    const [prev] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!prev) return null;
    const unchanged = { order: prev, notify: null };
    if (opts.expected && prev.status !== opts.expected) return unchanged;
    const repair = prev.status === "PAID" && prev.paymentIssue === "BUYER_MISSING";
    if (prev.status === "PAID" && !repair) return unchanged;
    if (!repair && (prev.adminClosed || prev.paidAt || (!prev.snapshot && prev.status === "CANCELLED")) && !opts.force) return unchanged;
    // Jangan pernah memindahkan akses ke akun baru yang memakai kembali alamat email lama.
    if (repair && !prev.snapshot?.buyerId && !opts.force) return unchanged;
    if (prev.voucherId && !prev.paidAt && !repair) {
      // Kuota voucher dihitung saat order lunas. Order gratis (diskon 100%) ditolak bila kuota sudah habis;
      // order yang uangnya sudah masuk tetap dihormati.
      const quotaGuard =
        prev.amountIdr <= 0
          ? or(eq(schema.appVouchers.maxUses, 0), lt(schema.appVouchers.usedCount, schema.appVouchers.maxUses))
          : undefined;
      const used = await tx
        .update(schema.appVouchers)
        .set({ usedCount: sql`${schema.appVouchers.usedCount} + 1` })
        .where(and(eq(schema.appVouchers.id, prev.voucherId), quotaGuard))
        .returning({ id: schema.appVouchers.id });
      if (prev.amountIdr <= 0 && used.length === 0) throw new Error("Kuota pemakaian kode voucher sudah habis.");
      // Baris voucher sudah terkunci oleh update di atas, jadi dua order gratis bersamaan tidak bisa lolos keduanya
      if (prev.amountIdr <= 0) {
        const t = schema.appOrders;
        const [earlier] = await tx
          .select({ id: t.id })
          .from(t)
          .where(and(eq(t.userEmail, prev.userEmail), eq(t.voucherId, prev.voucherId), eq(t.status, "PAID"), ne(t.id, prev.id)))
          .limit(1);
        if (earlier) throw new Error(VOUCHER_USED);
      }
    }

    const buyerId = prev.snapshot?.buyerId;
    const [user] = await tx.select({ id: schema.users.id, email: schema.users.email }).from(schema.users)
      .where(buyerId ? eq(schema.users.id, buyerId) : eq(schema.users.email, prev.userEmail.toLowerCase()))
      .for("update");
    const now = new Date();
    const ent = schema.userEntitlements;
    let inserted = false;
    if (user) {
      // Kunci pengguna menyerialkan dua pembelian sah untuk akun yang sama.
      const active = await tx.select({ tier: ent.tier, expiresAt: ent.expiresAt }).from(ent)
        .where(and(eq(ent.userId, user.id), gt(ent.expiresAt, now)));
      const added = await tx.insert(ent).values({
        userId: user.id, tier: prev.tier, appOrderId: orderId,
        startsAt: now, createdAt: now, expiresAt: computeEntitlementExpiry(active, prev.tier, days, now),
      }).onConflictDoNothing({ target: ent.appOrderId }).returning({ id: ent.id });
      inserted = added.length > 0;
      if (!inserted) {
        const [linked] = await tx.select().from(ent).where(eq(ent.appOrderId, orderId));
        if (linked?.userId !== user.id || linked.tier !== prev.tier) throw new Error("Akses pesanan perlu ditinjau admin.");
      }
    }
    const [order] = await tx.update(orders).set({
      status: "PAID", paidAt: repair ? prev.paidAt : now, adminClosed: false,
      paymentIssue: user ? null : "BUYER_MISSING",
      reconcileAt: user || !buyerId ? null : repair ? prev.reconcileAt : new Date(now.getTime() + 15 * 60_000),
    }).where(eq(orders.id, orderId)).returning();
    return { order, notify: inserted && (!prev.paidAt || repair) ? user.email : null };
  });

  if (!result) return null;
  const order = mapOrderRow(result.order);
  if (result.notify) {
    await logOrder("paid", order);
    void sendOrderPaidEmail({
      toEmail: result.notify,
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
  opts: StatusOptions = {},
): Promise<SandboxOrder | null> {
  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    if (status === "PAID") return markOrderPaidPg(orderId, opts);
    if (opts.force && (status === "CANCELLED" || status === "EXPIRED")) {
      await revokePaidOrderPg(orderId, status, opts.expected);
      return findOrderById(orderId);
    }
    await getDb()
      .update(schema.appOrders)
      .set({ status })
      .where(and(eq(schema.appOrders.id, orderId), ne(schema.appOrders.status, "PAID"),
        isNull(schema.appOrders.paidAt), eq(schema.appOrders.adminClosed, false)));
    return findOrderById(orderId);
  }

  const runtime = await readRuntimeStore();
  const idx = runtime.orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return null;
  const prev = runtime.orders[idx];
  if (opts.expected && prev.status !== opts.expected) return prev;
  if (prev.adminClosed && !opts.force) return prev;
  if (status !== "PAID" && prev.status === "PAID" && !opts.force) return prev;

  if (status === "PAID" && prev.paidAt && prev.status !== "PAID" && !opts.force) return prev;

  const activates = status === "PAID" && prev.status !== "PAID";
  const firstPaid = activates && !prev.paidAt;
  const next: SandboxOrder = { ...prev, status, adminClosed: !!opts.force && status !== "PAID", paidAt: activates ? new Date().toISOString() : prev.paidAt };
  runtime.orders[idx] = next;
  const email = next.userEmail.toLowerCase();
  const user = runtime.users.find((u) => next.snapshot?.buyerId ? u.id === next.snapshot.buyerId : u.email.toLowerCase() === email);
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
  if (firstPaid) await logOrder("paid", next);
  return next;
}
