/** Pengaturan kecil yang diubah Admin dari panel. */
import { eq } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { readRuntimeStore, writeRuntimeStore } from "@/lib/tryout/runtime";
import { SKD_RANKING_MIN } from "@/lib/tryout/skd-ranking";

const RANKING_MIN = "ranking_min";

async function read(key: string): Promise<string | undefined> {
  if (!isDbConfigured()) return (await readRuntimeStore()).settings?.[key];
  await ensureRuntimeSchema();
  const t = schema.appSettings;
  return (await getDb().select().from(t).where(eq(t.key, key)).limit(1))[0]?.value;
}

async function write(key: string, value: string): Promise<void> {
  if (!isDbConfigured()) {
    const runtime = await readRuntimeStore();
    runtime.settings = { ...runtime.settings, [key]: value };
    await writeRuntimeStore(runtime);
    return;
  }
  await ensureRuntimeSchema();
  const t = schema.appSettings;
  await getDb().insert(t).values({ key, value }).onConflictDoUpdate({ target: t.key, set: { value } });
}

export async function rankingMin(): Promise<number> {
  const value = Number(await read(RANKING_MIN).catch(() => undefined));
  return Number.isInteger(value) && value >= 3 ? value : SKD_RANKING_MIN;
}

export const setRankingMin = (value: number) => write(RANKING_MIN, String(value));
