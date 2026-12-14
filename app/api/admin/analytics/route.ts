import { NextResponse } from "next/server";
import { getVisitorAnalyticsSummary } from "@/lib/analytics/store";
import { staffRoute } from "@/lib/auth/admin-api";

export const dynamic = "force-dynamic";

export const GET = staffRoute("ADMIN", async ({ req }) => {
  const days = Number(new URL(req.url).searchParams.get("days") ?? 14);
  return NextResponse.json(await getVisitorAnalyticsSummary(Number.isFinite(days) ? days : 14));
});
