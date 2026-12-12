import { existsSync } from "node:fs";
import path from "node:path";
import catalogJson from "@/data/instansi-2026.json";
import type { InstansiAgg } from "./aggregate";
import { instansiInfo } from "./normalize";

export type UpcomingInstansi = {
  slug: string;
  nama: string;
  singkatan: string;
  logo: string | null;
};

type CatalogEntry = { nama: string; aliases: string[] };
const CATALOG = (catalogJson as { instansi: CatalogEntry[] }).instansi;

export const TOTAL_INSTANSI_TARGET = CATALOG.length;

/** Mengembalikan daftar instansi dari 24 instansi CASN 2026 yang belum merilis formasi di API SSCASN. */
export function getUpcomingInstansi(active: InstansiAgg[]): UpcomingInstansi[] {
  const activeNames = new Set(active.map((i) => i.nama.trim().toLowerCase()));
  const out: UpcomingInstansi[] = [];
  for (const entry of CATALOG) {
    const matched = entry.aliases.some((a) => activeNames.has(a.trim().toLowerCase())) || activeNames.has(entry.nama.trim().toLowerCase());
    if (matched) continue;
    const info = instansiInfo(entry.nama);
    const ext = info.logoSource?.match(/\.(webp|png|jpe?g|svg)(\?|$)/i)?.[1]?.toLowerCase() ?? "webp";
    const fileName = `${info.slug}.${ext === "jpeg" ? "jpg" : ext}`;
    const hasLocalLogo = existsSync(path.join(process.cwd(), ".data", "logo", fileName));
    const logo = info.logoSource && hasLocalLogo ? `/logo/${fileName}` : null;
    out.push({ slug: info.slug, nama: entry.nama, singkatan: info.singkatan, logo });
  }
  return out;
}
