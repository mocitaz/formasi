import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { getPackageAccess, hadExamAccess } from "@/lib/tryout/access";
import { ExamFlowError, pinLegacySession, sessionQuestions } from "@/lib/tryout/question-versions";
import { findExamSession } from "@/lib/tryout/attempts";
import { readBankStore } from "@/lib/tryout/bank";

const CheckStudySchema = z.object({
  packageSlug: z.string().min(1),
  questionId: z.string().min(1),
});

/**
 * Endpoint khusus Mode Belajar Santai untuk memeriksa 1 soal secara on-demand.
 * Kunci hanya diberikan bila server mencatat sesi Mode Belajar yang masih berjalan dan soalnya memang ada di sesi itu.
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = CheckStudySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });

  const store = await readBankStore();
  const pkg = store.packages.find((p) => p.slug === parsed.data.packageSlug);
  if (!pkg) return NextResponse.json({ error: "Paket tidak ditemukan." }, { status: 404 });

  const session = await findExamSession(user.email, pkg.id);
  if (!session || session.submittedAt || session.mode !== "STUDY" || !session.questionIds.includes(parsed.data.questionId)) {
    return NextResponse.json({ error: "Pembahasan hanya tersedia di sesi Mode Belajar yang sedang berjalan." }, { status: 403 });
  }

  // Akses bisa dicabut di tengah sesi, misalnya karena pesanannya dibatalkan
  if (!(await getPackageAccess(user))(pkg) && !(await hadExamAccess(user, session.startedAt))) {
    return NextResponse.json({ error: "Paket ini tidak lagi termasuk dalam langganan Anda." }, { status: 403 });
  }

  try {
    const pinned = await pinLegacySession(session, store.questions);
    const [q] = await sessionQuestions(pinned, parsed.data.questionId);
    return NextResponse.json({
      options: q.options,
      explanation: q.explanation,
      quickTip: q.quickTip ?? null,
      reference: q.reference ?? null,
    });
  } catch (e) {
    if (e instanceof ExamFlowError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
