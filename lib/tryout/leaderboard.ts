import { sql } from "drizzle-orm";
import { getDb, isDbConfigured, type DbOrTx } from "@/lib/db";
import { readRuntimeStore, type AttemptRecord } from "./runtime";
import { compareBknRank, LEADERBOARD_LIMIT as LIMIT, type RankEntry } from "./taxonomy";

type Target = Pick<AttemptRecord, "packageId" | "id" | "instansiSlug">;
type Profile = RankEntry & Pick<AttemptRecord, "id" | "userName" | "instansiSlug" | "instansiNama" | "jalurKebutuhan">;
type Row = Profile & { rank: number };
export type Leaderboards = {
  leaderboard: Row[];
  leaderboardTotal: number;
  instansiLeaderboard: Row[];
  instansiTotal: number;
};

function empty(): Leaderboards {
  return { leaderboard: [], leaderboardTotal: 0, instansiLeaderboard: [], instansiTotal: 0 };
}

// Proyeksi eksplisit juga untuk penyimpanan berkas agar jawaban dan email tidak ikut dikirim.
function append(board: Leaderboards, entry: Profile, rank: number, localRank: number | null, self: string) {
  const { id, userName, instansiSlug, instansiNama, jalurKebutuhan, scoreTwk, scoreTiu, scoreTkp, scoreTotal, passedPg, durationSec } = entry;
  const profile = { id, userName, instansiSlug, instansiNama, jalurKebutuhan, scoreTwk, scoreTiu, scoreTkp, scoreTotal, passedPg, durationSec };
  if (rank <= LIMIT || id === self) board.leaderboard.push({ ...profile, rank });
  if (localRank && (localRank <= LIMIT || id === self)) board.instansiLeaderboard.push({ ...profile, rank: localRank });
}

export function localLeaderboards(attempts: AttemptRecord[], target: Target) {
  const board = empty();
  const eligible = attempts.filter(a => a.packageId === target.packageId && a.isFirstAttempt)
    .sort((a, b) => compareBknRank(a, b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const a of eligible) {
    const rank = ++board.leaderboardTotal;
    const localRank = target.instansiSlug && target.instansiSlug === a.instansiSlug ? ++board.instansiTotal : null;
    if (rank <= LIMIT || (localRank && localRank <= LIMIT) || a.id === target.id) append(board, a, rank, localRank, target.id);
  }
  return board;
}

export async function getPackageLeaderboard(target: Target, db?: DbOrTx): Promise<Leaderboards> {
  if (!db && !isDbConfigured()) return localLeaderboards((await readRuntimeStore()).attempts, target);
  const slug = target.instansiSlug || null;
  // Satu snapshot. Hitungan kumulatif untuk instansi memakai urutan nasional yang sama,
  // sehingga PostgreSQL tidak perlu mengurutkan seluruh paket dua kali.
  const rows = await (db ?? getDb()).execute<Profile & {
    rank: number; localRank: number | null; total: number; localTotal: number;
  }>(sql`
    WITH ranked AS (
      SELECT id, row_number() OVER w AS pos,
        CASE WHEN instansi_slug = ${slug} THEN
          count(*) FILTER (WHERE instansi_slug = ${slug}) OVER w END AS local_pos
      FROM app_attempts WHERE package_id = ${target.packageId} AND is_first_attempt
      WINDOW w AS (ORDER BY passed_pg DESC, score_total DESC, score_tkp DESC, score_tiu DESC,
        score_twk DESC, duration_sec, id ROWS UNBOUNDED PRECEDING)
    ), summary AS (
      -- Posisi maksimum adalah total peserta. Simpan hanya ID dan posisi yang akan ditampilkan.
      SELECT max(pos)::int AS total, coalesce(max(local_pos), 0)::int AS "localTotal",
        jsonb_agg(jsonb_build_object('id', id, 'pos', pos, 'local_pos', local_pos)) FILTER (WHERE pos <= ${LIMIT} OR local_pos <= ${LIMIT} OR id = ${target.id}) AS selected
      FROM ranked
    )
    SELECT s.pos AS rank, s.local_pos AS "localRank", summary.total, summary."localTotal",
      a.id, a.user_name AS "userName", a.instansi_slug AS "instansiSlug", a.instansi_nama AS "instansiNama",
      a.jalur_kebutuhan AS "jalurKebutuhan", a.score_twk AS "scoreTwk", a.score_tiu AS "scoreTiu",
      a.score_tkp AS "scoreTkp", a.score_total AS "scoreTotal", a.passed_pg AS "passedPg", a.duration_sec AS "durationSec"
    FROM summary
    CROSS JOIN LATERAL jsonb_to_recordset(summary.selected) AS s(id text, pos int, local_pos int)
    JOIN app_attempts a ON a.id = s.id ORDER BY s.pos
  `);
  const board = empty();
  board.leaderboardTotal = rows[0]?.total ?? 0;
  board.instansiTotal = rows[0]?.localTotal ?? 0;
  for (const row of rows) append(board, row, row.rank, row.localRank, target.id);
  return board;
}
