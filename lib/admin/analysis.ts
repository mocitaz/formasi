import { desc } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { readBankStore } from "@/lib/tryout/bank";
import { readRuntimeStore } from "@/lib/tryout/runtime";
import { replacedIds } from "@/lib/tryout/question-versions";
import { analyzeItems, createItemSample, type ItemAnalysis } from "@/lib/tryout/item-analysis";

// Pertahankan jendela 2.000 sesi terakhir. Hanya hasil agregat yang disimpan.
async function calculate() {
  const { questions } = await readBankStore();
  if (!isDbConfigured()) return analyzeItems(questions, (await readRuntimeStore()).attempts.slice(0, 2000));
  await ensureRuntimeSchema();
  const t = schema.appAttempts;
  const sample = createItemSample();
  // Jendela konsisten bila ada submit baru saat membaca kelompok berikutnya.
  await getDb().transaction(async tx => {
    const batch = 200;
    for (let offset = 0; offset < 2000; offset += batch) {
      const attempts = await tx.select({ examSessionId: t.examSessionId, mode: t.mode, scoreTotal: t.scoreTotal, answers: t.answers })
        .from(t).orderBy(desc(t.submittedAt), desc(t.id)).limit(batch).offset(offset);
      for (const a of attempts) sample.add({ ...a, mode: a.mode === "STUDY" ? "STUDY" : "EXAM" }, a.examSessionId ? undefined : replacedIds);
      if (attempts.length < batch) break;
    }
  }, { isolationLevel: "repeatable read", accessMode: "read only" });
  return sample.finish(questions);
}

let cached: { until: number; result: ItemAnalysis } | undefined;
let running: Promise<ItemAnalysis> | undefined;

export function cachedFlagCount() {
  if (cached && cached.until > Date.now()) return cached.result.items.filter(i => i.verdicts.length).length;
}

export async function itemSummary() {
  if (cached && cached.until > Date.now()) return cached.result;
  running ??= calculate().then(result => {
    cached = { until: Date.now() + 300_000, result };
    return result;
  }).finally(() => { running = undefined; });
  return running;
}
