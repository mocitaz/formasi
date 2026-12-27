import { expect, it } from "vitest";
import { buildBandingkanPdfHtml, buildTersimpanPdfHtml, computeRationalVerdict } from "@/lib/bandingkan-pdf";
import { normalizeFormasi } from "@/lib/normalize";
import { FIXTURE_RAW } from "./fixtures";

it("renders comparison and saved notes without mutating the selection", () => {
  const items = FIXTURE_RAW.slice(0, 2).map((r) => normalizeFormasi(r, { now: "2026-01-01T00:00:00Z" }));
  const original = structuredClone(items);
  const params = { items, stats: {}, pelamarUpdatedLabel: null, origin: "https://portalcpns.com" };
  const verdict = computeRationalVerdict(items, {});
  expect(verdict).not.toBeNull();
  expect(buildBandingkanPdfHtml({ ...params, verdict })).toContain(items[0].instansi.nama);
  const metaMap = { [items[0].id]: { note: "A & B" } };
  expect(buildTersimpanPdfHtml({ ...params, metaMap })).toContain("A &amp; B");
  expect(items).toEqual(original);
});
