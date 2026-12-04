import sinonimJson from "@/data/sinonim.json";
import wilayahJson from "@/data/wilayah.json";
import logoMapJson from "@/data/logo-map.json";
import logoOverridesJson from "@/data/logo-overrides.json";
import type { FormasiRaw } from "./schema";
import type { Formasi, Jenjang, Lokasi, ProdiRef } from "./types";

/* ------------------------------------------------------------------ */
/* Teks & slug                                                         */
/* ------------------------------------------------------------------ */

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’ʼ`]/g, "")
    .replace(/&/g, " dan ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

const JENJANG_SLUG: Record<string, string> = {
  "D-I": "d1",
  "D-II": "d2",
  "D-III": "d3",
  "D-IV": "d4",
  "S-1": "s1",
  "S-2": "s2",
  "S-3": "s3",
};

/** Slug prodi: jenjang dirapatkan (S-1 -> s1, D-III -> d3). */
export function prodiSlug(label: string): string {
  let s = label;
  for (const [j, short] of Object.entries(JENJANG_SLUG)) {
    if (s.startsWith(j + " ")) {
      s = short + " " + s.slice(j.length + 1);
      break;
    }
  }
  return slugify(s);
}

/** Uppercase, trim, rapikan spasi, seragamkan kutip & penulisan jenjang. */
export function normalizeProdiText(input: string): string {
  let s = input
    .toUpperCase()
    .replace(/[’ʼ`‘´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  s = s
    .replace(/^S\s?-?\s?([123])\b/, "S-$1")
    .replace(/^D\s?-?\s?(3|III)\b/, "D-III")
    .replace(/^D\s?-?\s?(4|IV)\b/, "D-IV")
    .replace(/^D\s?-?\s?(2|II)\b/, "D-II")
    .replace(/^D\s?-?\s?(1|I)\b/, "D-I");
  return s;
}

/** Pecah nama_pendidikan dengan " | ". Tidak pernah memecah dengan "/". */
export function splitPendidikan(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);
}

const JENJANG_RE =
  /^(SLTA|SMA|SMK|D-I|D-II|D-III|D-IV|S-1|S-2|S-3|PROFESI|DOKTER|SPESIALIS|SUBSPESIALIS)\b/;

export type ParsedProdi = {
  jenjang: Jenjang;
  nama: string;
  label: string;
  wildcard: boolean; // SEMUA JURUSAN
};

/** Ekstrak jenjang + nama prodi dari satu string (sudah dinormalisasi). */
export function parseProdi(normalized: string): ParsedProdi {
  // Urutkan dari yang terpanjang agar D-III tidak terbaca D-I.
  const m = normalized.match(JENJANG_RE);
  if (!m) {
    return { jenjang: "LAINNYA", nama: normalized, label: normalized, wildcard: false };
  }
  let token = m[1];
  // \b membuat "D-III" cocok sebagai "D-I"; cari token terpanjang yang pas.
  for (const t of ["D-III", "D-IV", "D-II", "D-I"]) {
    if (normalized.startsWith(t) && /^(\s|$)/.test(normalized.slice(t.length))) {
      token = t;
      break;
    }
  }
  const jenjang: Jenjang = token === "SMA" || token === "SMK" ? "SLTA" : (token as Jenjang);
  const rest = normalized.slice(token.length);
  let nama: string;
  if (token === "SMA" || token === "SMK") nama = normalized;
  else if (rest.startsWith(" ")) nama = rest.trim();
  else nama = normalized; // mis. "SLTA/SMA SEDERAJAT" tetap utuh
  if (!nama) nama = normalized;
  const wildcard = nama === "SEMUA JURUSAN";
  return { jenjang, nama, label: normalized, wildcard };
}

/* ------------------------------------------------------------------ */
/* Sinonim                                                             */
/* ------------------------------------------------------------------ */

export type SinonimDict = Record<string, string[]>;

