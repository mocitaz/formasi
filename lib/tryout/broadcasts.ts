/** Pemberitahuan dari Admin ke satu kelompok peserta, muncul di lonceng dashboard. */
import crypto from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { ensureRuntimeSchema, ensureUserStatusColumn, getDb, isDbConfigured, schema } from "@/lib/db";
import { readRuntimeStore, writeRuntimeStore } from "./runtime";

import { SEGMENTS, type Broadcast, type Reader, type Segment } from "./broadcast-types";

export { SEGMENTS, type Broadcast, type Reader, type Segment };

export function broadcastsFor(list: Broadcast[], reader: Reader, now = Date.now()): Broadcast[] {
  return list
    .filter((b) => Date.parse(b.expiresAt) > now && inSegment(b.segment, reader))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);
}

export async function listBroadcasts(): Promise<Broadcast[]> {
  if (!isDbConfigured()) return (await readRuntimeStore()).broadcasts ?? [];
  await ensureRuntimeSchema();
  const t = schema.appBroadcasts;
  const rows = await getDb().select().from(t).orderBy(desc(t.createdAt)).limit(100);
  return rows.map((r) => ({ ...r, segment: r.segment as Segment, createdAt: r.createdAt.toISOString(), expiresAt: r.expiresAt.toISOString() }));
}

export async function createBroadcast(input: Pick<Broadcast, "title" | "detail" | "href" | "segment" | "createdBy"> & { days: number }): Promise<Broadcast> {
  const { days, ...rest } = input;
  const entry: Broadcast = {
    ...rest, id: `ntf-${crypto.randomBytes(6).toString("hex")}`,
    createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + days * 86_400_000).toISOString(),
  };
  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    await getDb().insert(schema.appBroadcasts).values({ ...entry, createdAt: new Date(entry.createdAt), expiresAt: new Date(entry.expiresAt) });
  } else {
    const runtime = await readRuntimeStore();
    runtime.broadcasts = [entry, ...(runtime.broadcasts ?? [])].slice(0, 100);
    await writeRuntimeStore(runtime);
  }
  return entry;
}

export async function deleteBroadcast(id: string): Promise<void> {
  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    await getDb().delete(schema.appBroadcasts).where(eq(schema.appBroadcasts.id, id));
    return;
  }
  const runtime = await readRuntimeStore();
  runtime.broadcasts = (runtime.broadcasts ?? []).filter((b) => b.id !== id);
  await writeRuntimeStore(runtime);
}

export type Person = Reader & { email: string; name: string };

const inSegment = (segment: Segment, p: Reader) =>
  segment === "ALL" || (segment === "PAID" && p.paid) || (segment === "FREE" && !p.paid) || (segment === "NEVER" && !p.tried);

/** Peserta aktif dalam satu kelompok. Dipakai pemberitahuan dan email massal. */
export async function segmentPeople(segment: Segment = "ALL"): Promise<Person[]> {
  let people: Person[];
  if (isDbConfigured()) {
    await ensureUserStatusColumn();
    await ensureRuntimeSchema();
    const u = schema.users;
    const e = schema.userEntitlements;
    const [users, rights, taken] = await Promise.all([
      getDb().select({ id: u.id, email: u.email, name: u.name, status: u.status }).from(u).where(eq(u.role, "USER")),
      getDb().select({ userId: e.userId, expiresAt: e.expiresAt }).from(e),
      getDb().selectDistinct({ email: schema.appAttempts.userEmail }).from(schema.appAttempts),
    ]);
    const paid = new Set(rights.filter((r) => r.expiresAt.getTime() > Date.now()).map((r) => r.userId));
    const tried = new Set(taken.map((t) => t.email));
    people = users.filter((x) => x.status !== "SUSPENDED").map((x) => ({ email: x.email, name: x.name, paid: paid.has(x.id), tried: tried.has(x.email.toLowerCase()) }));
  } else {
    const runtime = await readRuntimeStore();
    const tried = new Set(runtime.attempts.map((a) => a.userEmail.toLowerCase()));
    people = runtime.users.filter((x) => x.role === "USER" && x.status !== "SUSPENDED")
      .map((x) => ({ email: x.email, name: x.name, paid: x.activeTier !== "FREE", tried: tried.has(x.email.toLowerCase()) }));
  }
  return people.filter((p) => inSegment(segment, p));
}

/** Perkiraan penerima tiap kelompok, dari peserta yang aktif. */
export async function segmentSizes(): Promise<Record<Segment, number>> {
  const people = await segmentPeople();
  return {
    ALL: people.length, FREE: people.filter((p) => !p.paid).length,
    PAID: people.filter((p) => p.paid).length, NEVER: people.filter((p) => !p.tried).length,
  };
}
