import { describe, expect, it } from "vitest";
import { DEFAULT_EVENT_FILTER, filterEvents } from "@/lib/sync/run";
import type { FormasiRaw } from "@/lib/schema";

const row = (id: string, nama_event: string, event_id = "e-" + id) => ({ id, nama_event, event_id }) as unknown as FormasiRaw;

describe("filterEvents", () => {
  const rows = [
    row("1", "Seleksi CASN Nasional 2026", "01a1f6d0"),
    row("2", "Seleksi CASN Sekolah Rakyat 2026"),
    row("3", "Seleksi CASN Guru Agama Sekolah Rakyat 2026"),
    row("4", "Seleksi Sekolah Kedinasan 2026"),
    row("5", "Seleksi CASN Nasional 2026", "01a1f6d0"),
  ];

  it("default hanya Seleksi CASN Nasional 2026", () => {
    expect(DEFAULT_EVENT_FILTER).toEqual(["Seleksi CASN Nasional 2026"]);
    const { kept, dropped } = filterEvents(rows, DEFAULT_EVENT_FILTER);
    expect(kept.map((r) => r.id)).toEqual(["1", "5"]);
    expect(dropped).toEqual({
      "Seleksi CASN Sekolah Rakyat 2026": 1,
      "Seleksi CASN Guru Agama Sekolah Rakyat 2026": 1,
      "Seleksi Sekolah Kedinasan 2026": 1,
    });
  });

  it("event baru yang tidak ada di allowlist tidak ikut", () => {
    const { kept } = filterEvents([...rows, row("6", "Seleksi CASN Nasional 2026 Tahap II")], DEFAULT_EVENT_FILTER);
    expect(kept.map((r) => r.id)).toEqual(["1", "5"]);
  });

  it("bisa pakai event_id dan tidak peka huruf besar", () => {
    expect(filterEvents(rows, ["01A1F6D0"]).kept).toHaveLength(2);
    expect(filterEvents(rows, ["seleksi casn nasional 2026"]).kept).toHaveLength(2);
  });
});
