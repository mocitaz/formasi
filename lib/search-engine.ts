import { findSimilarProdi } from "./similar-prodi";
import MiniSearch, { type SearchResult } from "minisearch";
import aliasJson from "@/data/alias.json";
import pelamarData from "@/data/pelamar.json";
import { resolveProvinsiFromLokasi } from "./lokasi-provinsi";
import { MINISEARCH_OPTIONS, TYPE_BOOST, type EntityDoc, type EntityType, type FormasiLite, type PenempatanTipe, type SearchIndexFile } from "./search-config";
import type { Jenjang } from "./types";

/* ------------------------------------------------------------------ */
/* Parser kueri                                                        */
/* ------------------------------------------------------------------ */

const JENJANG_TOKENS: Record<string, Jenjang> = {
  s1: "S-1",
  "s-1": "S-1",
  sarjana: "S-1",
  s2: "S-2",
  "s-2": "S-2",
  magister: "S-2",
  s3: "S-3",
  "s-3": "S-3",
  d3: "D-III",
  "d-3": "D-III",
  diii: "D-III",
  "d-iii": "D-III",
  d4: "D-IV",
  "d-4": "D-IV",
  div: "D-IV",
  "d-iv": "D-IV",
  sma: "SLTA",
  smk: "SLTA",
  slta: "SLTA",
  smu: "SLTA",
  profesi: "PROFESI",
};

/** Istilah yang diganti penuh oleh targetnya: "sipir" tidak boleh ikut dicari apa adanya karena mirip "sipil". */
const ALIAS_GANTI = new Set<string>(aliasJson._ganti);
const ALIAS = Object.fromEntries(Object.entries(aliasJson).filter(([k]) => !k.startsWith("_"))) as Record<string, string[]>;

export type ParsedQuery = { raw: string; jenjang: Jenjang[]; text: string; variants: string[] };

