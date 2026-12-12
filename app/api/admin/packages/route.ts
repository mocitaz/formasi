import { NextResponse } from "next/server";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/admin";
import { autoAssembleSkdPackage, deletePackage, updatePackage } from "@/lib/tryout/bank";
import { appendAuditLog } from "@/lib/tryout/runtime";

const CreatePackageSchema = z.object({
  title: z.string().trim().min(3, "Judul paket minimal 3 karakter").max(120),
  description: z.string().trim().min(5, "Deskripsi minimal 5 karakter").max(300),
  isFree: z.boolean().default(false),
});

const PatchPackageSchema = z.object({
  id: z.string().min(1),
  isFree: z.boolean().optional(),
  status: z.enum(["DRAFT", "REVIEW", "PUBLISHED", "ARCHIVED"]).optional(),
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().min(5).max(300).optional(),
});

export async function POST(req: Request) {
  const access = await checkAdminAccess();
  if (!access.ok) {
    return NextResponse.json({ error: "Akses admin diperlukan." }, { status: access.reason === "unauthenticated" ? 401 : 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON tidak valid." }, { status: 400 });
  }

  const parsed = CreatePackageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data paket tidak valid." }, { status: 400 });
  }

  const pkg = await autoAssembleSkdPackage(parsed.data);
  await appendAuditLog(access.user.email, "CREATE_PACKAGE", pkg.slug, `Buat paket "${pkg.title}" (${pkg.questionIds.length} soal)`);
  return NextResponse.json({ package: pkg }, { status: 201 });
}

export async function PATCH(req: Request) {
  const access = await checkAdminAccess();
  if (!access.ok) {
    return NextResponse.json({ error: "Akses admin diperlukan." }, { status: access.reason === "unauthenticated" ? 401 : 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON tidak valid." }, { status: 400 });
  }

  const parsed = PatchPackageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data pembaruan paket tidak valid." }, { status: 400 });
  }

  const { id, ...patch } = parsed.data;
  const updated = await updatePackage(id, patch);
  if (!updated) {
    return NextResponse.json({ error: "Paket tidak ditemukan." }, { status: 404 });
  }
  await appendAuditLog(
    access.user.email,
    "UPDATE_PACKAGE",
    updated.slug,
    `Ubah paket "${updated.title}" (${updated.isFree ? "GRATIS" : "BERBAYAR"}, ${updated.status})`,
  );
  return NextResponse.json({ package: updated });
}

export async function DELETE(req: Request) {
  const access = await checkAdminAccess();
  if (!access.ok) {
    return NextResponse.json({ error: "Akses admin diperlukan." }, { status: access.reason === "unauthenticated" ? 401 : 403 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Parameter id paket diperlukan." }, { status: 400 });
  }
  const ok = await deletePackage(id);
  if (!ok) {
    return NextResponse.json({ error: "Paket tidak ditemukan." }, { status: 404 });
  }
  await appendAuditLog(access.user.email, "DELETE_PACKAGE", id, `Hapus paket tryout ${id}`);
  return NextResponse.json({ deleted: true });
}
