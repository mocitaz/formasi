import type { GscQueryRow } from "./gsc";

/** Halaman yang sudah ada, dengan nama-nama yang biasa dipakai orang untuk mencarinya. */
export type CatalogEntry = { path: string; label: string; names: string[]; kind: "instansi" | "jabatan" | "panduan" };
export type PageMeta = { path: string; title: string; description: string };
export type OpportunityKind = "judul" | "deskripsi" | "isi" | "tautan" | "baru";

export type SeoOpportunity = {
  /** Alamat halaman, atau "baru:<topik>" bila belum ada halamannya. */
  id: string;
  kind: OpportunityKind;
  label: string;
  path: string | null;
  queries: GscQueryRow[];
  impressions: number;
  clicks: number;
  ctr: number;
  position: number;
  /** Perkiraan tambahan klik pada rentang yang sama. */
  gain: number;
  title: string | null;
  missing: string[];
  action: string;
};

const BRAND = /portal\s*cpns/i;
const DORK = /(-?site:|inurl:|intitle:|filetype:|"|\bhttps?:|www\.)/i;
/** Orang yang mengetik ini mencari situs resmi, bukan penjelasan. Kliknya hampir tidak bisa direbut. */
const OFFICIAL = /\b(sscasn|sscn|login|masuk|portal|website|web|situs|link|go\.id|daftar akun)\b/i;
const MAJOR = /\b(jurusan|prodi|lulusan|s[- ]?[12]|d[- ]?(3|4|iii|iv))\b/i;
const FILLER = new Set(
  "cpns casn asn pns 2025 2026 2027 formasi kuota lowongan rekrutmen penerimaan seleksi daftar info informasi dan di ke dari untuk yang pada atau dengan apa saja berapa cara".split(" "),
);
const NAME_FILLER = new Set("kementerian badan republik indonesia negara nasional ri ahli pertama terampil mahir pemula dan".split(" "));
const GENERIC_PATHS = new Set(["/", "/cari", "/instansi", "/jabatan", "/panduan", "/statistik", "/informasi", "/paket", "/rekomendasi"]);

export const isBrandQuery = (q: string) => BRAND.test(q);
export const isNoiseQuery = (q: string) => q.trim().length < 4 || q.length > 90 || DORK.test(q);
export const isOfficialQuery = (q: string) => !isBrandQuery(q) && OFFICIAL.test(q);

const PAGE_LABEL: Record<string, string> = {
  "/": "Beranda", "/cari": "Cari formasi", "/instansi": "Daftar instansi", "/jabatan": "Daftar jabatan",
  "/panduan": "Panduan", "/statistik": "Statistik pelamar", "/informasi": "Jadwal dan informasi", "/tryout": "Tryout", "/skb": "Kalkulator SKB",
};

const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
const topicWords = (q: string) => words(q).filter((w) => !FILLER.has(w));

/** Patokan CTR per posisi, sengaja dibuat hati-hati supaya perkiraannya tidak muluk. */
const CTR_CURVE = [0.25, 0.13, 0.09, 0.065, 0.05, 0.04, 0.032, 0.026, 0.022, 0.018];
export function expectedCtr(position: number): number {
  if (position < 1) return 0;
  return CTR_CURVE[Math.round(position) - 1] ?? 0.006;
}

/** Cari halaman yang sudah membahas kueri ini: semua kata penting pada salah satu namanya harus ada di kueri. */
export function findExistingPage(query: string, catalog: CatalogEntry[]): CatalogEntry | null {
  const q = new Set(words(query));
  const major = MAJOR.test(query);
  const rank = { jabatan: 0.5, panduan: 0.2, instansi: 0 };
  let best: CatalogEntry | null = null;
  let bestScore = 0;
  for (const entry of catalog) {
    // "S1 pertanian" menanyakan jurusan, bukan Kementerian Pertanian
    if (major && entry.kind === "instansi") continue;
    for (const name of entry.names) {
      const all = words(name);
      const key = entry.kind === "panduan" ? all.filter((w) => !FILLER.has(w)) : all.filter((w) => !NAME_FILLER.has(w));
      const need = key.length ? key : all;
      if (!need.length || (entry.kind === "panduan" && need.length < 2) || !need.every((w) => q.has(w))) continue;
      const score = need.length + rank[entry.kind];
      if (score > bestScore) {
        best = entry;
        bestScore = score;
      }
    }
  }
  return best;
}

function combine(rows: GscQueryRow[]) {
  const impressions = rows.reduce((s, r) => s + r.impressions, 0);
  const clicks = rows.reduce((s, r) => s + r.clicks, 0);
  const position = rows.reduce((s, r) => s + r.position * r.impressions, 0) / Math.max(1, impressions);
  return { impressions, clicks, ctr: Math.round((clicks / Math.max(1, impressions)) * 1000) / 10, position: Math.round(position * 10) / 10 };
}

/** Kata yang sering diketik orang tetapi tidak ada di teks. */
function missingWords(rows: GscQueryRow[], text: string, share: number): string[] {
  const have = new Set(words(text));
  const weight = new Map<string, number>();
  for (const r of rows) {
    for (const w of new Set(words(r.query))) {
      if (have.has(w) || w.length < 3 || /^\d+$/.test(w) || (FILLER.has(w) && w !== "casn")) continue;
      weight.set(w, (weight.get(w) ?? 0) + r.impressions);
    }
  }
  const total = rows.reduce((s, r) => s + r.impressions, 0);
  return [...weight].filter(([, n]) => n >= total * share).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([w]) => w);
}

const quote = (list: string[]) => list.map((w) => `"${w}"`).join(", ");

