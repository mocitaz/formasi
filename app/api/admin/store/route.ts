import { NextResponse } from "next/server";
import { staffRoute } from "@/lib/auth/admin-api";
import { readBankStore } from "@/lib/tryout/bank";
import { listProposals } from "@/lib/tryout/content";
import { questionPage } from "@/lib/admin/questions";

export const GET = staffRoute("STAFF", async ({ req }) => {
  const params = new URL(req.url).searchParams;
  const { questions, packages } = await readBankStore();
  if (params.get("ids") === "1") return NextResponse.json({ ids: questions.map(q => q.id) });
  const result = questionPage(questions, params);
  const id = params.get("id");
  const proposal = id && id !== "baru" ? (await listProposals(id))[0] : undefined;
  const visible = new Set(result.rows.map(q => q.id));
  const usage = packages.map(p => ({ ...p, questionIds: p.questionIds.filter(key => visible.has(key)) }))
    .filter(p => p.questionIds.length);
  return NextResponse.json({ result, packages: usage, proposal });
});
