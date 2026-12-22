import { EXCLUDE_SYARAT_OPTS, PELUANG_OPTS, type ExcludeSyaratKey, type Filters, type PeluangKey, type SortKey } from "./search-engine";

export const FILTER_KEYS = ["jurusan", "jabatan", "jenjang", "peluang", "instansi", "unit", "lokasi", "penempatan", "pengadaan", "jenis", "str", "disabilitas", "bebas", "gaji", "usia", "ipk"] as const;

const VALID_BEBAS = new Set<string>(EXCLUDE_SYARAT_OPTS.map((o) => o.key));
const VALID_PELUANG = new Set<string>(PELUANG_OPTS.map((o) => o.key));

export const SORTS: { v: SortKey; label: string }[] = [
  { v: "relevan", label: "Paling relevan" },
  { v: "kuota", label: "Kuota terbanyak" },
  { v: "longgar", label: "Persaingan paling longgar" },
  { v: "ketat", label: "Persaingan paling ketat" },
  { v: "eksklusif", label: "Paling eksklusif" },
  { v: "gaji", label: "Gaji tertinggi" },
  { v: "usia", label: "Usia maks. tertinggi" },
  { v: "terbaru", label: "Terbaru" },
];

type Params = { get: (key: string) => string | null };

/** Baca filter dari alamat /cari. Dipakai browser dan server agar hasil keduanya sama. */
export function parseFilters(sp: Params): Filters {
  const f: Filters = {};
  for (const k of FILTER_KEYS) {
    const v = sp.get(k);
    if (!v) continue;
    if (k === "jurusan") {
      const list = [...new Set(v.split(",").map((s) => s.trim()).filter(Boolean))];
      if (list.length) f.jurusan = list;
    } else if (k === "usia" || k === "gaji") {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) f[k] = n;
    } else if (k === "ipk") {
      const n = Number(v.replace(",", "."));
      if (Number.isFinite(n) && n >= 2 && n <= 4) f.ipk = Math.round(n * 100) / 100;
    } else if (k === "peluang") {
      if (VALID_PELUANG.has(v)) f.peluang = v as PeluangKey;
    } else if (k === "penempatan") {
      if (v === "pusat" || v === "regional" || v === "daerah") f.penempatan = v;
    } else if (k === "str") {
      if (v === "ya" || v === "tidak") f.str = v;
    } else if (k === "disabilitas") {
      if (v === "ya") f.disabilitas = "ya";
    } else if (k === "bebas") {
      const list = v.split(",").filter((x): x is ExcludeSyaratKey => VALID_BEBAS.has(x));
      if (list.length) f.bebas = [...new Set(list)];
    } else f[k] = v;
  }
  return f;
}

export function parseSort(sp: Params, q: string): SortKey {
  const v = sp.get("sort") as SortKey | null;
  return v && SORTS.some((s) => s.v === v) ? v : q ? "relevan" : "kuota";
}
