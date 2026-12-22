import { describe, expect, it } from "vitest";
import { angkaRasio, fmtRasio } from "@/lib/format";

describe("format rasio", () => {
  it("menulis rasio dengan satu bentuk dan koma desimal", () => {
    expect(fmtRasio(7.26)).toBe("1:7,3");
    expect(fmtRasio(14.4)).toBe("1:14,4");
    expect(fmtRasio(25)).toBe("1:25,0");
    expect(fmtRasio(99.97)).toBe("1:100");
    expect(fmtRasio(109.1)).toBe("1:109");
    expect(angkaRasio(1234)).toBe("1.234");
  });
});
