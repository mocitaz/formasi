import { NextResponse } from "next/server";
import { z } from "zod";
import { badRequest, staffRoute } from "@/lib/auth/admin-api";
import { adminRanking } from "@/lib/admin/ranking";
import { setRankingMin } from "@/lib/settings";
import { appendAuditLog } from "@/lib/tryout/runtime";

export const dynamic = "force-dynamic";

const Patch = z.object({ min: z.number().int().min(3, "Minimal 3 peserta.").max(1000) });

export const GET = staffRoute("ADMIN", async () =>
  NextResponse.json(await adminRanking(), { headers: { "Cache-Control": "private, no-store" } }));

export const PATCH = staffRoute("ADMIN", async ({ req, user }) => {
  const parsed = Patch.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? "Data tidak valid.");
  await setRankingMin(parsed.data.min);
  await appendAuditLog(user.email, "RANKING_MIN", "peringkat SKD", `Batas minimum ${parsed.data.min} peserta`);
  return NextResponse.json({ ok: true });
});
