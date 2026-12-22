import { NextResponse } from "next/server";
import { z } from "zod";
import { badRequest, staffRoute } from "@/lib/auth/admin-api";
import {
  createVoucher,
  deleteVoucher,
  resolveQuestionReport,
  setVoucherActive,
  updateAnnouncement,
} from "@/lib/tryout/growth";
import { hideReporter } from "@/lib/tryout/roles";
import { appendAuditLog, readRuntimeStore } from "@/lib/tryout/runtime";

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
    ctaHref: z.string().trim().max(120).regex(/^(\/(?!\/)|https:\/\/)/, "Tujuan tombol harus diawali / atau https://"),
    isActive: z.boolean(),
  }),
  z.object({
    type: z.literal("resolve_report"),
    id: z.string().min(1),
  }),
]);

const EDITOR_ACTIONS = ["resolve_report"];

export const GET = staffRoute("ADMIN", async () => {
  const { vouchers, announcement, auditLogs } = await readRuntimeStore({ only: ["vouchers", "announcement", "auditLogs"] });
  return NextResponse.json({ vouchers, announcement, auditLogs });
});

export const POST = staffRoute("STAFF", async ({ req, staff }) => {
  const body = (await req.json().catch(() => null)) as { type?: unknown } | null;
  // Editor hanya menyelesaikan laporan soal; promo dan pengumuman khusus admin
  if (staff.role !== "ADMIN" && !EDITOR_ACTIONS.includes(String(body?.type))) {
    return NextResponse.json({ error: "Khusus admin." }, { status: 403 });
  }
  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? "Data tidak valid.");

  const actor = staff.email;
  const d = parsed.data;

  if (d.type === "create_voucher") {
    const upper = d.code.toUpperCase().replace(/\s+/g, "");
    if (d.discountType === "PERCENT" && d.value > 100) {
      return NextResponse.json({ error: "Diskon persen maksimal 100." }, { status: 400 });
    }
    const created = await createVoucher({
      code: upper,
      discountType: d.discountType,
      value: d.value,
      minOrderIdr: d.minOrderIdr,
      maxUses: d.maxUses,
    });
    if (!created) return NextResponse.json({ error: "Kode voucher sudah ada." }, { status: 409 });
    await appendAuditLog(actor, "CREATE_VOUCHER", upper, `Diskon ${d.discountType === "PERCENT" ? `${d.value}%` : `Rp${d.value}`}`);
    const latest = await readRuntimeStore({ only: ["vouchers", "announcement", "auditLogs"] });
    return NextResponse.json({ vouchers: latest.vouchers, auditLogs: latest.auditLogs }, { status: 201 });
  }

  if (d.type === "toggle_voucher") {
    await setVoucherActive(d.id, d.isActive);
    await appendAuditLog(actor, "TOGGLE_VOUCHER", d.id, `Status aktif: ${d.isActive}`);
    const latest = await readRuntimeStore({ only: ["vouchers", "announcement", "auditLogs"] });
    return NextResponse.json({ vouchers: latest.vouchers, auditLogs: latest.auditLogs });
  }

  if (d.type === "delete_voucher") {
    await deleteVoucher(d.id);
    await appendAuditLog(actor, "DELETE_VOUCHER", d.id, "Voucher dihapus oleh admin");
    const latest = await readRuntimeStore({ only: ["vouchers", "announcement", "auditLogs"] });
    return NextResponse.json({ vouchers: latest.vouchers, auditLogs: latest.auditLogs });
  }

  if (d.type === "resolve_report") {
    await resolveQuestionReport(d.id);
    await appendAuditLog(actor, "RESOLVE_REPORT", d.id, "Laporan soal ditandai selesai");
    const latest = await readRuntimeStore({ only: ["reports"] });
    return NextResponse.json({ reports: staff.role === "ADMIN" ? latest.reports : hideReporter(latest.reports) });
  }

  // update_announcement
  await updateAnnouncement({
    title: d.title,
    message: d.message,
    ctaLabel: d.ctaLabel,
    ctaHref: d.ctaHref,
    isActive: d.isActive,
  });
  await appendAuditLog(actor, "UPDATE_ANNOUNCEMENT", "dashboard-banner", `${d.title} (${d.isActive ? "AKTIF" : "NONAKTIF"})`);
  const latest = await readRuntimeStore({ only: ["announcement", "auditLogs"] });
  return NextResponse.json({ announcement: latest.announcement, auditLogs: latest.auditLogs });
});
