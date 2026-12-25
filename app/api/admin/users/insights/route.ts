import { NextResponse } from "next/server";
import { staffRoute } from "@/lib/auth/admin-api";
import { userInsights } from "@/lib/auth/admin-users";

export const dynamic = "force-dynamic";

export const GET = staffRoute("ADMIN", async () =>
  NextResponse.json(await userInsights(), { headers: { "Cache-Control": "private, no-store" } }));
