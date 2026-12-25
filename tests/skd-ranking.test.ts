import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { getDb, schema } from "@/lib/db";
import { getSkdRanking, localSkdRanking } from "@/lib/tryout/skd-ranking";
import type { AttemptRecord } from "@/lib/tryout/runtime";

function attempt(n: number, extra: Partial<AttemptRecord> = {}): AttemptRecord {
  return {
    packageId: "a", id: `id-${n}`, packageSlug: "uji", packageTitle: "Uji", userEmail: `${n}@contoh.id`,
    userName: `Budi Santoso`, mode: "EXAM", isFirstAttempt: true, instansiSlug: "x", instansiNama: "Instansi",
    jalurKebutuhan: "UMUM", scoreTotal: 300 + n, scoreTkp: 160, scoreTwk: 100, scoreTiu: 140, passedPg: true,
    durationSec: 100, answers: {}, submittedAt: "2024-01-01T00:00:00Z", ...extra,
  };
}

describe("peringkat SKD gabungan", () => {
  const rows = Array.from({ length: 12 }, (_, i) => attempt(i + 1));

  it("memakai skor terbaik tiap orang dari percobaan pertama paket yang diikutkan", () => {
    const board = localSkdRanking([
      ...rows,
      attempt(1, { id: "lebih-baik", packageId: "b", scoreTotal: 500 }),
      attempt(2, { id: "ulang", isFirstAttempt: false, scoreTotal: 550 }),
      attempt(3, { id: "paket-pendek", packageId: "pendek", scoreTotal: 550 }),
    ], ["a", "b"], "2@contoh.id");
    expect(board.total).toBe(12);
    expect(board.top).toHaveLength(10);
    expect(board.top[0].scoreTotal).toBe(500);
    expect(board.me).toMatchObject({ rank: 12, name: "Budi Santoso", scoreTotal: 302 });
  });

  it("menyensor orang lain dan tidak mengirim email atau instansi", () => {
    const board = localSkdRanking(rows, ["a"], "12@contoh.id");
    expect(board.top[0]).toMatchObject({ self: true, name: "Budi Santoso" });
    expect(board.top[1].name).toBe("B*** S******");
    expect(JSON.stringify(board)).not.toMatch(/contoh\.id|Instansi/);
  });

  it("tidak mengirim daftar sebelum pesertanya cukup", () => {
    const board = localSkdRanking(rows.slice(0, 9), ["a"], "1@contoh.id");
    expect(board).toMatchObject({ total: 9, top: [] });
    expect(board.me?.rank).toBe(9);
  });
});

const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("peringkat SKD PostgreSQL", () => {
  it("sama dengan localSkdRanking untuk banyak paket, tie-breaker, sensor nama, dan batas minimum", async () => {
    process.env.DATABASE_URL = url;
    const prefix = randomUUID();
    const pkgA = `${prefix}-a`;
    const pkgB = `${prefix}-b`;
    const pkgSmall = `${prefix}-small`;
    const pkgOther = `${prefix}-other`;
    const mk = (n: number, extra: Partial<AttemptRecord> = {}): AttemptRecord =>
      attempt(n, {
        packageId: pkgA,
        id: `${prefix}-${n}`,
        userEmail: `${prefix}-${n}@contoh.id`,
        ...extra,
      });

    const data: AttemptRecord[] = [
      ...Array.from({ length: 12 }, (_, i) => mk(i + 1)),
      // Skor lebih baik di paket kedua untuk peserta #1
      mk(1, { id: `${prefix}-1-b`, packageId: pkgB, scoreTotal: 500 }),
      // Percobaan ulang (harus diabaikan)
      mk(2, { id: `${prefix}-2-retry`, isFirstAttempt: false, scoreTotal: 550 }),
      // Paket di luar daftar (harus diabaikan)
      mk(3, { id: `${prefix}-3-other`, packageId: pkgOther, scoreTotal: 550 }),
      // Seri skor & durasi dengan huruf kapital berbeda di email
      mk(13, { id: `${prefix}-13`, userEmail: `${prefix}-Z@contoh.id`, scoreTotal: 312, durationSec: 100 }),
      // Paket dengan jumlah peserta < SKD_RANKING_MIN (hanya 3 peserta)
      mk(1, { id: `${prefix}-s1`, packageId: pkgSmall, scoreTotal: 410 }),
      mk(2, { id: `${prefix}-s2`, packageId: pkgSmall, scoreTotal: 420 }),
      mk(3, { id: `${prefix}-s3`, packageId: pkgSmall, scoreTotal: 400 }),
    ];

    const cleanup = new Error("rollback");
    await expect(getDb().transaction(async (tx) => {
      await tx.insert(schema.appAttempts).values(data.map((a) => ({ ...a, submittedAt: new Date(a.submittedAt) })));

      for (const [pkgs, selfEmail] of [
        [[pkgA, pkgB], `${prefix}-2@contoh.id`],
        [[pkgA, pkgB], `${prefix}-1@contoh.id`],
        [[pkgA, pkgB], ""],
        [[pkgSmall], `${prefix}-1@contoh.id`],
        [[], `${prefix}-1@contoh.id`],
      ] as [string[], string][]) {
        const pgBoard = await getSkdRanking(pkgs, selfEmail, tx);
        expect(pgBoard).toEqual(localSkdRanking(data, pkgs, selfEmail));
        expect(JSON.stringify(pgBoard)).not.toMatch(/contoh\.id|Instansi/);
      }

      throw cleanup;
    })).rejects.toBe(cleanup);
  });
});
