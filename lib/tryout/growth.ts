import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb, isDbConfigured, schema } from "@/lib/db";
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
  input: Pick<VoucherRecord, "code" | "discountType" | "value" | "minOrderIdr" | "maxUses">,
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
      .values({ ...voucher, createdAt: new Date(voucher.createdAt) })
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

export async function resolveQuestionReport(id: string): Promise<void> {
  if (isDbConfigured()) {
    await getDb().update(schema.appQuestionReports).set({ resolved: true }).where(eq(schema.appQuestionReports.id, id));
    return;
  }
  const runtime = await readRuntimeStore();
  runtime.reports = runtime.reports.map((r) => (r.id === id ? { ...r, resolved: true } : r));
  await writeRuntimeStore(runtime);
}

export async function getAnnouncement(): Promise<DashboardAnnouncement> {
  if (!isDbConfigured()) return (await readRuntimeStore()).announcement;
  const rows = await getDb().select().from(schema.appAnnouncements).limit(1);
  return rows[0] ? { ...rows[0], updatedAt: rows[0].updatedAt.toISOString() } : seedRuntime().announcement;
}

export async function updateAnnouncement(
  patch: Pick<DashboardAnnouncement, "title" | "message" | "ctaLabel" | "ctaHref" | "isActive">,
): Promise<void> {
  if (isDbConfigured()) {
    const { id } = await getAnnouncement();
    const updatedAt = new Date();
    await getDb()
      .insert(schema.appAnnouncements)
      .values({ id, ...patch, updatedAt })
      .onConflictDoUpdate({ target: schema.appAnnouncements.id, set: { ...patch, updatedAt } });
    return;
  }
  const runtime = await readRuntimeStore();
  runtime.announcement = { ...runtime.announcement, ...patch, updatedAt: new Date().toISOString() };
  await writeRuntimeStore(runtime);
}
