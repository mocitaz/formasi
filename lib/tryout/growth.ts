import crypto from "node:crypto";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { pickAnnouncement } from "./announcements";
import { readRuntimeStore, seedRuntime, writeRuntimeStore, type DashboardAnnouncement, type VoucherRecord } from "./runtime";

/** Mutasi voucher, laporan soal, dan pengumuman per baris, supaya aksi bersamaan tidak saling menimpa. */

function mapVoucher(v: typeof schema.appVouchers.$inferSelect): VoucherRecord {
  return {
    id: v.id,
    code: v.code,
    discountType: v.discountType === "FIXED" ? "FIXED" : "PERCENT",
    value: v.value,
    minOrderIdr: v.minOrderIdr,
    maxUses: v.maxUses,
    usedCount: v.usedCount,
    isActive: v.isActive,
    createdAt: v.createdAt.toISOString(),
    validFrom: v.validFrom?.toISOString() ?? null,
    validUntil: v.validUntil?.toISOString() ?? null,
  };
}

export async function findVoucherByCode(rawCode: string): Promise<VoucherRecord | null> {
  const code = rawCode.trim().toUpperCase();
  if (!isDbConfigured()) {
    return (await readRuntimeStore()).vouchers.find((v) => v.code.toUpperCase() === code) ?? null;
  }
  const rows = await getDb().select().from(schema.appVouchers).where(eq(schema.appVouchers.code, code)).limit(1);
  return rows[0] ? mapVoucher(rows[0]) : null;
}

/** Mengembalikan false bila kode sudah dipakai. */
export async function createVoucher(
  input: Pick<VoucherRecord, "code" | "discountType" | "value" | "minOrderIdr" | "maxUses" | "validFrom" | "validUntil">,
): Promise<boolean> {
  const voucher: VoucherRecord = {
    ...input,
    id: `vch-${crypto.randomBytes(4).toString("hex")}`,
    usedCount: 0,
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  if (isDbConfigured()) {
    const rows = await getDb()
      .insert(schema.appVouchers)
      .values({ ...voucher, createdAt: new Date(voucher.createdAt),
        validFrom: voucher.validFrom ? new Date(voucher.validFrom) : null, validUntil: voucher.validUntil ? new Date(voucher.validUntil) : null })
      .onConflictDoNothing({ target: schema.appVouchers.code })
      .returning({ id: schema.appVouchers.id });
    return rows.length > 0;
  }
  const runtime = await readRuntimeStore();
  if (runtime.vouchers.some((v) => v.code === voucher.code)) return false;
  runtime.vouchers.unshift(voucher);
  await writeRuntimeStore(runtime);
  return true;
}

export async function setVoucherActive(id: string, isActive: boolean): Promise<void> {
  if (isDbConfigured()) {
    await getDb().update(schema.appVouchers).set({ isActive }).where(eq(schema.appVouchers.id, id));
    return;
  }
  const runtime = await readRuntimeStore();
  runtime.vouchers = runtime.vouchers.map((v) => (v.id === id ? { ...v, isActive } : v));
  await writeRuntimeStore(runtime);
}

export async function deleteVoucher(id: string): Promise<void> {
  if (isDbConfigured()) {
    await getDb().delete(schema.appVouchers).where(eq(schema.appVouchers.id, id));
    return;
  }
  const runtime = await readRuntimeStore();
  runtime.vouchers = runtime.vouchers.filter((v) => v.id !== id);
  await writeRuntimeStore(runtime);
}

export async function addQuestionReport(questionId: string, reason: string): Promise<void> {
  const report = {
    id: `rep-${crypto.randomBytes(6).toString("hex")}`,
    questionId,
    reason,
    resolved: false,
    createdAt: new Date().toISOString(),
  };
  if (isDbConfigured()) {
    await getDb()
      .insert(schema.appQuestionReports)
      .values({ ...report, createdAt: new Date(report.createdAt) });
    return;
  }
  const runtime = await readRuntimeStore();
  runtime.reports.unshift(report);
  await writeRuntimeStore(runtime);
}

export async function updateQuestionReport(id: string, patch: { checking?: boolean; reply?: string; resolved?: boolean }): Promise<void> {
  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    await getDb().update(schema.appQuestionReports).set(patch).where(eq(schema.appQuestionReports.id, id));
    return;
  }
  const runtime = await readRuntimeStore();
  runtime.reports = runtime.reports.map((r) => (r.id === id ? { ...r, ...patch } : r));
  await writeRuntimeStore(runtime);
}

