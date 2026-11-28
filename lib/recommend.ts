import type { FormasiLite, PenempatanTipe, SearchIndexFile } from "./search-config";

export type Prioritas = "seimbang" | "peluang" | "gaji";
export type ToeflType = "tidak" | "itp" | "ibt" | "ielts" | "toeic";

export type UserProfile = {
  prodiSlug: string;
  usia: number | null;
  prioritas: Prioritas;
  penempatan: "" | PenempatanTipe;
  provinsiSlug: string;
  punyaStr: boolean | null; // null = tidak relevan / belum dijawab
  toefl: ToeflType;
  belumMenikah: boolean | null;
  siapFisik: boolean | null; // tinggi badan / BMI
  tidakButaWarna: boolean | null;
  punyaBelaDiri: boolean | null;
  cumLaude: boolean;
  disabilitas: boolean;
  papua: boolean;
};

/** Pertanyaan apa saja yang relevan untuk prodi yang dipilih pelamar (berdasarkan data nyata formasi). */
export type AdaptiveQuestions = {
  totalDirect: number;
  totalWildcard: number;
  askStr: boolean;
  askToefl: boolean;
  askBelumMenikah: boolean;
  askFisik: boolean;
  askButaWarna: boolean;
  askBelaDiri: boolean;
  askCumLaude: boolean;
  askDisabilitas: boolean;
  askPapua: boolean;
  availableProvinsi: { slug: string; nama: string }[];
};

export type RecommendationItem = {
  formasi: FormasiLite;
  idx: number;
  score: number; // 0-100
  viaWildcard: boolean;
  reasons: string[];
  blockers: string[]; // kosong = memenuhi syarat!
};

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

/** Deteksi otomatis pertanyaan mana yang perlu dimunculkan untuk jurusan ini. */
export function detectAdaptiveQuestions(data: SearchIndexFile, prodiSlug: string): AdaptiveQuestions {
  const { direct, wildcard } = candidateIndicesForProdi(data, prodiSlug);
  const all = [...direct, ...wildcard].map((i) => data.formasi[i]);
  const hasRq = (id: string) => all.some((f) => (f.rq ?? []).includes(id));
  const provSet = new Set<number>();
  for (const f of all) for (const p of f.pv) provSet.add(p);
  const availableProvinsi = [...provSet]
    .map((i) => ({ slug: data.provinsi[i][0], nama: data.provinsi[i][1] }))
    .sort((a, b) => a.nama.localeCompare(b.nama));

  return {
    totalDirect: direct.length,
    totalWildcard: wildcard.length,
    askStr: all.some((f) => f.s === 1),
    askToefl: hasRq("bahasa"),
    askBelumMenikah: hasRq("belum-menikah"),
    askFisik: hasRq("tinggi-badan"),
    askButaWarna: hasRq("buta-warna"),
    askBelaDiri: hasRq("bela-diri"),
    askCumLaude: all.some((f) => f.jf === "LULUSAN TERBAIK"),
    askDisabilitas: all.some((f) => f.d === 1),
    askPapua: all.some((f) => f.jf === "PUTRA/PUTRI PAPUA"),
    availableProvinsi,
  };
}