export type SinonimIndex = Map<string, { slug: string; label: string }>;

export function buildSinonimIndex(dict: SinonimDict = sinonimJson as unknown as SinonimDict): SinonimIndex {
  const idx: SinonimIndex = new Map();
  for (const [slug, variants] of Object.entries(dict)) {
    if (slug.startsWith("_") || !Array.isArray(variants) || variants.length === 0) continue;
    const label = normalizeProdiText(variants[0]);
    for (const v of variants) idx.set(normalizeProdiText(v), { slug, label });
  }
  return idx;
}

const DEFAULT_SINONIM = buildSinonimIndex();

/** Satu entri prodi mentah -> ProdiRef kanonik (atau wildcard). */
export function toProdiRef(
  raw: string,
  sinonim: SinonimIndex = DEFAULT_SINONIM,
): { ref: ProdiRef | null; wildcard: Jenjang | null; jenjangSederajat: Jenjang | null } {
  const normalized = normalizeProdiText(raw);
  const parsed = parseProdi(normalized);
  if (parsed.wildcard) return { ref: null, wildcard: parsed.jenjang, jenjangSederajat: null };
  const syn = sinonim.get(normalized);
  const label = syn?.label ?? normalized;
  const canon = syn ? parseProdi(label) : parsed;
  const ref: ProdiRef = {
    slug: syn?.slug ?? prodiSlug(normalized),
    jenjang: canon.jenjang,
    nama: canon.nama,
    label,
    raw,
    rawLain: [],
  };
  // "SLTA SEDERAJAT" / "SLTA/SMA SEDERAJAT" terbuka bagi semua lulusan SLTA.
  const sederajat = canon.jenjang === "SLTA" && /SEDERAJAT$/.test(normalized) ? "SLTA" : null;
  return { ref, wildcard: null, jenjangSederajat: sederajat };
}

export function parsePendidikan(
  raw: string | null | undefined,
  sinonim: SinonimIndex = DEFAULT_SINONIM,
  fallbackJenjang?: Jenjang | null,
): { prodi: ProdiRef[]; terbukaSemuaJurusan: Jenjang[] } {
  const prodi: ProdiRef[] = [];
  const seen = new Map<string, ProdiRef>();
  const terbuka = new Set<Jenjang>();
  for (const part of splitPendidikan(raw)) {
    const { ref, wildcard, jenjangSederajat } = toProdiRef(part, sinonim);
    if (wildcard) terbuka.add(wildcard);
    if (jenjangSederajat) terbuka.add(jenjangSederajat);
    if (!ref) continue;
    if (ref.jenjang === "LAINNYA" && fallbackJenjang) {
      ref.jenjang = fallbackJenjang;
    }
    const dup = seen.get(ref.slug);
    if (dup) {
      if (dup.raw !== ref.raw && !dup.rawLain.includes(ref.raw)) dup.rawLain.push(ref.raw);
    } else {
      seen.set(ref.slug, ref);
      prodi.push(ref);
    }
  }
  return { prodi, terbukaSemuaJurusan: [...terbuka] };
}

/** "Guru Ahli Pertama - GURU AGAMA BUDHA DAN BUDI PEKERTI" -> "GURU AGAMA BUDHA DAN BUDI PEKERTI" */
export function extractMapel(namaJabatan: string): string | null {
  const i = namaJabatan.indexOf(" - ");
  if (i < 0) return null;
  const m = namaJabatan.slice(i + 3).trim();
  return m || null;
}

export function splitGroupPendidikan(raw: string | null): string[] {
  return splitPendidikan(raw);
}

