import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimitAsync } from "@/lib/cache/store";
import { ExamFlowError, submitExamSession } from "@/lib/tryout/attempts";
import { DraftConflict } from "@/lib/tryout/draft-store";
import { answersSchema, jalurSchema } from "@/lib/tryout/draft-schema";
import { readBankStore } from "@/lib/tryout/bank";

/** Mode, daftar soal, dan durasi sengaja tidak diterima dari klien: semuanya diambil dari sesi di server. */
const SubmitSchema = z.object({
  sessionId: z.string().min(1).max(80).optional(),
  revision: z.number().int().nonnegative().optional(),
  packageSlug: z.string().min(1).max(200),
  instansiSlug: z.string().max(140).nullable().optional(),
  instansiNama: z.string().max(180).nullable().optional(),
  jalurKebutuhan: jalurSchema.default("UMUM"),
  answers: answersSchema,
  tabSwitches: z.number().int().min(0).max(10_000).optional(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu untuk mengumpulkan jawaban." }, { status: 401 });
  }

  // Longgar: ruang ujian mengulang sendiri paling cepat tiap 5 detik, dan status 429 membuatnya mencoba lagi
  if (!(await checkRateLimitAsync(`tryout:submit:${user.id}`, 30, 60)).allowed) {
    return NextResponse.json({ error: "Terlalu banyak percobaan. Jawabanmu akan dikirim ulang sebentar lagi." }, { status: 429 });
  }

  const parsed = SubmitSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data submit tidak valid." }, { status: 400 });
  }

  // Hak akses sudah dicek saat sesi dibuat; langganan yang habis di tengah ujian tidak menggugurkan jawaban.
  const bank = await readBankStore();
  const pkg = bank.packages.find((p) => p.slug === parsed.data.packageSlug);
  if (!pkg) return NextResponse.json({ error: "Paket tryout tidak ditemukan." }, { status: 404 });

  try {
    const result = await submitExamSession({
      pkg,
      sessionId: parsed.data.sessionId,
      revision: parsed.data.revision,
      userName: user.name,
      userEmail: user.email,
      instansiSlug: parsed.data.instansiSlug !== undefined ? parsed.data.instansiSlug : user.targetInstansiSlug,
      instansiNama: parsed.data.instansiNama !== undefined ? parsed.data.instansiNama : user.targetInstansiNama,
      jalurKebutuhan: parsed.data.jalurKebutuhan,
      answers: parsed.data.answers,
      tabSwitches: parsed.data.tabSwitches,
    });
    return NextResponse.json(result, { status: result.replayed ? 200 : 201 });
  } catch (e) {
    if (e instanceof DraftConflict) return NextResponse.json({ conflict: e.state }, { status: 409 });
    if (e instanceof ExamFlowError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
