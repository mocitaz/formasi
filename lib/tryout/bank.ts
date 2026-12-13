import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import starterJson from "@/data/bank-soal-skd-starter.json";
import skbStarterJson from "@/data/bank-soal-skb-starter.json";
import { getDb, isDbConfigured, schema } from "@/lib/db";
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
};

const STORE_FILE = path.join(process.cwd(), ".data", "tryout-bank.json");
const BANK_DIR = path.join(process.cwd(), "data", "bank-soal");
const BANK_MODULE_FILES = [
  "twk.json",
  "tiu-verbal.json",
  "tiu-numerik.json",
  "tiu-figural.json",
  "tkp-1.json",
  "tkp-2.json",
  "skb.json",
] as const;

let cachedModularDefault: LocalBankStore | null = null;
let bankTableEnsured = false;
let pgBankCache: { store: LocalBankStore; expiresAt: number } | null = null;
const PG_BANK_CACHE_TTL_MS = 15_000;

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

function mergeWithModularDefault(def: LocalBankStore, parsed: Partial<LocalBankStore>): LocalBankStore {
  const existingQ = parsed.questions ?? [];
  const existingP = parsed.packages ?? [];

  // Gabungkan bank modular terbaru dengan soal custom atau suntingan admin
  const existingQById = new Map(existingQ.map((q) => [q.id, q]));
  const defQIds = new Set(def.questions.map((q) => q.id));
  const customQ = existingQ.filter((q) => !defQIds.has(q.id));
  const mergedQ = [
    ...def.questions.map((dq) => existingQById.get(dq.id) ?? dq),
    ...customQ,
  ];

  // Untuk paket bawaan: gunakan versi modular terbaru jika jumlah soalnya bertambah, tetap pertahankan suntingan & paket custom admin
  const defPById = new Map(def.packages.map((p) => [p.id, p]));
  const customP = existingP.filter((p) => !defPById.has(p.id));
  const mergedP = [
    ...def.packages.map((dp) => {
      const ep = existingP.find((x) => x.id === dp.id);
      if (!ep) return dp;
      return {
        ...dp,
        title: ep.questionIds.length >= dp.questionIds.length ? ep.title : dp.title,
        description: ep.questionIds.length >= dp.questionIds.length ? ep.description : dp.description,
        isFree: ep.isFree,
        status: ep.status,
        durationMinutes: ep.questionIds.length >= dp.questionIds.length ? ep.durationMinutes : dp.durationMinutes,
        questionIds: ep.questionIds.length >= dp.questionIds.length ? ep.questionIds : dp.questionIds,
      };
    }),
    ...customP,
  ];

  return {
    questions: mergedQ,
    packages: mergedP,
    products: parsed.products ?? def.products,
    paymentMethods: parsed.paymentMethods ?? def.paymentMethods,
  };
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
        questions: modularQuestions,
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
    questions: [...base.questions, ...skb.questions],
    packages: [...base.packages, skb.package],
  };
}

