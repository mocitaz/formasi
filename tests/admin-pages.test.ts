import { describe, expect, it } from "vitest";
import { pageInfo, searchPattern } from "@/lib/admin/page";
import { questionPage } from "@/lib/admin/questions";
import type { BankQuestion } from "@/lib/tryout/taxonomy";

const dataset = Array.from({ length: 65 }, (_, i) => ({
  id: "q" + i, stem: "contoh " + i, category: i < 60 ? "TIU" : "TWK",
  status: i % 2 ? "DRAFT" : "PUBLISHED", practice: i === 1, subTopic: "AnalogI", difficulty: "HOTS",
})) as BankQuestion[];

describe("paginasi admin", () => {
  it("membatasi halaman kosong dan permintaan melampaui hasil", () => {
    expect(pageInfo(0, -1)).toMatchObject({ page: 1, pages: 1, offset: 0 });
    expect(pageInfo(26, 999)).toMatchObject({ page: 2, pages: 2, offset: 25 });
    expect(searchPattern("a%_")).toBe("%a\\%\\_%");
  });
  it("memfilter seluruh bank sebelum memotong halaman dan mempertahankan statistik global", () => {
    const p = questionPage(dataset, new URLSearchParams("category=TIU&status=DRAFT&search=ANALOGI&page=2"));
    expect(p.total).toBe(30);
    expect(p.rows.map(q => q.id)).toEqual(["q51", "q53", "q55", "q57", "q59"]);
    expect(p.counts).toMatchObject({ all: 65, practice: 1, byCat: { TWK: 5, TIU: 60 } });
  });
  it("tetangga editor melintasi batas halaman dan bisa membuka tautan langsung", () => {
    const p = questionPage(dataset, new URLSearchParams("status=DRAFT&id=q49"));
    expect(p.rows).toHaveLength(1);
    expect(p.siblings).toMatchObject({ prev: "q47", next: "q51" });
    expect(questionPage(dataset, new URLSearchParams("category=TIU&id=q61")).siblings?.prev).toBe("q60");
  });
});
