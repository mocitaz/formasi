import { promises as fs } from "node:fs";
import { randomUUID } from "node:crypto";
import { catalogPath, checkExisting, generatePackages, loadQuestions, verify } from "./bank-catalog";

async function main() {
  const args = process.argv.slice(2).filter(arg => arg !== "--");
  const write = args.includes("--write");
  if (args.some(arg => !["--dry-run", "--write", "--strict"].includes(arg)) || (write && args.includes("--dry-run"))) {
    throw new Error("Gunakan [--dry-run | --write] [--strict]");
  }
  const next = await generatePackages();
  await verify(await loadQuestions(), next, args.includes("--strict"));
  const raw = await fs.readFile(catalogPath, "utf8").catch((err) => {
    if (err.code === "ENOENT") return null;
    throw err;
  });
  const current = raw === null ? [] : JSON.parse(raw);
  checkExisting(current, next);
  if (current.length === next.length) {
    console.log("Katalog identik. Tidak ada file yang ditulis.");
    return;
  }
  console.log(next.length - current.length, "paket akan ditambahkan.");
  if (!write) {
    console.log("Dry-run. Gunakan --write untuk menyimpan.");
    return;
  }
  const tmp = catalogPath + "." + randomUUID() + ".tmp";
  try {
    await fs.writeFile(tmp, JSON.stringify(next, null, 2) + "\n", { flag: "wx" });
    if (raw === null) await fs.link(tmp, catalogPath);
    else {
      if (await fs.readFile(catalogPath, "utf8") !== raw) throw new Error("Katalog berubah saat proses berjalan.");
      await fs.rename(tmp, catalogPath);
    }
  } finally {
    await fs.rm(tmp, { force: true });
  }
  console.log("Katalog tersimpan.");
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
