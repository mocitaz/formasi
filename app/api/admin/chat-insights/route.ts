import { NextResponse } from "next/server";
import { staffRoute } from "@/lib/auth/admin-api";
import { getChatInsightsSummary } from "@/lib/chat/insights";

export const dynamic = "force-dynamic";

export const GET = staffRoute("ADMIN", async ({ req }) => {
  const days = Number(new URL(req.url).searchParams.get("days") ?? 14);
  return NextResponse.json(await getChatInsightsSummary(Number.isFinite(days) ? days : 14));
});
