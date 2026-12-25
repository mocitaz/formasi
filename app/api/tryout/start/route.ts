import { isLivePackage } from "@/lib/tryout/taxonomy";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimitAsync } from "@/lib/cache/store";
import { getPackageAccess, hadExamAccess } from "@/lib/tryout/access";
import { draftState } from "@/lib/tryout/draft-store";
import { ExamFlowError, findExamSession, QUOTA_DENIED, startExamSession } from "@/lib/tryout/attempts";
import { readBankStore } from "@/lib/tryout/bank";
import { sessionQuestions } from "@/lib/tryout/question-versions";
import { toSafeQuestion } from "@/lib/tryout/taxonomy";

const StartSchema = z.object({
  packageSlug: z.string().min(1).max(200),
  mode: z.enum(["EXAM", "STUDY"]),
  extendedTime: z.boolean().default(false),
});

/** Mulai (atau lanjutkan) sesi ujian. Soal baru dikirim ke browser di sini, tanpa kunci jawaban. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });

  const rl = await checkRateLimitAsync(`exam-start:${user.id}`, 30, 600);
  if (!rl.allowed) return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi nanti." }, { status: 429 });

  const parsed = StartSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });

  const bank = await readBankStore();
  const pkg = bank.packages.find((p) => p.slug === parsed.data.packageSlug && isLivePackage(p));
  if (!pkg) return NextResponse.json({ error: "Paket tryout tidak ditemukan." }, { status: 404 });
  const canAccess = await getPackageAccess(user);
  if (!canAccess(pkg)) {
    const existing = await findExamSession(user.email, pkg.id);
    if (!existing || existing.submittedAt || !(await hadExamAccess(user, existing.startedAt))) {
      return NextResponse.json({ error: QUOTA_DENIED }, { status: 403 });
    }
  }

  try {
    const session = await startExamSession({
      userEmail: user.email,
      userId: user.role === "USER" ? user.id : undefined,
      pkg,
      mode: parsed.data.mode,
      extendedTime: parsed.data.extendedTime,
      checkQuota: pkg.isFree ? undefined : async (opts) => (await getPackageAccess(user, opts))(pkg),
    });
    const questions = await sessionQuestions(session);
    return NextResponse.json({
      session: {
        id: session.id,
        ...draftState(session),
        mode: session.mode,
        durationSec: session.durationSec,
        // Selisih detik, bukan jam absolut, supaya jam perangkat yang meleset tidak mengubah sisa waktu
        elapsedSec: Math.max(0, Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000)),
      },
      questions: questions.map(toSafeQuestion),
    });
  } catch (e) {
    if (e instanceof ExamFlowError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
