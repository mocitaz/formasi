import { promises as fs } from "node:fs";
import path from "node:path";
import type { BankQuestion, TryoutPackage } from "../lib/tryout/taxonomy";
import { SUBTOPICS_BY_CATEGORY } from "../lib/tryout/taxonomy";

const ROOT = process.cwd();
const BANK_DIR = path.join(ROOT, "data", "bank-soal");

const MODULE_FILES = [
  "twk.json",
  "tiu-verbal.json",
  "tiu-numerik.json",
  "tiu-figural.json",
  "tkp-1.json",
  "tkp-2.json",
  "skb.json",
];

async function main() {
  const errors: string[] = [];
  const allQuestions: BankQuestion[] = [];
  const seenIds = new Set<string>();
  const seenStems = new Map<string, string>();

  for (const file of MODULE_FILES) {
    const full = path.join(BANK_DIR, file);
    const raw = await fs.readFile(full, "utf8");
    const items = JSON.parse(raw) as BankQuestion[];
    if (!Array.isArray(items) || items.length === 0) {
      errors.push(`${file}: harus berupa array non-kosong`);
      continue;
    }

    for (const q of items) {
      if (seenIds.has(q.id)) errors.push(`Duplicate ID: ${q.id} (${file})`);
      seenIds.add(q.id);

      const allowedSubs = SUBTOPICS_BY_CATEGORY[q.category] ?? [];
      if (!allowedSubs.includes(q.subTopic)) {
        errors.push(`${q.id}: subTopic tidak valid "${q.subTopic}" untuk kategori ${q.category}`);
      }

      if (!q.stem || q.stem.trim().length < 15) {
        errors.push(`${q.id}: stem terlalu pendek`);
      }
      if (q.stem.includes("\t")) {
        errors.push(`${q.id}: ditemukan karakter TAB (\\t) di stem — kemungkinan typo escape \\text`);
      }

      // Cek duplikat stem untuk soal non-figural (figural punya imageUrl unik)
      if (!q.imageUrl) {
        const normStem = q.stem.trim().toLowerCase().replace(/\s+/g, " ");
        if (seenStems.has(normStem)) {
          errors.push(`Duplicate stem: ${q.id} sama dengan ${seenStems.get(normStem)}`);
        } else {
          seenStems.set(normStem, q.id);
        }
      } else {
        const imgPath = path.join(ROOT, "public", q.imageUrl.replace(/^\//, ""));
        try {
          const svg = await fs.readFile(imgPath, "utf8");
          if (!svg.includes("<svg") || !svg.includes("</svg>")) {
            errors.push(`${q.id}: file SVG tidak valid di ${q.imageUrl}`);
          }
        } catch {
          errors.push(`${q.id}: file gambar tidak ditemukan di ${imgPath}`);
        }
      }

      if (!Array.isArray(q.options) || q.options.length !== 5) {
        errors.push(`${q.id}: wajib punya tepat 5 opsi A–E`);
        continue;
      }

      const keys = q.options.map((o) => o.key).join("");
      if (keys !== "ABCDE") {
        errors.push(`${q.id}: urutan key opsi harus ABCDE, ditemukan ${keys}`);
      }

      const optTexts = new Set(q.options.map((o) => o.text.trim()));
      if (optTexts.size !== 5) {
        errors.push(`${q.id}: ditemukan teks opsi duplikat`);
      }

      const scores = [...q.options.map((o) => o.score)].sort((a, b) => a - b);
      if (q.category === "TKP") {
        if (scores.join(",") !== "1,2,3,4,5") {
          errors.push(`${q.id}: skor TKP wajib permutasi 1..5, ditemukan [${scores.join(",")}]`);
        }
        for (const o of q.options) {
          if (!o.rationale || o.rationale.trim().length < 5) {
            errors.push(`${q.id}: opsi ${o.key} TKP wajib memiliki rationale`);
          }
        }
      } else {
        if (scores.join(",") !== "0,0,0,0,5") {
          errors.push(`${q.id}: skor ${q.category} wajib tepat satu 5 dan empat 0, ditemukan [${scores.join(",")}]`);
        }
      }

      if (!q.explanation || q.explanation.trim().length < 15) {
        errors.push(`${q.id}: explanation terlalu pendek`);
      }

      allQuestions.push(q);
    }
  }

  // Validasi packages.json
  const pkgPath = path.join(BANK_DIR, "packages.json");
  const pkgs = JSON.parse(await fs.readFile(pkgPath, "utf8")) as TryoutPackage[];
  const qMap = new Map(allQuestions.map((q) => [q.id, q]));

  const fullSkdUsed = new Set<string>();
  for (const pkg of pkgs) {
    const uniq = new Set(pkg.questionIds);
    if (uniq.size !== pkg.questionIds.length) {
      errors.push(`Paket ${pkg.slug}: memiliki questionId duplikat`);
    }
    let twk = 0, tiu = 0, tkp = 0;
    for (const qid of pkg.questionIds) {
      const q = qMap.get(qid);
      if (!q) {
        errors.push(`Paket ${pkg.slug}: questionId tidak ditemukan: ${qid}`);
        continue;
      }
      if (q.category === "TWK") twk++;
      else if (q.category === "TIU") tiu++;
      else if (q.category === "TKP") tkp++;
    }
    if (pkg.examType === "SKD" && pkg.questionIds.length >= 100) {
      if (twk !== 30 || tiu !== 35 || tkp !== 45) {
        errors.push(`Paket Full SKD ${pkg.slug}: komposisi harus 30 TWK + 35 TIU + 45 TKP, ditemukan ${twk}/${tiu}/${tkp}`);
      }
      for (const qid of pkg.questionIds) {
        if (fullSkdUsed.has(qid)) {
          errors.push(`Paket Full SKD ${pkg.slug}: soal ${qid} bentrok dengan paket Full SKD lain`);
        }
        fullSkdUsed.add(qid);
      }
    }
  }

  // Summary
  const byCat: Record<string, number> = {};
  const byDiff: Record<string, number> = {};
  let imgCount = 0;
  for (const q of allQuestions) {
    byCat[q.category] = (byCat[q.category] ?? 0) + 1;
    byDiff[q.difficulty] = (byDiff[q.difficulty] ?? 0) + 1;
    if (q.imageUrl) imgCount++;
  }

  console.log("=== BANK SOAL VALIDATION SUMMARY ===");
  console.log("Total Questions:", allQuestions.length);
  console.log("By Category:", byCat);
  console.log("By Difficulty:", byDiff);
  console.log("With SVG Image:", imgCount);
  console.log("Total Packages:", pkgs.length);
  for (const p of pkgs) {
    console.log(`  - ${p.slug} (${p.examType}, ${p.questionIds.length} soal, ${p.durationMinutes}m, free=${p.isFree})`);
  }

  if (errors.length > 0) {
    console.error(`\n❌ FAILED with ${errors.length} errors (showing first 25):`);
    for (const e of errors.slice(0, 25)) console.error("  -", e);
    process.exit(1);
  }

  console.log("\n✅ ALL VALIDATION CHECKS PASSED (0 errors)!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
