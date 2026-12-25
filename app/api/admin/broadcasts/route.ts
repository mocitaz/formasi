import { NextResponse } from "next/server";
import { z } from "zod";
import { badRequest, staffRoute } from "@/lib/auth/admin-api";
import { appendAuditLog } from "@/lib/tryout/runtime";
import { createBroadcast, deleteBroadcast, listBroadcasts, segmentSizes } from "@/lib/tryout/broadcasts";

export const dynamic = "force-dynamic";

const Create = z.object({
  title: z.string().trim().min(3, "Judul minimal 3 huruf.").max(80),
  detail: z.string().trim().min(5, "Isi minimal 5 huruf.").max(200),
  // Hanya halaman di situs ini, supaya lonceng tidak bisa mengarah ke luar
  href: z.string().trim().max(120).regex(/^\/(?!\/)[^\s\\]*$/, "Tautan harus diawali /").nullable(),
  segment: z.enum(["ALL", "FREE", "PAID", "NEVER"]),
  days: z.number().int().min(1).max(60),
});

export const GET = staffRoute("ADMIN", async () => {
  const [items, sizes] = await Promise.all([listBroadcasts(), segmentSizes()]);
  return NextResponse.json({ items, sizes }, { headers: { "Cache-Control": "private, no-store" } });
});

export const POST = staffRoute("ADMIN", async ({ req, user }) => {
  const parsed = Create.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? "Data tidak valid.");
  const entry = await createBroadcast({ ...parsed.data, createdBy: user.email });
  await appendAuditLog(user.email, "SEND_NOTICE", entry.segment, entry.title);
  return NextResponse.json({ entry }, { status: 201 });
});

export const DELETE = staffRoute("ADMIN", async ({ req, user }) => {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return badRequest("Parameter id diperlukan.");
  await deleteBroadcast(id);
  await appendAuditLog(user.email, "DELETE_NOTICE", id, "Pemberitahuan ditarik");
  return NextResponse.json({ ok: true });
});
