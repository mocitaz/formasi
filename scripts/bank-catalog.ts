import { promises as fs } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { BANK_MODULE_FILES } from "../lib/tryout/bank-modules";
import { SKD_COMPOSITION, SKB_COMPOSITION, SUBTOPICS_BY_CATEGORY, type BankQuestion, type TryoutPackage } from "../lib/tryout/taxonomy";

export const bankDir = path.join(process.cwd(), "data", "bank-soal");
export const catalogPath = path.join(bankDir, "packages.json");

export async function loadQuestions(): Promise<BankQuestion[]> {
  const questions: BankQuestion[] = [];
  for (const file of BANK_MODULE_FILES) {
    const items = JSON.parse(await fs.readFile(path.join(bankDir, file), "utf8"));
    if (!Array.isArray(items) || !items.length) throw new Error(file + ": modul kosong atau tidak valid");
    questions.push(...items);
  }
  return questions;
}

// ID kurasi dipertahankan walaupun urutan file sumber atau jumlah soal cadangan berubah.
export async function generatePackages(): Promise<TryoutPackage[]> {
  const plan: TryoutPackage[] = JSON.parse(await fs.readFile(path.join(process.cwd(), "scripts/package-plan.json"), "utf8"));
  return plan.map((p) => ({ ...p, questionIds: p.questionIds.flatMap((line) => line.trim().split(/\s+/)) }));
}

export function checkExisting(current: TryoutPackage[], next: TryoutPackage[]) {
  if (!Array.isArray(current) || current.some((pkg, i) => !isDeepStrictEqual(pkg, next[i]))) {
    throw new Error("Paket lama berubah, berpindah, atau hilang. Penulisan dibatalkan. Tinjau perbedaan katalog dan rencana.");
  }
}

