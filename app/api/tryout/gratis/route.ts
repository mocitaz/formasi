import { NextResponse } from "next/server";
import { readBankStore } from "@/lib/tryout/bank";
import { publicPackages, SKD_COMPOSITION } from "@/lib/tryout/taxonomy";

export const dynamic = "force-dynamic";

/** Jumlah tryout gratis yang sedang tayang, untuk sapaan Zoey. */
export async function GET() {
  const free = publicPackages(await readBankStore()).filter((p) => p.isFree);
  return NextResponse.json(
    {
      skdFull: free.filter((p) => p.examType === "SKD" && p.questionIds.length === SKD_COMPOSITION.totalQuestions).length,
      skb: free.filter((p) => p.examType === "SKB").length,
    },
    { headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" } },
  );
}
