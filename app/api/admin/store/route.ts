import { NextResponse } from "next/server";
import { staffRoute } from "@/lib/auth/admin-api";
import { readBankStore } from "@/lib/tryout/bank";
import { listProposals } from "@/lib/tryout/content";

/** Isi bank soal saja. Harga dan metode pembayaran tidak ikut, karena rute ini juga dibuka editor. */
export const GET = staffRoute("STAFF", async () => {
  const [{ questions, packages, lockedQuestionIds }, proposals] = await Promise.all([readBankStore(), listProposals()]);
  return NextResponse.json({ questions, packages, lockedQuestionIds, proposals });
});