async function checkImage(url: string) {
  const root = path.resolve("public");
  const file = path.resolve(root, url.replace(/^\//, ""));
  if (!file.startsWith(root + path.sep) || !file.endsWith(".svg")) return false;
  const svg = await fs.readFile(file, "utf8").catch(() => "");
  return svg.includes("<svg") && svg.includes("</svg>");
}

export async function validateBank(questions: BankQuestion[], packages: TryoutPackage[]) {
  const errors: string[] = [];
  const warnings: string[] = [];
  const byId = new Map<string, BankQuestion>();
  const signatures = new Map<string, string>();
  const stems = new Set<string>();
  let repeatedStems = 0;
  let images = 0;
  for (const q of questions) {
    const fail = (message: string) => errors.push(q.id + ": " + message);
    if (!q.id?.trim() || byId.has(q.id)) fail("ID kosong atau duplikat");
    byId.set(q.id, q);
    if (!SUBTOPICS_BY_CATEGORY[q.category]?.includes(q.subTopic)) fail("Kategori/subtopik tidak valid: " + q.subTopic);
    if (!["EASY", "MEDIUM", "HOTS"].includes(q.difficulty)) fail("Tingkat kesulitan tidak valid");
    if (q.examType !== (q.category === "SKB" ? "SKB" : "SKD")) fail("Jenis ujian tidak sesuai kategori");
    if (!q.stem || q.stem.trim().length < 15 || q.stem.includes("\t")) fail("Teks soal terlalu pendek atau mengandung TAB");
    if (!q.explanation || q.explanation.trim().length < 15) fail("Pembahasan terlalu pendek");
    if (!Array.isArray(q.options) || q.options.length !== 5 || q.options.map(o => o.key).join("") !== "ABCDE") {
      fail("Wajib memiliki 5 opsi berurutan A–E");
      continue;
    }
    for (const url of [q.imageUrl, ...q.options.map(o => o.imageUrl)]) {
      if (!url) continue;
      images++;
      if (!(await checkImage(url))) fail("SVG hilang atau tidak valid: " + url);
    }
    const options = q.options.map(o => JSON.stringify([o.text.trim(), o.imageUrl || null]));
    if (q.options.some(o => !o.text.trim() && !o.imageUrl)) fail("Opsi kosong");
    if (new Set(options).size !== 5) {
      if (new Set(options.map((opt, i) => JSON.stringify([opt, q.options[i].score]))).size !== new Set(options).size) {
        fail("Opsi identik memiliki skor berbeda");
      } else {
        warnings.push(q.id + ": opsi identik dengan skor sama");
      }
    }
    const tkp = q.category === "TKP";
    const scores = q.options.map(o => o.score).sort((a,b) => a-b);
    if (!scores.every(Number.isInteger) || scores.join() !== (tkp ? "1,2,3,4,5" : "0,0,0,0,5")) fail("Skor tidak valid: " + scores.join());
    if (tkp && q.options.some(o => !o.rationale || o.rationale.trim().length < 5)) fail("Alasan skor TKP belum lengkap");
    const stem = (q.stem ?? "").trim().toLowerCase().replace(/\s+/g, " ");
    if (!q.imageUrl && stems.has(stem)) repeatedStems++;
    if (!q.imageUrl) stems.add(stem);
    signatures.set(q.id, JSON.stringify([stem, q.imageUrl || null, options]));
  }

  const ids = new Set<string>();
  const slugs = new Set<string>();
  const used = new Set<string>();
  if (packages.length < 32) errors.push("Katalog tidak lengkap: minimal 32 paket");
  for (const p of packages) {
    const fail = (msg: string) => errors.push(p.slug + ": " + msg);
    if (!p.id?.trim() || ids.has(p.id) || !p.slug?.trim() || slugs.has(p.slug)) fail("ID atau slug kosong/duplikat");
    ids.add(p.id);
    slugs.add(p.slug);
    if (!p.title?.trim() || !p.description?.trim() || typeof p.isFree !== "boolean" || typeof p.isScheduled !== "boolean" ||
        !["SKD","SKB"].includes(p.examType) || p.status !== "PUBLISHED") fail("Metadata paket tidak valid");
    const skd = p.examType === "SKD";
    const spec = skd ? SKD_COMPOSITION : SKB_COMPOSITION;
    const diagnostic = p.id === "pkg-skd-diagnostik-1";
    const shortSkb = p.id === "pkg-skb-rumpun-populer";
    const count = diagnostic ? 30 : shortSkb ? 50 : spec.totalQuestions;
    const minutes = diagnostic ? 30 : shortSkb ? 45 : spec.durationNormalMinutes;
    if (!Array.isArray(p.questionIds) || p.questionIds.length !== count || p.durationMinutes !== minutes) {
      fail("Jumlah soal atau durasi salah, seharusnya " + count + " soal / " + minutes + " menit");
      continue;
    }
    const seen = new Map<string, string>();
    const counts = { TWK: 0, TIU: 0, TKP: 0, SKB: 0 };
    for (const id of p.questionIds) {
      if (used.has(id)) fail("ID soal dipakai berulang: " + id);
      used.add(id);
      const q = byId.get(id);
      if (!q) {
        fail("Soal tidak ditemukan: " + id);
        continue;
      }
      if (q.status !== "PUBLISHED" || q.practice || q.examType !== p.examType) fail("Soal tidak sesuai paket: " + id);
      counts[q.category]++;
      const signature = signatures.get(id);
      if (!signature) continue;
      const previous = seen.get(signature);
      if (previous) warnings.push(p.slug + ": pertanyaan dan opsi identik " + previous + " / " + id);
      else seen.set(signature, id);
    }
    if (skd && (counts.TWK !== (diagnostic ? 9 : SKD_COMPOSITION.TWK.count) ||
        counts.TIU !== (diagnostic ? 10 : SKD_COMPOSITION.TIU.count) ||
        counts.TKP !== (diagnostic ? 11 : SKD_COMPOSITION.TKP.count))) fail("Komposisi TWK/TIU/TKP salah");
  }
  return { errors, warnings, images, repeatedStems, used: used.size };
}

export async function verify(questions: BankQuestion[], packages: TryoutPackage[], strict: boolean) {
  const result = await validateBank(questions, packages);
  console.log(BANK_MODULE_FILES.length, "modul,", questions.length, "soal,", packages.length, "paket,", result.used, "ID terpakai,", result.images, "gambar diperiksa.");
  console.log(result.repeatedStems, "pengulangan teks di seluruh bank (opsi bisa berbeda).");
  for (const message of result.warnings) console.warn("Peringatan:", message);
  for (const message of result.errors) console.error("Error:", message);
  console.log(result.errors.length, "error,", result.warnings.length, "peringatan editorial.");
  if (result.errors.length || (strict && result.warnings.length)) throw new Error("Validasi bank soal gagal.");
}