/** Petakan teks `group_pendidikan` BKN (mis. "Diploma IV | S-1/Sarjana") ke daftar Jenjang baku. */
export function parseGroupJenjang(groups: string[]): Jenjang[] {
  const out = new Set<Jenjang>();
  for (const raw of groups) {
    const g = raw.toUpperCase().trim();
    if (!g) continue;
    if (/\bSUBSPESIALIS\b/.test(g)) out.add("SUBSPESIALIS");
    else if (/\bSPESIALIS\b/.test(g)) out.add("SPESIALIS");
    else if (/\bDOKTER\b/.test(g)) out.add("DOKTER");
    else if (/\bPROFESI\b/.test(g)) out.add("PROFESI");
    else if (/\b(S-?3|DOKTOR)\b/.test(g)) out.add("S-3");
    else if (/\b(S-?2|MAGISTER)\b/.test(g)) out.add("S-2");
    else if (/\b(S-?1|SARJANA)\b/.test(g)) out.add("S-1");
    else if (/\b(D-?IV|D-?4|DIPLOMA\s*(IV|4))\b/.test(g)) out.add("D-IV");
    else if (/\b(D-?III|D-?3|DIPLOMA\s*(III|3))\b/.test(g)) out.add("D-III");
    else if (/\b(D-?II|D-?2|DIPLOMA\s*(II|2))\b/.test(g)) out.add("D-II");
    else if (/\b(D-?I|D-?1|DIPLOMA\s*(I|1))\b/.test(g)) out.add("D-I");
    else if (/\b(SLTA|SMA|SMK|MA|SEDERAJAT)\b/.test(g)) out.add("SLTA");
  }
  return [...out];
}

/* ------------------------------------------------------------------ */
/* Lokasi                                                              */
/* ------------------------------------------------------------------ */

type WilayahJson = {
  provinsi: { nama: string; regional: string }[];
  kabkota: Record<string, string>;
  alias: Record<string, string>;
};

const WILAYAH = wilayahJson as unknown as WilayahJson;

export const PROVINSI = WILAYAH.provinsi.map((p) => ({ ...p, slug: slugify(p.nama) }));
export const REGIONAL_GROUPS = [...new Set(WILAYAH.provinsi.map((p) => p.regional))];

const PROV_HINTS: { needle: string; provinsi: string }[] = [
  ...WILAYAH.provinsi.map((p) => ({ needle: p.nama.toUpperCase(), provinsi: p.nama })),
  ...Object.entries(WILAYAH.alias).map(([k, v]) => ({ needle: k.toUpperCase(), provinsi: v })),
].sort((a, b) => b.needle.length - a.needle.length);

function findProvinsiHint(text: string): string | null {
  const up = text.toUpperCase();
  for (const h of PROV_HINTS) {
    const re = new RegExp(`(^|[^A-Z])${h.needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^A-Z]|$)`);
    if (re.test(up)) return h.provinsi;
  }
  return null;
}

export function mapLokasi(raw: string): Lokasi {
  const nama = raw.replace(/\s+/g, " ").trim();
  const up = nama.toUpperCase();

  // Kab./Kota
  if (/^(KAB\.|KABUPATEN|KOTA)\s/.test(up)) {
    const prov = WILAYAH.kabkota[up] ?? null;
    const reg = prov ? (WILAYAH.provinsi.find((p) => p.nama === prov)?.regional ?? null) : null;
    const pretty = nama.replace(/^(Kab\.|Kota)\s+(\S)/i, (_m, a: string, b: string) => `${a} ${b.toUpperCase()}`);
    return {
      nama: pretty,
      raw,
      slug: slugify(pretty),
      tipe: "kabkota",
      provinsi: prov,
      provinsiList: prov ? [prov] : [],
      regional: reg,
    };
  }

  // Prov. X
  if (/^(PROV\.|PROVINSI)\s/.test(up)) {
    const prov = findProvinsiHint(nama.replace(/^(Prov\.|Provinsi)\s*/i, ""));
    const reg = prov ? (WILAYAH.provinsi.find((p) => p.nama === prov)?.regional ?? null) : null;
    return { nama, raw, slug: slugify(nama), tipe: "provinsi", provinsi: prov, provinsiList: prov ? [prov] : [], regional: reg };
  }

  // Regional X, Y, dan Z
  if (/^REGIONAL\s/.test(up)) {
    const groups = REGIONAL_GROUPS.filter((g) => up.includes(g.toUpperCase()));
    const provs = WILAYAH.provinsi.filter((p) => groups.includes(p.regional)).map((p) => p.nama);
    const pretty = groups.length ? `Regional ${groups.join(", ")}` : nama;
    return {
      nama: pretty,
      raw,
      slug: slugify(pretty),
      tipe: "regional",
      provinsi: provs.length === 1 ? provs[0] : null,
      provinsiList: provs,
      regional: groups.join(", ") || null,
    };
  }

  // Unit kerja (pusat / satker). Provinsi hanya jika ada petunjuk eksplisit.
  const prov = findProvinsiHint(nama);
  const reg = prov ? (WILAYAH.provinsi.find((p) => p.nama === prov)?.regional ?? null) : null;
  return { nama, raw, slug: slugify(nama).slice(0, 120).replace(/-+$/, ""), tipe: "unit", provinsi: prov, provinsiList: prov ? [prov] : [], regional: reg };
}

