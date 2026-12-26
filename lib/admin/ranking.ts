/** Papan SKD untuk Admin: nama asli, dan hasil yang sedang dikeluarkan. */
import { and, eq, inArray, or } from "drizzle-orm";
import { avatarsFor } from "@/lib/admin/avatars";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { rankingMin } from "@/lib/settings";
import { readBankStore } from "@/lib/tryout/bank";
import { readRuntimeStore, type AttemptRecord } from "@/lib/tryout/runtime";
import { compareBknRank, publicPackages, rankedPackages } from "@/lib/tryout/taxonomy";

const BOARD = 100;

export type AdminRankRow = {
  attemptId: string; rank: number | null; name: string; email: string; packageTitle: string;
  scoreTotal: number; scoreTwk: number; scoreTiu: number; scoreTkp: number; passedPg: boolean; durationSec: number; tabSwitches: number | null;
};

type Ranked = Pick<AttemptRecord, "id" | "userName" | "userEmail" | "packageTitle" | "scoreTotal" | "scoreTwk" | "scoreTiu" | "scoreTkp"
  | "passedPg" | "durationSec" | "tabSwitches" | "isFirstAttempt" | "rankExcluded">;

const row = (a: Ranked, rank: number | null): AdminRankRow => ({
  attemptId: a.id, rank, name: a.userName, email: a.userEmail, packageTitle: a.packageTitle, scoreTotal: a.scoreTotal,
  scoreTwk: a.scoreTwk, scoreTiu: a.scoreTiu, scoreTkp: a.scoreTkp, passedPg: a.passedPg, durationSec: a.durationSec,
  tabSwitches: a.tabSwitches ?? null,
});

export async function adminRanking() {
  // Sama dengan papan publik di /tryout
  const ids = rankedPackages(publicPackages(await readBankStore())).map((p) => p.id);
  let attempts: Ranked[] = [];
  if (ids.length) {
    if (isDbConfigured()) {
      await ensureRuntimeSchema();
      const t = schema.appAttempts;
      // Tanpa `answers`: jawaban 110 soal per baris tidak dipakai di papan
      attempts = await getDb().select({
        id: t.id, userName: t.userName, userEmail: t.userEmail, packageTitle: t.packageTitle, scoreTotal: t.scoreTotal,
        scoreTwk: t.scoreTwk, scoreTiu: t.scoreTiu, scoreTkp: t.scoreTkp, passedPg: t.passedPg, durationSec: t.durationSec,
        tabSwitches: t.tabSwitches, isFirstAttempt: t.isFirstAttempt, rankExcluded: t.rankExcluded,
      }).from(t).where(and(inArray(t.packageId, ids), or(eq(t.isFirstAttempt, true), eq(t.rankExcluded, true))));
    } else {
      const set = new Set(ids);
      attempts = (await readRuntimeStore()).attempts.filter((a) => set.has(a.packageId) && (a.isFirstAttempt || a.rankExcluded));
    }
  }
  const best = new Map<string, Ranked>();
  for (const a of attempts.filter((x) => x.isFirstAttempt)) {
    const key = a.userEmail.toLowerCase();
    const current = best.get(key);
    if (!current || compareBknRank(a, current) < 0) best.set(key, a);
  }
  const ranked = [...best.values()].sort(compareBknRank);
  const shown = ranked.slice(0, BOARD);
  const out = attempts.filter((a) => a.rankExcluded);
  return {
    avatars: await avatarsFor([...shown, ...out].map((a) => a.userEmail)),
    min: await rankingMin(),
    total: ranked.length,
    packages: ids.length,
    rows: shown.map((a, i) => row(a, i + 1)),
    excluded: out.map((a) => row(a, null)),
  };
}
