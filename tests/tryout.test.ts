import { describe, expect, it } from "vitest";
import { calculateVoucherDiscount } from "@/lib/tryout/analytics";
import { compareBknRank, evaluateSkdPassingGrade } from "@/lib/tryout/taxonomy";

describe("CPNS 2026 SKD Passing Grade (KepmenPANRB 674/2026)", () => {
  it("evaluates UMUM passing grade (TWK 65, TIU 80, TKP 166)", () => {
    expect(evaluateSkdPassingGrade("UMUM", { twk: 65, tiu: 80, tkp: 166 }).passed).toBe(true);
    expect(evaluateSkdPassingGrade("UMUM", { twk: 60, tiu: 120, tkp: 200 }).passed).toBe(false);
    expect(evaluateSkdPassingGrade("UMUM", { twk: 100, tiu: 75, tkp: 200 }).passed).toBe(false);
    expect(evaluateSkdPassingGrade("UMUM", { twk: 100, tiu: 100, tkp: 165 }).passed).toBe(false);
  });

  it("evaluates CUMLAUDE & DIASPORA passing grade (Total >= 311, TIU >= 85)", () => {
    expect(evaluateSkdPassingGrade("CUMLAUDE", { twk: 50, tiu: 85, tkp: 176 }).passed).toBe(true);
    expect(evaluateSkdPassingGrade("CUMLAUDE", { twk: 100, tiu: 80, tkp: 180 }).passed).toBe(false);
    expect(evaluateSkdPassingGrade("DIASPORA", { twk: 60, tiu: 90, tkp: 160 }).passed).toBe(false);
  });

  it("evaluates DISABILITAS & PAPUA passing grade (Total >= 286, TIU >= 60)", () => {
    expect(evaluateSkdPassingGrade("DISABILITAS", { twk: 50, tiu: 60, tkp: 176 }).passed).toBe(true);
    expect(evaluateSkdPassingGrade("PAPUA", { twk: 50, tiu: 55, tkp: 200 }).passed).toBe(false);
  });
});

describe("Official BKN Ranking Tie-Breaker", () => {
  it("prioritizes passedPg over higher raw total score", () => {
    const passed = { passedPg: true, scoreTotal: 340, scoreTkp: 170, scoreTiu: 90, scoreTwk: 80, durationSec: 5000 };
    const failed = { passedPg: false, scoreTotal: 410, scoreTkp: 200, scoreTiu: 150, scoreTwk: 60, durationSec: 3000 };
    expect(compareBknRank(passed, failed)).toBeLessThan(0);
  });

  it("breaks ties by TKP -> TIU -> TWK -> fastest duration", () => {
    const a = { passedPg: true, scoreTotal: 400, scoreTkp: 190, scoreTiu: 120, scoreTwk: 90, durationSec: 4500 };
    const b = { passedPg: true, scoreTotal: 400, scoreTkp: 185, scoreTiu: 125, scoreTwk: 90, durationSec: 4000 };
    expect(compareBknRank(a, b)).toBeLessThan(0);

    const c = { passedPg: true, scoreTotal: 400, scoreTkp: 190, scoreTiu: 120, scoreTwk: 90, durationSec: 4200 };
    expect(compareBknRank(c, a)).toBeLessThan(0);
  });
});

describe("Voucher Discount Calculator", () => {
  it("applies percentage and fixed discounts with minOrder and maxUses checks", () => {
    const pct = calculateVoucherDiscount(
      { discountType: "PERCENT", value: 15, minOrderIdr: 50000, maxUses: 100, usedCount: 5, isActive: true },
      100000,
    );
    expect(pct).toEqual({ ok: true, discountIdr: 15000, finalIdr: 85000 });

    const tooLow = calculateVoucherDiscount(
      { discountType: "FIXED", value: 20000, minOrderIdr: 100000, maxUses: 10, usedCount: 0, isActive: true },
      50000,
    );
    expect(tooLow.ok).toBe(false);
  });
});
