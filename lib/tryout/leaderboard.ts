import { sql } from "drizzle-orm";
import { getDb, isDbConfigured, type DbOrTx } from "@/lib/db";
import { readRuntimeStore, type AttemptRecord } from "./runtime";
import { compareBknRank, LEADERBOARD_LIMIT as LIMIT, type RankEntry } from "./taxonomy";

type Target = Pick<AttemptRecord, "packageId" | "id" | "instansiSlug">;
type Profile = RankEntry & Pick<AttemptRecord, "id" | "userName" | "instansiSlug" | "instansiNama" | "jalurKebutuhan">;
type Row = Profile & { rank: number; avatarUrl: string | null };
export type Leaderboards = {
  leaderboard: Row[];
  leaderboardTotal: number;
  instansiLeaderboard: Row[];
  instansiTotal: number;
};

/** Nama peserta lain disensor di server: huruf awal tiap kata, sisanya bintang. */
export function maskName(name: string) {
  return name.trim().split(/\s+/).map((word) => {
    const [first = "", ...rest] = Array.from(word);
    return first + "*".repeat(rest.length);
  }).join(" ");
}

function empty(): Leaderboards {
  return { leaderboard: [], leaderboardTotal: 0, instansiLeaderboard: [], instansiTotal: 0 };
}

// Proyeksi eksplisit juga untuk penyimpanan berkas agar jawaban dan email tidak ikut dikirim.
// Nama peserta lain disensor, jadi fotonya juga tidak pernah dikirim.
function append(board: Leaderboards, entry: Profile, rank: number, localRank: number | null, self: string, avatarUrl: string | null) {
  const { id, userName, instansiSlug, instansiNama, jalurKebutuhan, scoreTwk, scoreTiu, scoreTkp, scoreTotal, passedPg, durationSec } = entry;
  const profile = { id, userName: id === self ? userName : maskName(userName), avatarUrl: id === self ? avatarUrl : null, instansiSlug, instansiNama, jalurKebutuhan, scoreTwk, scoreTiu, scoreTkp, scoreTotal, passedPg, durationSec };
  if (rank <= LIMIT || id === self) board.leaderboard.push({ ...profile, rank });
  if (localRank && (localRank <= LIMIT || id === self)) board.instansiLeaderboard.push({ ...profile, rank: localRank });
}

export function localLeaderboards(attempts: AttemptRecord[], target: Target, users: { email: string; avatarUrl?: string | null }[] = []) {
  const avatars = new Map(users.map((u) => [u.email.toLowerCase(), u.avatarUrl ?? null]));
  const board = empty();
  const eligible = attempts.filter(a => a.packageId === target.packageId && a.isFirstAttempt)
    .sort((a, b) => compareBknRank(a, b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const a of eligible) {
    const rank = ++board.leaderboardTotal;
    const localRank = target.instansiSlug && target.instansiSlug === a.instansiSlug ? ++board.instansiTotal : null;
    if (rank <= LIMIT || (localRank && localRank <= LIMIT) || a.id === target.id) append(board, a, rank, localRank, target.id, avatars.get(a.userEmail.toLowerCase()) ?? null);
  }
  return board;
}

export async function getPackageLeaderboard(target: Target, db?: DbOrTx): Promise<Leaderboards> {
  if (!db && !isDbConfigured()) {
    const store = await readRuntimeStore();
    return localLeaderboards(store.attempts, target, store.users);
  }
  const slug = target.instansiSlug || null;
  // Satu snapshot. Hitungan kumulatif untuk instansi memakai urutan nasional yang sama,
  // sehingga PostgreSQL tidak perlu mengurutkan seluruh paket dua kali.
  const rows = await (db ?? getDb()).execute<Profile & {
    rank: number; localRank: number | null; total: number; localTotal: number; avatarUrl: string | null;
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
      a.score_tkp AS "scoreTkp", a.score_total AS "scoreTotal", a.passed_pg AS "passedPg", a.duration_sec AS "durationSec",
      CASE WHEN a.id = ${target.id} THEN (SELECT u.avatar_url FROM users u WHERE lower(u.email) = lower(a.user_email) LIMIT 1) END AS "avatarUrl"
    FROM summary
    CROSS JOIN LATERAL jsonb_to_recordset(summary.selected) AS s(id text, pos int, local_pos int)
    JOIN app_attempts a ON a.id = s.id ORDER BY s.pos
  `);
  const board = empty();
  board.leaderboardTotal = rows[0]?.total ?? 0;
  board.instansiTotal = rows[0]?.localTotal ?? 0;
  for (const row of rows) append(board, row, row.rank, row.localRank, target.id, row.avatarUrl ?? null);
  return board;
}
