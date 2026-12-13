import { and, eq, inArray, sql } from "drizzle-orm";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { readRuntimeStore } from "./runtime";
import { compareBknRank, type RankEntry } from "./taxonomy";

/** Di bawah jumlah ini peringkat belum mewakili apa pun, dan angka agregat bisa menunjuk ke orang tertentu. */
export const MIN_SAMPLE = 10;

/** Pesaing harus lebih banyak dari kuota. Kalau tidak, semua orang otomatis "di dalam kuota". */
export const requiredSample = (quota: number) => Math.max(MIN_SAMPLE, quota + 1);

export type SeatEntry = RankEntry & { email: string };
export type SeatZone = "KURSI" | "SKB" | "LUAR" | "BELUM_LOLOS_PG";

export type SeatStanding = {
  /** Jumlah peserta Portal CPNS yang menargetkan formasi ini. */
  targeting: number;
  /** Di antaranya yang sudah punya skor simulasi penuh. */
  scored: number;
  rank: number | null;
  myScore: number | null;
  /** null bila belum ada skor atau sampel masih di bawah requiredSample(). */
  zone: SeatZone | null;
  /** Skor peserta pada batas 3× kuota. null bila sampel belum cukup. */
  skbCutoff: number | null;
};

/** Hitung posisi dari semua skor. Tiap peserta diwakili skor terbaiknya. */
export function computeStanding(entries: SeatEntry[], email: string, quota: number, targeting: number): SeatStanding {
  const best = new Map<string, SeatEntry>();
  for (const e of entries) {
    const prev = best.get(e.email);
    if (!prev || compareBknRank(e, prev) < 0) best.set(e.email, e);
  }
  const ranked = [...best.values()].sort(compareBknRank);
  const idx = ranked.findIndex((e) => e.email === email);
  const me = idx >= 0 ? ranked[idx] : null;
  const skbSlots = quota * 3;
  const enough = ranked.length >= requiredSample(quota);

  let zone: SeatZone | null = null;
  if (me && !me.passedPg) zone = "BELUM_LOLOS_PG";
  else if (me && enough) zone = idx < quota ? "KURSI" : idx < skbSlots ? "SKB" : "LUAR";

  const cutoff = enough && ranked.length > skbSlots ? ranked[skbSlots - 1] : null;
  return {
    targeting: Math.max(targeting, ranked.length),
    scored: ranked.length,
    rank: me ? idx + 1 : null,
    myScore: me?.scoreTotal ?? null,
    zone,
    skbCutoff: cutoff?.passedPg ? cutoff.scoreTotal : null,
  };
}

/** Hanya skor pertama pada simulasi penuh 110 soal, supaya skor antar peserta sebanding. */
export async function getSeatStanding(input: {
  email: string;
  formasiId: string;
  quota: number;
  fullPackageIds: string[];
}): Promise<SeatStanding> {
  const email = input.email.trim().toLowerCase();
  if (!isDbConfigured()) {
    const store = await readRuntimeStore();
    const targets = new Set(
      store.users.filter((u) => u.role === "USER" && u.status === "ACTIVE" && u.targetFormasiId === input.formasiId).map((u) => u.email.toLowerCase()),
    );
    const entries = store.attempts
      .filter((a) => a.isFirstAttempt && input.fullPackageIds.includes(a.packageId) && targets.has(a.userEmail.toLowerCase()))
      .map((a) => ({ ...a, email: a.userEmail.toLowerCase() }));
    return computeStanding(entries, email, input.quota, targets.size);
  }

  const { users: u, appAttempts: a } = schema;
  const peminat = and(eq(u.targetFormasiId, input.formasiId), eq(u.role, "USER"), eq(u.status, "ACTIVE"));
  const db = getDb();
  const [[{ n }], entries] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(u).where(peminat),
    input.fullPackageIds.length === 0
      ? []
      : db
          .select({
            email: sql<string>`lower(${a.userEmail})`,
            passedPg: a.passedPg,
            scoreTotal: a.scoreTotal,
            scoreTkp: a.scoreTkp,
            scoreTiu: a.scoreTiu,
            scoreTwk: a.scoreTwk,
            durationSec: a.durationSec,
          })
          .from(a)
          .innerJoin(u, eq(sql`lower(${u.email})`, sql`lower(${a.userEmail})`))
          .where(and(peminat, eq(a.isFirstAttempt, true), inArray(a.packageId, input.fullPackageIds))),
  ]);
  return computeStanding(entries, email, input.quota, n);
}
