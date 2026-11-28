import { JENJANG_ORDER, type Formasi, type Jenjang } from "./types";
import { PROVINSI, slugify, titleCase } from "./normalize";

export type ProdiAgg = {
  slug: string;
  jenjang: Jenjang;
  nama: string;
  label: string;
  varian: string[];
  totalFormasi: number;
  totalKuota: number;
  instansi: string[];
};

export type JabatanAgg = {
  slug: string;
  nama: string;
  kode: string[];
  mapel: string | null;
  totalFormasi: number;
  totalKuota: number;
  instansi: string[];
  lokasiCount: number;
};

export type InstansiAgg = {
  slug: string;
  nama: string;
  singkatan: string;
  logo: string | null;
  totalFormasi: number;
  totalKuota: number;
  jabatanCount: number;
};

export type LokasiAgg = {
  slug: string;
  nama: string;
  tipe: "kabkota" | "provinsi" | "regional" | "unit";
  provinsi: string | null;
  totalFormasi: number;
  totalKuota: number;
};

export type WildcardAgg = { jenjang: Jenjang; totalFormasi: number; totalKuota: number };

function bump<K, V>(m: Map<K, V>, k: K, init: () => V): V {
  let v = m.get(k);
  if (!v) {
    v = init();
    m.set(k, v);
  }
  return v;
}

export function aggregateProdi(list: Formasi[]): ProdiAgg[] {
  const m = new Map<string, ProdiAgg & { _inst: Set<string>; _var: Set<string> }>();
  for (const f of list) {
    for (const p of f.prodi) {
      const a = bump(m, p.slug, () => ({
        slug: p.slug,
        jenjang: p.jenjang,
        nama: p.nama,
        label: p.label,
        varian: [],
        totalFormasi: 0,
        totalKuota: 0,
        instansi: [],
        _inst: new Set<string>(),
        _var: new Set<string>(),
      }));
      a.totalFormasi += 1;
      a.totalKuota += f.jumlah;
      a._inst.add(f.instansi.nama);
      a._var.add(p.raw);
      for (const r of p.rawLain) a._var.add(r);
    }
  }
  return [...m.values()]
    .map(({ _inst, _var, ...a }) => ({ ...a, instansi: [..._inst].sort(), varian: [..._var].sort() }))
    .sort((a, b) => JENJANG_ORDER.indexOf(a.jenjang) - JENJANG_ORDER.indexOf(b.jenjang) || a.nama.localeCompare(b.nama, "id"));
}

export function aggregateWildcard(list: Formasi[]): WildcardAgg[] {
  const m = new Map<Jenjang, WildcardAgg>();
  for (const f of list) {
    for (const j of f.terbukaSemuaJurusan) {
      const a = bump(m, j, () => ({ jenjang: j, totalFormasi: 0, totalKuota: 0 }));
      a.totalFormasi += 1;
      a.totalKuota += f.jumlah;
    }
  }
  return [...m.values()].sort((a, b) => JENJANG_ORDER.indexOf(a.jenjang) - JENJANG_ORDER.indexOf(b.jenjang));
}

export function aggregateJabatan(list: Formasi[]): JabatanAgg[] {
  const m = new Map<string, JabatanAgg & { _inst: Set<string>; _lok: Set<string>; _kode: Set<string> }>();
  for (const f of list) {
    const a = bump(m, f.jabatan.slug, () => ({
      slug: f.jabatan.slug,
      nama: f.jabatan.nama,
      kode: [],
      mapel: f.mapel,
      totalFormasi: 0,
      totalKuota: 0,
      instansi: [],
      lokasiCount: 0,
      _inst: new Set<string>(),
      _lok: new Set<string>(),
      _kode: new Set<string>(),
    }));
    a.totalFormasi += 1;
    a.totalKuota += f.jumlah;
    a._inst.add(f.instansi.nama);
    a._lok.add(f.lokasi.slug);
    a._kode.add(f.jabatan.kode);
  }
  return [...m.values()]
    .map(({ _inst, _lok, _kode, ...a }) => ({ ...a, instansi: [..._inst].sort(), lokasiCount: _lok.size, kode: [..._kode].sort() }))
    .sort((a, b) => b.totalKuota - a.totalKuota);
}

export function aggregateInstansi(list: Formasi[]): InstansiAgg[] {
  const m = new Map<string, InstansiAgg & { _jab: Set<string> }>();
  for (const f of list) {
    const a = bump(m, f.instansi.slug, () => ({
      slug: f.instansi.slug,
      nama: f.instansi.nama,
      singkatan: f.instansi.singkatan,
      logo: f.instansi.logo,
      totalFormasi: 0,
      totalKuota: 0,
      jabatanCount: 0,
      _jab: new Set<string>(),
    }));
    a.totalFormasi += 1;
    a.totalKuota += f.jumlah;
    a._jab.add(f.jabatan.slug);
  }
  return [...m.values()].map(({ _jab, ...a }) => ({ ...a, jabatanCount: _jab.size })).sort((a, b) => b.totalKuota - a.totalKuota);
}

/** Lokasi mentah + provinsi (provinsi mencakup kab/kota & regional di dalamnya). */
export function aggregateLokasi(list: Formasi[]): LokasiAgg[] {
  const m = new Map<string, LokasiAgg>();
  for (const f of list) {
    const a = bump(m, f.lokasi.slug, () => ({
      slug: f.lokasi.slug,
      nama: f.lokasi.nama,
      tipe: f.lokasi.tipe,
      provinsi: f.lokasi.provinsi,
      totalFormasi: 0,
      totalKuota: 0,
    }));
    a.totalFormasi += 1;
    a.totalKuota += f.jumlah;
    for (const prov of f.lokasi.provinsiList) {
      const slug = provinsiSlug(prov);
      if (slug === f.lokasi.slug) continue;
      const p = bump(m, slug, () => ({ slug, nama: prov, tipe: "provinsi" as const, provinsi: prov, totalFormasi: 0, totalKuota: 0 }));
      p.totalFormasi += 1;
      p.totalKuota += f.jumlah;
    }
  }
  return [...m.values()].sort((a, b) => b.totalKuota - a.totalKuota);
}

export function provinsiSlug(nama: string): string {
  return PROVINSI.find((p) => p.nama === nama)?.slug ?? slugify(nama);
}

/** Formasi yang masuk ke halaman lokasi/provinsi tertentu. */
export function matchLokasi(f: Formasi, slug: string): boolean {
  if (f.lokasi.slug === slug) return true;
  return f.lokasi.provinsiList.some((p) => provinsiSlug(p) === slug);
}

export function prodiDisplay(label: string): string {
  return titleCase(label);
}
