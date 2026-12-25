/** Jejak masuk akun: kapan dan lewat apa. Tidak menyimpan IP atau perangkat. */
import crypto from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { readRuntimeStore, writeRuntimeStore } from "@/lib/tryout/runtime";

export type LoginMethod = "email" | "google";
export type LoginEvent = { id: string; userId: string; method: LoginMethod; registered: boolean; createdAt: string };

async function logLoginActivity(userId: string, method: LoginMethod, registered: boolean) {
  try {
    const found = isDbConfigured()
      ? (await getDb().select({ name: schema.users.name, email: schema.users.email, role: schema.users.role }).from(schema.users).where(eq(schema.users.id, userId)).limit(1))[0]
      : (await readRuntimeStore()).users.find((u) => u.id === userId);
    // Aktivitas tim tidak dicampur dengan aktivitas peserta
    if (found && found.role !== "USER") return;
    await logActivity({ kind: registered ? "register" : "login", userId, email: found?.email, name: found?.name, detail: method === "google" ? "Lewat Google" : "Lewat email" });
  } catch {
    /* jejak aktivitas bersifat tambahan */
  }
}

/** Pencatatan tidak boleh menggagalkan proses masuk. */
export async function recordLogin(userId: string, method: LoginMethod, registered = false): Promise<void> {
  await logLoginActivity(userId, method, registered);
  const event = { id: `lgn-${crypto.randomBytes(8).toString("hex")}`, userId, method, registered, createdAt: new Date().toISOString() };
  try {
    if (isDbConfigured()) {
      await ensureRuntimeSchema();
      await getDb().insert(schema.appLoginEvents).values({ ...event, createdAt: new Date(event.createdAt) });
      return;
    }
    const runtime = await readRuntimeStore();
    runtime.loginEvents = [event, ...(runtime.loginEvents ?? [])].slice(0, 1000);
    await writeRuntimeStore(runtime);
  } catch (e) {
    console.error("[auth] gagal mencatat masuk:", e);
  }
}

export async function loginEvents(userId: string, limit = 30): Promise<LoginEvent[]> {
  if (!isDbConfigured()) return ((await readRuntimeStore()).loginEvents ?? []).filter((e) => e.userId === userId).slice(0, limit);
  await ensureRuntimeSchema();
  const t = schema.appLoginEvents;
  const rows = await getDb().select().from(t).where(eq(t.userId, userId)).orderBy(desc(t.createdAt)).limit(limit);
  return rows.map((r) => ({ ...r, method: r.method as LoginMethod, createdAt: r.createdAt.toISOString() }));
}
