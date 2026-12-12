import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, hasPaidAccess } from "@/lib/auth/session";
import { readBankStore } from "@/lib/tryout/bank";
import { submitTryoutAttempt } from "@/lib/tryout/runtime";

const SubmitSchema = z.object({
  packageSlug: z.string().min(1),
  userName: z.string().max(80).optional(),
  userEmail: z.string().max(120).optional(),
  instansiSlug: z.string().nullable().optional(),
  instansiNama: z.string().nullable().optional(),
  jalurKebutuhan: z.enum(["UMUM", "CUMLAUDE", "DISABILITAS", "PAPUA", "DIASPORA"]).default("UMUM"),
  mode: z.enum(["EXAM", "STUDY"]).default("EXAM"),
  durationSec: z.number().min(1).max(14400),
  questionIds: z.array(z.string().min(1)).max(200).optional(),
  answers: z.record(
    z.string(),
    z.object({
      selected: z.enum(["A", "B", "C", "D", "E"]).nullable(),
      timeSpentSec: z.number().min(0).max(7200).default(0),
    }),
  ),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }
  const parsed = SubmitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data submit tidak valid." }, { status: 400 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu untuk mengumpulkan jawaban." }, { status: 401 });
  }

  const bank = await readBankStore();
  const pkg = bank.packages.find((p) => p.slug === parsed.data.packageSlug);
  if (!pkg) return NextResponse.json({ error: "Paket tryout tidak ditemukan." }, { status: 404 });
  if (!pkg.isFree && !hasPaidAccess(user)) {
    return NextResponse.json({ error: "Paket premium membutuhkan langganan aktif." }, { status: 403 });
  }

  try {
    const result = await submitTryoutAttempt({
      ...parsed.data,
      userName: user.name,
      userEmail: user.email,
      instansiSlug: parsed.data.instansiSlug !== undefined ? parsed.data.instansiSlug : (user.targetInstansiSlug ?? null),
      instansiNama: parsed.data.instansiNama !== undefined ? parsed.data.instansiNama : (user.targetInstansiNama ?? null),
      jalurKebutuhan: parsed.data.jalurKebutuhan ?? user.jalurKebutuhan,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 404 });
  }
}
