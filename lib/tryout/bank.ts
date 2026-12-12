import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import starterJson from "@/data/bank-soal-skd-starter.json";
import skbStarterJson from "@/data/bank-soal-skb-starter.json";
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

function defaultStore(): LocalBankStore {
  const base = JSON.parse(JSON.stringify(starterJson)) as LocalBankStore;
  const skb = JSON.parse(JSON.stringify(skbStarterJson)) as { questions: BankQuestion[]; package: TryoutPackage };
  return {
    ...base,
    questions: [...base.questions, ...skb.questions],
    packages: [...base.packages, skb.package],
  };
}

export async function readBankStore(): Promise<LocalBankStore> {
  const def = defaultStore();
  try {
    const raw = await fs.readFile(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalBankStore>;
    const existingQ = parsed.questions ?? def.questions;
    const existingP = parsed.packages ?? def.packages;
    // Pastikan soal & paket starter SKB selalu tersedia meski .data/tryout-bank.json sudah ada sebelumnya
    const qIds = new Set(existingQ.map((q) => q.id));
    const pIds = new Set(existingP.map((p) => p.id));
    const mergedQ = [...existingQ, ...def.questions.filter((q) => !qIds.has(q.id))];
    const mergedP = [...existingP, ...def.packages.filter((p) => !pIds.has(p.id))];
    return {
      questions: mergedQ,
      packages: mergedP,
      products: parsed.products ?? def.products,
      paymentMethods: parsed.paymentMethods ?? def.paymentMethods,
    };
  } catch {
    return def;
  }
}

export async function writeBankStore(store: LocalBankStore): Promise<void> {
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

export async function togglePaymentMethod(code: string, enabled: boolean): Promise<PaymentMethodConfig[]> {
  const store = await readBankStore();
  store.paymentMethods = store.paymentMethods.map((m) => (m.code === code ? { ...m, enabled } : m));
  await writeBankStore(store);
  return store.paymentMethods;
}
