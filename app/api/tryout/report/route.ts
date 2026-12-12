import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/cache/store";
import { readRuntimeStore, writeRuntimeStore } from "@/lib/tryout/runtime";

const ReportSchema = z.object({
  questionId: z.string().min(1),
  reason: z.string().trim().min(5, "Tuliskan alasan minimal 5 karakter").max(500),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan masuk untuk melaporkan soal." }, { status: 401 });

  const rl = checkRateLimit(`report:${user.id}`, 10, 600);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Terlalu banyak laporan dalam 10 menit. Coba lagi nanti." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON tidak valid." }, { status: 400 });
  }
  const parsed = ReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Laporan tidak valid." }, { status: 400 });
  }

  const runtime = await readRuntimeStore();
  runtime.reports.unshift({
    id: `rep-${crypto.randomBytes(4).toString("hex")}`,
    questionId: parsed.data.questionId,
    reason: `[${user.email}] ${parsed.data.reason}`,
    createdAt: new Date().toISOString(),
    resolved: false,
  });
  await writeRuntimeStore(runtime);
  return NextResponse.json({ ok: true }, { status: 201 });
}
