import MiniSearch from "minisearch";
import { aggregateInstansi, aggregateJabatan, aggregateLokasi, aggregateProdi, provinsiSlug } from "./aggregate";
import { PROVINSI, titleCase } from "./normalize";
import { MINISEARCH_OPTIONS, type EntityDoc, type FormasiLite, type PenempatanTipe, type SearchIndexFile } from "./search-config";
import { extractAngkaSyarat, extractSyaratKritis, extractSyaratRec, formatTinggiCompact } from "./syarat";
import type { Formasi } from "./types";

export function buildEntityDocs(list: Formasi[]): EntityDoc[] {
  const docs: EntityDoc[] = [];
  for (const p of aggregateProdi(list)) {
    docs.push({
      id: `jurusan:${p.slug}`,
      t: "jurusan",
      slug: p.slug,
      label: titleCase(p.label),
      text: [p.nama, ...p.varian].join(" "),
      sub: p.jenjang,
      count: p.totalFormasi,
      kuota: p.totalKuota,
      jenjang: p.jenjang,
    });
  }
  for (const j of aggregateJabatan(list)) {
    docs.push({
      id: `jabatan:${j.slug}`,
      t: "jabatan",
      slug: j.slug,
      label: j.nama,
      text: [j.mapel ?? "", ...j.kode].join(" "),
      sub: j.instansi.length === 1 ? j.instansi[0] : `${j.instansi.length} instansi`,
      count: j.totalFormasi,
      kuota: j.totalKuota,
      jenjang: null,
    });
  }
  for (const i of aggregateInstansi(list)) {
    docs.push({
      id: `instansi:${i.slug}`,
      t: "instansi",
      slug: i.slug,
      label: i.nama,
      text: i.singkatan,
      sub: `${i.jabatanCount} jabatan`,
      count: i.totalFormasi,
      kuota: i.totalKuota,
      jenjang: null,
    });
  }
  for (const l of aggregateLokasi(list)) {
    if (l.tipe === "unit") continue;
    docs.push({
      id: `lokasi:${l.slug}`,
      t: "lokasi",
      slug: l.slug,
      label: l.tipe === "provinsi" && !/^prov/i.test(l.nama) ? `Provinsi ${l.nama}` : l.nama,
      text: l.provinsi ?? "",
      sub: l.tipe === "provinsi" ? "Provinsi" : l.tipe === "regional" ? "Regional" : (l.provinsi ?? ""),
      count: l.totalFormasi,
      kuota: l.totalKuota,
      jenjang: null,
    });
  }
  return docs;
}

function penempatanTipe(f: Formasi): PenempatanTipe {
  if (f.lokasi.tipe === "regional") return "regional";
  if (f.lokasi.tipe === "kabkota" || f.lokasi.tipe === "provinsi" || f.lokasi.provinsi !== null) return "daerah";
  return "pusat";
}

function compactJobdesc(raw: string | null): string {
  if (!raw) return "";
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 320);
}

export function buildSearchIndex(list: Formasi[], hash: string, generatedAt: string): SearchIndexFile {
  const prodiAgg = aggregateProdi(list);
  const prodiIdx = new Map(prodiAgg.map((p, i) => [p.slug, i]));
  const instAgg = aggregateInstansi(list);
  const instIdx = new Map(instAgg.map((x, i) => [x.slug, i]));
  const provIdx = new Map(PROVINSI.map((p, i) => [p.nama, i]));

  const formasi: FormasiLite[] = list.map((f) => ({
    id: f.id,
    j: f.jabatan.nama,
    js: f.jabatan.slug,
    i: instIdx.get(f.instansi.slug)!,
    l: f.lokasi.nama,
    ls: f.lokasi.slug,
    lt: penempatanTipe(f),
    pv: f.lokasi.provinsiList.map((p) => provIdx.get(p)).filter((x): x is number => x !== undefined),
    pg: f.jenisPengadaan,
    jf: f.jenisFormasi,
    n: f.jumlah,
    u: [f.usia.min, f.usia.max],
    g: [f.gaji.min, f.gaji.max],
    p: f.prodi.map((p) => prodiIdx.get(p.slug)!),
    w: f.terbukaSemuaJurusan,
    m: f.mapel,
    s: f.butuhStr ? 1 : 0,
    d: f.disabilitas === true || f.jenisFormasi === "PENYANDANG DISABILITAS" ? 1 : 0,
    rq: extractSyaratKritis(f.persyaratan).map((t) => t.id),
    ...(() => {
      const r = extractSyaratRec(f.persyaratan, f.jenisFormasi);
      const a = extractAngkaSyarat(f.persyaratan, f.jenisFormasi);
      const tb = formatTinggiCompact(a);
      return {
        rw: r.wajib,
        ro: r.opsional,
        ...(a.ipkMin !== null ? { ipk: a.ipkMin } : {}),
        ...(tb ? { tb } : {}),
      };
    })(),
    jd: compactJobdesc(f.jobdesc),
    fs: f.firstSeen,
  }));

  const ms = new MiniSearch<EntityDoc>(MINISEARCH_OPTIONS);
  ms.addAll(buildEntityDocs(list));

  return {
    v: hash,
    generatedAt,
    prodi: prodiAgg.map((p) => [p.slug, titleCase(p.label), p.jenjang]),
    instansi: instAgg.map((x) => [x.slug, x.nama, x.singkatan, x.logo]),
    provinsi: PROVINSI.map((p) => [provinsiSlug(p.nama), p.nama]),
    formasi,
    index: ms.toJSON(),
  };
}
