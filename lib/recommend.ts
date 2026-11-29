import type { FormasiLite, PenempatanTipe, SearchIndexFile } from "./search-config";

export type Prioritas = "seimbang" | "peluang" | "gaji" | "lokasi";
export type ToeflType = "tidak" | "itp" | "ibt" | "ielts" | "toeic";
export type Akreditasi = "" | "unggul" | "baik-sekali" | "baik";
export type LokasiMode = "semua" | "utamakan" | "hanya";
/** null = belum dijawab (jadi catatan "perlu dipastikan", bukan penolak). */
export type Tri = boolean | null;

export type UserProfile = {
  prodiSlug: string;
  usia: number | null;
  prioritas: Prioritas;
  penempatan: "" | PenempatanTipe;
  /** Provinsi domisili (slug), dipakai sebagai preferensi atau filter sesuai lokasiMode. */
  domisiliSlug: string;
  lokasiMode: LokasiMode;
  /** Ekspektasi penghasilan minimal per bulan (0 = bebas). */
  gajiMin: number;
  punyaStr: Tri;
  toefl: ToeflType;
  toeflSkor: number | null;
  /** Id sertifikat yang dimiliki (lihat SERTIFIKAT). */
  sertifikat: string[];
  belumMenikah: Tri;
  siapFisik: Tri;
  tidakButaWarna: Tri;
  bersediaPenempatan: Tri;
  bisaSkck: Tri;
  cumLaude: boolean;
  akreditasi: Akreditasi;
  disabilitas: boolean;
  papua: boolean;
};

export const INITIAL_PROFILE: UserProfile = {
  prodiSlug: "",
  usia: null,
  prioritas: "seimbang",
  penempatan: "",
  domisiliSlug: "",
  lokasiMode: "utamakan",
  gajiMin: 0,
  punyaStr: null,
  toefl: "tidak",
  toeflSkor: null,
  sertifikat: [],
  belumMenikah: null,
  siapFisik: null,
  tidakButaWarna: null,
  bersediaPenempatan: null,
  bisaSkck: null,
  cumLaude: false,
  akreditasi: "",
  disabilitas: false,
  papua: false,
};

/** Sertifikat yang bisa diklaim pelamar (wajib di sebagian formasi, nilai tambah di sebagian lain). */
export const SERTIFIKAT: { id: string; label: string }[] = [
  { id: "bst", label: "BST / BST-F" },
  { id: "ankapin", label: "ANKAPIN II" },
  { id: "atkapin", label: "ATKAPIN II" },
  { id: "pelaut-keterampilan", label: "BST/SCRB/SAT/AFF/Rating Dek" },
  { id: "kompetensi-kehutanan", label: "Kompetensi pengendalian kebakaran hutan" },
  { id: "bela-diri", label: "Bela diri" },
  { id: "bahasa-spanyol", label: "Bahasa Spanyol" },
  { id: "bahasa-prancis", label: "Bahasa Prancis" },
];
const SERT_LABEL = new Map(SERTIFIKAT.map((s) => [s.id, s.label]));

export type QuestionStat = { wajib: number; opsional: number };

/** Pertanyaan yang relevan untuk prodi terpilih, beserta berapa formasi yang terdampak. */
export type AdaptiveQuestions = {
  totalDirect: number;
  totalWildcard: number;
  str: number;
  bahasa: number;
  bahasaSkor: { min500: number; min550: number };
  belumMenikah: number;
  fisik: number;
  butaWarna: number;
  penempatan: number;
  skck: number;
  cumLaude: number;
  disabilitas: number;
  papua: number;
  sertifikat: { id: string; label: string; wajib: number; opsional: number }[];
  availableProvinsi: { slug: string; nama: string; count: number }[];
};

export type Breakdown = { peluang: number; gaji: number; kesesuaian: number; lokasi: number | null };

export type RecommendationItem = {
  formasi: FormasiLite;
  idx: number;
  score: number; // 0-100, absolut (berbasis persentil di antara formasi untuk jurusanmu)
  tier: "Sangat cocok" | "Cocok" | "Alternatif";
  viaWildcard: boolean;
  reasons: string[];
  /** Syarat yang perlu kamu pastikan (belum dijawab / dokumen khusus). */
  notes: string[];
  /** Penolak: tidak memenuhi syarat wajib atau di luar preferensi tegas. */
  blockers: string[];
  breakdown: Breakdown;
};