export function parseQuery(q: string): ParsedQuery {
  const raw = q.trim();
  let s = ` ${raw.toLowerCase().replace(/[’`]/g, "'")} `;
  // Semua tulisan jenjang disamakan dulu: "s 1", "s.1", "S1-Informatika", "s1informatika", "D.III", "d iv", "diploma 3", "strata 1"
  s = s
    .replace(/(^|[^a-z0-9])(?:strata|s)[\s.-]*([123])(?![0-9])[.,:-]*/g, "$1s$2 ")
    .replace(/(^|[^a-z0-9])(?:diploma|d)[\s.-]*(?:iii(?![a-z0-9])|3(?![0-9]))[.,:-]*/g, "$1d3 ")
    .replace(/(^|[^a-z0-9])(?:diploma|d)[\s.-]*(?:iv(?![a-z0-9])|4(?![0-9]))[.,:-]*/g, "$1d4 ");
  const tokens = s
    .split(/\s+/)
    // "sma/smk", "SLTA/SMA", "s1/d4": pecah hanya bila bagiannya memang jenjang, agar nama prodi bergaris miring tetap utuh
    .flatMap((t) => (t.includes("/") && t.split("/").some((x) => JENJANG_TOKENS[x]) ? t.split("/") : [t]))
    .filter((t) => /[a-z0-9]/.test(t));
  const jenjang = new Set<Jenjang>();
  const rest: string[] = [];
  for (const t of tokens) {
    const j = JENJANG_TOKENS[t];
    if (j) jenjang.add(j);
    else rest.push(t);
  }
  // "SLTA/SMA sederajat": kata "sederajat" hanya keterangan jenjang
  const text = (jenjang.has("SLTA") ? rest.filter((t) => t !== "sederajat") : rest).join(" ");
  const variants = expandAlias(text);
  return { raw, jenjang: [...jenjang], text, variants };
}

/** Kembangkan istilah awam ("it", "akutansi") menjadi kata kunci prodi. */
export function expandAlias(text: string): string[] {
  if (!text) return [];
  const exact = ALIAS[text];
  if (exact) return [...new Set(ALIAS_GANTI.has(text) ? exact : [text, ...exact])];
  const tokens = text.split(" ");
  if (tokens.some((t) => ALIAS[t])) {
    const out = new Set<string>(tokens.some((t) => ALIAS_GANTI.has(t)) ? [] : [text]);
    // ganti tiap token alias dengan target-targetnya
    let acc: string[] = [""];
    for (const t of tokens) {
      const opts = ALIAS[t] ? (ALIAS_GANTI.has(t) ? ALIAS[t] : [t, ...ALIAS[t]]) : [t];
      acc = acc.flatMap((a) => opts.map((o) => (a ? `${a} ${o}` : o))).slice(0, 12);
    }
    acc.forEach((a) => out.add(a));
    return [...out];
  }
  return [text];
}

/* ------------------------------------------------------------------ */
/* Engine                                                              */
/* ------------------------------------------------------------------ */

export type UnitKerja = { slug: string; label: string };

const UPPER_ACRONYMS = new Set([
  "RI",
  "BKKBN",
  "UIN",
  "IAIN",
  "STAIN",
  "BSSN",
  "BPS",
  "BPK",
  "BPKP",
  "BGN",
  "SDM",
  "UPT",
  "TI",
  "IT",
  "RS",
  "RSUD",
  "RSUP",
  "RSPTN",
  "DJBC",
  "DJP",
  "DJKN",
  "DJPB",
  "DJPK",
  "DJSPSK",
  "SETJEN",
  "ITJEN",
  "BATII",
  "CHU",
  "CHG",
  "PSTI",
  "PDDI",
  "DKI",
  "DIY",
  "NTB",
  "NTT",
  "NKRI",
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
]);
const LOWER_CONJ = new Set(["dan", "atau", "di", "ke", "dari", "pada", "untuk", "yang"]);

function formatUnitLabel(raw: string): string {
  const letters = raw.replace(/[^a-zA-Z]/g, "");
  if (letters.length < 4 || raw !== raw.toUpperCase()) return raw;
  return raw
    .split(/\s+/)
    .map((word, idx) => {
      const m = word.match(/^([^a-zA-Z0-9]*)([a-zA-Z0-9]+)([^a-zA-Z0-9]*)$/);
      if (!m) return word;
      const [, pre, core, post] = m;
      if (UPPER_ACRONYMS.has(core)) return `${pre}${core}${post}`;
      const low = core.toLowerCase();
      if (idx > 0 && LOWER_CONJ.has(low)) return `${pre}${low}${post}`;
      return `${pre}${low.charAt(0).toUpperCase()}${low.slice(1)}${post}`;
    })
    .join(" ");
}

function slugifyUnit(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Ekstrak unit kerja Eselon I / Direktorat / Biro / Universitas / Kanwil
 * dari string lokasi penempatan SSCASN.
 */
export function extractUnitKerja(lokasi: string, instansiNama: string): UnitKerja {
  const raw = lokasi.trim();
  const parts = raw
    .split(/\s*\|\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
  const normInst = instansiNama.trim().toLowerCase().replace(/\s+/g, " ");
  let seg = parts[0] ?? raw;
  for (const p of parts) {
    if (/^\d+$/.test(p)) continue;
    if (p.toLowerCase().replace(/\s+/g, " ") === normInst) continue;
    seg = p;
    break;
  }
  if (seg.toLowerCase().startsWith(`${normInst} - `)) {
    seg = seg.slice(instansiNama.trim().length + 3).trim();
  }
  seg = seg.replace(/-\d+$/, "").trim();
  const label = formatUnitLabel(seg || raw);
  return { slug: slugifyUnit(label) || "umum", label };
}

export type Engine = {
  data: SearchIndexFile;
  ms: MiniSearch<EntityDoc>;
  prodiBySlug: Map<string, number>;
  instansiBySlug: Map<string, number>;
  provinsiBySlug: Map<string, number>;
  formasiJenjang: Set<Jenjang>[];
  formasiUnit: UnitKerja[];
  /** Indeks provinsi per formasi (diperkaya dari lokasi penempatan bila pv dari index kosong). */
  formasiProvinsi: number[][];
  /** Rasio pelamar BKN per instansi (indeks sejajar data.instansi). Null bila instansi belum ada di data BKN. */
  instansiRasio: (number | null)[];
};

function normInstansiKey(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function createEngine(data: SearchIndexFile): Engine {
  const ms = MiniSearch.loadJS<EntityDoc>(data.index as Parameters<typeof MiniSearch.loadJS>[0], MINISEARCH_OPTIONS);
  const formasiJenjang = data.formasi.map((f) => {
    const s = new Set<Jenjang>(f.w);
    for (const p of f.p) s.add(data.prodi[p][2]);
    return s;
  });
  const formasiUnit = data.formasi.map((f) => extractUnitKerja(f.l, data.instansi[f.i]?.[1] ?? ""));
  const provByNama = new Map(data.provinsi.map((p, i) => [p[1], i]));
  const formasiProvinsi = data.formasi.map((f) => {
    if (f.pv.length > 1) return f.pv;
    const hit = resolveProvinsiFromLokasi(f.l);
    if (!hit) return f.pv;
    const pi = provByNama.get(hit);
    return pi !== undefined ? [pi] : f.pv;
  });

  // Hitung rasio pelamar BKN per instansi (pelamar / total kuota instansi)
  const kuotaByInst = new Array<number>(data.instansi.length).fill(0);
  for (const f of data.formasi) kuotaByInst[f.i] = (kuotaByInst[f.i] ?? 0) + f.n;
  const pelamarByNama = new Map<string, number>();
  for (const row of pelamarData.instansi) {
    pelamarByNama.set(normInstansiKey(row.nama), row.pelamar);
  }
  const instansiRasio: (number | null)[] = data.instansi.map(([, nama], idx) => {
    const pel = pelamarByNama.get(normInstansiKey(nama));
    const kuota = kuotaByInst[idx] ?? 0;
    if (pel == null || kuota <= 0) return null;
    return pel / kuota;
  });

  return {
    data,
    ms,
    prodiBySlug: new Map(data.prodi.map((p, i) => [p[0], i])),
    instansiBySlug: new Map(data.instansi.map((p, i) => [p[0], i])),
    provinsiBySlug: new Map(data.provinsi.map((p, i) => [p[0], i])),
    formasiJenjang,
    formasiUnit,
    formasiProvinsi,
    instansiRasio,
  };
}

export type EntityHit = EntityDoc & { score: number };

function runMs(engine: Engine, text: string, combineWith: "AND" | "OR"): EntityHit[] {
  if (!text) return [];
  const res = engine.ms.search(text, {
    prefix: (term) => term.length >= 2,
    fuzzy: (term) => (term.length >= 5 ? 0.2 : false),
    weights: { fuzzy: 0.3, prefix: 0.4 },
    combineWith,
    boostDocument: (_id, _term, stored) => TYPE_BOOST[(stored?.t as EntityType) ?? "lokasi"],
  });
  return res.map((r: SearchResult) => ({ ...(r as unknown as EntityDoc), id: String(r.id), score: r.score }));
}

/** Nama prodi tanpa awalan jenjang (untuk cek kecocokan persis seperti "informatika" vs "teknik informatika"). */
function prodiNamaKey(label: string): string {
  return label
    .toLowerCase()
    .replace(/^(?:s-[123]|d-(?:i|ii|iii|iv)|profesi|dokter|spesialis|subspesialis)\s+/, "")
    .replace(/['’`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export type SimilarProdi = { slug: string; label: string; formasi: number };

