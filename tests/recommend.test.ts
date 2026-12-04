import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { INITIAL_PROFILE, detectAdaptiveQuestions, recommendFormasi, type UserProfile } from "@/lib/recommend";
import { extractAngkaSyarat, extractSyaratRec, formatTinggiCompact, formatTinggiDetail } from "@/lib/syarat";
import type { SearchIndexFile } from "@/lib/search-config";
import { createFixtureSearchIndex } from "./fixtures";

const file = path.join(process.cwd(), ".data/index/search.json");
const hasData = existsSync(file);

const baseProfile = (prodiSlug: string): UserProfile => ({ ...INITIAL_PROFILE, prodiSlug, usia: 24 });

describe("ekstraksi syarat presisi", () => {
  it("memisahkan syarat wajib dan opsional, serta skor TOEFL", () => {
    const r = extractSyaratRec(
      [
        { nama: "Sertifikat TOEFL ITP dengan skor minimal 550 atau Sertifikat IELTS dengan skor minimal 6", wajib: true },
        { nama: "Sertifikat bela diri yang diterbitkan oleh induk organisasi", wajib: false },
        { nama: "Sertifikat Keterampilan BST/SCRB/SAT/AFF/RATING DEK", wajib: false },
        { nama: "Surat keterangan sehat yang mencantumkan tinggi badan", wajib: true, khusus: "PUTRA/PUTRI PAPUA" },
      ],
      "UMUM",
    );
    expect(r.wajib).toEqual(["toefl-550"]);
    expect(r.opsional).toEqual(expect.arrayContaining(["bela-diri", "pelaut-keterampilan"]));
    expect(r.opsional).not.toContain("bst");
  });

  it("mengekstrak angka IPK minimal dan tinggi badan minimal (pria/wanita & umum)", () => {
    const a = extractAngkaSyarat(
      [
        { nama: "Transkrip nilai dengan IPK minimal 3,25 pada skala 4,00", khusus: null },
        { nama: "Surat keterangan sehat mencantumkan tinggi badan minimal pria 165 cm dan wanita 160 cm", khusus: null },
        { nama: "IPK minimal 3,75 khusus cumlaude", khusus: "LULUSAN TERBAIK" },
      ],
      "UMUM",
    );
    expect(a.ipkMin).toBe(3.25);
    expect(a.tinggiPria).toBe(165);
    expect(a.tinggiWanita).toBe(160);
    expect(formatTinggiCompact(a)).toBe("165/160 cm");
    expect(formatTinggiDetail(a)).toBe("Pria ≥ 165 cm · Wanita ≥ 160 cm");

    const b = extractAngkaSyarat([{ nama: "Tinggi badan minimal 163 cm", khusus: null }], "UMUM");
    expect(b.tinggiUmum).toBe(163);
    expect(formatTinggiCompact(b)).toBe("163 cm");
  });
});

describe("sistem rekomendasi adaptif", () => {
  const data: SearchIndexFile = hasData ? (JSON.parse(readFileSync(file, "utf8")) as SearchIndexFile) : createFixtureSearchIndex();
  const hasRec = data.formasi.some((f) => f.rw);

  it("jurusan non-kesehatan (S-1 Informatika) tidak memunculkan pertanyaan STR", () => {
    const q = detectAdaptiveQuestions(data!, "s1-informatika");
    expect(q.totalDirect).toBeGreaterThan(0);
    expect(q.str).toBe(0);
  });

  it("STR: tidak punya → diblok, belum dijawab → catatan, bukan diblok", () => {
    const strFormasi = data!.formasi.find((f) => f.s === 1 && f.p.length > 0);
    expect(strFormasi).toBeDefined();
    const slug = data!.prodi[strFormasi!.p[0]][0];
    expect(detectAdaptiveQuestions(data!, slug).str).toBeGreaterThan(0);

    const no = recommendFormasi(data!, { ...baseProfile(slug), punyaStr: false });
    expect(no.eligible.every((x) => x.formasi.s === 0)).toBe(true);
    expect(no.ineligible.some((x) => x.blockers.includes("Wajib memiliki STR"))).toBe(true);

    const unknown = recommendFormasi(data!, { ...baseProfile(slug), punyaStr: null });
    const strItem = unknown.eligible.find((x) => x.formasi.s === 1);
    expect(strItem?.notes).toContain("Wajib STR aktif");
  });

  it("usia di atas batas maksimal selalu diblok", () => {
    const res = recommendFormasi(data!, { ...baseProfile("s1-hukum"), usia: 30 });
    expect(res.eligible.every((x) => x.formasi.u[1] === null || x.formasi.u[1] >= 30)).toBe(true);
  });

  it("skor 0-100 dan prioritas gaji mengunggulkan formasi bergaji tinggi", () => {
    const res = recommendFormasi(data!, { ...baseProfile("s1-akuntansi"), prioritas: "gaji" });
    expect(res.eligible.length).toBeGreaterThan(1);
    expect(res.eligible.every((x) => x.score >= 1 && x.score <= 99)).toBe(true);
    const top = res.eligible.slice(0, 10);
    expect(top.every((x) => x.breakdown.gaji >= 50)).toBe(true);
  });

  it.skipIf(!hasRec)("sertifikat wajib (BST) memblok sampai pelamar memilikinya", () => {
    const f = data!.formasi.find((x) => (x.rw ?? []).includes("bst") && x.p.length);
    const slug = data!.prodi[f!.p[0]][0];
    const without = recommendFormasi(data!, baseProfile(slug));
    expect(without.ineligible.some((x) => x.blockers.includes("Wajib sertifikat BST / BST-F"))).toBe(true);
    const all = (f!.rw ?? []).filter((id) => ["bst", "ankapin", "atkapin"].includes(id));
    const withCert = recommendFormasi(data!, { ...baseProfile(slug), sertifikat: all });
    expect(withCert.eligible.some((x) => x.formasi.id === f!.id)).toBe(true);
  });

  it.skipIf(!hasRec)("skor TOEFL di bawah minimal diblok, di atas minimal lolos", () => {
    const f = data!.formasi.find((x) => (x.rw ?? []).includes("toefl-550") && x.p.length);
    const slug = data!.prodi[f!.p[0]][0];
    const low = recommendFormasi(data!, { ...baseProfile(slug), toefl: "itp", toeflSkor: 520 });
    expect(low.eligible.some((x) => x.formasi.id === f!.id)).toBe(false);
    const high = recommendFormasi(data!, { ...baseProfile(slug), toefl: "itp", toeflSkor: 560 });
    expect(high.eligible.some((x) => x.formasi.id === f!.id)).toBe(true);
  });

  it("domisili mode 'hanya' menyaring formasi di luar provinsi", () => {
    const res = recommendFormasi(data!, { ...baseProfile("s1-hukum"), domisiliSlug: "jawa-timur", lokasiMode: "hanya" });
    const jt = data!.provinsi.findIndex((p) => p[0] === "jawa-timur");
    expect(res.eligible.every((x) => x.formasi.pv.includes(jt))).toBe(true);
  });
});
