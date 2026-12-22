import { NextResponse } from "next/server";
import { staffRoute } from "@/lib/auth/admin-api";
import { itemSummary } from "@/lib/admin/analysis";

export const GET = staffRoute("STAFF", async () => NextResponse.json(await itemSummary()));
