import { describe, expect, it } from "vitest";
import { nextMilestone } from "@/lib/jadwal";

describe("nextMilestone", () => {
  const at = (iso: string) => nextMilestone(new Date(iso));
  it("menghitung hari kalender WIB ke tonggak terdekat", () => {
    expect(at("2026-12-24T23:30:00+07:00")).toEqual({ label: "Pendaftaran ditutup", days: 3 });
    expect(at("2026-12-27T08:00:00+07:00")).toEqual({ label: "Pendaftaran ditutup", days: 0 });
    expect(at("2026-12-28T00:30:00+07:00")).toEqual({ label: "SKD dimulai", days: 36 });
    expect(at("2027-02-10T10:00:00+07:00")).toEqual({ label: "SKD berakhir", days: 11 });
  });
  it("kosong setelah tahapan terakhir", () => {
    expect(at("2028-01-01T00:00:00+07:00")).toBeNull();
  });
});
