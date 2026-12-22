import { liteToCard, type CardFormasi } from "./card";
import { dataVersion, getDataset, getMeta } from "./data";
import type { SearchIndexFile } from "./search-config";
import { createEngine, runSearch, type Engine } from "./search-engine";
import { buildSearchIndex } from "./search-index";
import { parseFilters, parseSort } from "./search-params";
import { readBuffer } from "./storage";
import { fileKey } from "./sync/manifest";
import type { Meta } from "./types";

export const FIRST_LIMIT = 20;

/** Hasil pertama dari server, ditampilkan selagi browser mengunduh indeks lengkap. */
export type FirstResults = {
  /** Jumlah formasi di daftar yang tampil lebih dulu; total mencakup juga formasi terbuka semua jurusan. */
  count: number;
  total: number;
  kuota: number;
  instansi: number;
  wild: boolean;
  partial: boolean;
  ignored: string[];
  highlight: string[];
  cards: { f: CardFormasi; viaJobdesc?: boolean }[];
};

/** Berkas indeks pencarian untuk satu rilis data. Null bila belum tersedia. */
export async function readSearchIndex(release: string | undefined, selected: Meta | null | undefined): Promise<Buffer | null> {
  const buf = await readBuffer(fileKey(release, "index/search.json"));
  if (buf || release || !selected?.hash) return buf;
  const ds = await getDataset(selected);
  if (!ds.list.length || ds.hash !== selected.hash) return null;
  return Buffer.from(JSON.stringify(buildSearchIndex(ds.list, ds.hash, selected.syncedAt ?? new Date().toISOString())));
}

let memo: { key: string | null; promise: Promise<Engine | null> } | null = null;

/** Mesin pencari di server, dimuat sekali per versi data. */
function serverEngine(meta: Meta | null): Promise<Engine | null> {
  const key = dataVersion(meta);
  if (memo?.key === key) return memo.promise;
  const promise = readSearchIndex(meta?.release, meta).then((buf) =>
    buf ? createEngine(JSON.parse(buf.toString("utf8")) as SearchIndexFile) : null,
  );
  const entry = { key, promise };
  memo = entry;
  const lupakan = () => {
    if (memo === entry) memo = null;
  };
  promise.then((e) => e ?? lupakan(), lupakan);
  return promise;
}

/** Undefined bila versi yang diminta bukan versi data terkini, null bila indeks belum tersedia. */
export async function firstResults(sp: URLSearchParams): Promise<FirstResults | null | undefined> {
  const meta = await getMeta();
  const version = sp.get("v");
  if (version && version !== dataVersion(meta)) return undefined;
  const engine = await serverEngine(meta);
  if (!engine) return null;

  const q = (sp.get("q") ?? "").slice(0, 200);
  const r = runSearch(engine, q, parseFilters(sp), parseSort(sp, q));
  const wild = r.direct.length === 0 && r.wild.length > 0;
  const list = wild ? r.wild : r.direct;
  const top = list.slice(0, FIRST_LIMIT);
  return {
    count: list.length,
    total: r.total,
    kuota: r.kuota,
    instansi: r.instansi,
    wild,
    partial: r.outcome.partial,
    ignored: r.outcome.ignored ?? [],
    highlight: [...new Set(top.flatMap((m) => [...m.matchedProdi].map((p) => engine.data.prodi[p][0])))],
    cards: top.map((m) => {
      const row = engine.data.formasi[m.idx];
      return { f: liteToCard(engine.data, row, engine.instansiRasio[row.i]), ...(m.viaJobdesc ? { viaJobdesc: true } : {}) };
    }),
  };
}
