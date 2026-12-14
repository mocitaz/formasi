import { NextResponse } from "next/server";
import { z } from "zod";
import { badRequest, staffRoute } from "@/lib/auth/admin-api";
import { restoreDeleted } from "@/lib/tryout/content";
import { listRevisions } from "@/lib/tryout/revisions";
import { appendAuditLog } from "@/lib/tryout/runtime";

const QuerySchema = z.object({
  kind: z.enum(["QUESTION", "PACKAGE", "PRODUCT"]),
  id: z.string().min(1).optional(),
});

/** Dengan `id`: versi lama satu data. Tanpa `id`: yang terhapus. Editor hanya melihat riwayat soal. */
export const GET = staffRoute("STAFF", async ({ req, staff }) => {
  const sp = new URL(req.url).searchParams;
  const parsed = QuerySchema.safeParse({ kind: sp.get("kind"), id: sp.get("id") ?? undefined });
  if (!parsed.success) return badRequest("Permintaan riwayat tidak valid.");
  const { kind, id } = parsed.data;
  if (staff.role !== "ADMIN" && (kind !== "QUESTION" || !id)) return NextResponse.json({ error: "Khusus admin." }, { status: 403 });
  return NextResponse.json({ revisions: await listRevisions({ kind, targetId: id, actions: [id ? "UPDATE" : "DELETE"], limit: id ? 30 : 100 }) });
});

export const POST = staffRoute("ADMIN", async ({ req, staff }) => {
  const parsed = z.object({ restore: z.string().min(1) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest("Permintaan pemulihan tidak valid.");
  const restored = await restoreDeleted(parsed.data.restore, staff);
  await appendAuditLog(staff.email, restored.kind === "PACKAGE" ? "RESTORE_PACKAGE" : "RESTORE_QUESTION", restored.id, restored.label);
  return NextResponse.json({ restored });
});
