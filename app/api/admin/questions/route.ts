import { NextResponse } from "next/server";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/admin";
import { bulkImportQuestions, deleteQuestion, upsertQuestion } from "@/lib/tryout/bank";

const OptionSchema = z.object({
  key: z.enum(["A", "B", "C", "D", "E"]),
  text: z.string().min(1),
  score: z.number().int().min(0).max(5),
  imageUrl: z.string().nullable().optional(),
  rationale: z.string().nullable().optional(),
});

const QuestionSchema = z.object({
  id: z.string().optional(),
  examType: z.enum(["SKD", "SKB", "DRILL"]).default("SKD"),
  category: z.enum(["TWK", "TIU", "TKP", "SKB"]),
  subTopic: z.string().min(2),
  difficulty: z.enum(["EASY", "MEDIUM", "HOTS"]).default("MEDIUM"),
  stem: z.string().min(5),
  imageUrl: z.string().nullable().optional(),
  options: z.array(OptionSchema).length(5),
  explanation: z.string().min(5),
  quickTip: z.string().nullable().optional(),
  reference: z.string().nullable().optional(),
  skbTags: z.array(z.string()).optional(),
  status: z.enum(["DRAFT", "REVIEW", "PUBLISHED", "ARCHIVED"]).default("PUBLISHED"),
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

  if (body && typeof body === "object" && "bulk" in body && Array.isArray((body as { bulk: unknown }).bulk)) {
    const parsedBulk = z.array(QuestionSchema).min(1).max(200).safeParse((body as { bulk: unknown }).bulk);
    if (!parsedBulk.success) {
      return NextResponse.json(
        { error: `Validasi bulk import gagal: ${parsedBulk.error.issues[0]?.message ?? "format tidak sesuai"}` },
        { status: 400 },
      );
    }
    const imported = await bulkImportQuestions(parsedBulk.data);
    return NextResponse.json({ imported }, { status: 201 });
  }

  const parsed = QuestionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data soal tidak valid." },
      { status: 400 },
    );
  }

  const saved = await upsertQuestion(parsed.data);
  return NextResponse.json({ question: saved }, { status: 201 });
}

export async function DELETE(req: Request) {
  const access = await checkAdminAccess();
  if (!access.ok) {
    return NextResponse.json({ error: "Akses admin diperlukan." }, { status: access.reason === "unauthenticated" ? 401 : 403 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Parameter id wajib diisi." }, { status: 400 });
  const deleted = await deleteQuestion(id);
  return NextResponse.json({ deleted });
}
