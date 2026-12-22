import { describe, expect, it } from "vitest";
import packagesJson from "@/data/bank-soal/packages.json";
import { canAccessPackage, summarizeQuota } from "@/lib/tryout/access";
import { quotaForPackage } from "@/lib/tryout/quota";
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
  it("CASN Basic (ECERAN) membuka 2 SKD premium pilihan + 2 SKB premium pilihan", () => {
    expect(canAccessPackage(user("ECERAN"), akbar)).toBe(true);
    expect(canAccessPackage(user("ECERAN"), simulasi)).toBe(true);
    expect(canAccessPackage(user("ECERAN"), skb)).toBe(true);
    const used = { skdSlots: 2, skbSlots: 2, startedSkdIds: [akbar.id, simulasi.id], startedSkbIds: [skb.id] };
    expect(canAccessPackage(user("ECERAN"), akbar, used)).toBe(true);
    expect(canAccessPackage(user("ECERAN"), akbar4, used)).toBe(false);
    expect(canAccessPackage(user("ECERAN"), akbar4, { ...used, skdSlots: 3 })).toBe(true);
    expect(canAccessPackage(user("ECERAN"), { ...skb, id: "pkg-skb-keuangan" }, used)).toBe(true);
    expect(canAccessPackage(user("ECERAN"), { ...skb, id: "pkg-skb-keuangan" }, { ...used, startedSkbIds: [skb.id, "pkg-skb-statistika"] })).toBe(false);
  });
  it("CASN Pro (SKD_INTENSIF) membuka semua SKD + 4 SKB pilihan, ALL_ACCESS membuka semuanya", () => {
    expect(canAccessPackage(user("SKD_INTENSIF"), simulasi)).toBe(true);
    expect(canAccessPackage(user("SKD_INTENSIF"), skb)).toBe(true);
    expect(canAccessPackage(user("SKD_INTENSIF"), { ...skb, id: "pkg-skb-5" }, { skbSlots: 4, startedSkbIds: ["s1", "s2", "s3", "s4"] })).toBe(false);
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

describe("sisa jatah paket premium", () => {
  const quota = summarizeQuota({ skdSlots: 2, skbSlots: 2, startedSkdIds: ["a"], startedSkbIds: ["s1", "s2"] });
  it("menampilkan sisa sesuai pemakaian", () => {
    expect(quotaForPackage(quota, { id: "b", examType: "SKD", isFree: false })).toEqual({ type: "SKD", total: 2, left: 1 });
    expect(quotaForPackage(quota, { id: "s3", examType: "SKB", isFree: false })).toEqual({ type: "SKB", total: 2, left: 0 });
  });
  it("tidak menghitung paket gratis, paket yang sudah dimulai, atau akses tanpa batas", () => {
    expect(quotaForPackage(quota, { id: "x", examType: "SKD", isFree: true })).toBeNull();
    expect(quotaForPackage(quota, { id: "a", examType: "SKD", isFree: false })).toBeNull();
    expect(quotaForPackage(summarizeQuota({ skbSlots: 4 }), { id: "b", examType: "SKD", isFree: false })).toBeNull();
    expect(quotaForPackage(summarizeQuota(null), { id: "b", examType: "SKB", isFree: false })).toBeNull();
  });
});
