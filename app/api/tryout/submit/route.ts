import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { ExamFlowError, submitExamSession } from "@/lib/tryout/attempts";
import { readBankStore } from "@/lib/tryout/bank";

/** Mode, daftar soal, dan durasi sengaja tidak diterima dari klien: semuanya diambil dari sesi di server. */
const SubmitSchema = z.object({
  packageSlug: z.string().min(1).max(200),
  instansiSlug: z.string().max(140).nullable().optional(),
  instansiNama: z.string().max(180).nullable().optional(),
  jalurKebutuhan: z.enum(["UMUM", "CUMLAUDE", "DISABILITAS", "PAPUA", "DIASPORA"]).default("UMUM"),
  answers: z.record(
    z.string().max(80),
    z.object({
      selected: z.enum(["A", "B", "C", "D", "E"]).nullable(),
      timeSpentSec: z.number().min(0).max(14400).default(0),
    }),
  ),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu untuk mengumpulkan jawaban." }, { status: 401 });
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
      userName: user.name,
      userEmail: user.email,
      instansiSlug: parsed.data.instansiSlug !== undefined ? parsed.data.instansiSlug : user.targetInstansiSlug,
      instansiNama: parsed.data.instansiNama !== undefined ? parsed.data.instansiNama : user.targetInstansiNama,
      jalurKebutuhan: parsed.data.jalurKebutuhan,
      answers: parsed.data.answers,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    if (e instanceof ExamFlowError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
