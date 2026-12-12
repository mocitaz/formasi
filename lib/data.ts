import { unstable_cache } from "next/cache";
import {
  aggregateInstansi,
  aggregateJabatan,
  aggregateLokasi,
  aggregateProdi,
  aggregateWildcard,
  matchLokasi,
  type InstansiAgg,
  type JabatanAgg,
  type LokasiAgg,
  type ProdiAgg,
  type WildcardAgg,
} from "./aggregate";
import { readJSON } from "./storage";
import { unpackSnapshot } from "./snapshot";
import type { Change, Formasi, Jenjang, Meta, SnapshotFile, SyncLogEntry } from "./types";

export const DATA_TAG = "formasi";

/** File kecil: di-cache Next dengan tag "formasi" (revalidateTag menyegarkan semua halaman). */
export const getMeta = unstable_cache(async () => readJSON<Meta>("meta.json"), ["meta.json"], {
  tags: [DATA_TAG],
  revalidate: 3600,
});

export const getChanges = unstable_cache(async () => (await readJSON<Change[]>("changes.json")) ?? [], ["changes.json"], {
  tags: [DATA_TAG],
  revalidate: 3600,
});

export const getSyncLog = unstable_cache(async () => (await readJSON<SyncLogEntry[]>("sync-log.json")) ?? [], ["sync-log.json"], {
  tags: [DATA_TAG],
  revalidate: 3600,
});

export type Dataset = {
  hash: string | null;
  list: Formasi[];
  byId: Map<string, Formasi>;
  prodi: ProdiAgg[];
  prodiBySlug: Map<string, ProdiAgg>;
  wildcard: WildcardAgg[];
  jabatan: JabatanAgg[];
  jabatanBySlug: Map<string, JabatanAgg>;
  instansi: InstansiAgg[];
  instansiBySlug: Map<string, InstansiAgg>;
  lokasi: LokasiAgg[];
  lokasiBySlug: Map<string, LokasiAgg>;
};

function build(list: Formasi[], hash: string | null): Dataset {
  const prodi = aggregateProdi(list);
  const jabatan = aggregateJabatan(list);
  const instansi = aggregateInstansi(list);
  const lokasi = aggregateLokasi(list);
  return {
    hash,
    list,
    byId: new Map(list.map((f) => [f.id, f])),
    prodi,
    prodiBySlug: new Map(prodi.map((p) => [p.slug, p])),
    wildcard: aggregateWildcard(list),
    jabatan,
    jabatanBySlug: new Map(jabatan.map((j) => [j.slug, j])),
    instansi,
    instansiBySlug: new Map(instansi.map((i) => [i.slug, i])),
    lokasi,
    lokasiBySlug: new Map(lokasi.map((l) => [l.slug, l])),
  };
}

// latest.json > 2 MB (batas Data Cache), jadi di-memo di globalThis agar tidak di-parse ulang saat HMR di next dev.
const globalForData = globalThis as unknown as {
  __formasiDatasetMemo?: { hash: string | null; promise: Promise<Dataset> } | null;
};

export async function getDataset(): Promise<Dataset> {
  const meta = await getMeta();
  const hash = meta?.hash ?? null;
  // Kunci memo = hash + waktu sync: `sync --force` (mis. logo baru) menulis ulang data walau hash sumber sama.
  const key = hash ? `${hash}|${meta?.syncedAt ?? ""}` : null;
  const memo = globalForData.__formasiDatasetMemo;
  if (memo && memo.hash === key) return memo.promise;
  const promise = (async () => {
    const snap = hash ? await readJSON<SnapshotFile>("snapshot/latest.json") : null;
    return build(snap ? unpackSnapshot(snap) : [], snap?.hash ?? null);
  })();
  globalForData.__formasiDatasetMemo = { hash: key, promise };
  promise.catch(() => {
    if (globalForData.__formasiDatasetMemo?.promise === promise) globalForData.__formasiDatasetMemo = null;
  });
  return promise;
}

/** Formasi yang menerima prodi (langsung) + formasi "SEMUA JURUSAN" di jenjang yang sama. */
export function formasiForProdi(ds: Dataset, slug: string, jenjang: Jenjang) {
  const direct = ds.list.filter((f) => f.prodi.some((p) => p.slug === slug));
  const directIds = new Set(direct.map((f) => f.id));
  const wildcard = ds.list.filter((f) => !directIds.has(f.id) && f.terbukaSemuaJurusan.includes(jenjang));
  return { direct, wildcard };
}

export function formasiForLokasi(ds: Dataset, slug: string) {
  return ds.list.filter((f) => matchLokasi(f, slug));
}

export function sumKuota(list: Formasi[]): number {
  return list.reduce((a, f) => a + f.jumlah, 0);
}

export function groupCount<T>(list: Formasi[], key: (f: Formasi) => T) {
  const m = new Map<T, { formasi: number; kuota: number }>();
  for (const f of list) {
    const k = key(f);
    const v = m.get(k) ?? { formasi: 0, kuota: 0 };
    v.formasi += 1;
    v.kuota += f.jumlah;
    m.set(k, v);
  }
  return [...m.entries()].sort((a, b) => b[1].kuota - a[1].kuota);
}

/** Hitung formasi & kuota per prodi dalam sekumpulan formasi. */
export function prodiCount(list: Formasi[]) {
  const m = new Map<string, { slug: string; label: string; formasi: number; kuota: number }>();
  for (const f of list)
    for (const p of f.prodi) {
      const v = m.get(p.slug) ?? { slug: p.slug, label: p.label, formasi: 0, kuota: 0 };
      v.formasi += 1;
      v.kuota += f.jumlah;
      m.set(p.slug, v);
    }
  return [...m.values()].sort((a, b) => b.kuota - a.kuota);
}

/** Penanda versi untuk URL index pencarian di klien (berubah saat data atau sync --force berubah). */
export function dataVersion(meta: Meta | null): string | null {
  if (!meta?.hash) return null;
  return `${meta.hash.slice(0, 12)}-${meta.syncedAt ? Date.parse(meta.syncedAt).toString(36) : "0"}`;
}
