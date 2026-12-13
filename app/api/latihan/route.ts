import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimitAsync, clientIp } from "@/lib/cache/store";
import { readBankStore } from "@/lib/tryout/bank";
import { pickDrillQuestions } from "@/lib/tryout/drill";

export const dynamic = "force-dynamic";

const QuerySchema = z.object({
  kategori: z.enum(["TWK", "TIU", "TKP"]).optional(),
  subTopic: z.string().trim().min(2).max(80).optional(),
});

/** Satu sesi latihan (10 soal acak + pembahasan) dari kumpulan soal di luar paket tryout. */
export async function GET(req: Request) {
  const rl = await checkRateLimitAsync(`latihan:${clientIp(req)}`, 120, 600);
  if (!rl.allowed) return NextResponse.json({ error: "Terlalu banyak sesi. Coba lagi sebentar." }, { status: 429 });

  const sp = new URL(req.url).searchParams;
  const parsed = QuerySchema.safeParse({
    kategori: sp.get("kategori") ?? undefined,
    subTopic: sp.get("subTopic") ?? undefined,
  });
  if (!parsed.success) return NextResponse.json({ error: "Filter latihan tidak valid." }, { status: 400 });

  const questions = pickDrillQuestions(await readBankStore(), parsed.data);
  return NextResponse.json({ questions }, { headers: { "Cache-Control": "no-store" } });
}