/* ------------------------------------------------------------------ */

/** Index lama (tanpa rw/ro) tetap didukung dengan memetakan tag kasar rq. */
function tags(f: FormasiLite): { wajib: string[]; opsional: string[] } {
  if (f.rw) return { wajib: f.rw, opsional: f.ro ?? [] };
  const map: Record<string, string> = {
    "tinggi-badan": "tinggi-badan",
    "buta-warna": "buta-warna",
    "belum-menikah": "belum-menikah",
    bahasa: "bahasa-inggris",
    "bebas-mutasi": "bebas-mutasi",
    skck: "skck",
  };
  return { wajib: (f.rq ?? []).map((t) => map[t]).filter(Boolean), opsional: (f.rq ?? []).includes("bela-diri") ? ["bela-diri"] : [] };
}

export function candidateIndicesForProdi(data: SearchIndexFile, prodiSlug: string): { direct: number[]; wildcard: number[] } {
  const pi = data.prodi.findIndex((p) => p[0] === prodiSlug);
  if (pi < 0) return { direct: [], wildcard: [] };
  const jenjang = data.prodi[pi][2];
  const direct: number[] = [];
  const wildcard: number[] = [];
  data.formasi.forEach((f, idx) => {
    if (f.p.includes(pi)) direct.push(idx);
    else if (f.w.includes(jenjang)) wildcard.push(idx);
  });
  return { direct, wildcard };
}

export function detectAdaptiveQuestions(data: SearchIndexFile, prodiSlug: string): AdaptiveQuestions {
  const { direct, wildcard } = candidateIndicesForProdi(data, prodiSlug);
  const all = [...direct, ...wildcard].map((i) => data.formasi[i]);
  const count = (id: string) => all.filter((f) => tags(f).wajib.includes(id)).length;
  const provCount = new Map<number, number>();
  for (const f of all) for (const p of f.pv) provCount.set(p, (provCount.get(p) ?? 0) + 1);

  const sertifikat = SERTIFIKAT.map((s) => ({
    ...s,
    wajib: all.filter((f) => tags(f).wajib.includes(s.id)).length,
    opsional: all.filter((f) => tags(f).opsional.includes(s.id)).length,
  })).filter((s) => s.wajib + s.opsional > 0);

  return {
    totalDirect: direct.length,
    totalWildcard: wildcard.length,
    str: all.filter((f) => f.s === 1).length,
    bahasa: count("bahasa-inggris") + count("toefl-500") + count("toefl-550"),
    bahasaSkor: { min500: count("toefl-500"), min550: count("toefl-550") },
    belumMenikah: count("belum-menikah"),
    fisik: count("tinggi-badan"),
    butaWarna: count("buta-warna"),
    penempatan: count("kesediaan-penempatan") + count("bebas-mutasi"),
    skck: count("skck"),
    cumLaude: all.filter((f) => f.jf === "LULUSAN TERBAIK").length,
    disabilitas: all.filter((f) => f.jf === "PENYANDANG DISABILITAS").length,
    papua: all.filter((f) => f.jf === "PUTRA/PUTRI PAPUA").length,
    sertifikat,
    availableProvinsi: [...provCount.entries()]
      .map(([i, c]) => ({ slug: data.provinsi[i][0], nama: data.provinsi[i][1], count: c }))
      .sort((a, b) => a.nama.localeCompare(b.nama)),
  };
}

/* ------------------------------------------------------------------ */

type Check = { ok: Tri; fail: string; unknown: string; pass?: string };

/** Nilai TOEFL/IELTS terhadap syarat berskor. */
function cekBahasa(id: string, p: UserProfile): Check {
  const label = id === "toefl-550" ? "TOEFL ITP ≥ 550 / IELTS ≥ 6" : id === "toefl-500" ? "TOEFL ITP ≥ 500 / IELTS ≥ 5,5" : "sertifikat TOEFL/IELTS/TOEIC";
  if (p.toefl === "tidak") return { ok: false, fail: `Wajib ${label}`, unknown: "" };
  if (id === "bahasa-inggris") return { ok: true, fail: "", unknown: "", pass: "Sertifikat bahasa Inggris terpenuhi" };
  if (p.toefl !== "itp" && p.toefl !== "ielts") return { ok: false, fail: `Hanya menerima TOEFL ITP / IELTS (${label})`, unknown: "" };
  if (p.toeflSkor === null) return { ok: null, fail: "", unknown: `Pastikan skor ${label}` };
  const min = p.toefl === "itp" ? (id === "toefl-550" ? 550 : 500) : id === "toefl-550" ? 6 : 5.5;
  return p.toeflSkor >= min
    ? { ok: true, fail: "", unknown: "", pass: `Skor ${p.toefl === "itp" ? "TOEFL" : "IELTS"} memenuhi (≥ ${String(min).replace(".", ",")})` }
    : { ok: false, fail: `Skor kurang (butuh ${label})`, unknown: "" };
}

