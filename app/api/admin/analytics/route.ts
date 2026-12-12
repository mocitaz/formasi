import { NextResponse } from "next/server";
import { getVisitorAnalyticsSummary } from "@/lib/analytics/store";
import { checkAdminAccess } from "@/lib/auth/admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const access = await checkAdminAccess();
  if (!access.ok) {
    return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const daysParam = Number(searchParams.get("days") ?? 14);
  const days = Number.isFinite(daysParam) ? daysParam : 14;

  const summary = await getVisitorAnalyticsSummary(days);
  return NextResponse.json(summary);
}
