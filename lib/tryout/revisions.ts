import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { and, desc, eq, inArray } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema, type DbOrTx } from "@/lib/db";
import type { AdminProduct } from "./bank";
import type { BankQuestion, TryoutPackage } from "./taxonomy";

type Snapshots = { QUESTION: BankQuestion; PACKAGE: TryoutPackage; PRODUCT: AdminProduct };
export type ContentKind = keyof Snapshots;
/** UPDATE/DELETE: versi sebelum perubahan. PENDING/REJECTED: usulan editor atas soal yang sedang tayang. */
export type RevisionAction = "UPDATE" | "DELETE" | "PENDING" | "REJECTED";

export type ContentRevision<K extends ContentKind = ContentKind> = {
  id: string;
  kind: K;
  targetId: string;
  action: RevisionAction;
  snapshot: Snapshots[K];
  /** Khusus soal yang dihapus: paket yang memuatnya. */
  packageIds: string[];
  baseUpdatedAt: string | null;
  actor: string;
  note: string | null;
  createdAt: string;
};

export type NewRevision = { [K in ContentKind]: Pick<ContentRevision<K>, "kind" | "snapshot" | "action" | "actor"> & Partial<Pick<ContentRevision, "packageIds" | "baseUpdatedAt" | "note">> }[ContentKind];

const FILE = path.join(process.cwd(), ".data", "content-revisions.json");
const LOCAL_MAX = 2000;

async function readLocal(): Promise<ContentRevision[]> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8")) as ContentRevision[];
  } catch {
    return [];
  }
}

async function writeLocal(rows: ContentRevision[]): Promise<void> {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(rows.slice(0, LOCAL_MAX)), "utf8");
}

const fromRow = (r: typeof schema.appContentRevisions.$inferSelect): ContentRevision => ({
  ...r,
  kind: r.kind as ContentKind,
  action: r.action as RevisionAction,
  snapshot: r.snapshot as ContentRevision["snapshot"],
  createdAt: r.createdAt.toISOString(),
});

export async function insertRevisions(items: NewRevision[], db?: DbOrTx): Promise<void> {
  if (items.length === 0) return;
  const now = Date.now();
  const rows: ContentRevision[] = items.map((r) => ({
    packageIds: [],
    baseUpdatedAt: null,
    note: null,
    ...r,
    id: `rev-${crypto.randomBytes(8).toString("hex")}`,
    targetId: r.snapshot.id,
    createdAt: new Date(now).toISOString(),
  }));
  if (isDbConfigured()) {
    await (db ?? getDb()).insert(schema.appContentRevisions).values(rows.map((r) => ({ ...r, createdAt: new Date(r.createdAt) })));
    return;
  }
  await writeLocal([...rows.reverse(), ...(await readLocal())]);
}

type Filter = { kind?: ContentKind; targetId?: string; actions: RevisionAction[]; limit?: number };

/** Terbaru lebih dulu. */
export async function listRevisions(f: Filter, db?: DbOrTx): Promise<ContentRevision[]> {
  const limit = f.limit ?? 50;
  if (!isDbConfigured()) {
    return (await readLocal())
      .filter((r) => (!f.kind || r.kind === f.kind) && (!f.targetId || r.targetId === f.targetId) && f.actions.includes(r.action))
      .slice(0, limit);
  }
  if (!db) await ensureRuntimeSchema();
  const t = schema.appContentRevisions;
  const rows = await (db ?? getDb())
    .select()
    .from(t)
    .where(and(f.kind ? eq(t.kind, f.kind) : undefined, f.targetId ? eq(t.targetId, f.targetId) : undefined, inArray(t.action, f.actions)))
    .orderBy(desc(t.createdAt))
    .limit(limit);
  return rows.map(fromRow);
}

export async function findRevision(id: string, db?: DbOrTx): Promise<ContentRevision | null> {
  if (!isDbConfigured()) return (await readLocal()).find((r) => r.id === id) ?? null;
  const t = schema.appContentRevisions;
  const rows = await (db ?? getDb()).select().from(t).where(eq(t.id, id)).limit(1);
  return rows[0] ? fromRow(rows[0]) : null;
}

export async function deleteRevisions(ids: string[], db?: DbOrTx): Promise<void> {
  if (ids.length === 0) return;
  if (!isDbConfigured()) return writeLocal((await readLocal()).filter((r) => !ids.includes(r.id)));
  await (db ?? getDb()).delete(schema.appContentRevisions).where(inArray(schema.appContentRevisions.id, ids));
}

export async function rejectRevision(id: string, note: string, db?: DbOrTx): Promise<void> {
  if (!isDbConfigured()) return writeLocal((await readLocal()).map((r) => (r.id === id ? { ...r, action: "REJECTED", note } : r)));
  await (db ?? getDb()).update(schema.appContentRevisions).set({ action: "REJECTED", note }).where(eq(schema.appContentRevisions.id, id));
}

/** Ringkasan hanya memerlukan status dan ID, tanpa snapshot soal atau identitas pengusul. */
export async function proposalIndex() {
  if (!isDbConfigured()) return listRevisions({ kind: "QUESTION", actions: ["PENDING", "REJECTED"], limit: 300 });
  await ensureRuntimeSchema();
  const t = schema.appContentRevisions;
  return getDb().select({ targetId: t.targetId, action: t.action }).from(t)
    .where(and(eq(t.kind, "QUESTION"), inArray(t.action, ["PENDING", "REJECTED"])))
    .orderBy(desc(t.createdAt)).limit(300);
}
