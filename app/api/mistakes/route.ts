import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimitAsync } from "@/lib/cache/store";
import { getMistakes, setMistakeMark } from "@/lib/tryout/mistake-book";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };
const Mark = z.object({ id: z.string().min(1).max(120), hidden: z.boolean() });
const unauthorized = () => NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  return NextResponse.json(await getMistakes(user.email), { headers: NO_STORE });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const limit = await checkRateLimitAsync(`mistakes:${user.id}`, 300, 300);
  if (!limit.allowed) return NextResponse.json({ error: "Terlalu banyak perubahan. Coba lagi nanti." }, { status: 429 });
  const parsed = Mark.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  await setMistakeMark(user.email, parsed.data.id, parsed.data.hidden);
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
