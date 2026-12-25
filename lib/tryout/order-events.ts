/** Jejak tiap pesanan: notifikasi gateway, tindakan admin, dan pengembalian dana yang dicatat. */
import crypto from "node:crypto";
import { asc, eq } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { readRuntimeStore, writeRuntimeStore } from "./runtime";

export type OrderEventKind = "WEBHOOK" | "ADMIN" | "REFUND";
export type OrderEvent = { id: string; orderCode: string; kind: OrderEventKind; detail: string; actor: string; createdAt: string };

/** Pencatatan tidak boleh menggagalkan pembayaran, jadi kegagalannya hanya masuk log server. */
export async function recordOrderEvent(orderCode: string, kind: OrderEventKind, detail: string, actor: string): Promise<void> {
  const event = { id: `evt-${crypto.randomBytes(8).toString("hex")}`, orderCode, kind, detail: detail.slice(0, 500), actor, createdAt: new Date().toISOString() };
  try {
    if (isDbConfigured()) {
      await ensureRuntimeSchema();
      await getDb().insert(schema.appOrderEvents).values({ ...event, createdAt: new Date(event.createdAt) });
      return;
    }
    const runtime = await readRuntimeStore();
    runtime.orderEvents = [...(runtime.orderEvents ?? []), event].slice(-2000);
    await writeRuntimeStore(runtime);
  } catch (error) {
    console.error("[orders] gagal mencatat jejak pesanan:", error);
  }
}

export async function listOrderEvents(orderCode: string): Promise<OrderEvent[]> {
  if (!isDbConfigured()) return (await readRuntimeStore()).orderEvents?.filter((e) => e.orderCode === orderCode) ?? [];
  await ensureRuntimeSchema();
  const t = schema.appOrderEvents;
  const rows = await getDb().select().from(t).where(eq(t.orderCode, orderCode)).orderBy(asc(t.createdAt));
  return rows.map((r) => ({ ...r, kind: r.kind as OrderEventKind, createdAt: r.createdAt.toISOString() }));
}
