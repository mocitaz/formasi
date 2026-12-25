import { NextResponse } from "next/server";
import { z } from "zod";
import { badRequest, staffRoute } from "@/lib/auth/admin-api";
import { bulkUpdateQuestions, deleteQuestion, importQuestions, saveQuestion } from "@/lib/tryout/content";
import { firstError } from "@/lib/tryout/question-check";
import { appendAuditLog } from "@/lib/tryout/runtime";

/** Hanya berkas di situs ini atau alamat https, supaya tidak ada skema berbahaya yang sampai ke peserta. */
const ImageUrl = z.string().regex(/^(\/(?!\/)|https:\/\/)/, "Alamat gambar harus diawali / atau https://").nullable().optional();

const OptionSchema = z.object({
  key: z.enum(["A", "B", "C", "D", "E"]),
  text: z.string().default(""),
  score: z.number().int().min(0).max(5),
  imageUrl: ImageUrl,
  rationale: z.string().nullable().optional(),
});

const QuestionSchema = z.object({
  id: z.string().optional(),
  examType: z.enum(["SKD", "SKB", "DRILL"]).default("SKD"),
  category: z.enum(["TWK", "TIU", "TKP", "SKB"]),
  subTopic: z.string().min(2),
  difficulty: z.enum(["EASY", "MEDIUM", "HOTS"]).default("MEDIUM"),
  stem: z.string().min(5),
  imageUrl: ImageUrl,
  options: z.array(OptionSchema).length(5),
  explanation: z.string().min(5),
  quickTip: z.string().nullable().optional(),
  reference: z.string().nullable().optional(),
  skbTags: z.array(z.string()).optional(),
  status: z.enum(["DRAFT", "REVIEW", "PUBLISHED", "ARCHIVED"]).default("PUBLISHED"),
  practice: z.boolean().optional(),
});

const SeenSchema = z.object({ updatedAt: z.string().nullable(), proposalId: z.string().nullable() }).optional();
const short = (stem: string) => (stem.length > 80 ? `${stem.slice(0, 80)}…` : stem);

export const POST = staffRoute("STAFF", async ({ req, staff }) => {
  const body = (await req.json().catch(() => null)) as { bulk?: unknown; seen?: unknown } | null;
  if (!body || typeof body !== "object") return badRequest("JSON tidak valid.");

  if (Array.isArray(body.bulk)) {
    const parsed = z.array(QuestionSchema).min(1).max(200).safeParse(body.bulk);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const row = typeof issue?.path[0] === "number" ? `Soal ke-${issue.path[0] + 1}: ` : "";
      return badRequest(`${row}${issue?.message ?? "format tidak sesuai"}`);
    }
    for (const [i, q] of parsed.data.entries()) {
      const problem = firstError(q);
      if (problem) return badRequest(`Soal ke-${i + 1}: ${problem}`);
    }
    const result = await importQuestions(parsed.data, staff);
    await appendAuditLog(staff.email, "IMPORT_QUESTIONS", "bank soal", `${result.imported} soal, ${result.inReview} menunggu tinjauan`);
    return NextResponse.json(result, { status: 201 });
  }

  const parsed = QuestionSchema.safeParse(body);
  const seen = SeenSchema.safeParse(body.seen);
  if (!parsed.success || !seen.success) return badRequest(parsed.error?.issues[0]?.message ?? "Data soal tidak valid.");
  const problem = firstError(parsed.data);
  if (problem) return badRequest(problem);

  const result = await saveQuestion(parsed.data, staff, seen.data);
  if ("proposalFor" in result) {
    await appendAuditLog(staff.email, "PROPOSE_QUESTION", result.proposalFor, short(parsed.data.stem));
  } else {
    await appendAuditLog(staff.email, result.created ? "CREATE_QUESTION" : "UPDATE_QUESTION", result.question.id, short(result.question.stem));
  }
  return NextResponse.json(result, { status: 201 });
});

const BulkSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(500),
  change: z.object({
    status: z.enum(["DRAFT", "REVIEW", "PUBLISHED", "ARCHIVED"]).optional(),
    subTopic: z.string().min(2).max(80).optional(),
    difficulty: z.enum(["EASY", "MEDIUM", "HOTS"]).optional(),
  }).refine((c) => Object.values(c).some(Boolean), "Pilih perubahan yang mau diterapkan."),
});

export const PATCH = staffRoute("ADMIN", async ({ req, staff }) => {
  const parsed = BulkSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? "Data tidak valid.");
  const result = await bulkUpdateQuestions(parsed.data.ids, parsed.data.change, staff);
  await appendAuditLog(staff.email, "BULK_QUESTIONS", "bank soal",
    `${result.updated} soal · ${Object.entries(parsed.data.change).map(([k, v]) => `${k}=${v}`).join(", ")}`);
  return NextResponse.json(result);
});

export const DELETE = staffRoute("STAFF", async ({ req, staff }) => {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return badRequest("Parameter id wajib diisi.");
  const q = await deleteQuestion(id, staff);
  await appendAuditLog(staff.email, "DELETE_QUESTION", q.id, short(q.stem));
  return NextResponse.json({ deleted: true });
});
