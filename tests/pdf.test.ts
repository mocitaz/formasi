import { expect, it } from "vitest";
import { normalizeFormasi } from "@/lib/normalize";
import { computeRationalVerdict } from "@/lib/pdf/formasi/analysis";
import { compareDocument, FORMASI_PAGE, savedDocument } from "@/lib/pdf/formasi/document";
import { type Measure, type Page } from "@/lib/tryout/documents/page";
import { FIXTURE_RAW } from "./fixtures";

const measure: Measure = (value) => value.length * 550;
const base = FIXTURE_RAW.slice(0, 2).map((r) => normalizeFormasi(r, { now: "2026-01-01T00:00:00Z" }));
const common = { stats: {}, pelamarUpdatedLabel: null, date: "27 Desember 2026" };
const words = (page: Page) => page.ops.flatMap((op) => (op.type === "text" ? [op] : []));
const text = (pages: Page[]) => pages.flatMap((p) => words(p).map((w) => w.value)).join(" ");

/** Semua isi berada di dalam garis tepi dan di atas kaki halaman. */
function expectInside(pages: Page[]) {
  for (const page of pages) for (const w of words(page)) {
    expect(w.x, w.value).toBeGreaterThanOrEqual(55);
    expect(w.x + w.offsets[w.value.length], w.value).toBeLessThanOrEqual(FORMASI_PAGE.w - 55);
    expect(w.y, w.value).toBeLessThanOrEqual(FORMASI_PAGE.h - 20);
  }
}

it("daftar tersimpan memuat catatan dan tidak mengubah pilihan", () => {
  const original = structuredClone(base);
  const pages = savedDocument({ ...common, items: base, metaMap: { [base[0].id]: { note: "A & B", pinned: true } } }, measure, null);
  expect(pages).toHaveLength(1);
  expect(text(pages)).toContain("Catatan: A & B");
  expect(text(pages)).toContain("Prioritas");
  expectInside(pages);
  expect(base).toEqual(original);
});

it("daftar panjang pindah lembar tanpa ada formasi yang hilang", () => {
  const items = Array.from({ length: 60 }, (_, i) => ({ ...base[i % 2], id: `f${i}`, jumlah: 5000 + i }));
  const pages = savedDocument({ ...common, items, metaMap: { f3: { note: "sangatpanjang".repeat(9) } } }, measure, null);
  expect(pages.length).toBeGreaterThan(1);
  const all = text(pages);
  for (const f of items) expect(all).toContain(f.jumlah.toLocaleString("id-ID"));
  expect(all).toContain(`lembar 2 dari ${pages.length}`);
  expectInside(pages);
});

it("perbandingan 1 sampai 4 formasi muat di dalam lembar", () => {
  for (const count of [1, 2, 3, 4]) {
    const items = Array.from({ length: count }, (_, i) => ({ ...base[i % 2], id: `f${i}`, jumlah: 10 + i }));
    const verdict = computeRationalVerdict(items, {});
    const pages = compareDocument({ ...common, items, verdict }, measure, null);
    expect(text(pages)).toContain("Komponen SKB");
    expect(text(pages).includes("Unggul menurut data")).toBe(count > 1);
    expectInside(pages);
  }
});
