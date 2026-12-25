import { NextResponse } from "next/server";
import { staffRoute } from "@/lib/auth/admin-api";
import { recentEmails } from "@/lib/email/log";

export const dynamic = "force-dynamic";

export const GET = staffRoute("ADMIN", async () =>
  NextResponse.json({ entries: await recentEmails() }, { headers: { "Cache-Control": "private, no-store" } }));
