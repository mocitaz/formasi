import { describe, expect, it } from "vitest";
import packagesJson from "@/data/bank-soal/packages.json";
import { canAccessPackage } from "@/lib/tryout/access";
import { gradeAnswers } from "@/lib/tryout/attempts";
import { diffFromDefault, mergeWithModularDefault, readBankStore } from "@/lib/tryout/bank";
import { drillPool, pickDrillQuestions } from "@/lib/tryout/drill";
import { computeEntitlementExpiry, generateOrderCode } from "@/lib/tryout/orders";
import { toSafeQuestion, type TryoutPackage } from "@/lib/tryout/taxonomy";

const packages = packagesJson as TryoutPackage[];
const pkg = (slug: string) => packages.find((p) => p.slug === slug)!;
const user = (activeTier: "FREE" | "ECERAN" | "SKD_INTENSIF" | "ALL_ACCESS") => ({ role: "USER" as const, activeTier });

describe("akses paket per tier", () => {
  const akbar = pkg("skd-2026-akbar-nasional-1");
  const akbar4 = pkg("skd-2026-prediksi-akbar-4");
  const simulasi = pkg("skd-2026-simulasi-cat-2");
  const skb = pkg("skb-2026-hukum");
  const gratis = pkg("skd-2026-diagnostik-1");

  it("paket gratis terbuka untuk semua, premium tertutup untuk FREE", () => {
    expect(canAccessPackage(user("FREE"), gratis)).toBe(true);
    expect(canAccessPackage(user("FREE"), akbar)).toBe(false);
    expect(canAccessPackage(null, akbar)).toBe(false);
  });
  it("ECERAN hanya membuka satu Tryout Akbar", () => {
    expect(canAccessPackage(user("ECERAN"), akbar)).toBe(true);
    expect(canAccessPackage(user("ECERAN"), simulasi)).toBe(false);
    expect(canAccessPackage(user("ECERAN"), skb)).toBe(false);
    const used = { slots: 1, startedAkbarIds: [akbar.id] };
    expect(canAccessPackage(user("ECERAN"), akbar, used)).toBe(true);
    expect(canAccessPackage(user("ECERAN"), akbar4, used)).toBe(false);
    expect(canAccessPackage(user("ECERAN"), akbar4, { ...used, slots: 2 })).toBe(true);
  });
  it("SKD_INTENSIF tanpa SKB, ALL_ACCESS semuanya", () => {
    expect(canAccessPackage(user("SKD_INTENSIF"), simulasi)).toBe(true);
    expect(canAccessPackage(user("SKD_INTENSIF"), skb)).toBe(false);
    expect(canAccessPackage(user("ALL_ACCESS"), skb)).toBe(true);
  });
});

describe("kebocoran & pemalsuan skor", () => {
  it("latihan publik tidak pernah memakai soal dari paket tryout", async () => {
    const bank = await readBankStore();
    const reserved = new Set(bank.packages.flatMap((p) => p.questionIds));
    const pool = drillPool(bank);
    expect(pool.length).toBeGreaterThan(100);
    expect(pool.some((q) => reserved.has(q.id))).toBe(false);
    expect(pickDrillQuestions(bank, { kategori: "TIU" })).toHaveLength(10);
  });
  it("soal ruang ujian tidak memuat skor atau pembahasan", async () => {
    const bank = await readBankStore();
    const json = JSON.stringify(bank.questions.slice(0, 50).map(toSafeQuestion));
    expect(json).not.toMatch(/"score"|"explanation"|"rationale"|"quickTip"/);
  });
  it("ID soal berulang hanya dinilai sekali", async () => {
    const q = (await readBankStore()).questions.find((x) => x.category === "TIU")!;
    const best = q.options.find((o) => o.score === 5)!.key;
    const { scores } = gradeAnswers(Array(110).fill(q), { [q.id]: { selected: best, timeSpentSec: 1 } });
    expect(scores.TIU).toBe(5);
  });
});

describe("masa aktif & kode order", () => {
  const now = new Date("2026-12-13T00:00:00Z");
  const inDays = (n: number) => new Date(now.getTime() + n * 86_400_000);
  it("perpanjangan menyambung sisa masa aktif", () => {
    expect(computeEntitlementExpiry([{ tier: "SKD_INTENSIF", expiresAt: inDays(20) }], "SKD_INTENSIF", 180, now)).toEqual(inDays(200));
  });
  it("upgrade berlaku mulai sekarang, tier lebih rendah mulai setelah tier tinggi habis", () => {
    const active = [{ tier: "SKD_INTENSIF" as const, expiresAt: inDays(20) }];
    expect(computeEntitlementExpiry(active, "ALL_ACCESS", 365, now)).toEqual(inDays(365));
    expect(computeEntitlementExpiry(active, "ECERAN", 30, now)).toEqual(inDays(50));
  });
  it("kode order tidak bentrok pada volume harian besar", () => {
    const codes = new Set(Array.from({ length: 5000 }, () => generateOrderCode(now)));
    expect(codes.size).toBeGreaterThan(4997);
  });
});

describe("penyimpanan bank soal", () => {
  it("hanya menyimpan selisih, dan soal bawaan yang dihapus tidak muncul lagi", async () => {
    const def = await readBankStore();
    const [gone, edited] = def.questions;
    const store = {
      ...def,
      questions: def.questions.filter((q) => q.id !== gone.id).map((q) => (q.id === edited.id ? { ...q, stem: "Diedit admin" } : q)),
      packages: def.packages.map((p) => ({ ...p, questionIds: p.questionIds.filter((id) => id !== gone.id) })),
    };
    const saved = diffFromDefault(def, store);
    expect(saved.questions).toHaveLength(1);
    const merged = mergeWithModularDefault(def, saved);
    expect(merged.questions.some((q) => q.id === gone.id)).toBe(false);
    expect(merged.packages.some((p) => p.questionIds.includes(gone.id))).toBe(false);
    expect(merged.questions.find((q) => q.id === edited.id)?.stem).toBe("Diedit admin");
  });
});
