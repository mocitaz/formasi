import { effectiveProduct } from "./promo";
import { BANK_MODULE_FILES } from "./bank-modules";
import { promises as fs } from "node:fs";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import starterJson from "@/data/bank-soal-skd-starter.json";
import skbStarterJson from "@/data/bank-soal-skb-starter.json";
import retiredJson from "@/data/soal-pensiun.json";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema, type DbOrTx } from "@/lib/db";
import { insertRevisions, type NewRevision } from "./revisions";
import type { BankQuestion, TryoutPackage } from "./taxonomy";

export type AdminProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceIdr: number;
  strikePriceIdr?: number;
  durationDays: number;
  tier: "ECERAN" | "SKD_INTENSIF" | "ALL_ACCESS";
  isActive: boolean;
  promoPriceIdr?: number;
  promoStartsAt?: string | null;
  promoEndsAt?: string | null;
  /** Hanya ada di hasil baca saat promo berlaku (lihat ./promo). */
  basePriceIdr?: number;
  baseStrikePriceIdr?: number;
};

export type PaymentMethodConfig = {
  code: string;
  label: string;
  enabled: boolean;
};

export type LocalBankStore = {
  questions: BankQuestion[];
  packages: TryoutPackage[];
  products: AdminProduct[];
  paymentMethods: PaymentMethodConfig[];
  /** Soal yang pernah dipakai paket yang sudah dihapus. Tidak pernah masuk latihan publik. */
  lockedQuestionIds?: string[];
};

/** Bentuk yang disimpan di DB: hanya selisih dari bank bawaan (data/bank-soal/*.json). */
export type PersistedBankStore = Partial<LocalBankStore> & {
  deletedQuestionIds?: string[];
  deletedPackageIds?: string[];
};

const STORE_FILE = path.join(process.cwd(), ".data", "tryout-bank.json");
const BANK_DIR = path.join(process.cwd(), "data", "bank-soal");

/**
 * Soal lama paket bawaan yang isinya sudah diganti. Tetap ada di bank untuk sesi dan riwayat peserta, tetapi tidak
 * pernah menjadi latihan publik karena salinannya masih dipakai paket lain.
 */
const retired = new Map(Object.entries(retiredJson as Record<string, string[]>).map(([id, ids]) => [id, new Set(ids)]));
const retiredIds = [...retired.values()].flatMap((ids) => [...ids]);

/** Suntingan admin yang tersimpan sebelum isi paket diganti masih membawa susunan lama. */
function isRetiredArrangement(p: TryoutPackage): boolean {
  const old = retired.get(p.id);
  return Boolean(old) && p.questionIds.filter((id) => old!.has(id)).length * 2 > p.questionIds.length;
}

let cachedModularDefault: LocalBankStore | null = null;
let cachedDefaultQuestionStable: Map<string, string> | null = null;
let bankTableEnsured = false;
let pgBankCache: { store: LocalBankStore; expiresAt: number } | null = null;
// Mutasi lewat mutateBank() selalu langsung menyegarkan pgBankCache, sehingga TTL 5 menit aman dan jauh meringankan CPU Postgres.
const PG_BANK_CACHE_TTL_MS = 300_000;
const PG_BANK_RETRY_MS = 10_000;

