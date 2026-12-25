import { describe, expect, it } from "vitest";
import { broadcastsFor, type Broadcast } from "@/lib/tryout/broadcasts";

const now = Date.parse("2027-01-05T00:00:00Z");
const item = (id: string, segment: Broadcast["segment"], expiresAt = "2027-01-10T00:00:00Z"): Broadcast =>
  ({ id, segment, expiresAt, title: "", detail: "", href: null, createdBy: "a", createdAt: "2027-01-01T00:00:00Z" });

describe("pemberitahuan per kelompok", () => {
  const list = [item("semua", "ALL"), item("gratis", "FREE"), item("bayar", "PAID"), item("belum", "NEVER"), item("lewat", "ALL", "2027-01-01T00:00:00Z")];
  const ids = (paid: boolean, tried: boolean) => broadcastsFor(list, { paid, tried }, now).map((b) => b.id).sort();

  it("hanya sampai ke kelompoknya dan hilang setelah berakhir", () => {
    expect(ids(false, false)).toEqual(["belum", "gratis", "semua"]);
    expect(ids(true, true)).toEqual(["bayar", "semua"]);
  });
});
