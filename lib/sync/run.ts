import { createHash, randomUUID } from "node:crypto";
import { acquireSyncLock, BLOB_LEASE_MS } from "./lock";
import { fileKey, pruneLocal, publish, readManifest, RETENTION_MS } from "./manifest";
import { exists, stageRelease } from "./stage";
import catalogJson from "@/data/instansi-2026.json";
import { aggregateInstansi, aggregateJabatan, aggregateLokasi, aggregateProdi, aggregateWildcard } from "../aggregate";
import { instansiInfo, normalizeFormasi } from "../normalize";
import { EventResponseSchema, SourceResponseSchema, type EventItem, type FormasiRaw } from "../schema";
import { buildSearchIndex } from "../search-index";
import { readBuffer, readJSON, storageMode, write } from "../storage";
import type { Change, Formasi, Meta, QaReport, SnapshotFile, SyncLogEntry } from "../types";
import { packSnapshot, unpackSnapshot } from "../snapshot";

export const DEFAULT_SOURCE = "https://api-rekrutmen.bkn.go.id/portal/api/spf";
/** Hanya event ini yang disimpan & ditampilkan. Ubah lewat env EVENT_FILTER (pisahkan koma; nama event atau event_id). */
export const DEFAULT_EVENT_FILTER = ["Seleksi CASN Nasional 2026"];