export async function readBankStore(): Promise<LocalBankStore> {
  const def = await defaultStore();

  if (isDbConfigured()) {
    if (pgBankCache && pgBankCache.expiresAt > Date.now()) {
      return pgBankCache.store;
    }
    try {
      await ensureBankStateTable();
      const db = getDb();
      const rows = await db
        .select({ payload: schema.appBankState.payload })
        .from(schema.appBankState)
        .where(eq(schema.appBankState.id, "default"))
        .limit(1);

      if (rows[0]?.payload && typeof rows[0].payload === "object") {
        const merged = mergeWithModularDefault(def, rows[0].payload as Partial<LocalBankStore>);
        pgBankCache = { store: merged, expiresAt: Date.now() + PG_BANK_CACHE_TTL_MS };
        return merged;
      }

      // Belum ada di DB: cek apakah ada file lokal legacy untuk migrasi sekali jalan, lalu kembalikan
      try {
        const raw = await fs.readFile(STORE_FILE, "utf8");
        const merged = mergeWithModularDefault(def, JSON.parse(raw) as Partial<LocalBankStore>);
        pgBankCache = { store: merged, expiresAt: Date.now() + PG_BANK_CACHE_TTL_MS };
        return merged;
      } catch {
        pgBankCache = { store: def, expiresAt: Date.now() + PG_BANK_CACHE_TTL_MS };
        return def;
      }
    } catch {
      return def;
    }
  }

  try {
    const raw = await fs.readFile(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalBankStore>;
    return mergeWithModularDefault(def, parsed);
  } catch {
    return def;
  }
}

export async function writeBankStore(store: LocalBankStore): Promise<void> {
  if (isDbConfigured()) {
    await ensureBankStateTable();
    const db = getDb();
    await db
      .insert(schema.appBankState)
      .values({
        id: "default",
        payload: store,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.appBankState.id,
        set: {
          payload: store,
          updatedAt: new Date(),
        },
      });

    // Sinkronkan juga katalog produk ke tabel relasional `products`
    for (const p of store.products) {
      await db
        .insert(schema.products)
        .values({
          slug: p.slug,
          name: p.name,
          description: p.description,
          priceIdr: p.priceIdr,
          durationDays: p.durationDays,
          tier: p.tier,
          isActive: p.isActive,
        })
        .onConflictDoUpdate({
          target: schema.products.slug,
          set: {
            name: p.name,
            description: p.description,
            priceIdr: p.priceIdr,
            durationDays: p.durationDays,
            tier: p.tier,
            isActive: p.isActive,
          },
        });
    }

    pgBankCache = { store, expiresAt: Date.now() + PG_BANK_CACHE_TTL_MS };
    return;
  }

  await fs.mkdir(path.dirname(STORE_FILE), { recursive: true });
  await fs.writeFile(STORE_FILE, JSON.stringify(store, null, 2), "utf8");
}

export async function listQuestions(): Promise<BankQuestion[]> {
  const store = await readBankStore();
  return store.questions;
}

export async function upsertQuestion(q: Omit<BankQuestion, "id"> & { id?: string }): Promise<BankQuestion> {
  const store = await readBankStore();
  const id = q.id?.trim() || `q-${q.category.toLowerCase()}-${crypto.randomBytes(4).toString("hex")}`;
  const now = new Date().toISOString();
  const item: BankQuestion = { ...q, id, createdAt: q.createdAt ?? now };
  const idx = store.questions.findIndex((x) => x.id === id);
  if (idx >= 0) store.questions[idx] = item;
  else store.questions.unshift(item);
  await writeBankStore(store);
  return item;
}

export async function bulkImportQuestions(items: (Omit<BankQuestion, "id"> & { id?: string })[]): Promise<number> {
  const store = await readBankStore();
  const now = new Date().toISOString();
  let count = 0;
  for (const q of items) {
    const id = q.id?.trim() || `q-${q.category.toLowerCase()}-${crypto.randomBytes(4).toString("hex")}`;
    const entry: BankQuestion = { ...q, id, createdAt: q.createdAt ?? now };
    const idx = store.questions.findIndex((x) => x.id === id);
    if (idx >= 0) store.questions[idx] = entry;
    else store.questions.unshift(entry);
    count++;
  }
  await writeBankStore(store);
  return count;
}

export async function deleteQuestion(id: string): Promise<boolean> {
  const store = await readBankStore();
  const before = store.questions.length;
  store.questions = store.questions.filter((q) => q.id !== id);
  if (store.questions.length === before) return false;
  for (const p of store.packages) {
    p.questionIds = p.questionIds.filter((qid) => qid !== id);
  }
  await writeBankStore(store);
  return true;
}

/** Auto-Assembly paket SKD baru sesuai proporsi resmi 30 TWK + 35 TIU + 45 TKP (mengambil sebanyak yang tersedia dari soal PUBLISHED). */
export async function autoAssembleSkdPackage(input: { title: string; description: string; isFree: boolean }): Promise<TryoutPackage> {
  const store = await readBankStore();
  const pub = store.questions.filter((q) => q.status === "PUBLISHED");
  const pick = (cat: "TWK" | "TIU" | "TKP", max: number) =>
    pub
      .filter((q) => q.category === cat)
      .slice(0, max)
      .map((q) => q.id);

  const questionIds = [...pick("TWK", 30), ...pick("TIU", 35), ...pick("TKP", 45)];
  const slugBase = input.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const pkg: TryoutPackage = {
    id: `pkg-${crypto.randomBytes(4).toString("hex")}`,
    slug: `${slugBase || "tryout-skd"}-${crypto.randomBytes(2).toString("hex")}`,
    title: input.title,
    description: input.description,
    examType: "SKD",
    durationMinutes: 100,
    isFree: input.isFree,
    isScheduled: false,
    status: "PUBLISHED",
    questionIds,
    createdAt: new Date().toISOString(),
  };
  store.packages.unshift(pkg);
  await writeBankStore(store);
  return pkg;
}

export async function updatePackage(
  id: string,
  patch: Partial<Pick<TryoutPackage, "title" | "description" | "isFree" | "status" | "durationMinutes">>,
): Promise<TryoutPackage | null> {
  const store = await readBankStore();
  const idx = store.packages.findIndex((p) => p.id === id);
  if (idx < 0) return null;
  store.packages[idx] = { ...store.packages[idx], ...patch };
  await writeBankStore(store);
  return store.packages[idx];
}

export async function deletePackage(id: string): Promise<boolean> {
  const store = await readBankStore();
  const before = store.packages.length;
  store.packages = store.packages.filter((p) => p.id !== id);
  if (store.packages.length === before) return false;
  await writeBankStore(store);
  return true;
}

export async function updateProduct(id: string, patch: Partial<AdminProduct>): Promise<AdminProduct | null> {
  const store = await readBankStore();
  const idx = store.products.findIndex((p) => p.id === id);
  if (idx < 0) return null;
  store.products[idx] = { ...store.products[idx], ...patch };
  await writeBankStore(store);
  return store.products[idx];
}

export async function togglePaymentMethod(code: string, enabled: boolean, label?: string): Promise<PaymentMethodConfig[]> {
  const store = await readBankStore();
  const exists = store.paymentMethods.some((m) => m.code === code);
  if (exists) {
    store.paymentMethods = store.paymentMethods.map((m) => (m.code === code ? { ...m, enabled } : m));
  } else {
    store.paymentMethods.push({ code, label: label ?? code, enabled });
  }
  await writeBankStore(store);
  return store.paymentMethods;
}