export function recommendFormasi(
  data: SearchIndexFile,
  profile: UserProfile,
): { eligible: RecommendationItem[]; ineligible: RecommendationItem[] } {
  const { direct, wildcard } = candidateIndicesForProdi(data, profile.prodiSlug);
  const pool: { idx: number; viaWildcard: boolean }[] = [
    ...direct.map((idx) => ({ idx, viaWildcard: false })),
    ...wildcard.map((idx) => ({ idx, viaWildcard: true })),
  ];
  if (!pool.length) return { eligible: [], ineligible: [] };

  const provIdx = profile.provinsiSlug ? data.provinsi.findIndex((p) => p[0] === profile.provinsiSlug) : -1;

  const maxKuota = Math.max(1, ...pool.map(({ idx }) => data.formasi[idx].n));
  const maxGaji = Math.max(1, ...pool.map(({ idx }) => data.formasi[idx].g[1] ?? data.formasi[idx].g[0] ?? 0));

  const eligible: RecommendationItem[] = [];
  const ineligible: RecommendationItem[] = [];

  for (const { idx, viaWildcard } of pool) {
    const f = data.formasi[idx];
    const rq = f.rq ?? [];
    const blockers: string[] = [];
    const reasons: string[] = [];

    // 1. Cek kelayakan wajib (hard blockers agar anti-TMS)
    if (profile.usia !== null) {
      const [minU, maxU] = f.u;
      if (maxU !== null && profile.usia > maxU) blockers.push(`Usia maks. ${maxU} th`);
      else if (minU !== null && profile.usia < minU) blockers.push(`Usia min. ${minU} th`);
    }

    if (f.s === 1 && profile.punyaStr === false) {
      blockers.push("Wajib memiliki STR");
    }

    if (rq.includes("bahasa") && profile.toefl === "tidak") {
      blockers.push("Wajib sertifikat bahasa (TOEFL/IELTS)");
    }

    if (rq.includes("belum-menikah") && profile.belumMenikah === false) {
      blockers.push("Syarat belum pernah menikah");
    }

    if (rq.includes("tinggi-badan") && profile.siapFisik === false) {
      blockers.push("Syarat tinggi badan / BMI");
    }

    if (rq.includes("buta-warna") && profile.tidakButaWarna === false) {
      blockers.push("Syarat tidak buta warna");
    }

    if (rq.includes("bela-diri") && profile.punyaBelaDiri === false) {
      blockers.push("Wajib sertifikat bela diri");
    }

    // Jalur formasi khusus
    if (f.jf === "LULUSAN TERBAIK" && !profile.cumLaude) {
      blockers.push("Khusus Lulusan Terbaik (Cum Laude)");
    }
    if (f.jf === "PENYANDANG DISABILITAS" && !profile.disabilitas) {
      blockers.push("Khusus Penyandang Disabilitas");
    }
    if (f.jf === "PUTRA/PUTRI PAPUA" && !profile.papua) {
      blockers.push("Khusus Putra/Putri Papua");
    }

    // Preferensi lokasi (soft filter / hard filter jika user eksplisit memilih)
    if (profile.penempatan && f.lt !== profile.penempatan) {
      blockers.push(`Penempatan ${f.lt === "pusat" ? "Kantor Pusat" : f.lt === "regional" ? "Regional" : "Daerah"}`);
    }
    if (provIdx >= 0 && !f.pv.includes(provIdx)) {
      blockers.push("Di luar provinsi pilihan");
    }

    // 2. Hitung skor rekomendasi (0-100)
    const kuotaScore = Math.log1p(f.n) / Math.log1p(maxKuota); // 0..1
    const prodiCount = Math.max(1, f.p.length);
    const exclusivityScore = viaWildcard ? 0.15 : Math.min(1, 1 / Math.sqrt(prodiCount)); // makin sedikit prodi pesaing makin tinggi
    const gajiVal = f.g[1] ?? f.g[0] ?? 0;
    const gajiScore = gajiVal > 0 ? gajiVal / maxGaji : 0.3;

    let raw = 0;
    if (profile.prioritas === "peluang") {
      raw = kuotaScore * 0.5 + exclusivityScore * 0.4 + gajiScore * 0.1;
    } else if (profile.prioritas === "gaji") {
      raw = gajiScore * 0.6 + kuotaScore * 0.25 + exclusivityScore * 0.15;
    } else {
      raw = kuotaScore * 0.35 + exclusivityScore * 0.3 + gajiScore * 0.35;
    }

    // Bonus jalur khusus bila pelamar memang memenuhi (persaingan biasanya lebih sedikit)
    if (f.jf === "LULUSAN TERBAIK" && profile.cumLaude) {
      raw += 0.12;
      reasons.push("Jalur khusus Cum Laude (saingan lebih sedikit)");
    }
    if (f.jf === "PENYANDANG DISABILITAS" && profile.disabilitas) {
      raw += 0.12;
      reasons.push("Jalur khusus Disabilitas");
    }
    if (f.jf === "PUTRA/PUTRI PAPUA" && profile.papua) {
      raw += 0.12;
      reasons.push("Jalur khusus Putra/Putri Papua");
    }

    if (!viaWildcard && prodiCount <= 3) {
      reasons.push(prodiCount === 1 ? "Eksklusif hanya 1 prodi" : `Hanya ${prodiCount} prodi pesaing`);
    }
    if (f.n >= 10) reasons.push(`Kuota besar (${f.n.toLocaleString("id-ID")} kursi)`);
    if (gajiVal >= 10_000_000) reasons.push(`Penghasilan tinggi (hingga Rp ${(gajiVal / 1_000_000).toFixed(0)} jt)`);
    if (f.s === 1 && profile.punyaStr) reasons.push("Sesuai syarat STR");
    if (rq.includes("bahasa") && profile.toefl !== "tidak") reasons.push("Sesuai syarat TOEFL/IELTS");
    if (viaWildcard) reasons.push("Terbuka untuk semua jurusan di jenjang ini");
    if (reasons.length === 0) reasons.push("Memenuhi semua syarat profil Anda");

    const score = Math.max(15, Math.min(99, Math.round(raw * 100)));
    const item: RecommendationItem = { formasi: f, idx, score, viaWildcard, reasons: reasons.slice(0, 3), blockers };

    if (blockers.length === 0) eligible.push(item);
    else ineligible.push(item);
  }

  eligible.sort((a, b) => Number(a.viaWildcard) - Number(b.viaWildcard) || b.score - a.score || b.formasi.n - a.formasi.n);
  ineligible.sort((a, b) => a.blockers.length - b.blockers.length || b.formasi.n - a.formasi.n);
  return { eligible, ineligible };
}
