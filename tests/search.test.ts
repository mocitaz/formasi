import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createEngine, expandAlias, matchesFilter, parseQuery, searchFormasi, sortMatches, suggest } from "@/lib/search-engine";
import type { SearchIndexFile } from "@/lib/search-config";
import { createFixtureSearchIndex } from "./fixtures";

describe("parseQuery", () => {
  it("mendeteksi token jenjang bebas urutan", () => {
    expect(parseQuery("hukum s1")).toMatchObject({ jenjang: ["S-1"], text: "hukum" });
    expect(parseQuery("S 1 hukum")).toMatchObject({ jenjang: ["S-1"], text: "hukum" });
    expect(parseQuery("d3 akuntansi")).toMatchObject({ jenjang: ["D-III"], text: "akuntansi" });
    expect(parseQuery("sma")).toMatchObject({ jenjang: ["SLTA"], text: "" });
  });

  it("mengembangkan alias awam", () => {
    expect(expandAlias("it")).toContain("informatika");
    expect(expandAlias("akutansi")).toContain("akuntansi");
  });
});

// Uji relevansi memakai data hasil `pnpm sync` (atau fixture sintetis saat CI).
const file = path.join(process.cwd(), ".data/index/search.json");
const hasData = existsSync(file);

describe("relevansi pencarian", () => {
  const data: SearchIndexFile = hasData ? (JSON.parse(readFileSync(file, "utf8")) as SearchIndexFile) : createFixtureSearchIndex();
  const engine = createEngine(data);
  const top = (q: string, n = 3) => {
    const { matches } = searchFormasi(engine!, q);
    return sortMatches(engine!, [...matches.values()], "relevan").slice(0, n).map((m) => engine!.data.formasi[m.idx]);
  };
  const prodiLabels = (f: SearchIndexFile["formasi"][number]) => f.p.map((p) => engine!.data.prodi[p][1].toUpperCase());

  it("akuntansi -> jurusan akuntansi di atas", () => {
    expect(suggest(engine!, "akuntansi").jurusan[0].label.toUpperCase()).toContain("AKUNTANSI");
    for (const f of top("akuntansi")) expect(prodiLabels(f).some((l) => l.includes("AKUNTANSI"))).toBe(true);
  });

  it("akutansi (typo) tetap ketemu", () => {
    const labels = suggest(engine!, "akutansi").jurusan.map((h) => h.label.toUpperCase());
    expect(labels.some((l) => l.includes("AKUNTANSI"))).toBe(true);
  });

  it("IT -> prodi informatika/komputer", () => {
    const s = suggest(engine!, "IT").jurusan.map((h) => h.label.toUpperCase());
    expect(s.some((l) => /INFORMATIKA|KOMPUTER|INFORMASI|PERANGKAT LUNAK/.test(l))).toBe(true);
    for (const f of top("IT")) expect(prodiLabels(f).some((l) => /INFORMATIKA|KOMPUTER|INFORMASI|PERANGKAT LUNAK/.test(l))).toBe(true);
  });

  it("hukum s1 -> hanya jurusan S-1", () => {
    const s = suggest(engine!, "hukum s1").jurusan;
    expect(s.length).toBeGreaterThan(0);
    for (const h of s) expect(h.jenjang).toBe("S-1");
    for (const f of top("hukum s1")) expect(prodiLabels(f).some((l) => l.startsWith("S-1") && l.includes("HUKUM"))).toBe(true);
  });

  it("sma -> formasi SLTA", () => {
    const { matches } = searchFormasi(engine!, "sma");
    expect(matches.size).toBeGreaterThan(0);
    for (const m of [...matches.values()].slice(0, 20)) {
      const f = engine!.data.formasi[m.idx];
      expect(f.w.includes("SLTA") || f.p.some((p) => engine!.data.prodi[p][2] === "SLTA")).toBe(true);
    }
  });

  it("jawa -> lokasi Regional Jawa / provinsi di Jawa", () => {
    expect(suggest(engine!, "jawa").lokasi.map((h) => h.label).join(" ")).toMatch(/Jawa/);
    for (const f of top("jawa")) {
      const provs = f.pv.map((p) => engine!.data.provinsi[p][1]).join(" ");
      const prodi = prodiLabels(f).join(" ");
      expect(`${f.l} ${provs} ${prodi}`).toMatch(/Jawa/i);
    }
  });

  it("formasi semua jurusan ikut tampil di jenjang yang sama", () => {
    const { matches } = searchFormasi(engine!, "smk komputer");
    const wild = [...matches.values()].filter((m) => m.viaWildcard);
    expect(wild.length).toBeGreaterThan(0);
    for (const m of wild) expect(engine!.data.formasi[m.idx].w).toContain("SLTA");
  });

  it("hukum -> jurusan, jabatan, dan instansi sekaligus", () => {
    const s = suggest(engine!, "hukum");
    expect(s.jurusan.length).toBeGreaterThan(0);
    expect(s.jabatan.map((h) => h.label)).toContain("Analis Hukum Ahli Pertama");
    expect(s.instansi.map((h) => h.label)).toContain("Kementerian Hukum");
  });

  it("pranata komputer -> jabatan pranata komputer", () => {
    expect(suggest(engine!, "pranata komputer").jabatan[0].label).toMatch(/Pranata Komputer/);
  });

  it("akuntansi jawa -> irisan jurusan x lokasi", () => {
    expect(searchFormasi(engine!, "akuntansi jawa").partial).toBe(false);
    for (const f of top("akuntansi jawa", 5)) {
      const provs = f.pv.map((p) => engine!.data.provinsi[p][1]).join(" ");
      const prodi = prodiLabels(f).join(" ");
      expect(`${f.l} ${provs} ${prodi}`).toMatch(/Jawa|Kab\.|Kota/i);
    }
  });

  it("kombinasi tanpa irisan ditandai sebagian", () => {
    const r = searchFormasi(engine!, "jaksa koperasi");
    expect(r.partial).toBe(true);
  });

  it("jaksa tidak memunculkan fuzzy 'jasa' di urutan atas", () => {
    expect(suggest(engine!, "jaksa").jabatan.map((h) => h.label)).toEqual(["Jaksa Ahli Pertama"]);
  });

  it("s1 informatika tidak dicampur dengan S-1 Teknik Informatika atau Ilmu Komputer", () => {
    const { matches } = searchFormasi(engine!, "s1 informatika");
    const direct = [...matches.values()].filter((m) => !m.viaWildcard);
    expect(direct.length).toBeGreaterThan(0);
    for (const m of direct) {
      expect(prodiLabels(engine!.data.formasi[m.idx])).toContain("S-1 INFORMATIKA");
    }
    const sugg = suggest(engine!, "informatika", 10).jurusan.map((h) => h.label.toUpperCase());
    expect(sugg[0]).toBe("S-1 INFORMATIKA");
    expect(sugg).toContain("S-1 TEKNIK INFORMATIKA");
  });

  it("s1 hukum tidak dicampur dengan S-1 Ilmu Hukum", () => {
    const { matches } = searchFormasi(engine!, "s1 hukum");
    const direct = [...matches.values()].filter((m) => !m.viaWildcard);
    expect(direct.length).toBeGreaterThan(0);
    for (const m of direct) {
      expect(prodiLabels(engine!.data.formasi[m.idx])).toContain("S-1 HUKUM");
    }
    const sugg = suggest(engine!, "hukum", 10).jurusan.map((h) => h.label.toUpperCase());
    expect(sugg).toContain("S-1 HUKUM");
    expect(sugg).toContain("S-1 ILMU HUKUM");
  });

  it("pencarian uraian tugas (jobdesc) menemukan formasi relevan", () => {
    const r = searchFormasi(engine!, "investigatif");
    expect(r.partial).toBe(false);
    expect(r.matches.size).toBeGreaterThan(0);
    for (const m of r.matches.values()) {
      expect(m.viaJobdesc).toBe(true);
      expect(engine!.data.formasi[m.idx].jd).toContain("investigatif");
    }
  });

  it("filter STR, ramah disabilitas, gaji minimal, dan tipe penempatan berjalan akurat", () => {
    const all = engine!.data.formasi;
    const withStr = all.filter((f, idx) => matchesFilter(engine!, f, idx, { str: "ya" }));
    const withoutStr = all.filter((f, idx) => matchesFilter(engine!, f, idx, { str: "tidak" }));
    expect(withStr.length).toBeGreaterThan(0);
    expect(withoutStr.length).toBeGreaterThan(0);
    expect(withStr.every((f) => f.s === 1)).toBe(true);
    expect(withoutStr.every((f) => f.s === 0)).toBe(true);

    const dis = all.filter((f, idx) => matchesFilter(engine!, f, idx, { disabilitas: "ya" }));
    expect(dis.length).toBeGreaterThan(0);
    expect(dis.every((f) => f.d === 1)).toBe(true);

    const highPay = all.filter((f, idx) => matchesFilter(engine!, f, idx, { gaji: 15_000_000 }));
    expect(highPay.length).toBeGreaterThan(0);
    expect(highPay.every((f) => (f.g[1] ?? f.g[0] ?? 0) >= 15_000_000)).toBe(true);

    const regional = all.filter((f, idx) => matchesFilter(engine!, f, idx, { penempatan: "regional" }));
    expect(regional.length).toBeGreaterThan(0);
    expect(regional.every((f) => f.lt === "regional")).toBe(true);
  });

  it("filter bebas syarat khusus (TOEFL, tinggi badan, belum menikah) menyaring formasi bersyarat wajib", () => {
    const all = engine.data.formasi;
    const noToefl = all.filter((f, idx) => matchesFilter(engine, f, idx, { bebas: ["toefl"] }));
    expect(noToefl.length).toBeLessThan(all.length);
    expect(noToefl.every((f) => !(f.rw ?? []).some((id) => id === "toefl-550" || id === "toefl-500" || id === "bahasa-inggris"))).toBe(true);

    const noTinggi = all.filter((f, idx) => matchesFilter(engine, f, idx, { bebas: ["tinggi"] }));
    expect(noTinggi.length).toBeLessThan(all.length);
    expect(noTinggi.every((f) => !(f.rw ?? []).includes("tinggi-badan"))).toBe(true);
  });

  it("sort eksklusif menempatkan formasi spesifik dengan rasio kuota/prodi tertinggi di atas", () => {
    const { matches } = searchFormasi(engine, "");
    const sorted = sortMatches(engine, [...matches.values()], "eksklusif");
    const first = engine.data.formasi[sorted[0].idx];
    const last = engine.data.formasi[sorted[sorted.length - 1].idx];
    expect(first.w.length).toBe(0);
    expect(first.n / Math.max(1, first.p.length)).toBeGreaterThanOrEqual(last.w.length > 0 ? 0 : last.n / Math.max(1, last.p.length));
  });
});
