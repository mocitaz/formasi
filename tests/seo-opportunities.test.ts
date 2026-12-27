import { expect, it } from "vitest";
import { buildOpportunities, decliningPages, expectedCtr, findExistingPage, type CatalogEntry } from "@/lib/seo/opportunities";

const catalog: CatalogEntry[] = [
  { path: "/instansi/kementerian-pertanian", label: "Kementerian Pertanian", names: ["Kementerian Pertanian", "Kementan"], kind: "instansi" },
  { path: "/instansi/badan-gizi-nasional", label: "Badan Gizi Nasional", names: ["Badan Gizi Nasional", "BGN"], kind: "instansi" },
  { path: "/jabatan/penelaah-teknis-kebijakan", label: "Penelaah Teknis Kebijakan", names: ["PENELAAH TEKNIS KEBIJAKAN"], kind: "jabatan" },
  { path: "/panduan/passing-grade", label: "Passing grade", names: ["passing grade SKD CPNS 2026"], kind: "panduan" },
];
const row = (query: string, path: string, impressions: number, clicks: number, position: number) =>
  ({ query, path, impressions, clicks, position, ctr: Math.round((clicks / impressions) * 1000) / 10 });

it("recognises pages we already have instead of proposing new ones", () => {
  expect(findExistingPage("casn pertanian", catalog)?.path).toBe("/instansi/kementerian-pertanian");
  expect(findExistingPage("casn bgn", catalog)?.path).toBe("/instansi/badan-gizi-nasional");
  expect(findExistingPage("penelaah teknis kebijakan djp", catalog)?.path).toBe("/jabatan/penelaah-teknis-kebijakan");
  expect(findExistingPage("passing grade skd", catalog)?.path).toBe("/panduan/passing-grade");
  expect(findExistingPage("formasi lulusan s1 pertanian", catalog)).toBeNull();
  expect(findExistingPage("pppk guru", catalog)).toBeNull();
});

it("groups queries per page and skips people looking for the official site or our brand", () => {
  const kementan = "/instansi/kementerian-pertanian";
  const { items, skippedOfficial } = buildOpportunities({
    catalog,
    pairs: [
      row("casn pertanian", kementan, 680, 10, 5.4),
      row("formasi kementan", kementan, 200, 2, 6),
      row("sscasn kementan", kementan, 580, 0, 5.9),
      row("portal casn kementan", kementan, 530, 0, 5),
      row("portal cpns", "/", 6070, 410, 3.3),
    ],
    metas: [{ path: kementan, title: "Formasi Kementerian Pertanian", description: "" }],
  });
  expect(items).toHaveLength(1);
  expect(items[0]).toMatchObject({ path: kementan, kind: "judul", impressions: 880, clicks: 12 });
  expect(items[0].missing).toEqual(["casn"]);
  expect(items[0].gain).toBeLessThan(880 * expectedCtr(5));
  expect(skippedOfficial).toBe(2);
});

it("tells a missing link, a page-two page, and a genuinely new topic apart", () => {
  const { items } = buildOpportunities({
    catalog,
    pairs: [
      row("casn bgn", "/cari", 400, 0, 8),
      row("penelaah teknis kebijakan", "/jabatan/penelaah-teknis-kebijakan", 600, 0, 14),
      row("pppk guru 2026", "/", 500, 0, 9),
      row("formasi cpns 2026", "/", 5000, 100, 9),
    ],
  });
  const kinds = Object.fromEntries(items.map((o) => [o.path ?? o.id, o.kind]));
  expect(kinds).toEqual({
    "/instansi/badan-gizi-nasional": "tautan",
    "/jabatan/penelaah-teknis-kebijakan": "isi",
    "baru:guru-pppk": "baru",
  });
});

it("ignores small swings and only reports real drops", () => {
  const t = (path: string, prevClicks: number, clicks: number) => ({ path, prevClicks, clicks, impressions: 100, ctr: 1, position: 5, prevPosition: 4 });
  expect(decliningPages([t("/a", 4, 0), t("/b", 50, 45), t("/c", 50, 20)]).map((x) => x.path)).toEqual(["/c"]);
});
