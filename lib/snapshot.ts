import type { Formasi, SnapshotFile } from "./types";

/** Dedupe teks persyaratan (rata-rata 4,7 dokumen/formasi, teksnya berulang). */
export function packSnapshot(list: Formasi[], hash: string, generatedAt: string): SnapshotFile {
  const docs: string[] = [];
  const docIdx = new Map<string, number>();
  const formasi = list.map((f) => ({
    ...f,
    persyaratan: f.persyaratan.map((p): [number, 0 | 1, string | null] => {
      let i = docIdx.get(p.nama);
      if (i === undefined) {
        i = docs.length;
        docs.push(p.nama);
        docIdx.set(p.nama, i);
      }
      return [i, p.wajib ? 1 : 0, p.khusus];
    }),
  }));
  return { version: 1, generatedAt, hash, docs, formasi };
}

export function unpackSnapshot(file: SnapshotFile): Formasi[] {
  return file.formasi.map((f) => ({
    ...f,
    persyaratan: f.persyaratan.map(([i, w, k]) => ({ nama: file.docs[i], wajib: w === 1, khusus: k })),
  }));
}