/* ------------------------------------------------------------------ */
/* Instansi & logo                                                     */
/* ------------------------------------------------------------------ */

type LogoMap = { baseUrl: string; instansi: Record<string, { file: string | null; singkatan: string }> };
const LOGO_MAP = logoMapJson as unknown as LogoMap;
const LOGO_OVERRIDES = (logoOverridesJson as unknown as { instansi: Record<string, string> }).instansi;

const STOPWORDS = new Set(["DAN", "RI", "REPUBLIK", "INDONESIA", "DI", "KE", "&"]);

export function monogram(nama: string): string {
  const words = nama.toUpperCase().split(/\s+/).filter((w) => w && !STOPWORDS.has(w));
  return words.map((w) => w[0]).join("").slice(0, 4) || nama.slice(0, 2).toUpperCase();
}

const LOGO_MAP_LOWER = new Map(Object.entries(LOGO_MAP.instansi).map(([k, v]) => [k.trim().toLowerCase(), v]));
const LOGO_OVERRIDES_LOWER = new Map(Object.entries(LOGO_OVERRIDES).map(([k, v]) => [k.trim().toLowerCase(), v]));

export function instansiInfo(nama: string): { slug: string; singkatan: string; logoSource: string | null } {
  const key = nama.trim().toLowerCase();
  const baseKey = key.includes("/") ? key.split("/")[0].trim() : key;
  const entry = LOGO_MAP.instansi[nama] ?? LOGO_MAP_LOWER.get(key) ?? LOGO_MAP_LOWER.get(baseKey);
  const override = LOGO_OVERRIDES[nama] ?? LOGO_OVERRIDES_LOWER.get(key) ?? LOGO_OVERRIDES_LOWER.get(baseKey);
  const logoSource = override ?? (entry?.file ? LOGO_MAP.baseUrl + entry.file : null);
  return { slug: slugify(nama), singkatan: entry?.singkatan ?? monogram(nama), logoSource };
}

/* ------------------------------------------------------------------ */
/* Formasi                                                             */
/* ------------------------------------------------------------------ */

