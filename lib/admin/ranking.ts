/** Papan SKD untuk Admin: nama asli, dan hasil yang sedang dikeluarkan. */
import { and, eq, inArray, or } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { rankingMin } from "@/lib/settings";
import { readBankStore } from "@/lib/tryout/bank";
import { mapAttemptRow, readRuntimeStore, type AttemptRecord } from "@/lib/tryout/runtime";
import { compareBknRank, publicPackages, SKD_COMPOSITION } from "@/lib/tryout/taxonomy";

const BOARD = 100;

export type AdminRankRow = {
  attemptId: string; rank: number | null; name: string; email: string; packageTitle: string;
  scoreTotal: number; scoreTwk: number; scoreTiu: number; scoreTkp: number; passedPg: boolean; durationSec: number; tabSwitches: number | null;
};

const row = (a: AttemptRecord, rank: number | null): AdminRankRow => ({
  attemptId: a.id, rank, name: a.userName, email: a.userEmail, packageTitle: a.packageTitle, scoreTotal: a.scoreTotal,
  scoreTwk: a.scoreTwk, scoreTiu: a.scoreTiu, scoreTkp: a.scoreTkp, passedPg: a.passedPg, durationSec: a.durationSec,
  tabSwitches: a.tabSwitches ?? null,
});

export async function adminRanking() {
  // Sama dengan papan publik di /tryout
  const ids = publicPackages(await readBankStore())
    .filter((p) => p.examType === "SKD" && p.questionIds.length >= SKD_COMPOSITION.totalQuestions)
    .map((p) => p.id);
  let attempts: AttemptRecord[] = [];
  if (ids.length) {
    if (isDbConfigured()) {
      await ensureRuntimeSchema();
      const t = schema.appAttempts;
      attempts = (await getDb().select().from(t)
        .where(and(inArray(t.packageId, ids), or(eq(t.isFirstAttempt, true), eq(t.rankExcluded, true))))).map(mapAttemptRow);
    } else {
      const set = new Set(ids);
      attempts = (await readRuntimeStore()).attempts.filter((a) => set.has(a.packageId) && (a.isFirstAttempt || a.rankExcluded));
    }
  }
  const best = new Map<string, AttemptRecord>();
  for (const a of attempts.filter((x) => x.isFirstAttempt)) {
    const key = a.userEmail.toLowerCase();
    const current = best.get(key);
    if (!current || compareBknRank(a, current) < 0) best.set(key, a);
  }
  const ranked = [...best.values()].sort(compareBknRank);
  return {
    min: await rankingMin(),
    total: ranked.length,
    packages: ids.length,
    rows: ranked.slice(0, BOARD).map((a, i) => row(a, i + 1)),
    excluded: attempts.filter((a) => a.rankExcluded).map((a) => row(a, null)),
  };
}
