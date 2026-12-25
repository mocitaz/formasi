import { describe, expect, it } from "vitest";
import { shelfPackages } from "@/components/dashboard/recommendation";
import type { DashboardPackageItem } from "@/components/dashboard/types";

const pkg = (slug: string, extra: Partial<DashboardPackageItem> = {}): DashboardPackageItem => ({
  id: slug, slug, title: slug, description: "", examType: "SKD", durationMinutes: 100, questionCount: 110,
  isFree: false, isScheduled: false, unlocked: false, ...extra,
});

describe("rak tryout beranda", () => {
  const list = [
    pkg("gratis-selesai", { isFree: true, unlocked: true }),
    pkg("gratis-baru", { isFree: true, unlocked: true }),
    pkg("premium-standar"),
    pkg("premium-figural"),
    pkg("nasional", { isScheduled: true }),
    pkg("berjalan", { sessionExpiry: 1 }),
    pkg("kosong", { questionCount: 0 }),
  ];
  const stats = new Map([["gratis-selesai", { count: 1, best: 300, passed: false, latestId: "x" }]]);

  it("memisahkan yang bisa dikerjakan dari yang terkunci", () => {
    const shelf = shelfPackages(list, stats);
    expect(shelf.open.map(p => p.slug)).toEqual(["gratis-baru"]);
    expect(shelf.locked.map(p => p.slug)).toEqual(["premium-standar", "premium-figural"]);
  });

  it("mendahulukan paket terkunci yang cocok dengan subtes terlemah", () => {
    expect(shelfPackages(list, stats, "TIU").locked[0].slug).toBe("premium-figural");
  });
});
