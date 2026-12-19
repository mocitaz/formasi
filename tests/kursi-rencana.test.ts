import { describe, expect, it } from "vitest";
import { buildStudyPlan, rankTopics } from "@/lib/tryout/plan";
import { computeStanding, MIN_SAMPLE, type SeatEntry } from "@/lib/tryout/seat";
import { buildSitemap, sitemapIndexXml } from "@/lib/sitemap";
import type { Dataset } from "@/lib/data";

const entry = (email: string, scoreTotal: number, passedPg = true): SeatEntry => ({
  email, scoreTotal, passedPg, scoreTkp: 0, scoreTiu: 0, scoreTwk: 0, durationSec: 1,
});
const many = (n: number) => Array.from({ length: n }, (_, i) => entry(`p${i}`, 500 - i));

describe("Kursi Saya", () => {
  it("memakai skor terbaik tiap peserta dan menghitungnya satu kali", () => {
    const s = computeStanding([entry("a", 300), entry("a", 400), entry("b", 350)], "a", 1, 2);
    expect(s).toMatchObject({ rank: 1, scored: 2, myScore: 400 });
  });
  it("menahan zona dan batas skor selama sampel kecil", () => {
    expect(computeStanding(many(MIN_SAMPLE - 1), "p8", 1, 9)).toMatchObject({ rank: 9, zone: null, skbCutoff: null });
  });
  it("tidak menyebut di dalam kuota bila pesaing lebih sedikit dari kuota", () => {
    expect(computeStanding(many(12), "p0", 2644, 12).zone).toBeNull();
  });
  it("membagi zona menurut kuota dan 3× kuota", () => {
    const z = (e: string) => computeStanding(many(12), e, 2, 12).zone;
    expect([z("p1"), z("p2"), z("p5"), z("p6")]).toEqual(["KURSI", "SKB", "SKB", "LUAR"]);
    expect(computeStanding(many(12), "p6", 2, 12).skbCutoff).toBe(495);
  });
  it("tidak menyebut aman bila ambang batas belum lolos", () => {
    expect(computeStanding([entry("a", 500, false)], "a", 5, 1).zone).toBe("BELUM_LOLOS_PG");
  });
});

describe("Rencana belajar", () => {
  const questions = [
    { id: "t1", category: "TIU" as const, subTopic: "Numerik — Deret Angka" },
    { id: "t2", category: "TWK" as const, subTopic: "Integritas" },
  ];
  const ans = (score: number) => ({ selected: "A", score, timeSpentSec: 1 });
  const attempts = [{ answers: { t1: ans(0), t2: ans(5) } }];
  const pkg = (slug: string, n: number, isFree = false) => ({ slug, title: slug, isFree, questionIds: Array<string>(n).fill("x") });
  const skdStart = new Date("2027-02-02T00:00:00+07:00");

  it("menaruh topik terlemah paling depan", () => {
    const t = rankTopics(attempts, questions);
    expect(t[0]).toMatchObject({ category: "TIU", topic: "Numerik", accuracyPct: 0 });
    expect(t.at(-1)).toMatchObject({ topic: "Integritas", accuracyPct: 100 });
  });
  it("memulai peserta baru dari diagnostik dan menaruh simulasi penuh di hari Sabtu", () => {
    // 13 Des 2026 = Minggu
    const p = buildStudyPlan({ now: new Date("2026-12-13T05:00:00Z"), skdStart, attempts: [], questions, available: [pkg("diag", 30, true), pkg("full", 110)] });
    expect(p.daysLeft).toBe(51);
    expect(p.days).toHaveLength(7);
    expect(p.days[0].kind).toBe("DIAGNOSTIK");
    expect(p.days.find((d) => d.kind === "TRYOUT")?.date).toBe("2026-12-19");
  });
  it("memakai hari WIB, bukan UTC", () => {
    const p = buildStudyPlan({ now: new Date("2026-12-13T18:00:00Z"), skdStart, attempts, questions, available: [] });
    expect(p.days[0].date).toBe("2026-12-14");
  });
  it("berhenti di hari SKD dan hanya mengulang di dua hari terakhir", () => {
    const p = buildStudyPlan({ now: new Date("2027-01-31T03:00:00Z"), skdStart, attempts, questions, available: [pkg("full", 110)] });
    expect(p.days.map((d) => d.kind)).toEqual(["REVIEW", "REVIEW"]);
    expect(buildStudyPlan({ now: skdStart, skdStart, attempts, questions, available: [] }).days).toEqual([]);
  });
});

describe("Sitemap", () => {
  it("memakai tanggal perubahan formasi terbaru dan hanya memasukkan halaman publik tanpa login gate", () => {
    const f = (id: string, lastChanged: string) => ({ id, lastChanged, jabatan: { slug: "x" } });
    const ds = { list: [f("1", "2026-11-01T00:00:00Z"), f("2", "2026-12-01T00:00:00Z")], jabatan: [{ slug: "x" }] } as unknown as Dataset;
    expect(buildSitemap("jabatan", ds, [])).toEqual([{ path: "/jabatan/x", lastmod: "2026-12-01T00:00:00Z" }]);
    expect(buildSitemap("halaman", ds, []).every((e) => !e.lastmod)).toBe(true);
    expect(sitemapIndexXml()).toContain("/sitemaps/halaman.xml");
    expect(sitemapIndexXml()).toContain("/sitemaps/jabatan.xml");
    expect(sitemapIndexXml()).not.toContain("/sitemaps/formasi.xml");
    expect(sitemapIndexXml()).not.toContain("/sitemaps/instansi.xml");
    expect(sitemapIndexXml()).not.toContain("/sitemaps/jurusan.xml");
  });
});
