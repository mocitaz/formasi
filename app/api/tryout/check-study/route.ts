import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, hasPaidAccess } from "@/lib/auth/session";
import { readBankStore } from "@/lib/tryout/bank";

const CheckStudySchema = z.object({
  packageSlug: z.string().min(1),
  questionId: z.string().min(1),
});

/**
 * Endpoint khusus Mode Belajar Santai untuk memeriksa 1 soal secara on-demand.
 * Pada Mode Ujian BKN Asli, endpoint ini tidak pernah dipanggil dan kunci jawaban
 * tidak pernah dikirim di payload halaman.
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
  if (!pkg.isFree && !hasPaidAccess(user)) {
    return NextResponse.json({ error: "Paket premium membutuhkan langganan aktif." }, { status: 403 });
  }

  const q = store.questions.find((x) => x.id === parsed.data.questionId);
  if (!q) return NextResponse.json({ error: "Soal tidak ditemukan." }, { status: 404 });

  return NextResponse.json({
    options: q.options,
    explanation: q.explanation,
    quickTip: q.quickTip ?? null,
    reference: q.reference ?? null,
  });
}
