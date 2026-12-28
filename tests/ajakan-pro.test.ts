import { expect, it } from "vitest";
import { offerCopy } from "@/components/exam/ProAjakan";
import { premiumCounts, tierFeatures } from "@/lib/tryout/offer";
import type { AttemptRecord } from "@/lib/tryout/runtime";

const offer = { name: "CASN Pro", premium: { skd: 12, skb: 12 } };
const attempt = (patch: Partial<AttemptRecord>, soal = 110) => ({
  packageSlug: "skd-2026-gratis-full-1", examType: "SKD", jalurKebutuhan: "UMUM", scoreTwk: 70, scoreTiu: 85, scoreTkp: 170, scoreTotal: 325,
  answers: Object.fromEntries(Array.from({ length: soal }, (_, i) => [`q${i}`, { selected: "A", score: 0, timeSpentSec: 1 }])),
  ...patch,
}) as unknown as AttemptRecord;

it("ajakan menyebut subtes yang paling jauh dari ambang batas", () => {
  expect(offerCopy(attempt({ scoreTwk: 60, scoreTiu: 30 }), offer).title).toBe("TIU kamu kurang 50 poin");
  expect(offerCopy(attempt({}), offer).title).toContain("lolos");
  expect(offerCopy(attempt({ jalurKebutuhan: "CUMLAUDE", scoreTotal: 111 }), offer).title).toBe("Skor totalmu kurang 200 poin");
});

it("diagnostik dan SKB tidak dinilai dengan ambang batas SKD", () => {
  expect(offerCopy(attempt({ packageSlug: "skd-2026-diagnostik-1", scoreTiu: 0 }, 30), offer).title).not.toContain("kurang");
  expect(offerCopy(attempt({ examType: "SKB", scoreTiu: 0 }, 100), offer).title).toContain("SKB");
});

it("isi paket hanya menghitung tryout berbayar", () => {
  const n = premiumCounts([{ examType: "SKD", isFree: true }, { examType: "SKD", isFree: false }, { examType: "SKB", isFree: false }]);
  expect(n).toEqual({ skd: 1, skb: 1 });
  expect(tierFeatures("SKD_INTENSIF", { skd: 12, skb: 12 })).toEqual(["Semua 12 tryout SKD premium", "4 tryout SKB premium pilihanmu"]);
});
