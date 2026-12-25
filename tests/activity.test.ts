import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { logActivity, parseActivityFilter, queryActivity } from "@/lib/activity";

beforeAll(() => {
  vi.stubEnv("DATABASE_URL", "");
  vi.stubEnv("ACTIVITY_FILE", path.join(mkdtempSync(path.join(os.tmpdir(), "formasi-")), "activity.json"));
});

describe("jejak aktivitas", () => {
  it("memisahkan peserta dan tamu, dan menyembunyikan kunjungan halaman secara bawaan", async () => {
    await logActivity({ kind: "page", path: "/paket" });
    await logActivity({ kind: "formasi", path: "/formasi/abc" });
    await logActivity({ kind: "exam_start", email: "A@Contoh.id", name: "Ana", detail: "Tryout #01" });
    const list = async (query: string) => (await queryActivity(parseActivityFilter(new URLSearchParams(query)))).entries.map((e) => e.kind);
    expect(await list("")).toEqual(["exam_start", "formasi"]);
    expect(await list("kind=all")).toEqual(["exam_start", "formasi", "page"]);
    expect(await list("who=user")).toEqual(["exam_start"]);
    expect(await list("who=guest")).toEqual(["formasi"]);
    expect(await list("q=ana")).toEqual(["exam_start"]);
    expect((await queryActivity(parseActivityFilter(new URLSearchParams()))).today).toMatchObject({ users: 1, started: 1 });
  });
});
