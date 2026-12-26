import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { getDb, schema } from "@/lib/db";
import { localLeaderboards, getPackageLeaderboard } from "@/lib/tryout/leaderboard";
import type { AttemptRecord } from "@/lib/tryout/runtime";

const packageId = randomUUID();
function attempt(n: number): AttemptRecord {
  return {
    packageId, id: packageId + "-" + String(n).padStart(5, "0"), packageSlug: "uji", packageTitle: "Uji",
    userEmail: n + "@contoh.id", userName: "Uji " + n, mode: "EXAM", isFirstAttempt: true,
    instansiSlug: n > 2000 ? "target" : "lain", instansiNama: null, jalurKebutuhan: "UMUM",
    scoreTotal: 400, scoreTkp: 160, scoreTwk: 100, scoreTiu: 140, passedPg: true, durationSec: n,
    answers: {}, submittedAt: "2024-01-01T00:00:00Z",
  };
}
const rows = [
  ...Array.from({ length: 2075 }, (_, i) => attempt(i + 1)),
  { ...attempt(0), isFirstAttempt: false }, { ...attempt(3000), packageId: "lain", durationSec: 0 },
];

it("membatasi tampilan setelah menentukan posisi nasional dan instansi, termasuk peserta di luar 2.000 besar", () => {
  const b = localLeaderboards(rows, attempt(2074));
  expect([b.leaderboardTotal, b.instansiTotal]).toEqual([2075, 75]);
  expect(b.leaderboard).toHaveLength(51);
  expect(b.instansiLeaderboard).toHaveLength(51);
  expect(b.leaderboard.at(-1)?.rank).toBe(2074);
  expect(b.instansiLeaderboard.at(-1)?.rank).toBe(74);
  expect(b.instansiLeaderboard[0].id).toBe(attempt(2001).id);
  expect(b.leaderboard[0]).not.toHaveProperty("userEmail");
  expect(b.instansiLeaderboard[0]).not.toHaveProperty("answers");
  const first = localLeaderboards(rows, attempt(2001));
  expect(first.instansiLeaderboard).toHaveLength(50);
  expect(first.leaderboard.at(-1)?.rank).toBe(2001);
});

it("hanya mengirim foto milik peserta yang membuka rapor", () => {
  const users = [1, 2, 3].map((n) => ({ email: n + "@contoh.id", avatarUrl: "foto-" + n }));
  const b = localLeaderboards([attempt(1), attempt(2), attempt(3)], attempt(2), users);
  expect(b.leaderboard.map((r) => r.avatarUrl)).toEqual([null, "foto-2", null]);
});

it("mempertahankan urutan nilai dan menggunakan ID sebagai pemutus seri terakhir", () => {
  const tied = { ...attempt(2), durationSec: 1 };
  const b = localLeaderboards([tied, attempt(1), { ...attempt(3), scoreTkp: 165, scoreTiu: 135 },
    { ...attempt(4), scoreTotal: 450, passedPg: false }], attempt(1));
  // Hanya nama peserta sendiri yang utuh
  expect(b.leaderboard.map(r => r.userName)).toEqual(["U** 3", "Uji 1", "U** 2", "U** 4"]);
  expect(localLeaderboards(rows, attempt(0)).leaderboard).toHaveLength(50);
});

const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("leaderboard PostgreSQL", () => {
  it("sama dengan penyimpanan berkas termasuk hasil lama, seri, tanpa instansi, dan paket kosong", async () => {
    process.env.DATABASE_URL = url;
    const cleanup = new Error("rollback");
    const data = [...rows, { ...attempt(2076), durationSec: 1, instansiSlug: null }];
    await expect(getDb().transaction(async tx => {
      for (let i = 0; i < data.length; i += 400) {
        await tx.insert(schema.appAttempts).values(data.slice(i, i + 400).map(a => ({ ...a, submittedAt: new Date(a.submittedAt) })));
      }
      for (const target of [attempt(2074), attempt(2001), attempt(0), data.at(-1)!, { ...attempt(1), packageId: "kosong-" + packageId }]) {
        expect(await getPackageLeaderboard(target, tx)).toEqual(localLeaderboards(data, target));
      }
      throw cleanup;
    })).rejects.toBe(cleanup);
  });
});
