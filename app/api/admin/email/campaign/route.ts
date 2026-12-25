import { NextResponse } from "next/server";
import { staffRoute } from "@/lib/auth/admin-api";
import { confirmAction } from "@/lib/auth/confirm";
import { checkRateLimitAsync } from "@/lib/cache/store";
import { isEmailConfigured } from "@/lib/email/brevo";
import { campaignStatus, sendCampaignBatch } from "@/lib/email/campaign";
import { appendAuditLog } from "@/lib/tryout/runtime";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export const GET = staffRoute("ADMIN", async () =>
  NextResponse.json(await campaignStatus(), { headers: { "Cache-Control": "private, no-store" } }));

export const POST = staffRoute("ADMIN", async ({ req, user }) => {
  const confirmed = await confirmAction(user, await req.json().catch(() => null));
  if (confirmed instanceof NextResponse) return confirmed;
  if (!(await campaignStatus()).open) return NextResponse.json({ error: "Email ini hanya bisa dikirim 5–8 Januari 2027." }, { status: 409 });
  if (!isEmailConfigured()) return NextResponse.json({ error: "BREVO_API_KEY belum dikonfigurasi di server." }, { status: 503 });
  // Mencegah klik ganda. Yang menjamin tiap orang hanya menerima sekali adalah klaim per penerima.
  const turn = await checkRateLimitAsync("email-campaign", 1, 120);
  if (!turn.allowed) return NextResponse.json({ error: "Gelombang sebelumnya baru dikirim. Tunggu 2 menit." }, { status: 429 });
  const result = await sendCampaignBatch();
  await appendAuditLog(user.email, "SEND_CAMPAIGN", "lolos administrasi", `${result.sent} terkirim, ${result.failed} gagal, ${result.unsure} tidak pasti${result.stopped ? ` · berhenti: ${result.stopped}` : ""} · alasan: ${confirmed.reason}`);
  return NextResponse.json(result);
});
