import { NextResponse } from "next/server";
import { z } from "zod";
import { badRequest, staffRoute } from "@/lib/auth/admin-api";
import {
  createVoucher,
  deleteVoucher,
  resolveQuestionReport,
  setVoucherActive,
  deleteAnnouncement,
  listAnnouncements,
  saveAnnouncement,
  updateQuestionReport,
} from "@/lib/tryout/growth";
import { sendReportReply } from "@/lib/email/report-reply";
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
    validFrom: z.string().datetime({ offset: true }).nullable().default(null),
    validUntil: z.string().datetime({ offset: true }).nullable().default(null),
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
    type: z.literal("save_announcement"),
    id: z.string().min(1).optional(),
    title: z.string().trim().min(3).max(120),
    message: z.string().trim().min(5).max(300),
    ctaLabel: z.string().trim().min(2).max(40),
    ctaHref: z.string().trim().max(120).regex(/^(\/(?!\/)|https:\/\/)/, "Tujuan tombol harus diawali / atau https://"),
    isActive: z.boolean(),
    startsAt: z.string().datetime({ offset: true }).nullable().default(null),
    endsAt: z.string().datetime({ offset: true }).nullable().default(null),
    audience: z.enum(["ALL", "FREE", "PAID"]).default("ALL"),
  }),
  z.object({ type: z.literal("delete_announcement"), id: z.string().min(1) }),
  z.object({
    type: z.literal("resolve_report"),
    id: z.string().min(1),
  }),
  z.object({ type: z.literal("check_report"), id: z.string().min(1), checking: z.boolean() }),
  z.object({ type: z.literal("reply_report"), id: z.string().min(1), message: z.string().trim().min(5, "Balasan minimal 5 huruf.").max(1000) }),
]);

const EDITOR_ACTIONS = ["resolve_report", "check_report"];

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
      validFrom: d.validFrom,
      validUntil: d.validUntil,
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

  if (d.type === "check_report") {
    await updateQuestionReport(d.id, { checking: d.checking });
    const latest = await readRuntimeStore({ only: ["reports"] });
    return NextResponse.json({ reports: staff.role === "ADMIN" ? latest.reports : hideReporter(latest.reports) });
  }

  if (d.type === "reply_report") {
    const found = (await readRuntimeStore({ only: ["reports"] })).reports.find((r) => r.id === d.id);
    const email = found?.reason.match(/^\[([^\]\s]+@[^\]\s]+)\]/)?.[1];
    if (!email) return NextResponse.json({ error: "Laporan ini tidak punya email pelapor." }, { status: 400 });
    const sent = await sendReportReply(email, d.message);
    if (!sent.ok) return NextResponse.json({ error: sent.error ?? "Email tidak terkirim." }, { status: 502 });
    await updateQuestionReport(d.id, { reply: d.message, resolved: true });
    await appendAuditLog(actor, "REPLY_REPORT", d.id, `Balasan dikirim ke ${email}`);
    const latest = await readRuntimeStore({ only: ["reports"] });
    return NextResponse.json({ reports: latest.reports });
  }

  if (d.type === "delete_announcement") {
    await deleteAnnouncement(d.id);
    await appendAuditLog(actor, "UPDATE_ANNOUNCEMENT", d.id, "Pengumuman dihapus");
    return NextResponse.json({ announcements: await listAnnouncements() });
  }

  const { type: _type, id, ...input } = d;
  void _type;
  await saveAnnouncement(input, id);
  await appendAuditLog(actor, "UPDATE_ANNOUNCEMENT", "dashboard-banner", `${d.title} (${d.isActive ? "AKTIF" : "NONAKTIF"})`);
  return NextResponse.json({ announcements: await listAnnouncements() });
});
