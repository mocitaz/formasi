import { describe, expect, it } from "vitest";
import { safeNextPath, withNext } from "@/lib/next-path";

describe("halaman tujuan setelah masuk", () => {
  it("menerima jalur situs beserta filternya", () => {
    expect(safeNextPath("/cari?q=hukum&jenjang=S-1")).toBe("/cari?q=hukum&jenjang=S-1");
    expect(withNext("/lupa-password", "/cari?q=hukum&jenjang=S-1")).toBe("/lupa-password?next=%2Fcari%3Fq%3Dhukum%26jenjang%3DS-1");
    expect(withNext("/masuk", null)).toBe("/masuk");
  });
  it("menolak alamat situs lain", () => {
    for (const v of [null, undefined, "", "https://contoh.test", "//contoh.test", "/\\contoh.test", "javascript:alert(1)"]) {
      expect(safeNextPath(v), String(v)).toBeNull();
    }
  });
});
