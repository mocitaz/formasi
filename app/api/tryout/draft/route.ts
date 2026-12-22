import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimitAsync } from "@/lib/cache/store";
import { draftSchema } from "@/lib/tryout/draft-schema";
import { DraftConflict, saveExamDraft } from "@/lib/tryout/draft-store";
import { ExamFlowError } from "@/lib/tryout/question-versions";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan masuk kembali." }, { status: 401 });
  const limit = await checkRateLimitAsync(`exam-draft:${user.id}`, 15, 60);
  if (!limit.allowed) return NextResponse.json({ error: "Coba lagi sebentar." }, { status: 429 });
  const parsed = draftSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Draf tidak valid." }, { status: 400 });
  try {
    const revision = await saveExamDraft(user.email, parsed.data);
    return NextResponse.json({ revision });
  } catch (e) {
    if (e instanceof DraftConflict) return NextResponse.json({ conflict: e.state }, { status: 409 });
    if (e instanceof ExamFlowError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
