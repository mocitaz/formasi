import { NextResponse } from "next/server";
import { z } from "zod";
import { badRequest, staffRoute } from "@/lib/auth/admin-api";
import { createPackage, deletePackage, tidyAllPackages, updatePackage } from "@/lib/tryout/content";
import { appendAuditLog } from "@/lib/tryout/runtime";
import { readBankStore } from "@/lib/tryout/bank";

const Title = z.string().trim().min(3, "Judul paket minimal 3 karakter").max(120);
const Description = z.string().trim().min(5, "Deskripsi minimal 5 karakter").max(300);
const Status = z.enum(["DRAFT", "REVIEW", "PUBLISHED", "ARCHIVED"]);

const PublishAt = z.string().datetime({ offset: true }).nullable();

const SortMode = z.enum(["bkn_progressive", "bkn_subtopic", "bkn_difficulty"]);

const CreateSchema = z.object({ title: Title, description: Description, isFree: z.boolean().default(false), status: Status.default("DRAFT"), publishAt: PublishAt.optional() });
const PatchSchema = z.union([
  z.object({
    action: z.literal("tidy_all"),
    sortMode: SortMode.default("bkn_progressive"),
  }),
  z.object({
    id: z.string().min(1),
    isFree: z.boolean().optional(),
    status: Status.optional(),
    publishAt: PublishAt.optional(),
    title: Title.optional(),
    description: Description.optional(),
    questionIds: z.array(z.string().min(1)).max(200).optional(),
    sortMode: SortMode.optional(),
  }),
]);

// Pratinjau seperti yang dilihat peserta: soal tayang saja, tanpa kunci dan pembahasan
export const GET = staffRoute("STAFF", async ({ req }) => {
  const id = new URL(req.url).searchParams.get("preview");
  if (!id) return badRequest("Parameter preview diperlukan.");
  const bank = await readBankStore();
  const pkg = bank.packages.find((p) => p.id === id);
  if (!pkg) return NextResponse.json({ error: "Paket tidak ditemukan." }, { status: 404 });
  const byId = new Map(bank.questions.map((q) => [q.id, q]));
  const questions = pkg.questionIds.flatMap((qid) => {
    const q = byId.get(qid);
    if (!q || q.status !== "PUBLISHED") return [];
    return [{ id: q.id, category: q.category, subTopic: q.subTopic, stem: q.stem, imageUrl: q.imageUrl ?? null,
      options: q.options.map((o) => ({ key: o.key, text: o.text })) }];
  });
  return NextResponse.json({ questions }, { headers: { "Cache-Control": "private, no-store" } });
});

export const POST = staffRoute("ADMIN", async ({ req, staff }) => {
  const parsed = CreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? "Data paket tidak valid.");
  const pkg = await createPackage(parsed.data, staff);
  await appendAuditLog(staff.email, "CREATE_PACKAGE", pkg.slug, `"${pkg.title}", ${pkg.questionIds.length} soal, ${pkg.isFree ? "gratis" : "berbayar"}`);
  return NextResponse.json({ package: pkg }, { status: 201 });
});

// Editor boleh mengubah judul dan deskripsi; akses, status, dan susunan soal ditolak di updatePackage
export const PATCH = staffRoute("STAFF", async ({ req, staff }) => {
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? "Data paket tidak valid.");
  if ("action" in parsed.data) {
    const res = await tidyAllPackages(parsed.data.sortMode, staff);
    await appendAuditLog(staff.email, "TIDY_PACKAGES", "semua paket", `${res.updatedCount} paket dirapikan (${parsed.data.sortMode})`);
    return NextResponse.json(res);
  }
  const { id, ...patch } = parsed.data;
  const pkg = await updatePackage(id, patch, staff);
  await appendAuditLog(staff.email, "UPDATE_PACKAGE", pkg.slug, `"${pkg.title}", ${pkg.isFree ? "gratis" : "berbayar"}, ${pkg.status === "PUBLISHED" ? "tayang" : "tidak tayang"}`);
  return NextResponse.json({ package: pkg });
});

export const DELETE = staffRoute("ADMIN", async ({ req, staff }) => {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return badRequest("Parameter id paket diperlukan.");
  const pkg = await deletePackage(id, staff);
  await appendAuditLog(staff.email, "DELETE_PACKAGE", pkg.slug, `"${pkg.title}", ${pkg.questionIds.length} soal`);
  return NextResponse.json({ deleted: true });
});
