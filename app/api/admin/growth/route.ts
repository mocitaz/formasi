import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/admin";
import { appendAuditLog, readRuntimeStore, writeRuntimeStore, type VoucherRecord } from "@/lib/tryout/runtime";

const ActionSchema = z.union([
  z.object({
    type: z.literal("create_voucher"),
    code: z.string().trim().min(3).max(32),
    discountType: z.enum(["PERCENT", "FIXED"]),
    value: z.number().int().min(1),
    minOrderIdr: z.number().int().min(0).default(0),
    maxUses: z.number().int().min(0).default(100),
  }),
  z.object({
    type: z.literal("toggle_voucher"),
    id: z.string().min(1),
    isActive: z.boolean(),
  }),
  z.object({
    type: z.literal("delete_voucher"),
    id: z.string().min(1),
  }),
  z.object({
    type: z.literal("update_announcement"),
    title: z.string().trim().min(3).max(120),
    message: z.string().trim().min(5).max(300),
    ctaLabel: z.string().trim().min(2).max(40),
    ctaHref: z.string().trim().min(1).max(120),
    isActive: z.boolean(),
  }),
  z.object({
    type: z.literal("resolve_report"),
    id: z.string().min(1),
  }),
]);

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid." }, { status: 400 });
  }

  // resolve_report diizinkan untuk ADMIN & EDITOR; aksi promo/banner tetap khusus ADMIN.
  const needsSuperAdmin = parsed.data.type !== "resolve_report";
  const access = await checkAdminAccess({ adminOnly: needsSuperAdmin });
  if (!access.ok) {
    return NextResponse.json(
      { error: needsSuperAdmin ? "Khusus ADMIN." : "Khusus ADMIN atau EDITOR." },
      { status: access.reason === "unauthenticated" ? 401 : 403 },
    );
  }

  const actor = access.user.email;
  const runtime = await readRuntimeStore();
  const d = parsed.data;

  if (d.type === "create_voucher") {
    const upper = d.code.toUpperCase().replace(/\s+/g, "");
    if (runtime.vouchers.some((v) => v.code === upper)) {
      return NextResponse.json({ error: "Kode voucher sudah ada." }, { status: 409 });
    }
    const v: VoucherRecord = {
      id: `vch-${crypto.randomBytes(4).toString("hex")}`,
      code: upper,
      discountType: d.discountType,
      value: d.value,
      minOrderIdr: d.minOrderIdr,
      maxUses: d.maxUses,
      usedCount: 0,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    runtime.vouchers.unshift(v);
    await writeRuntimeStore(runtime);
    await appendAuditLog(actor, "CREATE_VOUCHER", upper, `Diskon ${d.discountType === "PERCENT" ? `${d.value}%` : `Rp${d.value}`}`);
    const latest = await readRuntimeStore();
    return NextResponse.json({ vouchers: latest.vouchers, auditLogs: latest.auditLogs }, { status: 201 });
  }

  if (d.type === "toggle_voucher") {
    runtime.vouchers = runtime.vouchers.map((v) => (v.id === d.id ? { ...v, isActive: d.isActive } : v));
    await writeRuntimeStore(runtime);
    await appendAuditLog(actor, "TOGGLE_VOUCHER", d.id, `Status aktif: ${d.isActive}`);
    const latest = await readRuntimeStore();
    return NextResponse.json({ vouchers: latest.vouchers, auditLogs: latest.auditLogs });
  }

  if (d.type === "delete_voucher") {
    runtime.vouchers = runtime.vouchers.filter((v) => v.id !== d.id);
    await writeRuntimeStore(runtime);
    await appendAuditLog(actor, "DELETE_VOUCHER", d.id, "Voucher dihapus oleh admin");
    const latest = await readRuntimeStore();
    return NextResponse.json({ vouchers: latest.vouchers, auditLogs: latest.auditLogs });
  }

  if (d.type === "resolve_report") {
    runtime.reports = runtime.reports.map((r) => (r.id === d.id ? { ...r, resolved: true } : r));
    await writeRuntimeStore(runtime);
    await appendAuditLog(actor, "RESOLVE_REPORT", d.id, "Laporan soal ditandai selesai");
    const latest = await readRuntimeStore();
    return NextResponse.json({ reports: latest.reports, auditLogs: latest.auditLogs });
  }

  // update_announcement
  runtime.announcement = {
    ...runtime.announcement,
    title: d.title,
    message: d.message,
    ctaLabel: d.ctaLabel,
    ctaHref: d.ctaHref,
    isActive: d.isActive,
    updatedAt: new Date().toISOString(),
  };
  await writeRuntimeStore(runtime);
  await appendAuditLog(actor, "UPDATE_ANNOUNCEMENT", "dashboard-banner", `${d.title} (${d.isActive ? "AKTIF" : "NONAKTIF"})`);
  const latest = await readRuntimeStore();
  return NextResponse.json({ announcement: latest.announcement, auditLogs: latest.auditLogs });
}