export function eventFilterFromEnv(): string[] {
  const raw = process.env.EVENT_FILTER?.trim();
  if (!raw) return DEFAULT_EVENT_FILTER;
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Allowlist event: cocok bila nama_event atau event_id ada di filter (tanpa beda huruf besar/kecil). */
export function filterEvents(rows: FormasiRaw[], allow: string[]): { kept: FormasiRaw[]; dropped: Record<string, number> } {
  const set = new Set(allow.map((a) => a.toLowerCase()));
  const kept: FormasiRaw[] = [];
  const dropped: Record<string, number> = {};
  for (const r of rows) {
    if (set.has(r.nama_event.trim().toLowerCase()) || set.has(r.event_id.toLowerCase())) kept.push(r);
    else dropped[r.nama_event] = (dropped[r.nama_event] ?? 0) + 1;
  }
  return { kept, dropped };
}
const USER_AGENT = "FormasiMirror/1.0";
const MAX_CHANGES = 500;
const MAX_LOG = 72;

export type SyncResult = {
  ok: boolean;
  changed: boolean;
  meta: Meta;
  diff: { baru: number; dihapus: number; kuota: number } | null;
  qa: QaReport | null;
  error: string | null;
  revalidated: boolean | null;
};

type Logger = (msg: string) => void;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function fetchSource(url: string, log: Logger): Promise<unknown> {
  return fetchJsonWithRetry(url, log);
}

async function fetchJsonWithRetry(url: string, log: Logger): Promise<unknown> {
  const backoff = [2000, 4000, 8000];
  let lastErr: unknown;
  for (let attempt = 0; attempt <= backoff.length; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 60_000);
    try {
      const res = await fetch(url, {
        headers: { "Accept-Encoding": "gzip", Accept: "application/json", "User-Agent": USER_AGENT },
        signal: ctrl.signal,
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      lastErr = e;
      log(`  percobaan ${attempt + 1} gagal: ${(e as Error).message}`);
      if (attempt < backoff.length) await sleep(backoff[attempt]);
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(`Gagal fetch sumber setelah ${backoff.length + 1} percobaan: ${(lastErr as Error)?.message}`);
}

/** Turunkan URL daftar event (/portal/api/event) dari URL dasar /portal/api/spf. */
export function resolveEventUrl(source: string): string {
  const clean = source.replace(/\/+$/, "");
  if (/\/spf$/i.test(clean)) return clean.replace(/\/spf$/i, "/event");
  return "https://api-rekrutmen.bkn.go.id/portal/api/event";
}

/** Pilih event yang cocok dengan EVENT_FILTER (nama_event atau event_id, case-insensitive). */
export function selectMatchingEvents(events: EventItem[], allow: string[]): EventItem[] {
  const set = new Set(allow.map((a) => a.trim().toLowerCase()));
  return events.filter((e) => set.has(e.nama_event.trim().toLowerCase()) || set.has(e.event_id.trim().toLowerCase()));
}

/**
 * Ambil data formasi dari BKN:
 * - Bila `source` adalah endpoint dasar `/spf` (tanpa event_id), ambil daftar event dari `/event`
 *   lalu tarik `/spf/{event_id}` untuk setiap event yang cocok dengan `eventFilter`.
 * - Bila `source` sudah mengarah ke URL spesifik (mis. `/spf/{event_id}`), langsung fetch.
 */
export async function fetchFormasiRows(source: string, eventFilter: string[], log: Logger): Promise<FormasiRaw[]> {
  const clean = source.replace(/\/+$/, "");
  if (/\/spf$/i.test(clean)) {
    const eventUrl = resolveEventUrl(clean);
    log(`  ambil daftar event: ${eventUrl}`);
    const evJson = await fetchSource(eventUrl, log);
    const evParsed = EventResponseSchema.safeParse(evJson);
    if (!evParsed.success) {
      const issue = evParsed.error.issues[0];
      throw new Error(`Validasi daftar event gagal: ${issue?.path.join(".")} ${issue?.message}`);
    }
    const matched = selectMatchingEvents(evParsed.data.data, eventFilter);
    if (!matched.length) {
      const avail = evParsed.data.data.map((e) => `${e.nama_event} (${e.event_id})`).join(", ");
      throw new Error(`Tidak ada event yang cocok dengan [${eventFilter.join(", ")}]. Tersedia: ${avail || "-"}`);
    }
    const out: FormasiRaw[] = [];
    for (const ev of matched) {
      const url = `${clean}/${encodeURIComponent(ev.event_id)}`;
      log(`  ambil formasi event "${ev.nama_event}" (${ev.event_id})...`);
      const json = await fetchSource(url, log);
      const parsed = SourceResponseSchema.safeParse(json);
      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        throw new Error(`Validasi Zod gagal (${ev.event_id}): ${issue?.path.join(".")} ${issue?.message}`);
      }
      out.push(...parsed.data.data);
    }
    return out;
  }

  const json = await fetchSource(source, log);
  const parsed = SourceResponseSchema.safeParse(json);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(`Validasi Zod gagal: ${issue?.path.join(".")} ${issue?.message}`);
  }
  return parsed.data.data;
}

function stableStringify(v: unknown): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(",")}]`;
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${stableStringify(o[k])}`)
    .join(",")}}`;
}

export function hashData(rows: FormasiRaw[]): string {
  const sorted = [...rows].sort((a, b) => a.id.localeCompare(b.id));
  // Byte yang sama dengan stableStringify(sorted), tanpa menampung JSON seluruh sumber.
  const hash = createHash("sha256").update("[");
  sorted.forEach((row, i) => {
    if (i) hash.update(",");
    hash.update(stableStringify(row));
  });
  return hash.update("]").digest("hex");
}

const compositeKey = (f: Pick<Formasi, "jabatan" | "lokasi" | "jenisFormasi" | "instansi">) =>
  `${f.jabatan.kode}|${f.lokasi.raw}|${f.jenisFormasi}|${f.instansi.nama}`;

/** Bawa firstSeen/riwayat dari snapshot lama dan hitung diff. */
export function diffAndCarry(prev: Formasi[], next: Formasi[], now: string): { list: Formasi[]; changes: Change[] } {
  const prevById = new Map(prev.map((f) => [f.id, f]));
  const prevByKey = new Map<string, Formasi | null>();
  for (const f of prev) {
    const k = compositeKey(f);
    prevByKey.set(k, prevByKey.has(k) ? null : f); // null = tidak unik
  }
  const nextIds = new Set(next.map(f => f.id));
  const matched = new Set<string>();
  const changes: Change[] = [];
  const entry = (type: Change["type"], f: Formasi, before: number | null, after: number | null): Change => ({
    at: now,
    type,
    formasiId: f.id,
    jabatan: f.jabatan.nama,
    instansi: f.instansi.nama,
    lokasi: f.lokasi.nama,
    before,
    after,
  });

  const list = next.map((f) => {
    let old = prevById.get(f.id);
    if (!old) {
      const byKey = prevByKey.get(compositeKey(f));
      if (byKey && !matched.has(byKey.id) && !nextIds.has(byKey.id)) old = byKey;
    }
    if (!old) {
      if (prev.length) changes.push(entry("baru", f, null, f.jumlah));
      return f;
    }
    matched.add(old.id);
    const riwayat = [...old.riwayatKuota];
    let lastChanged = old.lastChanged;
    if (old.jumlah !== f.jumlah) {
      riwayat.push({ at: now, from: old.jumlah, to: f.jumlah });
      changes.push(entry("kuota", f, old.jumlah, f.jumlah));
      lastChanged = now;
    }
    return { ...f, firstSeen: old.firstSeen, lastChanged, riwayatKuota: riwayat.slice(-20) };
  });

  for (const old of prev) if (!matched.has(old.id)) changes.push(entry("dihapus", old, old.jumlah, null));
  return { list, changes };
}

export function buildQa(list: Formasi[], now: string): QaReport {
  const raw = new Set<string>();
  const canon = new Map<string, string>();
  const lainnya = new Set<string>();
  for (const f of list)
    for (const p of f.prodi) {
      raw.add(p.raw.trim());
      for (const r of p.rawLain) raw.add(r.trim());
      canon.set(p.slug, p.jenjang);
      if (p.jenjang === "LAINNYA") lainnya.add(p.raw);
    }
  const perJenjang: Record<string, number> = {};
  for (const j of canon.values()) perJenjang[j] = (perJenjang[j] ?? 0) + 1;
  const lokasiTak = new Set<string>();
  for (const f of list) if (f.lokasi.tipe === "kabkota" && !f.lokasi.provinsi) lokasiTak.add(f.lokasi.raw);
  return {
    generatedAt: now,
    rows: list.length,
    totalKuota: list.reduce((a, f) => a + f.jumlah, 0),
    prodiRawUnique: raw.size,
    prodiCanonicalUnique: canon.size,
    prodiPerJenjang: perJenjang,
    lainnya: [...lainnya].sort(),
    lainnyaPct: canon.size ? Math.round((lainnya.size / canon.size) * 10000) / 100 : 0,
    lokasiTakTerpetakan: [...lokasiTak].sort(),
    instansiTanpaLogo: [...new Set(list.filter((f) => !f.instansi.logo).map((f) => f.instansi.nama))].sort(),
    formasiTanpaPendidikan: list.filter((f) => !f.pendidikanRaw).length,
    mapelTurunan: list.filter((f) => f.mapel).length,
  };
}

async function syncLogos(rows: FormasiRaw[], log: Logger): Promise<Map<string, string>> {
  const out = new Map<string, string>(); // instansi slug -> /logo/<file>
  const catalogNames = (catalogJson as { instansi: { nama: string }[] }).instansi.map((i) => i.nama);
  const names = [...new Set([...rows.map((r) => r.instansi), ...catalogNames])];
  for (const nama of names) {
    const info = instansiInfo(nama);
    if (!info.logoSource) continue;
    const ext = info.logoSource.match(/\.(webp|png|jpe?g|svg)(\?|$)/i)?.[1]?.toLowerCase() ?? "webp";
    const file = `${info.slug}.${ext === "jpeg" ? "jpg" : ext}`;
    const key = `logo/${file}`;
    try {
      const existing = await readBuffer(key);
      if (!existing) {
        const res = await fetch(info.logoSource, { headers: { "User-Agent": USER_AGENT } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const type = res.headers.get("content-type") ?? "";
        if (!type.startsWith("image/")) throw new Error(`bukan gambar (${type})`);
        await write(key, Buffer.from(await res.arrayBuffer()), type, { immutable: true });
        log(`  logo diunduh: ${nama}`);
      }
      out.set(info.slug, `/logo/${file}`);
    } catch (e) {
      log(`  logo gagal (${nama}): ${(e as Error).message} -> monogram`);
    }
  }
  return out;
}

async function revalidate(log: Logger): Promise<boolean | null> {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const secret = process.env.REVALIDATE_SECRET?.trim();
  if (!site || !secret) {
    log("  revalidate dilewati (NEXT_PUBLIC_SITE_URL / REVALIDATE_SECRET kosong)");
    return null;
  }
  try {
    const res = await fetch(`${site.replace(/\/+$/, "")}/api/revalidate`, {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}` },
    });
    log(`  revalidate: HTTP ${res.status}`);
    return res.ok;
  } catch (e) {
    log(`  revalidate gagal: ${(e as Error).message}`);
    return false;
  }
}