export async function resolveQuestionReport(id: string): Promise<void> {
  if (isDbConfigured()) {
    await getDb().update(schema.appQuestionReports).set({ resolved: true }).where(eq(schema.appQuestionReports.id, id));
    return;
  }
  const runtime = await readRuntimeStore();
  runtime.reports = runtime.reports.map((r) => (r.id === id ? { ...r, resolved: true } : r));
  await writeRuntimeStore(runtime);
}

export async function listAnnouncements(): Promise<DashboardAnnouncement[]> {
  if (!isDbConfigured()) {
    const runtime = await readRuntimeStore();
    return runtime.announcements ?? [runtime.announcement];
  }
  await ensureRuntimeSchema();
  const rows = await getDb().select().from(schema.appAnnouncements);
  return rows.map((r) => ({
    ...r, audience: r.audience === "FREE" || r.audience === "PAID" ? r.audience : "ALL",
    startsAt: r.startsAt?.toISOString() ?? null, endsAt: r.endsAt?.toISOString() ?? null, updatedAt: r.updatedAt.toISOString(),
  }));
}

export async function getAnnouncement(paid = false): Promise<DashboardAnnouncement> {
  const list = await listAnnouncements();
  return pickAnnouncement(list, paid) ?? { ...(list[0] ?? seedRuntime().announcement), isActive: false };
}

export type AnnouncementInput = Pick<DashboardAnnouncement, "title" | "message" | "ctaLabel" | "ctaHref" | "isActive" | "startsAt" | "endsAt" | "audience">;

/** Tanpa `id` berarti pengumuman baru. */
export async function saveAnnouncement(input: AnnouncementInput, id?: string): Promise<void> {
  const next = { ...input, id: id ?? `ann-${crypto.randomBytes(4).toString("hex")}`, updatedAt: new Date().toISOString() };
  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    const values = {
      ...next, audience: next.audience ?? "ALL", updatedAt: new Date(next.updatedAt),
      startsAt: next.startsAt ? new Date(next.startsAt) : null, endsAt: next.endsAt ? new Date(next.endsAt) : null,
    };
    await getDb().insert(schema.appAnnouncements).values(values).onConflictDoUpdate({ target: schema.appAnnouncements.id, set: values });
    return;
  }
  const runtime = await readRuntimeStore();
  const list = runtime.announcements ?? [runtime.announcement];
  runtime.announcements = list.some((a) => a.id === next.id) ? list.map((a) => (a.id === next.id ? next : a)) : [next, ...list];
  await writeRuntimeStore(runtime);
}

export async function deleteAnnouncement(id: string): Promise<void> {
  if (isDbConfigured()) {
    await getDb().delete(schema.appAnnouncements).where(eq(schema.appAnnouncements.id, id));
    return;
  }
  const runtime = await readRuntimeStore();
  runtime.announcements = (runtime.announcements ?? [runtime.announcement]).filter((a) => a.id !== id);
  await writeRuntimeStore(runtime);
}

export type VoucherUsage = Record<string, { orders: number; revenueIdr: number }>;

/** Pemakaian nyata dari pesanan lunas, bukan hitungan klaim. */
export async function voucherUsage(): Promise<VoucherUsage> {
  const usage: VoucherUsage = {};
  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    const t = schema.appOrders;
    const rows = await getDb()
      .select({ id: t.voucherId, orders: sql<number>`count(*)::int`, revenueIdr: sql<number>`coalesce(sum(${t.amountIdr}), 0)::int` })
      .from(t).where(and(eq(t.status, "PAID"), isNotNull(t.voucherId))).groupBy(t.voucherId);
    for (const r of rows) usage[r.id!] = { orders: r.orders, revenueIdr: r.revenueIdr };
    return usage;
  }
  for (const o of (await readRuntimeStore()).orders) {
    if (o.status !== "PAID" || !o.voucherId) continue;
    const row = (usage[o.voucherId] ??= { orders: 0, revenueIdr: 0 });
    row.orders += 1;
    row.revenueIdr += o.amountIdr;
  }
  return usage;
}
