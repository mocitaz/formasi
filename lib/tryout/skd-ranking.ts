import { sql } from "drizzle-orm";
import { getDb, isDbConfigured, type DbOrTx } from "@/lib/db";
import { maskName } from "./leaderboard";
import { readRuntimeStore, type AttemptRecord } from "./runtime";
import { compareBknRank } from "./taxonomy";

/** Peringkat baru ditampilkan bila pesertanya cukup, supaya tidak terlihat kosong. */
export const SKD_RANKING_MIN = 10;
const TOP = 10;

export type SkdRankRow = {
  rank: number;
  self: boolean;
  /** Nama peserta lain sudah disensor; email, foto, dan instansi tidak pernah dikirim. */
  name: string;
  scoreTotal: number;
  scoreTwk: number;
  scoreTiu: number;
  scoreTkp: number;
  passedPg: boolean;
};
export type SkdRanking = { total: number; min: number; top: SkdRankRow[]; me: SkdRankRow | null };

type Entry = Pick<AttemptRecord, "userEmail" | "userName" | "scoreTotal" | "scoreTwk" | "scoreTiu" | "scoreTkp" | "passedPg" | "durationSec">;

function toRanking(rows: (Entry & { rank: number })[], total: number, selfEmail: string, min: number): SkdRanking {
  const list = rows.map((r) => {
    const self = !!selfEmail && r.userEmail.toLowerCase() === selfEmail;
    return {
      rank: r.rank, self, name: self ? r.userName : maskName(r.userName),
      scoreTotal: r.scoreTotal, scoreTwk: r.scoreTwk, scoreTiu: r.scoreTiu, scoreTkp: r.scoreTkp, passedPg: r.passedPg,
    };
  });
  // Di bawah batas minimum, daftar tidak dikirim sama sekali
  if (total < min) return { total, min, top: [], me: list.find((r) => r.self) ?? null };
  return { total, min, top: list.filter((r) => r.rank <= TOP), me: list.find((r) => r.self) ?? null };
}

/** Skor terbaik tiap orang dari percobaan pertama paket SKD penuh, diurutkan dengan tie-breaker BKN. */
export function localSkdRanking(attempts: AttemptRecord[], packageIds: string[], selfEmail = "", min = SKD_RANKING_MIN): SkdRanking {
  const ids = new Set(packageIds);
  const self = selfEmail.toLowerCase();
  const order = (a: AttemptRecord, b: AttemptRecord) => {
    const cmp = compareBknRank(a, b);
    if (cmp !== 0) return cmp;
    const ea = a.userEmail.toLowerCase();
    const eb = b.userEmail.toLowerCase();
    return ea < eb ? -1 : ea > eb ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  };
  const best = new Map<string, AttemptRecord>();
  for (const a of attempts) {
    if (!a.isFirstAttempt || !ids.has(a.packageId)) continue;
    const key = a.userEmail.toLowerCase();
    const current = best.get(key);
    if (!current || order(a, current) < 0) best.set(key, a);
  }
  const ranked = [...best.values()].sort(order).map((a, i) => ({ ...a, rank: i + 1 }));
  return toRanking(ranked.filter((r) => r.rank <= TOP || r.userEmail.toLowerCase() === self), ranked.length, self, min);
}

export async function getSkdRanking(packageIds: string[], selfEmail = "", db?: DbOrTx, min = SKD_RANKING_MIN): Promise<SkdRanking> {
  if (!packageIds.length) return { total: 0, min, top: [], me: null };
  if (!db && !isDbConfigured()) return localSkdRanking((await readRuntimeStore()).attempts, packageIds, selfEmail, min);
  const self = selfEmail.toLowerCase();
  const rows = await (db ?? getDb()).execute<Entry & { rank: number; total: number }>(sql`
    WITH best AS (
      SELECT DISTINCT ON (lower(user_email)) lower(user_email) AS email, user_name, score_total, score_twk, score_tiu,
        score_tkp, passed_pg, duration_sec
      FROM app_attempts
      WHERE is_first_attempt AND package_id IN (${sql.join(packageIds.map((id) => sql`${id}`), sql`, `)})
      ORDER BY lower(user_email), passed_pg DESC, score_total DESC, score_tkp DESC, score_tiu DESC, score_twk DESC, duration_sec, id
    ), ranked AS (
      SELECT *, row_number() OVER (ORDER BY passed_pg DESC, score_total DESC, score_tkp DESC, score_tiu DESC,
        score_twk DESC, duration_sec, email)::int AS rank, count(*) OVER ()::int AS total
      FROM best
    )
    SELECT email AS "userEmail", user_name AS "userName", score_total AS "scoreTotal", score_twk AS "scoreTwk",
      score_tiu AS "scoreTiu", score_tkp AS "scoreTkp", passed_pg AS "passedPg", duration_sec AS "durationSec", rank, total
    FROM ranked WHERE rank <= ${TOP} OR email = ${self} ORDER BY rank
  `);
  return toRanking([...rows], rows[0]?.total ?? 0, self, min);
}