export function buildOpportunities({ pairs, catalog, metas = [], limit = 8 }: {
  /** Pasangan kueri dan halaman dari Search Console. */
  pairs: GscQueryRow[];
  catalog: CatalogEntry[];
  metas?: PageMeta[];
  limit?: number;
}): { items: SeoOpportunity[]; skippedOfficial: number; competing: { query: string; paths: string[]; impressions: number }[]; missed: number; earned: number } {
  const useful = pairs.filter((r) => r.path && r.position >= 1 && !isBrandQuery(r.query) && !isNoiseQuery(r.query));
  const official = useful.filter((r) => isOfficialQuery(r.query));
  const rows = useful.filter((r) => !isOfficialQuery(r.query));

  const groups = new Map<string, { path: string | null; label: string; elsewhere: boolean; rows: GscQueryRow[] }>();
  for (const r of rows) {
    const path = r.path!;
    const generic = GENERIC_PATHS.has(path);
    const existing = generic ? findExistingPage(r.query, catalog) : null;
    const topic = topicWords(r.query).sort().join("-");
    // Kueri umum seperti "formasi cpns 2026" memang tempatnya di halaman utama
    const target = existing?.path ?? (generic && topic ? null : path);
    const id = target ?? `baru:${topic}`;
    const label = existing?.label ?? catalog.find((c) => c.path === path)?.label ?? (target ? PAGE_LABEL[path] ?? path : topicWords(r.query).join(" "));
    const g = groups.get(id) ?? { path: target, label, elsewhere: false, rows: [] };
    if (existing && existing.path !== path) g.elsewhere = true;
    g.rows.push(r);
    groups.set(id, g);
  }

  const metaByPath = new Map(metas.map((m) => [m.path, m]));
  const items: SeoOpportunity[] = [];
  let missed = 0;
  for (const [id, g] of groups) {
    const total = combine(g.rows);
    if (total.position > 20) continue;
    // Halaman 2 dinilai seolah naik ke posisi 8, bukan langsung ke puncak
    const gain = Math.round(g.rows.reduce((s, r) => s + Math.max(0, r.impressions * expectedCtr(r.position > 10.5 ? 8 : r.position) - r.clicks), 0));
    // Kurang sedikit dari patokan itu wajar, bukan masalah
    if (gain < 1 || gain < (total.clicks + gain) * 0.3) continue;
    missed += gain;
    if (total.impressions < 20) continue;

    const queries = [...g.rows].sort((a, b) => b.impressions - a.impressions);
    const meta = g.path ? metaByPath.get(g.path) : undefined;
    const missing = meta ? missingWords(g.rows, meta.title, 0.4) : [];
    const missingDesc = meta ? missingWords(g.rows, `${meta.title} ${meta.description}`, 0.2) : [];
    let kind: OpportunityKind;
    let action: string;
    if (!g.path) {
      kind = "baru";
      action = "Belum ditemukan halaman khusus untuk topik ini. Buat hanya bila kita punya datanya dan isinya berbeda dari halaman yang ada.";
    } else if (g.elsewhere && queries.every((r) => r.path !== g.path)) {
      kind = "tautan";
      action = `Google menampilkan ${queries[0].path}, padahal halaman khususnya sudah ada. Tambah tautan ke halaman ini dari ${queries[0].path} dan panduan terkait.`;
    } else if (total.position > 10.5) {
      kind = "isi";
      action = "Masih di halaman 2 Google. Lengkapi jawaban di halamannya, lalu tambah tautan dari halaman lain yang membahas topik sama.";
    } else if (missing.length) {
      kind = "judul";
      action = `Masukkan ${quote(missing)} ke judul. Kata itu sering dicari, tetapi belum ada di sana.`;
    } else if (missingDesc.length) {
      kind = "deskripsi";
      action = `Judul sudah tepat. Sebut juga ${quote(missingDesc)} di deskripsi dan isi halaman.`;
    } else if (meta) {
      kind = "deskripsi";
      action = "Judul sudah memuat kata yang dicari. Buat deskripsinya langsung menjawab dengan angka: kuota, rasio pelamar, atau jurusan.";
    } else {
      kind = "judul";
      action = `Periksa apakah judul dan deskripsinya menjawab "${queries[0].query}".`;
    }
    items.push({ id, kind, label: g.label, path: g.path, queries: queries.slice(0, 4), ...total, gain, title: meta?.title || null, missing, action });
  }
  items.sort((a, b) => b.gain - a.gain || b.impressions - a.impressions);

  const perQuery = new Map<string, Map<string, number>>();
  for (const r of rows) {
    if (GENERIC_PATHS.has(r.path!) || r.impressions < 10) continue;
    const m = perQuery.get(r.query) ?? new Map<string, number>();
    m.set(r.path!, (m.get(r.path!) ?? 0) + r.impressions);
    perQuery.set(r.query, m);
  }
  const competing = [...perQuery]
    .filter(([, m]) => m.size > 1)
    .map(([query, m]) => ({ query, paths: [...m].sort((a, b) => b[1] - a[1]).map(([p]) => p), impressions: [...m.values()].reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 3);

  return {
    items: items.slice(0, limit),
    skippedOfficial: new Set(official.map((r) => r.query)).size,
    competing,
    missed,
    earned: rows.reduce((s, r) => s + r.clicks, 0),
  };
}

export type PageTrend = { path: string; clicks: number; impressions: number; ctr: number; position: number; prevClicks: number; prevPosition: number | null };

/** Halaman yang kliknya turun tajam dibanding rentang sebelumnya. Angka kecil diabaikan karena naik turunnya wajar. */
export function decliningPages(trends: PageTrend[]): PageTrend[] {
  return trends
    .filter((t) => t.prevClicks >= 10 && t.clicks <= t.prevClicks * 0.6)
    .sort((a, b) => b.prevClicks - b.clicks - (a.prevClicks - a.clicks))
    .slice(0, 3);
}
