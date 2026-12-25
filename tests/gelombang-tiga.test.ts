import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { saveMistakesToLocal, type MistakeItem } from "@/components/exam/mistakes";
import { copyText } from "@/lib/copy-text";
import { readBankStore } from "@/lib/tryout/bank";
import { rankedPackages, type TryoutPackage } from "@/lib/tryout/taxonomy";

const store = vi.hoisted(() => ({ users: [
  { email: "Siti@contoh.id", avatarUrl: "/avatars/preset-02.webp" },
  { email: "budi@contoh.id", avatarUrl: null },
  { email: "lain@contoh.id", avatarUrl: "/avatars/preset-03.webp" },
] }));
vi.mock("@/lib/tryout/runtime", async (original) => ({ ...(await original<object>()), readRuntimeStore: async () => store }));

afterEach(() => vi.unstubAllGlobals());

it("foto admin hanya milik orang yang tampil, tanpa peduli huruf besar", async () => {
  vi.stubEnv("DATABASE_URL", "");
  const { avatarsFor } = await import("@/lib/admin/avatars");
  expect(await avatarsFor(["siti@contoh.id", "SITI@contoh.id", "budi@contoh.id", null])).toEqual({ "siti@contoh.id": "/avatars/preset-02.webp" });
  expect(await avatarsFor([])).toEqual({});
});

it("peringkat admin dan publik hanya memuat SKD 110 soal", () => {
  const p = (id: string, examType: string, n: number) => ({ id, examType, questionIds: Array(n).fill("q") }) as unknown as TryoutPackage;
  expect(rankedPackages([p("penuh", "SKD", 110), p("pendek", "SKD", 30), p("lebih", "SKD", 111), p("skb", "SKB", 110)]).map((x) => x.id)).toEqual(["penuh"]);
});

describe("menyalin teks", () => {
  it("melaporkan gagal bila ditolak atau tidak tersedia", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: async () => {} } });
    expect(await copyText("x")).toBe(true);
    vi.stubGlobal("navigator", { clipboard: { writeText: async () => { throw new Error("ditolak"); } } });
    expect(await copyText("x")).toBe(false);
    vi.stubGlobal("navigator", {});
    expect(await copyText("x")).toBe(false);
  });
});

it("soal yang kini benar dibuang dari salinan Buku Salah di perangkat", () => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v) });
  const item = (id: string) => ({ question: { id }, lastSelected: "A", savedAt: "2026-12-25" }) as unknown as MistakeItem;
  saveMistakesToLocal([item("a"), item("b")], "x");
  saveMistakesToLocal([item("c")], "x", ["a"]);
  expect(JSON.parse([...data.values()][0]).map((m: MistakeItem) => m.question.id)).toEqual(["b", "c"]);
});

it("SKD #01–#16 tidak memakai gambar yang sama dua kali", async () => {
  const { questions, packages } = await readBankStore();
  const byId = new Map(questions.map((q) => [q.id, q]));
  const svg = (url?: string | null) => (url ? readFileSync(`public${url}`, "utf8") : "");
  const seen = new Map<string, string>();
  for (const p of packages.filter((x) => /SKD #(0\d|1[0-6])\b/.test(x.title))) {
    for (const id of p.questionIds) {
      const q = byId.get(id)!;
      if (!q.subTopic.startsWith("Figural")) continue;
      const key = svg(q.imageUrl) + q.options.map((o) => svg(o.imageUrl)).sort().join("");
      expect(seen.get(key), id).toBeUndefined();
      seen.set(key, id);
    }
  }
  expect(seen.size).toBeGreaterThan(80);
});