async function ensureBankStateTable(): Promise<void> {
  if (bankTableEnsured || !isDbConfigured()) return;
  const db = getDb();
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS app_bank_state (
      id text PRIMARY KEY,
      payload jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  bankTableEnsured = true;
}

/** JSON dengan urutan key tetap, karena kolom jsonb PostgreSQL mengubah urutan key. */
function stable(v: unknown): string {
  return JSON.stringify(v, (_k, val: unknown) =>
    val && typeof val === "object" && !Array.isArray(val)
      ? Object.fromEntries(Object.entries(val).sort(([a], [b]) => a.localeCompare(b)))
      : val,
  );
}

/**
 * Simpan hanya soal/paket yang berbeda dari bawaan, plus daftar ID bawaan yang dihapus. Dengan begitu perbaikan
 * soal di repo tetap sampai ke produksi, dan soal bawaan yang dihapus admin tidak muncul lagi.
 */
export function diffFromDefault(def: LocalBankStore, store: LocalBankStore): PersistedBankStore {
  const changedQuestions = () => {
    const baseById =
      cachedModularDefault && def.questions.length === cachedModularDefault.questions.length
        ? (cachedDefaultQuestionStable ??= new Map(def.questions.map((x) => [x.id, stable(x)])))
        : new Map(def.questions.map((x) => [x.id, stable(x)]));
    return store.questions.filter((x) => baseById.get(x.id) !== stable(x));
  };
  const changed = <T extends { id: string }>(base: T[], cur: T[]) => {
    const baseById = new Map(base.map((x) => [x.id, stable(x)]));
    return cur.filter((x) => baseById.get(x.id) !== stable(x));
  };
  const removed = (base: { id: string }[], cur: { id: string }[]) => {
    const ids = new Set(cur.map((x) => x.id));
    return base.filter((x) => !ids.has(x.id)).map((x) => x.id);
  };
  return {
    questions: changedQuestions(),
    packages: changed(def.packages, store.packages),
    products: store.products,
    paymentMethods: store.paymentMethods,
    lockedQuestionIds: store.lockedQuestionIds ?? [],
    deletedQuestionIds: removed(def.questions, store.questions),
    deletedPackageIds: removed(def.packages, store.packages),
  };
}

const LEGACY_PRODUCT_NAMES = new Set([
  "Tiket Tryout Nasional",
  "SKD Intensif",
  "SKB Intensif",
]);

const LEGACY_PRODUCT_DESC_RE =
  /^(1× Tryout Nasional SKD|8 Tryout SKD Full CAT|Semua fitur SKD Intensif \+ 8 Tryout SKB)/i;

function mergeProductsWithDefault(
  defProducts: LocalBankStore["products"],
  savedProducts?: LocalBankStore["products"],
): LocalBankStore["products"] {
  if (!savedProducts || savedProducts.length === 0) return defProducts;
  const defById = new Map(defProducts.map((p) => [p.id, p]));
  return savedProducts.map((sp) => {
    const dp = defById.get(sp.id);
    if (!dp) return sp;
    // Pertahankan 100% harga, harga coret, durasi, dan status aktif dari database/admin.
    // Hanya migrasikan nama & deskripsi bawaan lama yang belum diubah manual oleh admin.
    const nextName = LEGACY_PRODUCT_NAMES.has(sp.name.trim()) ? dp.name : sp.name;
    const nextDesc = LEGACY_PRODUCT_DESC_RE.test(sp.description.trim()) ? dp.description : sp.description;
    if (nextName === sp.name && nextDesc === sp.description) return sp;
    return { ...sp, name: nextName, description: nextDesc };
  });
}

export function mergeWithModularDefault(def: LocalBankStore, parsed: PersistedBankStore): LocalBankStore {
  const existingQ = parsed.questions ?? [];
  const existingP = parsed.packages ?? [];
  const deletedQ = new Set(parsed.deletedQuestionIds ?? []);
  const deletedP = new Set(parsed.deletedPackageIds ?? []);

  // Gabungkan bank modular terbaru dengan soal custom atau suntingan admin
  const existingQById = new Map(existingQ.map((q) => [q.id, q]));
  const defQIds = new Set(def.questions.map((q) => q.id));
  const customQ = existingQ.filter((q) => !defQIds.has(q.id));
  const mergedQ = [
    ...def.questions.map((dq) => {
      const eq = existingQById.get(dq.id);
      // Suntingan yang tersimpan sebelum ada penanda latihan mengikuti penanda bawaannya
      return eq ? (eq.practice === undefined && dq.practice ? { ...eq, practice: true } : eq) : dq;
    }),
    ...customQ,
  ].filter((q) => !deletedQ.has(q.id));

  // Untuk paket bawaan: gunakan versi modular terbaru jika jumlah soalnya bertambah, tetap pertahankan suntingan & paket custom admin
  const defPById = new Map(def.packages.map((p) => [p.id, p]));
  const customP = existingP.filter((p) => !defPById.has(p.id));
  const mergedP = [
    ...def.packages.map((dp) => {
      const ep = existingP.find((x) => x.id === dp.id);
      if (!ep) return dp;
      const keepsCuration = !isRetiredArrangement(ep) && ep.questionIds.length >= dp.questionIds.filter((id) => !deletedQ.has(id)).length;
      return {
        ...dp,
        title: keepsCuration ? ep.title : dp.title,
        description: keepsCuration ? ep.description : dp.description,
        isFree: ep.isFree,
        status: ep.status,
        publishAt: ep.publishAt,
        durationMinutes: keepsCuration ? ep.durationMinutes : dp.durationMinutes,
        questionIds: keepsCuration ? ep.questionIds : dp.questionIds,
      };
    }),
    ...customP,
  ]
    .filter((p) => !deletedP.has(p.id))
    .map((p) => (deletedQ.size ? { ...p, questionIds: p.questionIds.filter((id) => !deletedQ.has(id)) } : p));

  return {
    questions: mergedQ,
    packages: mergedP,
    products: mergeProductsWithDefault(def.products, parsed.products),
    paymentMethods: parsed.paymentMethods ?? def.paymentMethods,
    // Paket bawaan yang terhapus sebelum penguncian ini ada ikut dikunci
    lockedQuestionIds: [
      ...new Set([...(parsed.lockedQuestionIds ?? []), ...retiredIds, ...def.packages.filter((p) => deletedP.has(p.id)).flatMap((p) => p.questionIds)]),
    ],
  };
}

/** Soal bawaan yang tidak dipakai paket bawaan mana pun memang disiapkan untuk latihan publik. */
function markPractice(questions: BankQuestion[], packages: TryoutPackage[]): BankQuestion[] {
  const packaged = new Set([...packages.flatMap((p) => p.questionIds), ...retiredIds]);
  return questions.map((q) => (q.category !== "SKB" && q.status === "PUBLISHED" && !packaged.has(q.id) ? { ...q, practice: true } : q));
}

async function defaultStore(): Promise<LocalBankStore> {
  if (cachedModularDefault) {
    return {
      questions: [...cachedModularDefault.questions],
      packages: [...cachedModularDefault.packages],
      products: [...cachedModularDefault.products],
      paymentMethods: [...cachedModularDefault.paymentMethods],
    };
  }

  const base = JSON.parse(JSON.stringify(starterJson)) as LocalBankStore;
  try {
    const [pkgRaw, ...moduleRaws] = await Promise.all([
      fs.readFile(path.join(BANK_DIR, "packages.json"), "utf8"),
      ...BANK_MODULE_FILES.map((f) => fs.readFile(path.join(BANK_DIR, f), "utf8")),
    ]);
    const modularQuestions = moduleRaws.flatMap((raw) => JSON.parse(raw) as BankQuestion[]);
    const modularPackages = JSON.parse(pkgRaw) as TryoutPackage[];
    if (modularQuestions.length > 0 && modularPackages.length > 0) {
      cachedModularDefault = {
        questions: markPractice(modularQuestions, modularPackages),
        packages: modularPackages,
        products: base.products,
        paymentMethods: base.paymentMethods,
      };
      return {
        questions: [...cachedModularDefault.questions],
        packages: [...cachedModularDefault.packages],
        products: [...cachedModularDefault.products],
        paymentMethods: [...cachedModularDefault.paymentMethods],
      };
    }
  } catch {
    // Fallback ke starter JSON jika bank modular belum tersedia
  }

  const skb = JSON.parse(JSON.stringify(skbStarterJson)) as { questions: BankQuestion[]; package: TryoutPackage };
  return {
    ...base,
    questions: markPractice([...base.questions, ...skb.questions], base.packages),
    packages: [...base.packages, skb.package],
  };
}

async function loadPg(db: DbOrTx, def: LocalBankStore): Promise<LocalBankStore> {
  const rows = await db
    .select({ payload: schema.appBankState.payload })
    .from(schema.appBankState)
    .where(eq(schema.appBankState.id, "default"))
    .limit(1);
  if (rows[0]?.payload && typeof rows[0].payload === "object") {
    return mergeWithModularDefault(def, rows[0].payload as PersistedBankStore);
  }
  // Belum ada di DB: pakai berkas lokal lama bila ada (migrasi sekali jalan)
  return loadFile(def);
}

async function loadFile(def: LocalBankStore): Promise<LocalBankStore> {
  try {
    return mergeWithModularDefault(def, JSON.parse(await fs.readFile(STORE_FILE, "utf8")) as PersistedBankStore);
  } catch {
    // Salinan, bukan `def` itu sendiri: mutateBank membandingkan hasil ubahan dengan `def`
    return mergeWithModularDefault(def, {});
  }
}

export class BankUnavailableError extends Error {
  constructor() {
    super("Data harga sedang tidak dapat dimuat. Coba lagi beberapa saat lagi.");
  }
}

/**
 * Bila PostgreSQL gagal dibaca, pakai salinan terakhir. `required` (dipakai checkout) menolak bank bawaan,
 * karena harga dan status produknya bisa berbeda dari yang diatur admin.
 */
export async function readBankStore(opts: { required?: boolean } = {}): Promise<LocalBankStore> {
  const store = await loadBankStore(opts);
  // Harga promo diterapkan saat dibaca; yang tersimpan tetap harga dasar (mutateBank membaca data mentah)
  return { ...store, products: store.products.map((p) => effectiveProduct(p)) };
}

async function loadBankStore(opts: { required?: boolean }): Promise<LocalBankStore> {
  const def = await defaultStore();
  if (!isDbConfigured()) return loadFile(def);
  if (pgBankCache && pgBankCache.expiresAt > Date.now()) return pgBankCache.store;
  try {
    await ensureBankStateTable();
    const store = await loadPg(getDb(), def);
    pgBankCache = { store, expiresAt: Date.now() + PG_BANK_CACHE_TTL_MS };
    return store;
  } catch (err) {
    console.error(`[bank] gagal membaca PostgreSQL, memakai ${pgBankCache ? "salinan terakhir" : "bank bawaan"}:`, err);
    if (pgBankCache) {
      // Jeda singkat agar tiap permintaan tidak ikut menunggu database yang sedang bermasalah
      pgBankCache.expiresAt = Math.max(pgBankCache.expiresAt, Date.now() + PG_BANK_RETRY_MS);
      return pgBankCache.store;
    }
    if (opts.required) throw new BankUnavailableError();
    return def;
  }
}

async function savePg(db: DbOrTx, store: LocalBankStore, payload: PersistedBankStore): Promise<void> {
  const updatedAt = new Date();
  await db
    .insert(schema.appBankState)
    .values({ id: "default", payload, updatedAt })
    .onConflictDoUpdate({ target: schema.appBankState.id, set: { payload, updatedAt } });

  // Sinkronkan juga katalog produk ke tabel relasional `products`
  for (const p of store.products) {
    const set = {
      name: p.name,
      description: p.description,
      priceIdr: p.priceIdr,
      durationDays: p.durationDays,
      tier: p.tier,
      isActive: p.isActive,
    };
    await db
      .insert(schema.products)
      .values({ slug: p.slug, ...set })
      .onConflictDoUpdate({ target: schema.products.slug, set });
  }
}

export type BankChange = { store: LocalBankStore; db: DbOrTx | null; log: (r: NewRevision) => void };

let localQueue: Promise<unknown> = Promise.resolve();

/**
 * Satu-satunya jalan mengubah bank soal. Seluruh baca-ubah-tulis berjalan bergantian (kunci transaksi di PostgreSQL,
 * antrean di mode lokal), jadi dua staf yang menyimpan bersamaan tidak saling menimpa. Error di dalam `fn` membatalkan
 * semuanya, termasuk riwayat yang dicatat lewat `log`.
 */
export async function mutateBank<T>(fn: (change: BankChange) => T | Promise<T>): Promise<T> {
  const def = await defaultStore();
  const revisions: NewRevision[] = [];
  const log = (r: NewRevision) => void revisions.push(r);

  if (isDbConfigured()) {
    await ensureBankStateTable();
    await ensureRuntimeSchema();
    let saved: LocalBankStore | null = null;
    const result = await getDb().transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('app_bank_state'))`);
      const store = await loadPg(tx, def);
      const out = await fn({ store, db: tx, log });
      await savePg(tx, store, diffFromDefault(def, store));
      await insertRevisions(revisions, tx);
      saved = store;
      return out;
    });
    if (saved) pgBankCache = { store: saved, expiresAt: Date.now() + PG_BANK_CACHE_TTL_MS };
    return result;
  }

  const run = localQueue.then(async () => {
    const store = await loadFile(def);
    const out = await fn({ store, db: null, log });
    await fs.mkdir(path.dirname(STORE_FILE), { recursive: true });
    await fs.writeFile(STORE_FILE, JSON.stringify(diffFromDefault(def, store), null, 2), "utf8");
    await insertRevisions(revisions);
    return out;
  });
  localQueue = run.catch(() => {});
  return run;
}
