import { describe, expect, it } from "vitest";
import { DEFAULT_EVENT_FILTER, filterEvents, resolveEventUrl, selectMatchingEvents } from "@/lib/sync/run";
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

describe("API 2-tahap BKN (/event -> /spf/{event_id})", () => {
  it("resolveEventUrl mengubah /portal/api/spf menjadi /portal/api/event", () => {
    expect(resolveEventUrl("https://api-rekrutmen.bkn.go.id/portal/api/spf")).toBe("https://api-rekrutmen.bkn.go.id/portal/api/event");
    expect(resolveEventUrl("https://api-rekrutmen.bkn.go.id/portal/api/spf/")).toBe("https://api-rekrutmen.bkn.go.id/portal/api/event");
  });

  it("selectMatchingEvents mencocokkan nama_event atau event_id tanpa peka kapital", () => {
    const events = [
      { event_id: "01a1f6d0-b9de-7098-8ffc-ea929f5ad285", nama_event: "Seleksi CASN Nasional 2026" },
      { event_id: "2a088b36-5cfe-40b5-ba85-331076b90411", nama_event: "Seleksi CASN Sekolah Rakyat 2026" },
    ];
    expect(selectMatchingEvents(events, ["Seleksi CASN Nasional 2026"]).map((e) => e.event_id)).toEqual([
      "01a1f6d0-b9de-7098-8ffc-ea929f5ad285",
    ]);
    expect(selectMatchingEvents(events, ["2A088B36-5CFE-40B5-BA85-331076B90411"]).map((e) => e.nama_event)).toEqual([
      "Seleksi CASN Sekolah Rakyat 2026",
    ]);
  });
});
