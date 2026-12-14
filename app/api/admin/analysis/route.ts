import { NextResponse } from "next/server";
import { staffRoute } from "@/lib/auth/admin-api";
import { analyzeItems } from "@/lib/tryout/item-analysis";
import { readBankStore } from "@/lib/tryout/bank";
import { readRuntimeStore } from "@/lib/tryout/runtime";

/** Angka gabungan per soal. Nama, email, dan jawaban per orang tidak pernah ikut. */
export const GET = staffRoute("STAFF", async () => {
  const [{ questions }, { attempts }] = await Promise.all([readBankStore(), readRuntimeStore()]);
  return NextResponse.json(analyzeItems(questions, attempts));
});
