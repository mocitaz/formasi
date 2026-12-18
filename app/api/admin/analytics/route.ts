import { NextResponse } from "next/server";
import { getVisitorAnalyticsSummary } from "@/lib/analytics/store";
import { staffRoute } from "@/lib/auth/admin-api";

export const dynamic = "force-dynamic";

export const GET = staffRoute("ADMIN", async ({ req }) => {
  const sp = new URL(req.url).searchParams;
  const days = Number(sp.get("days") ?? 14);
  const forceRefresh = sp.get("refresh") === "1";
  return NextResponse.json(
    await getVisitorAnalyticsSummary(Number.isFinite(days) ? days : 14, { forceRefresh }),
  );
});