function cekSyarat(id: string, p: UserProfile): Check | null {
  const tri = (v: Tri, fail: string, unknown: string, pass?: string): Check => ({ ok: v, fail, unknown, pass });
  switch (id) {
    case "toefl-550":
    case "toefl-500":
    case "bahasa-inggris":
      return cekBahasa(id, p);
    case "tinggi-badan":
      return tri(p.siapFisik, "Syarat tinggi badan / BMI", "Pastikan tinggi badan & BMI memenuhi");
    case "buta-warna":
      return tri(p.tidakButaWarna === null ? null : p.tidakButaWarna, "Syarat tidak buta warna", "Pastikan tidak buta warna");
    case "belum-menikah":
      return tri(p.belumMenikah, "Syarat belum pernah menikah", "Syarat belum pernah menikah");
    case "kesediaan-penempatan":
      return tri(p.bersediaPenempatan, "Wajib bersedia ditempatkan di mana saja", "Wajib surat kesediaan penempatan");
    case "bebas-mutasi":
      return tri(p.bersediaPenempatan, "Wajib bersedia tidak mengajukan mutasi", "Wajib bersedia tidak mengajukan mutasi");
    case "skck":
      return tri(p.bisaSkck, "Wajib SKCK berkelakuan baik", "Wajib melampirkan SKCK");
    case "rapor":
      return { ok: null, fail: "", unknown: "Wajib melampirkan rapor asli" };
    default:
      if (SERT_LABEL.has(id)) {
        const has = p.sertifikat.includes(id);
        return { ok: has, fail: `Wajib sertifikat ${SERT_LABEL.get(id)}`, unknown: "", pass: `Sertifikat ${SERT_LABEL.get(id)} terpenuhi` };
      }
      return null;
  }
}

/** Peringkat persentil (0..1) dengan penanganan nilai sama. */
function percentiles(values: number[]): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  const n = Math.max(1, sorted.length - 1);
  const firstIdx = new Map<number, number>();
  const lastIdx = new Map<number, number>();
  sorted.forEach((v, i) => {
    if (!firstIdx.has(v)) firstIdx.set(v, i);
    lastIdx.set(v, i);
  });
  return values.map((v) => (sorted.length === 1 ? 1 : (firstIdx.get(v)! + lastIdx.get(v)!) / 2 / n));
}

const WEIGHTS: Record<Prioritas, { peluang: number; gaji: number; kesesuaian: number; lokasi: number }> = {
  seimbang: { peluang: 0.35, gaji: 0.25, kesesuaian: 0.25, lokasi: 0.15 },
  peluang: { peluang: 0.55, gaji: 0.12, kesesuaian: 0.23, lokasi: 0.1 },
  gaji: { peluang: 0.2, gaji: 0.5, kesesuaian: 0.2, lokasi: 0.1 },
  lokasi: { peluang: 0.25, gaji: 0.12, kesesuaian: 0.18, lokasi: 0.45 },
};

const JALUR: Record<string, { label: string; ok: (p: UserProfile) => Tri; fail: (p: UserProfile) => string }> = {
  "LULUSAN TERBAIK": {
    label: "Lulusan Terbaik",
    ok: (p) => (!p.cumLaude ? false : p.akreditasi === "unggul" ? true : p.akreditasi === "" ? null : false),
    fail: (p) => (!p.cumLaude ? "Khusus lulusan terbaik (cum laude)" : "Butuh akreditasi PT & prodi A/Unggul"),
  },
  "PENYANDANG DISABILITAS": { label: "Disabilitas", ok: (p) => p.disabilitas, fail: () => "Khusus penyandang disabilitas" },
  "PUTRA/PUTRI PAPUA": { label: "Putra/Putri Papua", ok: (p) => p.papua, fail: () => "Khusus Putra/Putri Papua" },
};

