import { describe, expect, it } from "vitest";
import { momen } from "@/lib/momen";

const at = (iso: string) => momen(Date.parse(iso + "+07:00"));

describe("fase ajakan menurut jadwal", () => {
  it("berganti tepat di batas tanggal WIB", () => {
    expect(at("2026-12-25T12:00:00")).toMatchObject({ phase: "daftar", title: "Pendaftaran CPNS ditutup 2 hari lagi" });
    expect(at("2026-12-27T23:00:00")?.title).toBe("Pendaftaran CPNS ditutup hari ini");
    expect(at("2026-12-28T00:00:01")?.phase).toBe("latihan");
    expect(at("2027-01-04T23:59:00")?.phase).toBe("latihan");
    expect(at("2027-01-05T00:00:00")?.phase).toBe("lolos");
    expect(at("2027-01-08T23:00:00")?.phase).toBe("lolos");
    expect(at("2027-01-05T00:00:00")?.other?.href).toBe("/sanggah");
    expect(at("2027-01-09T00:00:00")).toMatchObject({ phase: "sanggah", href: "/sanggah", title: "Masa sanggah berakhir 2 hari lagi" });
    expect(at("2027-01-11T23:00:00")?.title).toBe("Masa sanggah berakhir hari ini");
    expect(at("2027-01-12T00:00:00")).toBeNull();
  });
});
