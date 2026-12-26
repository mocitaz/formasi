import { NextResponse } from "next/server";
import { z } from "zod";
import { staffRoute } from "@/lib/auth/admin-api";
import { confirmAction } from "@/lib/auth/confirm";
import { checkRateLimitAsync } from "@/lib/cache/store";
import { isEmailConfigured } from "@/lib/email/brevo";
import { CAMPAIGN_IDS, CAMPAIGNS, campaignOpen, campaignStatus, currentCampaign, sendCampaignBatch, sendCampaignSample } from "@/lib/email/campaign";
import { SEGMENTS, type Segment } from "@/lib/tryout/broadcast-types";
import { appendAuditLog } from "@/lib/tryout/runtime";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const Target = z.object({
  campaign: z.enum(CAMPAIGN_IDS),
  segment: z.enum(Object.keys(SEGMENTS) as [Segment, ...Segment[]]),
});
const Sample = Target.extend({ sampleTo: z.string().trim().email("Format email tujuan tidak valid.") });

export const GET = staffRoute("ADMIN", async ({ req }) => {
  const q = new URL(req.url).searchParams;
  const parsed = Target.safeParse({ campaign: q.get("campaign") || currentCampaign(), segment: q.get("segment") || "ALL" });
  if (!parsed.success) return NextResponse.json({ error: "Pilihan email tidak dikenali." }, { status: 400 });
  return NextResponse.json(await campaignStatus(parsed.data.campaign, parsed.data.segment), { headers: { "Cache-Control": "private, no-store" } });
});

export const POST = staffRoute("ADMIN", async ({ req, user }) => {
  const body = await req.json().catch(() => null);
  const isSample = Boolean(body && typeof body === "object" && "sampleTo" in body);
  const parsed = (isSample ? Sample : Target).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Pilihan email tidak dikenali." }, { status: 400 });
  const { campaign, segment } = parsed.data;
  const { label } = CAMPAIGNS[campaign];

  if (isSample) {
    if (!isEmailConfigured()) return NextResponse.json({ error: "BREVO_API_KEY belum dikonfigurasi di server." }, { status: 503 });
    const { sampleTo } = parsed.data as z.infer<typeof Sample>;
    const result = await sendCampaignSample(campaign, sampleTo);
    if (!result.ok) return NextResponse.json({ error: result.error || "Gagal mengirim contoh." }, { status: 502 });
    await appendAuditLog(user.email, "SEND_TEST_EMAIL", sampleTo, `Email massal ${label}`);
    return NextResponse.json({ ok: true });
  }

  const confirmed = await confirmAction(user, body);
  if (confirmed instanceof NextResponse) return confirmed;
  if (!campaignOpen(campaign)) return NextResponse.json({ error: "Email ini belum atau sudah tidak bisa dikirim." }, { status: 409 });
  if (!isEmailConfigured()) return NextResponse.json({ error: "BREVO_API_KEY belum dikonfigurasi di server." }, { status: 503 });
  // Mencegah klik ganda. Yang menjamin tiap orang hanya menerima sekali adalah klaim per penerima.
  const turn = await checkRateLimitAsync("email-campaign", 1, 120);
  if (!turn.allowed) return NextResponse.json({ error: "Gelombang sebelumnya baru dikirim. Tunggu 2 menit." }, { status: 429 });
  const result = await sendCampaignBatch(campaign, segment);
  await appendAuditLog(user.email, "SEND_CAMPAIGN", label, `${SEGMENTS[segment]} · ${result.sent} terkirim, ${result.failed} gagal, ${result.unsure} tidak pasti${result.stopped ? ` · berhenti: ${result.stopped}` : ""} · alasan: ${confirmed.reason}`);
  return NextResponse.json(result);
});
