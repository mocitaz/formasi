import { NextResponse } from "next/server";
import { staffRoute } from "@/lib/auth/admin-api";
import { systemHealth } from "@/lib/admin/health";

export const dynamic = "force-dynamic";

export const GET = staffRoute("ADMIN", async () =>
  NextResponse.json(await systemHealth(), { headers: { "Cache-Control": "private, no-store" } }));
