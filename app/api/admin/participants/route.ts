import { NextResponse } from "next/server";
import { z } from "zod";
import { badRequest, staffRoute } from "@/lib/auth/admin-api";
import { confirmAction } from "@/lib/auth/confirm";
import { participantDetail, reopenPackage, setRankExcluded } from "@/lib/admin/participant";
import { appendAuditLog } from "@/lib/tryout/runtime";

export const dynamic = "force-dynamic";

const Action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("reopen"), email: z.string().email(), packageId: z.string().min(1).max(120) }),
  z.object({ action: z.literal("rank"), attemptId: z.string().min(1).max(80), excluded: z.boolean() }),
]);

export const GET = staffRoute("ADMIN", async ({ req }) => {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return badRequest("Parameter id wajib diisi.");
  const detail = await participantDetail(id);
  if (!detail) return NextResponse.json({ error: "Peserta tidak ditemukan." }, { status: 404 });
  return NextResponse.json(detail, { headers: { "Cache-Control": "private, no-store" } });
});

export const POST = staffRoute("ADMIN", async ({ req, user }) => {
  const body = await req.json().catch(() => null);
  const parsed = Action.safeParse(body);
  if (!parsed.success) return badRequest("Data tidak valid.");
  const confirmed = await confirmAction(user, body);
  if (confirmed instanceof NextResponse) return confirmed;
  const { reason } = confirmed;
  const input = parsed.data;

  if (input.action === "reopen") {
    const entry = await reopenPackage({ email: input.email, packageId: input.packageId, reason, actor: user.email });
    if (!entry) return NextResponse.json({ error: "Tidak ada percobaan untuk dibuka ulang." }, { status: 404 });
    await appendAuditLog(user.email, "REOPEN_ATTEMPT", entry.userEmail,
      `${entry.packageTitle}${entry.attempt ? ` · skor lama ${entry.attempt.scoreTotal}` : " · sesi belum dikumpulkan"} · alasan: ${reason}`);
    return NextResponse.json({ ok: true });
  }

  const attempt = await setRankExcluded(input.attemptId, input.excluded);
  if (!attempt) return NextResponse.json({ error: "Hasil ini tidak bisa diubah. Muat ulang halaman." }, { status: 409 });
  await appendAuditLog(user.email, input.excluded ? "RANK_EXCLUDE" : "RANK_RESTORE", attempt.userEmail,
    `${attempt.packageTitle} · skor ${attempt.scoreTotal} · alasan: ${reason}`);
  return NextResponse.json({ ok: true });
});
