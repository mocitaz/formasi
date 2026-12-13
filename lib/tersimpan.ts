import { and, desc, eq, inArray } from "drizzle-orm";
import type { Dataset } from "./data";
import { ensureRuntimeSchema, getDb, schema } from "./db";
import { bandingkanJejak, jejak, type PerubahanFormasi } from "./radar";

export const MAX_TERSIMPAN = 200;

const t = schema.appSavedFormasi;

export async function bacaTersimpan(userId: string, ds: Dataset): Promise<{ ids: string[]; radar: PerubahanFormasi[] }> {
  await ensureRuntimeSchema();
  const rows = await getDb().select().from(t).where(eq(t.userId, userId)).orderBy(desc(t.savedAt), desc(t.formasiId));
  const radar: PerubahanFormasi[] = [];
  // Data formasi kosong berarti sync bermasalah, bukan semua formasi dihapus
  if (ds.list.length) {
    for (const r of rows) {
      const f = ds.byId.get(r.formasiId);
      const perubahan = f ? bandingkanJejak(r.jejak, jejak(f)) : ["Tidak ada lagi di data SSCASN terbaru"];
      if (perubahan.length) radar.push({ formasiId: r.formasiId, jabatan: f?.jabatan.nama ?? null, instansi: f?.instansi.nama ?? null, perubahan });
    }
  }
  return { ids: rows.map((r) => r.formasiId), radar };
}

/** `tambah` berurutan dari yang terbaru disimpan. Id yang tidak ada di data dilewati. */
export async function ubahTersimpan(userId: string, ds: Dataset, ubah: { tambah: string[]; hapus: string[] }): Promise<void> {
  await ensureRuntimeSchema();
  await getDb().transaction(async (tx) => {
    // Kunci baris user supaya dua perangkat tidak melewati batas bersamaan
    await tx.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.id, userId)).for("update");
    if (ubah.hapus.length) await tx.delete(t).where(and(eq(t.userId, userId), inArray(t.formasiId, ubah.hapus)));
    const ada = await tx.select({ id: t.formasiId }).from(t).where(eq(t.userId, userId));
    const punya = new Set(ada.map((r) => r.id));
    const now = Date.now();
    const baru = [...new Set(ubah.tambah)]
      .filter((id) => !punya.has(id))
      .flatMap((id) => ds.byId.get(id) ?? [])
      .slice(0, Math.max(0, MAX_TERSIMPAN - punya.size))
      .map((f, i) => ({ userId, formasiId: f.id, jejak: jejak(f), savedAt: new Date(now - i) }));
    if (baru.length) await tx.insert(t).values(baru).onConflictDoNothing();
  });
}

/** Tandai perubahan sudah dibaca: jejak disamakan dengan keadaan sekarang, formasi yang hilang dikeluarkan. */
export async function tandaiDibaca(userId: string, ds: Dataset): Promise<void> {
  if (!ds.list.length) return;
  const { radar } = await bacaTersimpan(userId, ds);
  await getDb().transaction(async (tx) => {
    for (const { formasiId } of radar) {
      const f = ds.byId.get(formasiId);
      const baris = and(eq(t.userId, userId), eq(t.formasiId, formasiId));
      if (f) await tx.update(t).set({ jejak: jejak(f) }).where(baris);
      else await tx.delete(t).where(baris);
    }
  });
}
