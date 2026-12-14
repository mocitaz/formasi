import { NextResponse } from "next/server";
import { z } from "zod";
import { badRequest, staffRoute } from "@/lib/auth/admin-api";
import { decideReview } from "@/lib/tryout/content";
import { appendAuditLog } from "@/lib/tryout/runtime";

const common = { id: z.string().min(1), approve: z.boolean(), note: z.string().max(500).optional() };
const DecisionSchema = z.discriminatedUnion("target", [
  z.object({ target: z.literal("question"), updatedAt: z.string().nullable(), ...common }),
  z.object({ target: z.literal("proposal"), ...common }),
]);

export const POST = staffRoute("ADMIN", async ({ req, staff }) => {
  const parsed = DecisionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest("Keputusan tidak valid.");
  const { questionId } = await decideReview(parsed.data, staff);
  await appendAuditLog(staff.email, parsed.data.approve ? "APPROVE_QUESTION" : "RETURN_QUESTION", questionId, parsed.data.approve ? "Disetujui dan tayang" : (parsed.data.note ?? ""));
  return NextResponse.json({ questionId });
});
