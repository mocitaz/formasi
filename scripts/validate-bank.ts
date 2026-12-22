import { promises as fs } from "node:fs";
import { catalogPath, checkExisting, generatePackages, loadQuestions, verify } from "./bank-catalog";

async function main() {
  const packages = JSON.parse(await fs.readFile(catalogPath, "utf8"));
  await verify(await loadQuestions(), packages, process.argv.includes("--strict"));
  const plan = await generatePackages();
  checkExisting(packages, plan);
  if (packages.length !== plan.length) throw new Error("Paket baru belum dibuat. Jalankan bank:build-packages --dry-run.");
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