const rp = (v: number) => `Rp${(v / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;

export function recommendFormasi(data: SearchIndexFile, profile: UserProfile): { eligible: RecommendationItem[]; ineligible: RecommendationItem[] } {
  const { direct, wildcard } = candidateIndicesForProdi(data, profile.prodiSlug);
  const pool = [...direct.map((idx) => ({ idx, viaWildcard: false })), ...wildcard.map((idx) => ({ idx, viaWildcard: true }))];
  if (!pool.length) return { eligible: [], ineligible: [] };

  const pi = data.prodi.findIndex((p) => p[0] === profile.prodiSlug);
  const jenjang = data.prodi[pi][2];
  const prodiSejenjang = Math.max(1, data.prodi.filter((p) => p[2] === jenjang).length);
  const domIdx = profile.domisiliSlug ? data.provinsi.findIndex((p) => p[0] === profile.domisiliSlug) : -1;

  // --- Metrik mentah untuk seluruh kandidat ---
  const rows = pool.map(({ idx, viaWildcard }) => {
    const f = data.formasi[idx];
    const t = tags(f);
    // Perkiraan jumlah pesaing: prodi yang diterima (wildcard = semua prodi sejenjang),
    // dikecilkan oleh jalur khusus & syarat wajib yang menyaring pelamar.
    let pesaing = viaWildcard ? prodiSejenjang : Math.max(1, f.p.length + (f.w.length ? prodiSejenjang : 0));
    if (JALUR[f.jf]) pesaing *= 0.25;
    const penyaring = t.wajib.filter((id) => id !== "skck" && id !== "rapor").length + (f.s ? 1 : 0);
    pesaing *= Math.pow(0.7, Math.min(2, penyaring));
    const peluangRaw = f.n / Math.sqrt(pesaing);
    const g = f.g[0] && f.g[1] ? (f.g[0] + f.g[1]) / 2 : (f.g[1] ?? f.g[0] ?? 0);
    return { idx, viaWildcard, f, t, peluangRaw, gaji: g, gajiMax: f.g[1] ?? f.g[0] ?? 0 };
  });
  const pPeluang = percentiles(rows.map((r) => r.peluangRaw));
  const pGaji = percentiles(rows.map((r) => r.gaji));
  const pKuota = percentiles(rows.map((r) => r.f.n));

  const W = { ...WEIGHTS[profile.prioritas] };
  if (domIdx < 0) {
    // Tanpa domisili, bobot lokasi dibagikan ke komponen lain.
    const rest = W.peluang + W.gaji + W.kesesuaian;
    W.peluang += (W.lokasi * W.peluang) / rest;
    W.gaji += (W.lokasi * W.gaji) / rest;
    W.kesesuaian += (W.lokasi * W.kesesuaian) / rest;
    W.lokasi = 0;
  }

  const eligible: RecommendationItem[] = [];
  const ineligible: RecommendationItem[] = [];

  rows.forEach((r, k) => {
    const { f, t, viaWildcard } = r;
    const blockers: string[] = [];
    const notes: string[] = [];
    const reasons: string[] = [];

    // 1. Usia (keras) + peringatan mendekati batas
    if (profile.usia !== null) {
      const [minU, maxU] = f.u;
      if (maxU !== null && profile.usia > maxU) blockers.push(`Usia maks. ${maxU} th`);
      else if (minU !== null && profile.usia < minU) blockers.push(`Usia min. ${minU} th`);
      else if (maxU !== null && maxU - profile.usia <= 1) notes.push(`Usia mendekati batas maks. ${maxU} th`);
    } else if (f.u[1] !== null && f.u[1] < 35) {
      notes.push(`Batas usia maks. ${f.u[1]} th`);
    }

    // 2. STR
    if (f.s === 1) {
      if (profile.punyaStr === false) blockers.push("Wajib memiliki STR");
      else if (profile.punyaStr === null) notes.push("Wajib STR aktif");
      else reasons.push("Syarat STR terpenuhi");
    }

    // 3. Jalur khusus
    const jalur = JALUR[f.jf];
    if (jalur) {
      const ok = jalur.ok(profile);
      if (ok === false) blockers.push(jalur.fail(profile));
      else if (ok === null) notes.push("Pastikan akreditasi PT & prodi A/Unggul");
    }

    // 4. Syarat wajib presisi
    let unknown = 0;
    for (const id of t.wajib) {
      const c = cekSyarat(id, profile);
      if (!c) continue;
      if (c.ok === false) blockers.push(c.fail);
      else if (c.ok === null) {
        notes.push(c.unknown);
        if (id !== "rapor" && id !== "skck") unknown++;
      } else if (c.pass && reasons.length < 2) reasons.push(c.pass);
    }

    // 5. Preferensi tegas
    if (profile.penempatan && f.lt !== profile.penempatan) blockers.push(`Penempatan ${f.lt === "pusat" ? "kantor pusat" : f.lt === "regional" ? "regional" : "daerah"}`);
    const diDomisili = domIdx >= 0 && f.pv.includes(domIdx);
    if (domIdx >= 0 && profile.lokasiMode === "hanya" && !diDomisili) blockers.push("Di luar provinsi domisili");
    if (profile.gajiMin > 0 && r.gajiMax > 0 && r.gajiMax < profile.gajiMin) blockers.push(`Gaji maks. ${rp(r.gajiMax)} < ekspektasi`);

    // --- Skor komponen (0..1) ---
    const peluang = pPeluang[k];
    const gaji = r.gaji > 0 ? pGaji[k] : 0.25;
    const bonusSert = t.opsional.filter((id) => profile.sertifikat.includes(id));
    let kesesuaian = viaWildcard ? 0.4 : 0.7 + 0.3 / Math.sqrt(Math.max(1, f.p.length));
    if (bonusSert.length) kesesuaian = Math.min(1, kesesuaian + 0.15);
    if (jalur && jalur.ok(profile) === true) kesesuaian = Math.min(1, kesesuaian + 0.1);
    const lokasi = domIdx < 0 ? null : diDomisili ? 1 : f.lt === "pusat" ? 0.45 : 0.2;

    let raw = peluang * W.peluang + gaji * W.gaji + kesesuaian * W.kesesuaian + (lokasi ?? 0) * W.lokasi;
    raw -= unknown * 0.04; // keyakinan berkurang bila ada syarat yang belum dipastikan
    const score = Math.max(1, Math.min(99, Math.round(raw * 100)));

    // --- Alasan yang spesifik & terukur ---
    if (jalur && jalur.ok(profile) === true) reasons.unshift(`Jalur ${jalur.label}: pesaing jauh lebih sedikit`);
    if (!viaWildcard && f.p.length <= 3) reasons.push(f.p.length === 1 ? "Eksklusif hanya untuk prodimu" : `Hanya ${f.p.length} prodi pesaing`);
    if (diDomisili && profile.domisiliSlug) reasons.push("Ada penempatan di provinsi domisilimu");
    if (pKuota[k] >= 0.9 && f.n > 1) reasons.push(`Kuota ${f.n.toLocaleString("id-ID")}, 10% terbesar`);
    if (r.gaji > 0 && pGaji[k] >= 0.8) reasons.push(`Gaji 20% tertinggi (hingga ${rp(r.gajiMax)})`);
    if (bonusSert.length) reasons.push(`Sertifikat ${SERT_LABEL.get(bonusSert[0])} jadi nilai tambah`);
    if (viaWildcard) reasons.push("Terbuka untuk semua jurusan sejenjang");
    if (!reasons.length) reasons.push("Memenuhi syarat profilmu");

    const item: RecommendationItem = {
      formasi: f,
      idx: r.idx,
      score,
      tier: score >= 70 ? "Sangat cocok" : score >= 50 ? "Cocok" : "Alternatif",
      viaWildcard,
      reasons: [...new Set(reasons)].slice(0, 3),
      notes: [...new Set(notes)].slice(0, 3),
      blockers,
      breakdown: {
        peluang: Math.round(peluang * 100),
        gaji: Math.round(gaji * 100),
        kesesuaian: Math.round(kesesuaian * 100),
        lokasi: lokasi === null ? null : Math.round(lokasi * 100),
      },
    };
    (blockers.length ? ineligible : eligible).push(item);
  });

  eligible.sort((a, b) => b.score - a.score || b.formasi.n - a.formasi.n);
  ineligible.sort((a, b) => a.blockers.length - b.blockers.length || b.score - a.score);
  return { eligible, ineligible };
}