export function titleCase(s: string): string {
  // Hanya untuk teks yang seluruhnya kapital; pertahankan singkatan pendek.
  if (s !== s.toUpperCase()) return s;
  const keepUpper = new Set(["SDM", "APBN", "SPBE", "TIK", "IPA", "IPS", "PPKN", "SD", "RI", "II", "III", "IV", "SLTA", "SMA", "SMK", "BK"]);
  const lower = new Set(["dan", "atau", "di", "ke", "dari", "untuk"]);
  return s
    .toLowerCase()
    .split(" ")
    .map((w, i) => {
      const up = w.toUpperCase();
      if (/^(S-[123]|D-(I|II|III|IV))$/.test(up)) return up;
      if (keepUpper.has(up.replace(/[^A-Z]/g, ""))) return up;
      if (i > 0 && lower.has(w)) return w;
      // per bagian kata (pisah "-", "/"): pertahankan singkatan seperti "SD" di "KELAS-SD"
      return w
        .split(/([-/])/)
        .map((part) =>
          keepUpper.has(part.toUpperCase().replace(/[^A-Z]/g, ""))
            ? part.toUpperCase()
            : part.replace(/(^|[(])([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase()),
        )
        .join("");
    })
    .join(" ");
}

export function normalizeFormasi(
  r: FormasiRaw,
  opts: { now: string; sinonim?: SinonimIndex; logoUrl?: (slug: string) => string | null },
): Formasi {
  const sinonim = opts.sinonim ?? DEFAULT_SINONIM;
  const groupPendidikan = splitGroupPendidikan(r.group_pendidikan);
  const groupJenjang = parseGroupJenjang(groupPendidikan);
  const fallbackJenjang = groupJenjang.length === 1 ? groupJenjang[0] : null;
  const { prodi, terbukaSemuaJurusan } = parsePendidikan(r.nama_pendidikan, sinonim, fallbackJenjang);
  const inst = instansiInfo(r.instansi);
  const isGuru = /guru/i.test(r.jenis_pengadaan) || /^guru\b/i.test(r.nama_jabatan);
  const mapel = !r.nama_pendidikan && isGuru ? extractMapel(r.nama_jabatan) : null;
  const persyaratan = r.persyaratan.map((p) => ({
    nama: p.nama.trim(),
    wajib: p.mandatory === 1 || p.mandatory === "1" || p.mandatory === true,
    khusus: p.jenis_formasi_nama ?? null,
    scope: (p.lokasi_formasi_id ? "lokasi" : p.jabatan_id ? "jabatan" : null) as "jabatan" | "lokasi" | null,
  }));
  return {
    id: r.id,
    event: { id: r.event_id, nama: r.nama_event, slug: slugify(r.nama_event.replace(/^seleksi\s+/i, "")) },
    rekrutmenId: r.rekrutmen_id ?? "",
    instansi: { nama: r.instansi, slug: inst.slug, logo: opts.logoUrl?.(inst.slug) ?? null, singkatan: inst.singkatan },
    jenisPengadaan: r.jenis_pengadaan,
    jenisFormasi: r.jenis_formasi,
    periode: r.periode,
    jabatan: { kode: r.jabatan_kode, nama: r.nama_jabatan.replace(/\s+/g, " ").trim(), slug: slugify(r.nama_jabatan) },
    lokasi: mapLokasi(r.lokasi_formasi),
    jumlah: r.jumlah,
    usia: { min: r.usia_min, max: r.usia_max },
    gaji: { min: r.penghasilan_min, max: r.penghasilan_max },
    jobdesc: r.jobdesc?.trim() || null,
    butuhStr: r.is_butuh_str === true,
    disabilitas: r.is_disabilitas,
    groupPendidikan: splitGroupPendidikan(r.group_pendidikan),
    pendidikanRaw: r.nama_pendidikan,
    prodi,
    terbukaSemuaJurusan,
    mapel,
    persyaratan,
    firstSeen: opts.now,
    lastChanged: opts.now,
    riwayatKuota: [],
  };
}

/** Nama jabatan untuk tampilan: bagian huruf kapital semua dirapikan, mis. "PENATA LAYANAN OPERASIONAL (Wali Asuh)" -> "Penata Layanan Operasional (Wali Asuh)". */
export function prettyJabatan(nama: string): string {
  return nama
    .split(" - ")
    .map((seg) =>
      seg === seg.toUpperCase() ? titleCase(seg) : seg.replace(/^([A-Z][A-Z0-9/&.,-]*(?:\s+[A-Z][A-Z0-9/&.,-]*)+)(?=\s*\(|$)/, (m) => titleCase(m)),
    )
    .join(" - ");
}
