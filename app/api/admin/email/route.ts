import { appendAuditLog } from "@/lib/tryout/runtime";
import { NextResponse } from "next/server";
import { z } from "zod";
import { staffRoute } from "@/lib/auth/admin-api";
import {
  isEmailConfigured,
  renderEmailPreviewById,
  sendBrevoEmail,
  type EmailTemplateId,
} from "@/lib/email/brevo";

export const dynamic = "force-dynamic";

const TEMPLATE_IDS: EmailTemplateId[] = [
  "tryout_result",
  "order_paid",
  "order_pending",
  "welcome",
  "password_changed",
  "otp_verify",
];

const SendTestSchema = z.object({
  templateId: z.enum([
    "otp_verify",
    "password_changed",
    "welcome",
    "order_pending",
    "order_paid",
    "tryout_result",
  ]),
  toEmail: z.string().trim().email("Format email tujuan tidak valid."),
});

export const GET = staffRoute("ADMIN", async () => {
  const localAssets = {
    logoSrc: "/brand/portalcpns-email-logo.png",
    signatureAvatarSrc: "/brand/email-signature-avatar.jpg",
  };

  const templates = TEMPLATE_IDS.map((id) => ({
    id,
    ...renderEmailPreviewById(id, localAssets),
  }));

  return NextResponse.json({
    configured: isEmailConfigured(),
    senderEmail: process.env.BREVO_SENDER_EMAIL?.trim() || "noreply@portalcpns.com",
    templates,
  });
});

export const POST = staffRoute("ADMIN", async ({ req, staff }) => {
  const body = await req.json().catch(() => null);
  const parsed = SendTestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data kirim tes tidak valid." },
      { status: 400 },
    );
  }

  if (!isEmailConfigured()) {
    return NextResponse.json(
      { error: "BREVO_API_KEY belum dikonfigurasi di environment server." },
      { status: 503 },
    );
  }

  const preview = renderEmailPreviewById(parsed.data.templateId);
  const res = await sendBrevoEmail({
    toEmail: parsed.data.toEmail,
    toName: "Admin Preview",
    subject: `[TEST] ${preview.subject}`,
    htmlContent: preview.html,
    textContent: `Email uji coba (${preview.label}) dari Portal CPNS Admin Email Center.`,
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error || "Gagal mengirim email tes." }, { status: 502 });
  }

  await appendAuditLog(staff.email, "SEND_TEST_EMAIL", parsed.data.toEmail, `Template ${preview.label}`);

  return NextResponse.json({
    ok: true,
    message: `Email tes "${preview.label}" berhasil dikirim ke ${parsed.data.toEmail}.`,
  });
});