async function alert(message: string, log: Logger) {
  const url = process.env.ALERT_WEBHOOK_URL?.trim();
  if (!url) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: message, text: message }),
    });
    log("  alert terkirim");
  } catch (e) {
    log(`  alert gagal: ${(e as Error).message}`);
  }
}

function emptyMeta(source: string): Meta {
  return {
    version: 1,
    source,
    hash: null,
    status: "empty",
    syncedAt: null,
    checkedAt: null,
    lastAttemptAt: null,
    lastError: null,
    failStreak: 0,
    durationMs: null,
    rows: 0,
    totalKuota: 0,
    counts: { instansi: 0, jabatan: 0, lokasi: 0, prodi: 0, prodiRaw: 0, event: 0 },
  };
}

type Options = { log?: Logger; force?: boolean; skipRevalidate?: boolean };

export async function runSync(opts: Options = {}): Promise<SyncResult> {
  const log = opts.log ?? (() => {});
  const source = process.env.SOURCE_URL?.trim() || DEFAULT_SOURCE;
  let unlock: (() => Promise<void>) | undefined;
  let meta = emptyMeta(source);
  try {
    const started = Date.now();
    unlock = await acquireSyncLock();
    const current = await readManifest();
    meta = current.state.meta ?? meta;
    return await syncLocked(opts, log, source, meta, current, started);
  } catch (e) {
    const error = (e as Error).message;
    log(`GAGAL: ${error}`);
    return { ok: false, changed: false, meta, diff: null, qa: null, error, revalidated: null };
  } finally {
    await unlock?.().catch(e => log(`Gagal melepas lock: ${e.message}`));
  }
}