/**
 * Prodi sejenjang yang namanya mirip dengan yang dicari, mis. "D-IV Kebidanan" dan "D-IV Ilmu Kebidanan".
 * Targetnya jurusan yang difilter, atau kueri yang menyebut jenjang dan nama prodi ("s1 hukum").
 */
export function similarProdi(engine: Engine, outcome: SearchOutcome, selected: string[] = [], limit = 6) {
  const { data } = engine;
  let targets = selected;
  if (!targets.length) {
    const { jenjang, text } = outcome.parsed;
    const kata = text.split(" ").filter(Boolean);
    // Kata di luar nama prodi (mis. kota) membuat kueri tidak diperlakukan sebagai pencarian prodi
    const prodiOnly = jenjang.length > 0 && outcome.hits.length > 0 && outcome.hits.every(
      (h) => h.t === "jurusan" && kata.every((k) => h.label.toLowerCase().includes(k)),
    );
    targets = prodiOnly ? outcome.hits.slice(0, 3).map((h) => h.slug) : [];
  }
  if (!targets.length) return { targets, items: [] as SimilarProdi[] };

  const count = new Array<number>(data.prodi.length).fill(0);
  const kuota = new Array<number>(data.prodi.length).fill(0);
  for (const f of data.formasi) {
    for (const p of f.p) {
      count[p] += 1;
      kuota[p] += f.n;
    }
  }
  const all = data.prodi.map(([slug, label, jenjang], i) => ({
    slug, label, jenjang, nama: prodiNamaKey(label).toUpperCase(), totalKuota: kuota[i], formasi: count[i],
  }));
  const found = new Map<string, SimilarProdi>();
  for (const slug of targets) {
    const target = all[engine.prodiBySlug.get(slug) ?? -1];
    if (!target) continue;
    // Jenjang lain tidak relevan dengan ijazah yang dicari
    const sejenjang = all.filter((p) => p.jenjang === target.jenjang && !targets.includes(p.slug));
    for (const p of findSimilarProdi(sejenjang, target, limit)) found.set(p.slug, { slug: p.slug, label: p.label, formasi: p.formasi });
  }
  return { targets, items: [...found.values()].slice(0, limit) };
}

/**
 * Skor kecocokan teks untuk saran & dropdown: sama persis > awalan > kata utuh > potongan kata.
 * Varian alias sedikit di bawah kueri asli.
 */
export function scoreText(haystackLower: string, variants: string[]): number {
  let best = 0;
  variants.forEach((v, vi) => {
    if (!v) return;
    let s = 0;
    const idx = haystackLower.indexOf(v);
    if (haystackLower === v) s = 100;
    else if (idx === 0) s = 80;
    else if (idx > 0) {
      const awalKata = /[^a-z0-9]/.test(haystackLower[idx - 1]);
      const akhirKata = idx + v.length === haystackLower.length || /[^a-z0-9]/.test(haystackLower[idx + v.length]);
      s = awalKata ? (akhirKata ? 65 : 60) : 40;
    } else {
      const tokens = v.split(" ").filter((t) => t.length >= 2);
      if (tokens.length > 1 && tokens.every((t) => haystackLower.includes(t))) s = 50;
    }
    best = Math.max(best, vi === 0 ? s : s * 0.97);
  });
  return best;
}

/**
 * Skor prodi terhadap kueri bebas ("s1 informatika", "D.III Akuntansi"); 0 berarti tidak cocok.
 * Jenjang dibandingkan terpisah dari nama, jadi "s1 informatika" menaruh S-1 Informatika di atas S-1 Teknik Informatika.
 */
export function scoreProdi(parsed: ParsedQuery, prodi: { label: string; jenjang: Jenjang; varian?: string[] }): number {
  if (parsed.jenjang.length && !parsed.jenjang.includes(prodi.jenjang)) return 0;
  if (!parsed.text) return parsed.jenjang.length ? 50 : 0;
  const utama = scoreText(prodiNamaKey(prodi.label), parsed.variants);
  if (utama || !prodi.varian?.length) return utama;
  return Math.min(40, Math.max(...prodi.varian.map((v) => scoreText(prodiNamaKey(v), parsed.variants))));
}

