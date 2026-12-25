import { NextResponse } from "next/server";
import { checkRateLimitAsync, clientIp } from "@/lib/cache/store";
import { unsubscribe } from "@/lib/email/campaign";

export async function POST(req: Request) {
  const limit = await checkRateLimitAsync(`unsubscribe:${clientIp(req)}`, 20, 600);
  if (!limit.allowed) return NextResponse.json({ error: "Terlalu banyak percobaan." }, { status: 429 });
  const form = await req.formData().catch(() => null);
  const token = String(form?.get("t") ?? "");
  const ok = token.length > 10 && token.length < 80 && (await unsubscribe(token));
  return new NextResponse(null, { status: 303, headers: { Location: `/berhenti-email?hasil=${ok ? "ok" : "gagal"}` } });
}
