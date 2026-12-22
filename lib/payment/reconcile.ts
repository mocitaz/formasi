import { and, asc, eq, inArray, isNull, lte, ne, sql } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { updateOrderStatus } from "@/lib/tryout/orders";
import { appendAuditLog, mapOrderRow, type SandboxOrder } from "@/lib/tryout/runtime";
import { activePaymentProvider, getBorderPayPaymentStatus, type PaymentProviderName } from "./adapter";
import type { PaymentIssue } from "./snapshot";

const MINUTE = 60_000;
const DAY = 1440 * MINUTE;

export class PaymentMismatch extends Error {}

async function flag(order: SandboxOrder, issue: PaymentIssue, actor: string) {
  if (order.paymentIssue === issue) return;
  if (isDbConfigured()) {
    const t = schema.appOrders;
    const updated = await getDb().update(t).set({ paymentIssue: issue })
      .where(and(eq(t.id, order.id), isNull(t.paidAt), ne(t.status, "PAID"), eq(t.adminClosed, false),
        sql`${t.paymentIssue} IS DISTINCT FROM ${issue}`)).returning({ id: t.id });
    if (!updated.length) return;
  }
  await appendAuditLog(actor, "PAYMENT_" + issue, order.orderCode, "Perlu pemeriksaan pembayaran.");
}

/** Uang masuk untuk pesanan yang sudah batal tidak mengaktifkan akses, tetapi harus terlihat oleh admin. */
async function noteUnapplied(order: SandboxOrder, actor: string) {
  if (order.paidAt) return;
  if (order.adminClosed) {
    await appendAuditLog(actor, "PAYMENT_AFTER_CANCEL", order.orderCode, "Uang masuk setelah pesanan dibatalkan. Akses belum diaktifkan.");
  } else {
    // Pesanan lama yang batal: pembatalan admin dan gateway dulu tidak dibedakan, jadi admin yang memutuskan.
    await flag(order, "UNCONFIRMED", actor);
  }
}

/** Hanya untuk bukti gateway yang sudah diverifikasi oleh adapter atau handler webhook. */
export async function applyGatewayStatus(order: SandboxOrder, evidence: {
  provider: PaymentProviderName;
  referenceId: string;
  status: "PAID" | "EXPIRED" | "CANCELLED";
  amount: number | null;
}, actor: string) {
  if (order.adminClosed || order.paidAt || order.status === "PAID") {
    if (evidence.status === "PAID") await noteUnapplied(order, actor);
    return order;
  }
  if (order.snapshot && order.snapshot.provider !== evidence.provider) {
    throw new PaymentMismatch("Penyedia pembayaran tidak sesuai pesanan.");
  }
  if (evidence.referenceId !== order.orderCode) {
    await flag(order, "REFERENCE_MISMATCH", actor);
    throw new PaymentMismatch("Referensi pembayaran tidak sesuai pesanan.");
  }
  if (evidence.status === "PAID") {
    const amount = evidence.amount;
    const total = order.paymentData?.customerPays;
    if (amount == null || !Number.isSafeInteger(amount) || amount <= 0 || amount < order.amountIdr ||
        (amount !== order.amountIdr && amount !== total)) {
      await flag(order, "AMOUNT_MISMATCH", actor);
      throw new PaymentMismatch("Nominal pembayaran tidak sesuai pesanan.");
    }
  }
  if (order.status === evidence.status) return order;
  const updated = await updateOrderStatus(order.id, evidence.status);
  if (!updated) throw new Error("Pesanan tidak ditemukan.");
  if (evidence.status === "PAID" && updated.status !== "PAID") {
    await noteUnapplied(updated, actor);
    return updated;
  }
  if (updated.status !== order.status) {
    await appendAuditLog(actor, "PAYMENT_SYNC", order.orderCode, order.status + " → " + updated.status);
  }
  return updated;
}

export async function reconcileOrder(order: SandboxOrder, actor: string) {
  if (order.adminClosed) return order;
  if (order.status === "PAID") {
    if (order.paymentIssue !== "BUYER_MISSING" || !order.snapshot?.buyerId) return order;
    const repaired = await updateOrderStatus(order.id, "PAID");
    if (repaired?.status === "PAID" && !repaired.paymentIssue) {
      await appendAuditLog(actor, "PAYMENT_ACCESS_RESTORED", order.orderCode, "Akses pembeli berhasil diaktifkan.");
    }
    return repaired ?? order;
  }
  if (order.paidAt || order.amountIdr <= 0 || (order.snapshot?.provider ?? activePaymentProvider()) !== "borderpay") return order;
  const payment = await getBorderPayPaymentStatus(order.orderCode);
  if (!payment) return null;
  const status = payment.status === "paid" ? "PAID" : payment.status === "expired" ? "EXPIRED"
    : payment.status === "failed" ? "CANCELLED" : null;
  if (!status) return order;
  return applyGatewayStatus(order, { ...payment, provider: "borderpay", status }, actor);
}

/** Klaim singkat, lalu hubungi gateway tanpa menahan transaksi atau koneksi PostgreSQL. */
export async function reconcileDueOrders(now = new Date()) {
  if (!isDbConfigured()) return 0;
  await ensureRuntimeSchema();
  const db = getDb();
  const t = schema.appOrders;
  const lease = new Date(now.getTime() + 2 * MINUTE);
  const batch = await db.transaction(async tx => {
    const rows = await tx.select().from(t).where(lte(t.reconcileAt, now))
      .orderBy(asc(t.reconcileAt)).limit(8).for("update", { skipLocked: true });
    if (rows.length) {
      await tx.update(t).set({ reconcileAt: lease }).where(inArray(t.id, rows.map(r => r.id)));
    }
    return rows.map(mapOrderRow);
  });
  for (const order of batch) {
    try {
      const age = now.getTime() - Date.parse(order.createdAt);
      let next: Date | null = null;
      if (age <= 3 * DAY) {
        const delay = age < 3600_000 && order.status === "PENDING" ? 5 : age < DAY ? 30 : 180;
        next = new Date(now.getTime() + delay * MINUTE);
      }
      try {
        await reconcileOrder(order, "system:reconcile");
      } finally {
        // Jangan menimpa hasil webhook, pembatalan, atau jadwal pemulihan akses yang sudah berubah.
        const [rescheduled] = await db.update(t).set({ reconcileAt: next })
          .where(and(eq(t.id, order.id), eq(t.reconcileAt, lease))).returning({ status: t.status });
        if (!next && rescheduled?.status === "PENDING" && !order.paymentIssue) {
          await flag(order, "UNCONFIRMED", "system:reconcile");
        }
      }
    } catch {
      console.warn("[payment] Rekonsiliasi tertunda", order.orderCode);
    }
  }
  return batch.length;
}

export function startPaymentReconciliation() {
  if (!isDbConfigured() || process.env.PAYMENT_RECONCILIATION === "off") return;
  const state = globalThis as typeof globalThis & { paymentTimer?: NodeJS.Timeout };
  if (state.paymentTimer) return;
  const run = async () => {
    try { await reconcileDueOrders(); }
    catch { console.error("[payment] Gagal mengambil antrean rekonsiliasi."); }
    finally { state.paymentTimer = setTimeout(run, MINUTE).unref(); }
  };
  state.paymentTimer = setTimeout(run, MINUTE).unref();
}
