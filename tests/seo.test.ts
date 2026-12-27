import { afterEach, expect, it, vi } from "vitest";
import { generateMetadata as jobMetadata } from "@/app/jabatan/[slug]/page";
import JurusanPage, { generateMetadata as majorMetadata } from "@/app/jurusan/[slug]/page";
import { GET as sitemap } from "@/app/sitemaps/[name]/route";
import * as data from "@/lib/data";
import { aggregateInstansi, aggregateJabatan, aggregateProdi } from "@/lib/aggregate";
import { normalizeFormasi } from "@/lib/normalize";
import { readSearchAnalytics, reportPeriod } from "@/lib/seo/gsc";
import { selectedMajors } from "@/lib/seo/formasi";
import { SITE_URL } from "@/lib/site";
import robots from "@/app/robots";
import { normalizeReferrer } from "@/lib/analytics/store";
import { FIXTURE_RAW } from "./fixtures";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("uses inclusive Pacific dates even across the DST transition", () => {
  expect(reportPeriod(28, Date.parse("2026-03-12T03:00:00Z"))).toEqual({
    startDate: "2026-02-10", endDate: "2026-03-09",
  });
});

it("keeps property metrics separate and ranks eligible query/page pairs by impressions", async () => {
  const metrics = { clicks: 1, impressions: 100, ctr: 0.01, position: 3 };
  const pair = { ...metrics, keys: ["arsiparis", SITE_URL + "/jabatan/arsiparis"] };
  const samples = [
    [{ ...metrics, clicks: 157, impressions: 1000, ctr: 0.157, position: 4.5 }],
    [{ ...metrics, keys: ["lulusan s1 pertanian"] }, { ...metrics, keys: ["casn pertanian"] }],
    [pair, { ...pair, impressions: 19 }, { ...pair, ctr: 0.03 }, { ...pair, position: 16 },
      { ...pair, keys: ["other", "https://example.invalid/jabatan/a"] },
      { ...pair, keys: ["auditor", SITE_URL + "/instansi/kementerian"], impressions: 500 }],
  ];
  vi.stubGlobal("fetch", vi.fn(async (_url, options) => {
    const { dimensions } = JSON.parse(options.body);
    return Response.json({ rows: samples[dimensions.length] });
  }));
  const result = await readSearchAnalytics("https://example.invalid", "test", 28);
  expect(result).toMatchObject({ clicks: 157, impressions: 1000, ctr: 15.7, position: 4.5 });
  expect(result.quickWins.map((q) => q.path)).toEqual(["/instansi/kementerian", "/jabatan/arsiparis"]);
  expect(result.majorQueries.map((q) => q.query)).toEqual(["lulusan s1 pertanian"]);
});

const props = (slug: string) => ({ params: Promise.resolve({ slug }) });
function dataset() {
  const list = [normalizeFormasi({ ...FIXTURE_RAW[0], nama_jabatan: "Arsiparis Ahli Pertama",
    instansi: "Kementerian Kehutanan" }, { now: "2026-12-01T00:00:00Z" })];
  const jabatan = aggregateJabatan(list);
  const ds: data.Dataset = {
    list, hash: null, jabatan, instansi: aggregateInstansi(list), prodi: aggregateProdi(list),
    lokasi: [], wildcard: [], byId: new Map(), lokasiBySlug: new Map(),
    jabatanBySlug: new Map(jabatan.map((j) => [j.slug, j])),
    instansiBySlug: new Map(aggregateInstansi(list).map((a) => [a.slug, a])),
    prodiBySlug: new Map(aggregateProdi(list).map((p) => [p.slug, p])),
  };
  vi.spyOn(data, "getDataset").mockResolvedValue(ds);
  return ds;
}

it("keeps the national canonical and drops stale agency references", async () => {
  const ds = dataset();
  const job = props("arsiparis-ahli-pertama");
  const meta = await jobMetadata(job);
  expect(meta.alternates?.canonical).toBe("/jabatan/arsiparis-ahli-pertama");
  expect(meta.description).toContain("Kementerian Kehutanan");
  ds.jabatan[0].instansi = [];
  expect((await jobMetadata(job)).description).not.toContain("Kementerian Kehutanan");
});

it("preserves permanent redirects without loading the snapshot", async () => {
  vi.stubEnv("SEO_JURUSAN_SLUGS", "");
  const spy = vi.spyOn(data, "getDataset");
  await expect(JurusanPage(props("s1-pertanian"))).rejects.toMatchObject({ digest: expect.stringContaining("/cari?jurusan=s1-pertanian;308") });
  await expect(JurusanPage(props("semua-jurusan-s1"))).rejects.toMatchObject({ digest: expect.stringContaining("/cari?jenjang=S-1;308") });
  expect(spy).not.toHaveBeenCalled();
});

it("only exposes approved, existing majors in the sitemap and uses their canonical URL", async () => {
  const slug = dataset().prodi[0].slug;
  vi.stubEnv("SEO_JURUSAN_SLUGS", `${slug},${slug},missing,../oops,semua-jurusan-s1`);
  expect(selectedMajors()).toEqual([slug, "missing"]);
  const get = (name: string) => sitemap(new Request(SITE_URL), { params: Promise.resolve({ name }) });
  expect((await get("invalid.xml")).status).toBe(404);
  const response = await get("halaman.xml");
  expect(response.status).toBe(200);
  const xml = await response.text();
  expect(xml).toContain(`<loc>${SITE_URL}/jurusan/${slug}</loc>`);
  expect(xml).not.toContain("/jurusan/missing");
  expect((await majorMetadata(props(slug))).alternates?.canonical).toBe(`/jurusan/${slug}`);
  await expect(JurusanPage(props("missing"))).rejects.toMatchObject({ digest: expect.stringContaining("/cari?jurusan=missing;308") });
});

it("does not count returning from Google login as a search visit", () => {
  expect(normalizeReferrer("https://accounts.google.com/", "portalcpns.com")).toBe("Internal");
  expect(normalizeReferrer("https://www.google.com/", "portalcpns.com")).toBe("Google");
  expect(normalizeReferrer("https://www.google.co.id/", "portalcpns.com")).toBe("Google");
});

it("lets crawlers open noindex pages so the tag can be read", () => {
  const rules = robots().rules as { disallow: string[] }[];
  for (const path of ["/dashboard", "/masuk", "/daftar", "/lupa-password"]) expect(rules[0].disallow).not.toContain(path);
  expect(rules[0].disallow).toContain("/admin");
});
