import { promises as fs } from "node:fs";
import { catalogPath, checkExisting, generatePackages, loadQuestions, verify } from "./bank-catalog";
import { bankNotes } from "./bank-notes";

async function main() {
  const packages = JSON.parse(await fs.readFile(catalogPath, "utf8"));
  const questions = await loadQuestions();
  await verify(questions, packages, process.argv.includes("--strict"));
  // --notes menampilkan semuanya, bukan hanya tiga contoh
  for (const { rule, count, examples } of bankNotes(questions, packages)) {
    const shown = process.argv.includes("--notes") ? examples : examples.slice(0, 3).map((e) => (e.length > 90 ? `${e.slice(0, 90)}…` : e));
    console.log(`Catatan mutu: ${rule} (${count})`);
    for (const e of shown) console.log("  -", e);
  }
  const plan = await generatePackages();
  checkExisting(packages, plan);
  if (packages.length !== plan.length) throw new Error("Paket baru belum dibuat. Jalankan bank:build-packages --dry-run.");
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
