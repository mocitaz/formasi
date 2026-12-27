import { NextResponse } from "next/server";
import { staffRoute } from "@/lib/auth/admin-api";
import { readBankStore } from "@/lib/tryout/bank";
import { listProposals } from "@/lib/tryout/content";
import { EMPTY_FILTER } from "@/lib/admin/question-filter";
import { filterQuestions, questionPage } from "@/lib/admin/questions";
import { activeQuestions, similarQuestions } from "@/lib/admin/similar";

export const GET = staffRoute("STAFF", async ({ req }) => {
  const params = new URL(req.url).searchParams;
  const store = await readBankStore();
  const { questions, packages } = store;
  if (params.get("ids") === "1") return NextResponse.json({ ids: questions.map(q => q.id) });
  if (params.get("similar") === "1") return NextResponse.json({ pairs: similarQuestions(activeQuestions(store)) });
  // Semua ID hasil saringan, untuk "pilih semua" pada ubah massal
  if (params.get("matching") === "1") {
    const filter = { ...EMPTY_FILTER };
    for (const key of ["category", "difficulty", "practice", "status", "subTopic", "search"] as const) {
      if (params.has(key)) Object.assign(filter, { [key]: params.get(key) });
    }
    return NextResponse.json({ ids: filterQuestions(questions, filter).map(q => q.id) });
  }
  const result = questionPage(questions, params, activeQuestions(store));
  const id = params.get("id");
  const proposal = id && id !== "baru" ? (await listProposals(id))[0] : undefined;
  const visible = new Set(result.rows.map(q => q.id));
  const usage = packages.map(p => ({ ...p, questionIds: p.questionIds.filter(key => visible.has(key)) }))
    .filter(p => p.questionIds.length);
  return NextResponse.json({ result, packages: usage, proposal });
});
