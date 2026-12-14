import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";

export const MAX_IMAGE_BYTES = 1_000_000;
const DIR = path.join(process.cwd(), ".data", "gambar-soal");
const MIME = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" } as const;
const NAME = /^[0-9a-f]{32}\.(png|jpg|webp)$/;

/** Jenis dibaca dari isi berkas, bukan dari nama atau header. SVG ditolak karena bisa memuat skrip. */
export function sniffImage(b: Buffer): keyof typeof MIME | null {
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "webp";
  return null;
}

/** Disimpan di PostgreSQL supaya ikut tercadangkan dan tidak hilang saat deploy. Nama dari isi, jadi berkas sama tidak ganda. */
export async function saveQuestionImage(data: Buffer, uploadedBy: string): Promise<string | null> {
  const ext = sniffImage(data);
  if (!ext) return null;
  const name = `${crypto.createHash("sha256").update(data).digest("hex").slice(0, 32)}.${ext}`;
  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    await getDb()
      .insert(schema.appQuestionImages)
      .values({ name, mime: MIME[ext], dataBase64: data.toString("base64"), uploadedBy })
      .onConflictDoNothing();
  } else {
    await fs.mkdir(DIR, { recursive: true });
    await fs.writeFile(path.join(DIR, name), data);
  }
  return `/api/gambar-soal/${name}`;
}

export async function readQuestionImage(name: string): Promise<{ data: Buffer; mime: string } | null> {
  const ext = NAME.exec(name)?.[1] as keyof typeof MIME | undefined;
  if (!ext) return null;
  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    const t = schema.appQuestionImages;
    const rows = await getDb().select().from(t).where(eq(t.name, name)).limit(1);
    return rows[0] ? { data: Buffer.from(rows[0].dataBase64, "base64"), mime: rows[0].mime } : null;
  }
  try {
    return { data: await fs.readFile(path.join(DIR, name)), mime: MIME[ext] };
  } catch {
    return null;
  }
}
