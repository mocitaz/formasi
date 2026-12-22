import type { Dataset } from "./data";

/** Kosakata nama jurusan, jabatan, instansi, dan lokasi: kata -> jumlah kemunculan. */
type Kosakata = { target: Map<string, number>; dikenal: Set<string> };

const kata = (s: string) => s.toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 4);

let cache: { ds: Dataset; kosakata: Kosakata } | null = null;

function kosakataUntuk(ds: Dataset): Kosakata {
  if (cache?.ds === ds) return cache.kosakata;
  const target = new Map<string, number>();
  const tambah = (teks: string, n: number) => {
    for (const w of kata(teks)) target.set(w, (target.get(w) ?? 0) + n);
  };
  for (const p of ds.prodi) tambah(p.nama, p.totalFormasi);
  for (const j of ds.jabatan) tambah(j.nama, j.totalFormasi);
  for (const i of ds.instansi) tambah(`${i.nama} ${i.singkatan}`, i.totalFormasi);
  const unit = new Map<string, number>();
  for (const l of ds.lokasi) {
    if (l.tipe !== "unit") tambah(l.nama, l.totalFormasi);
    else for (const w of kata(l.nama)) unit.set(w, (unit.get(w) ?? 0) + 1);
  }
  // Kata di nama unit ("bandung", "surabaya") bukan salah ketik, tetapi juga bukan usulan karena tidak punya saran sendiri
  const dikenal = new Set([...unit].filter(([, n]) => n >= 3).map(([w]) => w));
  cache = { ds, kosakata: { target, dikenal } };
  return cache.kosakata;
}

/** Jarak edit dengan huruf tertukar dihitung satu; berhenti bila pasti melewati `maks`. */
export function jarakEdit(a: string, b: string, maks: number): number {
  if (Math.abs(a.length - b.length) > maks) return maks + 1;
  let lalu2: number[] = [];
  let lalu = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const kini = [i];
    for (let j = 1; j <= b.length; j++) {
      const beda = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(lalu[j] + 1, kini[j - 1] + 1, lalu[j - 1] + beda);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, lalu2[j - 2] + 1);
      kini.push(v);
    }
    if (Math.min(...kini) > maks) return maks + 1;
    lalu2 = lalu;
    lalu = kini;
  }
  return lalu[b.length];
}

/** Betulkan salah ketik per kata ("teknik infomatika" -> "teknik informatika"). Null bila tidak ada yang perlu dibetulkan. */
export function koreksiKetik(ds: Dataset, text: string): string | null {
  const { target, dikenal } = kosakataUntuk(ds);
  let berubah = false;
  const hasil = text.split(" ").map((t) => {
    if (t.length < 4 || !/^[a-z]+$/.test(t) || target.has(t) || dikenal.has(t)) return t;
    const maks = t.length >= 8 ? 2 : 1;
    let best: { w: string; d: number; n: number } | null = null;
    for (const [w, n] of target) {
      if (w.startsWith(t)) return t; // belum selesai diketik
      const d = jarakEdit(t, w, maks);
      if (d <= maks && (!best || d < best.d || (d === best.d && n > best.n))) best = { w, d, n };
    }
    if (!best) return t;
    berubah = true;
    return best.w;
  });
  return berubah ? hasil.join(" ") : null;
}