async function syncLocked(opts: Options, log: Logger, source: string, prevMeta: Meta,
  { state, etag }: Awaited<ReturnType<typeof readManifest>>, t0: number): Promise<SyncResult> {
  const now = new Date().toISOString();
  log(`Sync ${now} · storage=${storageMode()} · sumber=${source}`);

  const previous = (file: string) => fileKey(prevMeta.release, file);
  const commit = async (meta: Meta, entry: SyncLogEntry) => {
    const history = [...state.history];
    if (prevMeta.release && prevMeta.release !== meta.release) {
      history.unshift({ release: prevMeta.release, retiredAt: Date.now() });
    }
    const next = {
      ...state, meta, log: [entry, ...state.log].slice(0, MAX_LOG),
      history: history.filter((h, i) => !i || Date.now() - h.retiredAt < RETENTION_MS),
    };
    if (storageMode() === "blob" && Date.now() - t0 >= BLOB_LEASE_MS) {
      throw new Error("Waktu penguncian Blob habis sebelum publikasi");
    }
    await publish(next, etag);
    if (meta.release) await pruneLocal(next).catch(e => log(`Pembersihan ditunda: ${e.message}`));
  };

  const fail = async (error: string): Promise<SyncResult> => {
    const meta: Meta = {
      ...prevMeta,
      source,
      status: prevMeta.hash ? "stale" : "empty",
      lastAttemptAt: now,
      lastError: error,
      failStreak: prevMeta.failStreak + 1,
      durationMs: Date.now() - t0,
    };
    await commit(meta, { at: now, ok: false, changed: false, rows: null, totalKuota: null, durationMs: meta.durationMs!, error, diff: null });
    log(`GAGAL: ${error}`);
    if (meta.failStreak >= 3) await alert(`[Formasi] Sync gagal ${meta.failStreak}x berturut-turut: ${error}`, log);
    return { ok: false, changed: false, meta, diff: null, qa: null, error, revalidated: null };
  };

  // 1. Fetch + validasi (mendukung endpoint 2-tahap BKN: /event -> /spf/{event_id})
  const eventFilter = eventFilterFromEnv();
  let rows: FormasiRaw[];
  try {
    rows = await fetchFormasiRows(source, eventFilter, log);
  } catch (e) {
    return fail((e as Error).message);
  }
  log(`  diterima ${rows.length} baris dari sumber`);

  // Hanya event yang diizinkan; event lain dibuang sebelum apa pun disimpan.
  const { kept, dropped } = filterEvents(rows, eventFilter);
  rows = kept;
  log(`  filter event [${eventFilter.join(", ")}]: ${rows.length} baris disimpan`);
  for (const [ev, n] of Object.entries(dropped)) log(`    dibuang: ${ev} (${n} baris)`);
  if (rows.length === 0) return fail(`Tidak ada baris untuk event ${eventFilter.join(", ")}; snapshot lama dipertahankan`);

  // Filter berubah sejak sync terakhir -> anggap mulai dari nol (tanpa cek 50% & tanpa diff ke data lama).
  const filterChanged = JSON.stringify(prevMeta.eventFilter ?? null) !== JSON.stringify(eventFilter);
  if (filterChanged && prevMeta.hash) log("  filter event berubah: snapshot lama tidak dibandingkan");

  if (!filterChanged && prevMeta.rows > 0 && rows.length < prevMeta.rows * 0.5) {
    return fail(`Jumlah baris ${rows.length} < 50% snapshot sebelumnya (${prevMeta.rows}); snapshot lama dipertahankan`);
  }
  if (rows.length === 0) return fail("Sumber mengembalikan 0 baris");

  // 2. Hash
  const hash = hashData(rows);
  if (new Set(rows.map(r => r.id)).size !== rows.length) return fail("ID formasi BKN berulang");
  const hasLatest = prevMeta.hash !== null && await exists(previous("snapshot/latest.json"));
  if (!opts.force && !filterChanged && prevMeta.release && hasLatest && hash === prevMeta.hash && await exists(previous("index/search.json"))) {
    const meta: Meta = { ...prevMeta, source, eventFilter, status: "ok", checkedAt: now, lastAttemptAt: now, lastError: null, failStreak: 0, durationMs: Date.now() - t0 };
    await commit(meta, { at: now, ok: true, changed: false, rows: meta.rows, totalKuota: meta.totalKuota, durationMs: meta.durationMs!, error: null, diff: null });
    log("  tidak ada perubahan (hash sama)");
    const revalidated = opts.skipRevalidate ? null : await revalidate(log);
    return { ok: true, changed: false, meta, diff: null, qa: null, error: null, revalidated };
  }

  // 3. Logo + normalisasi
  const logos = await syncLogos(rows, log);
  const normalized = rows.map((r) => normalizeFormasi(r, { now, logoUrl: (slug) => logos.get(slug) ?? null }));

  // 4. Diff
  const prevSnap = hasLatest && !filterChanged ? await readJSON<SnapshotFile>(previous("snapshot/latest.json")) : null;
  if (prevSnap && (prevSnap.hash !== prevMeta.hash || prevSnap.formasi.length !== prevMeta.rows)) {
    throw new Error("Snapshot lama tidak sesuai dengan metadata");
  }
  const prevList = prevSnap ? unpackSnapshot(prevSnap) : [];
  const { list, changes } = diffAndCarry(prevList, normalized, now);
  list.sort((a, b) => b.jumlah - a.jumlah || a.jabatan.nama.localeCompare(b.jabatan.nama));
  const diff = {
    baru: changes.filter((c) => c.type === "baru").length,
    dihapus: changes.filter((c) => c.type === "dihapus").length,
    kuota: changes.filter((c) => c.type === "kuota").length,
  };
  log(`  diff: +${diff.baru} baru, -${diff.dihapus} dihapus, ${diff.kuota} kuota berubah`);

  // 5. Tulis semua file
  const prevChanges = filterChanged ? [] : ((await readJSON<Change[]>(previous("changes.json"))) ?? []);
  const prodiAgg = aggregateProdi(list);
  const jabatanAgg = aggregateJabatan(list);
  const instansiAgg = aggregateInstansi(list);
  const lokasiAgg = aggregateLokasi(list);
  const qa = buildQa(list, now);
  const release = randomUUID();
  const stage = await stageRelease(release);
  const snapshot = packSnapshot(list, hash, now);
  if (snapshot.formasi.length !== rows.length || qa.totalKuota !== rows.reduce((n, r) => n + r.jumlah, 0)) {
    throw new Error("Jumlah formasi atau kuota snapshot tidak sesuai sumber");
  }
  await stage.save("snapshot/latest.json", snapshot);
  await stage.save("changes.json", [...changes, ...prevChanges].slice(0, MAX_CHANGES));
  const index = buildSearchIndex(list, hash, now);
  if (index.v !== hash || index.formasi.length !== list.length ||
      index.formasi.some((f, i) => f.id !== list[i].id || f.n !== list[i].jumlah)) {
    throw new Error("Indeks pencarian tidak sesuai snapshot");
  }
  await stage.save("index/search.json", index);
  await stage.save("agg/jurusan.json", { generatedAt: now, wildcard: aggregateWildcard(list), prodi: prodiAgg });
  await stage.save("agg/jabatan.json", { generatedAt: now, jabatan: jabatanAgg });
  await stage.save("agg/instansi.json", { generatedAt: now, instansi: instansiAgg });
  await stage.save("agg/lokasi.json", { generatedAt: now, lokasi: lokasiAgg });
  await stage.save("qa.json", qa);

  const meta: Meta = {
    version: 1,
    release,
    source,
    hash,
    status: "ok",
    syncedAt: now,
    checkedAt: now,
    lastAttemptAt: now,
    lastError: null,
    failStreak: 0,
    durationMs: Date.now() - t0,
    rows: list.length,
    totalKuota: qa.totalKuota,
    counts: {
      instansi: instansiAgg.length,
      jabatan: jabatanAgg.length,
      lokasi: lokasiAgg.filter((l) => l.tipe !== "provinsi" || list.some((f) => f.lokasi.slug === l.slug)).length,
      prodi: prodiAgg.length,
      prodiRaw: qa.prodiRawUnique,
      event: new Set(list.map((f) => f.event.id)).size,
    },
    eventFilter,
    events: [...new Set(list.map((f) => f.event.nama))].sort(),
  };
  await stage.save("meta.json", meta);
  await stage.save("raw.json.gz", { fetchedAt: now, source, eventFilter, data: rows });
  await stage.verify();
  await commit(meta, { at: now, ok: true, changed: true, rows: meta.rows, totalKuota: meta.totalKuota, durationMs: meta.durationMs!, error: null, diff });

  const revalidated = opts.skipRevalidate ? null : await revalidate(log);
  const qaWarn: string[] = [];
  if (qa.instansiTanpaLogo.length) qaWarn.push(`instansi tanpa logo: ${qa.instansiTanpaLogo.join(", ")}`);
  if (qa.lokasiTakTerpetakan.length) qaWarn.push(`lokasi tak terpetakan: ${qa.lokasiTakTerpetakan.slice(0, 5).join(", ")}`);
  if (qaWarn.length) {
    const msg = `[Formasi QA] ${qaWarn.join(" | ")}`;
    log(`  PERINGATAN QA: ${qaWarn.join(" | ")}`);
    await alert(msg, log);
  }
  return { ok: true, changed: true, meta, diff, qa, error: null, revalidated };
}
