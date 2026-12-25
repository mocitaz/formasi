import { NextResponse } from "next/server";
import { staffRoute } from "@/lib/auth/admin-api";
import { z } from "zod";
import { getChatInsightsSummary, setChatFlag } from "@/lib/chat/insights";

export const dynamic = "force-dynamic";

export const GET = staffRoute("ADMIN", async ({ req }) => {
  const days = Number(new URL(req.url).searchParams.get("days") ?? 14);
  return NextResponse.json(await getChatInsightsSummary(Number.isFinite(days) ? days : 14));
});

const Flag = z.object({ id: z.string().min(1).max(80), flag: z.enum(["BAD", "FAQ", "ARTICLE"]).nullable() });

export const POST = staffRoute("ADMIN", async ({ req }) => {
  const parsed = Flag.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  if (!(await setChatFlag(parsed.data.id, parsed.data.flag))) return NextResponse.json({ error: "Pertanyaan tidak ditemukan." }, { status: 404 });
  return NextResponse.json({ ok: true });
});
