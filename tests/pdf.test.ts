import { expect, it } from "vitest";
import { buildBandingkanPdfHtml, buildTersimpanPdfHtml, computeRationalVerdict } from "@/lib/bandingkan-pdf";
import { buildRaporTryoutPdfHtml, buildSertifikatPdfHtml, type TryoutPdfParams } from "@/lib/tryout-pdf";
import { normalizeFormasi } from "@/lib/normalize";
import { predictBknSafeZone } from "@/lib/tryout/predictor";
import { FIXTURE_RAW } from "./fixtures";

it.each([true, false])("renders the original participant and certificate for SKB=%s", (isSkb) => {
  const scores = { scoreTotal: 370, passedPg: true, instansiNama: null };
  const params: TryoutPdfParams = {
    attempt: {
      ...scores, id: "old", packageId: "1", packageSlug: "tes", packageTitle: "Tes",
      userName: "A <B>", userEmail: "a@example.invalid", instansiSlug: null, jalurKebutuhan: "UMUM",
      mode: "EXAM", isFirstAttempt: true, scoreTwk: 100, scoreTiu: 100, scoreTkp: 170,
      durationSec: 60, answers: {}, submittedAt: "2026-01-01T00:00:00Z",
    },
    pkgTitle: "Paket Lama", certNo: "CERT-001", formattedDate: "1 Januari 2026", durationFormatted: "01:00",
    isSkb, questionCount: 110, skbScore: 370, maxPossibleScore: 550, skbScale100: "67", skbWeight60: "40",
    prediction: predictBknSafeZone({ ...scores, maxPossibleScore: 550, kuotaInstansi: null }),
    subTopicRadar: [],
  };
  for (const html of [buildSertifikatPdfHtml(params), buildRaporTryoutPdfHtml(params)]) {
    expect(html).toContain("A &lt;B&gt;");
    expect(html).toContain("Paket Lama");
    expect(html).toContain("CERT-001");
  }
});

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