/** Cari entitas untuk semua varian alias, ambil skor tertinggi per entitas. */
export function searchEntities(
  engine: Engine,
  parsed: ParsedQuery,
  combineWith: "AND" | "OR" = "AND",
  opts: { exactJurusan?: boolean } = {},
): EntityHit[] {
  const best = new Map<string, EntityHit>();
  const exactTargets = new Set(parsed.variants.map((v) => v.replace(/['’`]/g, "").replace(/\s+/g, " ").trim()));
  const isExactJurusan = (h: EntityHit) => h.t === "jurusan" && exactTargets.has(prodiNamaKey(h.label));
  parsed.variants.forEach((v, vi) => {
    const penalty = vi === 0 ? 1 : 0.9; // kueri asli sedikit diutamakan
    const nTerms = Math.max(1, v.split(" ").filter(Boolean).length); // skor MiniSearch dijumlah per kata
    for (const h of runMs(engine, v, combineWith)) {
      const score = (h.score / nTerms) * penalty;
      const cur = best.get(h.id);
      if (!cur || cur.score < score) best.set(h.id, { ...h, score });
    }
  });
  let hits = [...best.values()];
  if (parsed.jenjang.length) hits = hits.filter((h) => h.t !== "jurusan" || (h.jenjang && parsed.jenjang.includes(h.jenjang)));
  // Jika pengguna mengetik nama prodi persis (mis. "informatika", "s1 informatika", "s1 hukum"),
  // jangan campurkan prodi lain ("teknik informatika", "ilmu hukum") ke hasil formasi.
  if (opts.exactJurusan && combineWith === "AND") {
    const exactJur = hits.filter(isExactJurusan);
    if (exactJur.length) {
      hits = parsed.jenjang.length ? exactJur : [...exactJur, ...hits.filter((h) => h.t !== "jurusan")];
    }
  }
  hits.sort((a, b) => Number(isExactJurusan(b)) - Number(isExactJurusan(a)) || b.score - a.score || b.kuota - a.kuota);
  if (!hits.length) return hits;
  const top = hits[0].score;
  // Ambang per tipe (relatif ke skor terbaik tipe itu) + ambang global longgar,
  // supaya "hukum" tetap memunculkan jabatan "Analis Hukum" walau jurusan skornya lebih tinggi.
  const topByType: Partial<Record<EntityType, number>> = {};
  for (const h of hits) topByType[h.t] = Math.max(topByType[h.t] ?? 0, h.score);
  const caps: Record<EntityType, number> = { jurusan: 40, jabatan: 12, instansi: 4, lokasi: 12 };
  const used: Record<EntityType, number> = { jurusan: 0, jabatan: 0, instansi: 0, lokasi: 0 };
  return hits.filter((h) => {
    if (!isExactJurusan(h) && (h.score < top * 0.12 || h.score < topByType[h.t]! * 0.33)) return false;
    if (used[h.t] >= caps[h.t]) return false;
    used[h.t]++;
    return true;
  });
}

export type Suggestions = Record<EntityType, EntityHit[]>;

export function suggest(engine: Engine, q: string, perGroup = 5): Suggestions {
  const parsed = parseQuery(q);
  const out: Suggestions = { jurusan: [], jabatan: [], instansi: [], lokasi: [] };
  let hits = searchEntities(engine, parsed);
  if (!hits.length && parsed.text.includes(" ")) hits = searchEntities(engine, parsed, "OR");
  if (!parsed.text && parsed.jenjang.length) {
    // hanya jenjang: tampilkan prodi terbanyak di jenjang itu
    hits = engine.data.prodi
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => parsed.jenjang.includes(p[2]))
      .map(({ p }) => engine.ms.getStoredFields(`jurusan:${p[0]}`) as unknown as EntityDoc)
      .filter(Boolean)
      .sort((a, b) => b.kuota - a.kuota)
      .map((d) => ({ ...d, id: `jurusan:${d.slug}`, score: 1 }));
  }
  for (const h of hits) if (out[h.t].length < perGroup) out[h.t].push(h);
  return out;
}

/* ------------------------------------------------------------------ */
/* Hasil formasi                                                       */
/* ------------------------------------------------------------------ */

export type Match = {
  idx: number;
  score: number;
  matchedProdi: Set<number>;
  viaWildcard: boolean; // hanya cocok lewat "SEMUA JURUSAN"
  viaJobdesc?: boolean; // cocok lewat kata kunci uraian tugas
};

export type ExcludeSyaratKey = "toefl" | "tinggi" | "menikah" | "butawarna";

export const EXCLUDE_SYARAT_OPTS: { key: ExcludeSyaratKey; label: string }[] = [
  { key: "toefl", label: "Tanpa TOEFL/IELTS" },
  { key: "tinggi", label: "Tanpa syarat tinggi" },
  { key: "menikah", label: "Boleh sudah menikah" },
  { key: "butawarna", label: "Tanpa cek buta warna" },
];

export function hasSyaratBlock(f: FormasiLite, key: ExcludeSyaratKey): boolean {
  const src = f.rw ?? f.rq ?? [];
  if (key === "toefl") return src.some((id) => id === "toefl-550" || id === "toefl-500" || id === "bahasa-inggris" || id === "bahasa");
  if (key === "tinggi") return src.includes("tinggi-badan");
  if (key === "menikah") return src.includes("belum-menikah");
  if (key === "butawarna") return src.includes("buta-warna");
  return false;
}

export type PeluangKey = "longgar" | "sedang" | "ketat" | "sangat-ketat";

export const PELUANG_OPTS: { key: PeluangKey; label: string; shortLabel: string }[] = [
  { key: "longgar", label: "Longgar · Peluang besar (<1:15)", shortLabel: "Longgar (<1:15)" },
  { key: "sedang", label: "Sedang (1:15 – 1:40)", shortLabel: "Sedang" },
  { key: "ketat", label: "Ketat (1:40 – 1:80)", shortLabel: "Ketat" },
  { key: "sangat-ketat", label: "Sangat ketat (≥1:80)", shortLabel: "Sangat ketat" },
];

export function peluangBucket(rasio: number | null | undefined): PeluangKey | null {
  if (rasio == null || !Number.isFinite(rasio)) return null;
  if (rasio < 15) return "longgar";
  if (rasio < 40) return "sedang";
  if (rasio < 80) return "ketat";
  return "sangat-ketat";
}

export type Filters = {
  /** Satu atau lebih slug jurusan (multi-filter OR). */
  jurusan?: string[];
  jabatan?: string;
  jenjang?: string;
  peluang?: PeluangKey;
  instansi?: string;
  unit?: string;
  lokasi?: string;
  penempatan?: PenempatanTipe;
  pengadaan?: string;
  jenis?: string;
  str?: "ya" | "tidak";
  disabilitas?: "ya";
  bebas?: ExcludeSyaratKey[];
  gaji?: number;
  usia?: number;
  ipk?: number;
};

function formasiFromEntities(engine: Engine, hits: EntityHit[], jenjangQ: Jenjang[]): Map<number, Match> {
  const { data } = engine;
  const out = new Map<number, Match>();
  const add = (idx: number, score: number, prodi?: number, wildcard = false) => {
    let m = out.get(idx);
    if (!m) {
      m = { idx, score, matchedProdi: new Set(), viaWildcard: wildcard };
      out.set(idx, m);
    }
    if (!wildcard) {
      if (m.viaWildcard) m.score = score;
      m.viaWildcard = false;
      m.score = Math.max(m.score, score);
    }
    if (prodi !== undefined) m.matchedProdi.add(prodi);
  };

  const prodiHits = new Map<number, number>(); // prodiIdx -> score
  const wildcardJenjang = new Map<Jenjang, number>();
  for (const h of hits) {
    if (h.t === "jurusan") {
      const pi = engine.prodiBySlug.get(h.slug);
      if (pi === undefined) continue;
      prodiHits.set(pi, h.score);
      const j = data.prodi[pi][2];
      wildcardJenjang.set(j, Math.max(wildcardJenjang.get(j) ?? 0, h.score * 0.5));
    }
  }
  for (const j of jenjangQ) if (!wildcardJenjang.has(j)) wildcardJenjang.set(j, 0.1);

  data.formasi.forEach((f, idx) => {
    for (const p of f.p) {
      const s = prodiHits.get(p);
      if (s !== undefined) add(idx, s, p);
    }
  });

  for (const h of hits) {
    if (h.t === "jurusan") continue;
    data.formasi.forEach((f, idx) => {
      let ok = false;
      if (h.t === "jabatan") ok = f.js === h.slug;
      else if (h.t === "instansi") ok = data.instansi[f.i][0] === h.slug;
      else if (h.t === "lokasi") {
        const pv = engine.provinsiBySlug.get(h.slug);
        ok = f.ls === h.slug || (pv !== undefined && engine.formasiProvinsi[idx].includes(pv));
      }
      if (ok && (!jenjangQ.length || jenjangQ.some((j) => engine.formasiJenjang[idx].has(j)))) add(idx, h.score);
    });
  }

  if (prodiHits.size || jenjangQ.length) {
    data.formasi.forEach((f, idx) => {
      if (out.has(idx)) return;
      for (const j of f.w) {
        const s = wildcardJenjang.get(j);
        if (s !== undefined) {
          add(idx, s, undefined, true);
          break;
        }
      }
    });
  }
  return out;
}

/** Semua formasi yang cocok dengan kueri bebas (belum difilter). */
export type SearchOutcome = { matches: Map<number, Match>; parsed: ParsedQuery; hits: EntityHit[]; partial: boolean; /** Kata yang tidak dipakai karena tidak ada formasi yang cocok dengannya. */ ignored?: string[] };

/**
 * Kata yang hanya muncul di nama unit penempatan ("bandung", "surabaya"). Unit tidak masuk indeks entitas,
 * jadi dicocokkan langsung ke teks lokasi. Kata yang dikenal indeks (jurusan, jabatan, provinsi) tidak dianggap lokasi.
 */
function matchUnitLokasi(engine: Engine, token: string): Set<number> | null {
  if (token.length < 4 || !/^[a-z]+$/.test(token) || ALIAS[token]) return null;
  if (engine.ms.search(token, { prefix: true, fuzzy: false }).length) return null;
  const re = new RegExp(`(?:^|[^a-z])${token}(?:$|[^a-z])`, "i");
  const out = new Set<number>();
  engine.data.formasi.forEach((f, idx) => {
    if (re.test(f.l)) out.add(idx);
  });
  // Beberapa unit saja dan mirip kata di indeks: lebih mungkin salah ketik daripada nama kota
  if (out.size < 5 && runMs(engine, token, "AND").length) return null;
  return out.size ? out : null;
}

function matchJobdesc(engine: Engine, text: string, jenjangQ: Jenjang[]): Map<number, Match> {
  const out = new Map<number, Match>();
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3);
  if (!tokens.length) return out;
  engine.data.formasi.forEach((f, idx) => {
    if (!f.jd) return;
    if (jenjangQ.length && !jenjangQ.some((j) => engine.formasiJenjang[idx].has(j))) return;
    const words = f.jd.split(" ");
    // Kata utuh: awalan membuat "bidan" cocok dengan "bidang" di hampir semua uraian tugas
    const ok = tokens.every((t) => words.includes(t));
    if (ok) {
      out.set(idx, { idx, score: 0.25, matchedProdi: new Set(), viaWildcard: false, viaJobdesc: true });
    }
  });
  return out;
}

export function searchFormasi(engine: Engine, q: string): SearchOutcome {
  const parsed = parseQuery(q);
  const kata = parsed.text.split(" ").filter(Boolean);
  const lokasi = kata.map((t) => ({ t, idx: matchUnitLokasi(engine, t) })).filter((x): x is { t: string; idx: Set<number> } => x.idx !== null);
  if (!lokasi.length) return searchParsed(engine, parsed);

  const kataLokasi = new Set(lokasi.map((x) => x.t));
  const text = kata.filter((t) => !kataLokasi.has(t)).join(" ");
  const dasar = searchParsed(engine, { ...parsed, text, variants: expandAlias(text) });
  const matches = new Map([...dasar.matches].filter(([idx]) => lokasi.every((x) => x.idx.has(idx))));
  if (matches.size) return { ...dasar, matches, parsed };
  // Kota dikenal, tetapi tidak ada formasi untuk kata lainnya di sana: tampilkan semua lokasi dan beri tahu.
  return { ...dasar, parsed, ignored: [...(dasar.ignored ?? []), ...kataLokasi] };
}

function searchParsed(engine: Engine, parsed: ParsedQuery): SearchOutcome {
  const { data } = engine;
  if (!parsed.text && !parsed.jenjang.length) {
    const all = new Map<number, Match>();
    data.formasi.forEach((_, idx) => all.set(idx, { idx, score: 0, matchedProdi: new Set(), viaWildcard: false }));
    return { matches: all, parsed, hits: [], partial: false };
  }
  if (!parsed.text) {
    // hanya jenjang, mis. "sma" atau "s1"
    const out = new Map<number, Match>();
    data.formasi.forEach((f, idx) => {
      const direct = f.p.filter((p) => parsed.jenjang.includes(data.prodi[p][2]));
      if (direct.length) out.set(idx, { idx, score: 1, matchedProdi: new Set(direct), viaWildcard: false });
      else if (f.w.some((j) => parsed.jenjang.includes(j))) out.set(idx, { idx, score: 0.5, matchedProdi: new Set(), viaWildcard: true });
    });
    return { matches: out, parsed, hits: [], partial: false };
  }

  let hits = searchEntities(engine, parsed, "AND", { exactJurusan: true });
  if (hits.length) {
    const matches = formasiFromEntities(engine, hits, parsed.jenjang);
    // Jika bukan pencarian prodi persis dengan jenjang (mis. "s1 informatika"), tambahkan kecocokan uraian tugas.
    const isStrictProdi = parsed.jenjang.length > 0 && hits.every((h) => h.t === "jurusan");
    if (!isStrictProdi) {
      for (const [idx, m] of matchJobdesc(engine, parsed.text, parsed.jenjang)) {
        if (!matches.has(idx)) matches.set(idx, m);
      }
    }
    return { matches, parsed, hits, partial: false };
  }

  // Tidak ada entitas yang memuat semua kata: coba per kata lalu iris (mis. "akuntansi bandung").
  const tokens = parsed.text.split(" ").filter((t) => t.length >= 2);
  if (tokens.length > 1) {
    let acc: Map<number, Match> | null = null;
    const allHits: EntityHit[] = [];
    const ignored: string[] = [];
    for (const t of tokens) {
      const sub = { ...parsed, text: t, variants: expandAlias(t) };
      const h = searchEntities(engine, sub, "AND", { exactJurusan: true });
      const m = h.length ? formasiFromEntities(engine, h, parsed.jenjang) : matchJobdesc(engine, t, parsed.jenjang);
      if (!m.size) {
        ignored.push(t);
        continue;
      }
      allHits.push(...h);
      if (!acc) acc = m;
      else {
        const next = new Map<number, Match>();
        for (const [k, v] of acc) {
          const o = m.get(k);
          if (!o) continue;
          next.set(k, {
            idx: k,
            score: v.score + o.score,
            matchedProdi: new Set([...v.matchedProdi, ...o.matchedProdi]),
            viaWildcard: v.viaWildcard && o.viaWildcard,
          });
        }
        acc = next;
      }
    }
    if (acc && acc.size) return { matches: acc, parsed, hits: allHits, partial: false, ignored };
  }

  // Tidak ada irisan entitas: cek kecocokan di uraian tugas (mis. "investigatif", "forensik").
  const jdMatches = matchJobdesc(engine, parsed.text, parsed.jenjang);
  if (jdMatches.size) return { matches: jdMatches, parsed, hits: [], partial: false };
  // Tidak ada yang cocok dengan semua kata: tampilkan hasil sebagian (ditandai di UI).
  hits = searchEntities(engine, parsed, "OR");
  return { matches: formasiFromEntities(engine, hits, parsed.jenjang), parsed, hits, partial: hits.length > 0 };
}

export function matchesFilter(engine: Engine, f: FormasiLite, idx: number, filters: Filters, skip?: keyof Filters): boolean {
  const { data } = engine;
  if (filters.jurusan?.length && skip !== "jurusan") {
    let matched = false;
    for (const slug of filters.jurusan) {
      const pi = engine.prodiBySlug.get(slug);
      if (pi === undefined) continue;
      const j = data.prodi[pi][2];
      if (f.p.includes(pi) || f.w.includes(j)) {
        matched = true;
        break;
      }
    }
    if (!matched) return false;
  }
  if (filters.jabatan && skip !== "jabatan" && f.js !== filters.jabatan) return false;
  if (filters.jenjang && skip !== "jenjang" && !engine.formasiJenjang[idx].has(filters.jenjang as Jenjang)) return false;
  if (filters.instansi && skip !== "instansi" && data.instansi[f.i][0] !== filters.instansi) return false;
  if (filters.unit && skip !== "unit" && engine.formasiUnit[idx].slug !== filters.unit) return false;
  if (filters.lokasi && skip !== "lokasi") {
    const pv = engine.provinsiBySlug.get(filters.lokasi);
    if (f.ls !== filters.lokasi && !(pv !== undefined && engine.formasiProvinsi[idx].includes(pv))) return false;
  }
  if (filters.peluang && skip !== "peluang") {
    if (peluangBucket(engine.instansiRasio[f.i]) !== filters.peluang) return false;
  }
  if (filters.penempatan && skip !== "penempatan" && f.lt !== filters.penempatan) return false;
  if (filters.pengadaan && skip !== "pengadaan" && f.pg !== filters.pengadaan) return false;
  if (filters.jenis && skip !== "jenis" && f.jf !== filters.jenis) return false;
  if (filters.str && skip !== "str") {
    if (filters.str === "ya" && f.s !== 1) return false;
    if (filters.str === "tidak" && f.s !== 0) return false;
  }
  if (filters.disabilitas && skip !== "disabilitas" && f.d !== 1) return false;
  if (filters.bebas?.length && skip !== "bebas") {
    for (const k of filters.bebas) if (hasSyaratBlock(f, k)) return false;
  }
  if (filters.gaji && skip !== "gaji") {
    const maxGaji = f.g[1] ?? f.g[0] ?? 0;
    if (maxGaji < filters.gaji) return false;
  }
  if (filters.usia && skip !== "usia") {
    const [min, max] = f.u;
    if ((max !== null && filters.usia > max) || (min !== null && filters.usia < min)) return false;
  }
  if (filters.ipk && skip !== "ipk") {
    if (f.ipk != null && f.ipk > filters.ipk) return false;
  }
  return true;
}

export type SortKey = "relevan" | "kuota" | "longgar" | "ketat" | "eksklusif" | "gaji" | "usia" | "terbaru";

const exclusivityScore = (f: FormasiLite) => (f.w.length > 0 ? -1 : f.n / Math.max(1, f.p.length));

export function sortMatches(engine: Engine, list: Match[], sort: SortKey): Match[] {
  const F = engine.data.formasi;
  const R = engine.instansiRasio;
  const by: Record<SortKey, (a: Match, b: Match) => number> = {
    relevan: (a, b) =>
      Number(a.viaWildcard) - Number(b.viaWildcard) ||
      Number(Boolean(a.viaJobdesc)) - Number(Boolean(b.viaJobdesc)) ||
      b.score - a.score ||
      F[b.idx].n - F[a.idx].n,
    kuota: (a, b) => F[b.idx].n - F[a.idx].n,
    longgar: (a, b) => {
      const ra = R[F[a.idx].i] ?? Number.POSITIVE_INFINITY;
      const rb = R[F[b.idx].i] ?? Number.POSITIVE_INFINITY;
      return ra - rb || F[b.idx].n - F[a.idx].n;
    },
    ketat: (a, b) => {
      const ra = R[F[a.idx].i] ?? -1;
      const rb = R[F[b.idx].i] ?? -1;
      return rb - ra || F[b.idx].n - F[a.idx].n;
    },
    eksklusif: (a, b) =>
      exclusivityScore(F[b.idx]) - exclusivityScore(F[a.idx]) ||
      F[a.idx].p.length - F[b.idx].p.length ||
      F[b.idx].n - F[a.idx].n,
    gaji: (a, b) => (F[b.idx].g[1] ?? F[b.idx].g[0] ?? -1) - (F[a.idx].g[1] ?? F[a.idx].g[0] ?? -1) || F[b.idx].n - F[a.idx].n,
    usia: (a, b) => (F[b.idx].u[1] ?? -1) - (F[a.idx].u[1] ?? -1) || F[b.idx].n - F[a.idx].n,
    terbaru: (a, b) => F[b.idx].fs.localeCompare(F[a.idx].fs) || F[b.idx].n - F[a.idx].n,
  };
  return [...list].sort(by[sort]);
}

export type FacetOption = { value: string; label: string; count: number };
export type Facets = Record<"jenjang" | "peluang" | "instansi" | "unit" | "lokasi" | "penempatan" | "pengadaan" | "jenis" | "str" | "disabilitas", FacetOption[]>;

const PELUANG_ORDER: PeluangKey[] = ["longgar", "sedang", "ketat", "sangat-ketat"];
const PELUANG_LABEL: Record<PeluangKey, string> = Object.fromEntries(PELUANG_OPTS.map((o) => [o.key, o.label])) as Record<PeluangKey, string>;

const JENJANG_FACET_ORDER: Jenjang[] = ["SLTA", "D-I", "D-II", "D-III", "D-IV", "S-1", "S-2", "S-3", "PROFESI", "DOKTER", "SPESIALIS", "SUBSPESIALIS", "LAINNYA"];
const PENEMPATAN_LABEL: Record<PenempatanTipe, string> = {
  pusat: "Kantor Pusat / Unit",
  regional: "Regional",
  daerah: "Daerah (Provinsi / Kab / Kota)",
};
const PENEMPATAN_ORDER: PenempatanTipe[] = ["pusat", "regional", "daerah"];

export function computeFacets(engine: Engine, matches: Match[], filters: Filters): Facets {
  const { data } = engine;
  const count = (skip: keyof Filters, keyOf: (f: FormasiLite, idx: number) => string[]) => {
    const m = new Map<string, number>();
    for (const x of matches) {
      const f = data.formasi[x.idx];
      if (!matchesFilter(engine, f, x.idx, filters, skip)) continue;
      for (const k of keyOf(f, x.idx)) m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  };
  const jen = count("jenjang", (_f, idx) => [...engine.formasiJenjang[idx]]);
  const pel = count("peluang", (f) => {
    const b = peluangBucket(engine.instansiRasio[f.i]);
    return b ? [b] : [];
  });
  const ins = count("instansi", (f) => [data.instansi[f.i][0]]);
  const unitLabels = new Map<string, string>();
  const unit = filters.instansi
    ? count("unit", (_f, idx) => {
        const u = engine.formasiUnit[idx];
        if (!unitLabels.has(u.slug)) unitLabels.set(u.slug, u.label);
        return [u.slug];
      })
    : new Map<string, number>();
  const lok = count("lokasi", (_f, idx) => engine.formasiProvinsi[idx].map((p) => data.provinsi[p][0]));
  const pen = count("penempatan", (f) => [f.lt]);
  const pg = count("pengadaan", (f) => [f.pg]);
  const jf = count("jenis", (f) => [f.jf]);
  const str = count("str", (f) => [f.s === 1 ? "ya" : "tidak"]);
  const dis = count("disabilitas", (f) => (f.d === 1 ? ["ya"] : []));
  const toOpts = (m: Map<string, number>, label: (k: string) => string) =>
    [...m.entries()].map(([value, c]) => ({ value, label: label(value), count: c }));
  return {
    jenjang: toOpts(jen, (k) => k).sort(
      (a, b) => JENJANG_FACET_ORDER.indexOf(a.value as Jenjang) - JENJANG_FACET_ORDER.indexOf(b.value as Jenjang),
    ),
    peluang: toOpts(pel, (k) => PELUANG_LABEL[k as PeluangKey] ?? k).sort(
      (a, b) => PELUANG_ORDER.indexOf(a.value as PeluangKey) - PELUANG_ORDER.indexOf(b.value as PeluangKey),
    ),
    instansi: toOpts(ins, (k) => data.instansi[engine.instansiBySlug.get(k)!][1]).sort((a, b) => b.count - a.count),
    unit: toOpts(unit, (k) => unitLabels.get(k) ?? k).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
    lokasi: toOpts(lok, (k) => data.provinsi[engine.provinsiBySlug.get(k)!][1]).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
    penempatan: toOpts(pen, (k) => PENEMPATAN_LABEL[k as PenempatanTipe] ?? k).sort(
      (a, b) => PENEMPATAN_ORDER.indexOf(a.value as PenempatanTipe) - PENEMPATAN_ORDER.indexOf(b.value as PenempatanTipe),
    ),
    pengadaan: toOpts(pg, (k) => k).sort((a, b) => b.count - a.count),
    jenis: toOpts(jf, (k) => k).sort((a, b) => b.count - a.count),
    str: toOpts(str, (k) => (k === "ya" ? "Butuh STR" : "Tanpa STR")).sort((a, b) => (a.value === "tidak" ? -1 : 1) - (b.value === "tidak" ? -1 : 1)),
    disabilitas: toOpts(dis, () => "Ramah disabilitas"),
  };
}

/** Jalankan pencarian lengkap /cari: kata kunci, filter, urutan, dan pemisahan "terbuka semua jurusan". */
export function runSearch(engine: Engine, q: string, filters: Filters, sort: SortKey) {
  const outcome = searchFormasi(engine, q);

  // Deteksi jenjang otomatis jika user memilih jurusan / kueri berjenjang tunggal
  let lockedJenjang: string | null = null;
  if (filters.jurusan?.length) {
    const uniq = new Set<string>();
    for (const slug of filters.jurusan) {
      const pi = engine.prodiBySlug.get(slug);
      if (pi !== undefined) uniq.add(engine.data.prodi[pi][2]);
    }
    if (uniq.size === 1) lockedJenjang = [...uniq][0];
  } else if (q.trim()) {
    if (outcome.parsed.jenjang.length === 1) {
      lockedJenjang = outcome.parsed.jenjang[0];
    } else if (outcome.hits.length > 0 && outcome.hits.every((h) => h.t === "jurusan" && h.jenjang)) {
      const uniq = new Set(outcome.hits.map((h) => h.jenjang!));
      if (uniq.size === 1) lockedJenjang = [...uniq][0];
    }
  }

  // Jika jenjang terkunci dari jurusan, abaikan filter jenjang manual yang mungkin usang
  // Jika instansi tidak dipilih, abaikan filter unit yang mungkin usang
  const effectiveFilters: Filters = {
    ...filters,
    ...(lockedJenjang ? { jenjang: undefined } : {}),
    ...(!filters.instansi ? { unit: undefined } : {}),
  };

  const all = [...outcome.matches.values()];
  const filtered = all.filter((m) => matchesFilter(engine, engine.data.formasi[m.idx], m.idx, effectiveFilters));
  const facets = computeFacets(engine, all, effectiveFilters);
  const jurPis = (effectiveFilters.jurusan ?? [])
    .map((slug) => engine.prodiBySlug.get(slug))
    .filter((pi): pi is number => pi !== undefined);
  const isWild = (m: Match) =>
    m.viaWildcard || (jurPis.length > 0 && !jurPis.some((pi) => engine.data.formasi[m.idx].p.includes(pi)));
  const sorted = sortMatches(engine, filtered, sort);
  const hasProdiIntent = outcome.hits.some((h) => h.t === "jurusan") || outcome.parsed.jenjang.length > 0 || jurPis.length > 0;
  const direct = hasProdiIntent ? sorted.filter((m) => !isWild(m)) : sorted;
  const wild = hasProdiIntent ? sorted.filter(isWild) : [];
  const kuota = filtered.reduce((a, m) => a + engine.data.formasi[m.idx].n, 0);
  const instansi = new Set(filtered.map((m) => engine.data.formasi[m.idx].i)).size;
  const wildJenjang = [...new Set(wild.flatMap((m) => engine.data.formasi[m.idx].w))];
  return { outcome, all, effectiveFilters, direct, wild, facets, kuota, instansi, total: filtered.length, wildJenjang, lockedJenjang };
}
