import { describe, expect, it } from "vitest";
import { judgeConnection, judgeDevice } from "@/components/exam/device-check";

describe("cek kesiapan sebelum ujian", () => {
  it("hanya mengunci tombol saat server sama sekali tidak terjangkau", () => {
    expect(judgeConnection([null, null, null]).state).toBe("fail");
    expect(judgeConnection([80, null, 90])).toEqual({ state: "warn", value: "Putus-putus" });
  });
  it("menilai dari nilai tengah, jadi satu lonjakan tidak dianggap lambat", () => {
    expect(judgeConnection([40, 2500, 60])).toEqual({ state: "ok", value: "Stabil, 60 ms" });
    expect(judgeConnection([1200, 1500, 900])).toEqual({ state: "warn", value: "Lambat, 1200 ms" });
  });
  it("mengingatkan baterai lemah kecuali sedang diisi", () => {
    expect(judgeDevice(390, { level: 0.12, charging: false }).state).toBe("warn");
    expect(judgeDevice(390, { level: 0.12, charging: true })).toEqual({ state: "ok", value: "HP, baterai 12%" });
    expect(judgeDevice(1280, null)).toEqual({ state: "ok", value: "Komputer, layar pas" });
  });
});
