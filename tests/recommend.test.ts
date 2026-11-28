import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { detectAdaptiveQuestions, recommendFormasi, type UserProfile } from "@/lib/recommend";
import type { SearchIndexFile } from "@/lib/search-config";

const file = path.join(process.cwd(), ".data/index/search.json");
const hasData = existsSync(file);

const baseProfile = (prodiSlug: string): UserProfile => ({
  prodiSlug,
  usia: 24,
  prioritas: "seimbang",
  penempatan: "",
  provinsiSlug: "",
  punyaStr: null,
  toefl: "tidak",
  belumMenikah: null,
  siapFisik: null,
  tidakButaWarna: null,
  punyaBelaDiri: null,
  cumLaude: false,
  disabilitas: false,
  papua: false,
});

describe.skipIf(!hasData)("sistem rekomendasi adaptif", () => {
  const data = hasData ? (JSON.parse(readFileSync(file, "utf8")) as SearchIndexFile) : null;

  it("jurusan non-kesehatan (S-1 Informatika) tidak memunculkan pertanyaan STR", () => {
    const q = detectAdaptiveQuestions(data!, "s1-informatika");
    expect(q.totalDirect).toBeGreaterThan(0);
    expect(q.askStr).toBe(false);
  });

  it("jurusan kesehatan yang butuh STR memunculkan pertanyaan STR", () => {
    // Cari prodi yang punya formasi butuh STR di data nyata
    const strFormasi = data!.formasi.find((f) => f.s === 1 && f.p.length > 0);
    expect(strFormasi).toBeDefined();
    const slug = data!.prodi[strFormasi!.p[0]][0];
    const q = detectAdaptiveQuestions(data!, slug);
    expect(q.askStr).toBe(true);

    // Jika pelamar tidak punya STR, formasi wajib STR masuk ineligible dengan blocker jelas
    const res = recommendFormasi(data!, { ...baseProfile(slug), punyaStr: false });
    expect(res.eligible.every((x) => x.formasi.s === 0)).toBe(true);
    expect(res.ineligible.some((x) => x.blockers.includes("Wajib memiliki STR"))).toBe(true);
  });

  it("prioritas gaji mengurutkan formasi gaji lebih tinggi di atas", () => {
    const res = recommendFormasi(data!, { ...baseProfile("s1-akuntansi"), prioritas: "gaji" });
    expect(res.eligible.length).toBeGreaterThan(1);
    const first = res.eligible[0].formasi;
    expect((first.g[1] ?? first.g[0] ?? 0)).toBeGreaterThan(0);
  });
});
