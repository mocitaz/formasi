import { beforeAll, describe, expect, it } from "vitest";
import type { Dataset } from "@/lib/data";
import type { Formasi } from "@/lib/types";

const url = process.env.TEST_DATABASE_URL;
const f = (id: string, jumlah = 1) =>
  ({ id, jumlah, usia: { min: 18, max: 35 }, butuhStr: false, prodi: [], terbukaSemuaJurusan: [], persyaratan: [], jabatan: { nama: "J" }, instansi: { nama: "I" } }) as unknown as Formasi;
const ds = (...list: Formasi[]) => ({ list, byId: new Map(list.map((x) => [x.id, x])) }) as unknown as Dataset;

describe.skipIf(!url)("Formasi tersimpan (PostgreSQL)", () => {
  beforeAll(() => {
    process.env.DATABASE_URL = url;
  });
  async function siap() {
    const { getDb, schema } = await import("@/lib/db");
    const [u] = await getDb().insert(schema.users).values({ email: `s${Math.random().toString(36).slice(2)}@contoh.id`, name: "Uji" }).returning();
    return { id: u.id, ...(await import("@/lib/tersimpan")) };
  }

  it("menyimpan, mempertahankan urutan, dan memisahkan akun", async () => {
    const a = await siap();
    const b = await siap();
    const d = ds(f("x"), f("y"), f("z"));
    await a.ubahTersimpan(a.id, d, { tambah: ["x", "y", "tidak-ada", "x"], hapus: [] });
    await a.ubahTersimpan(a.id, d, { tambah: ["x"], hapus: ["y"] });
    expect(await a.bacaTersimpan(a.id, d)).toEqual({ ids: ["x"], radar: [] });
    expect((await b.bacaTersimpan(b.id, d)).ids).toEqual([]);
  });

  it("melaporkan perubahan sampai ditandai dibaca, lalu mengeluarkan yang hilang", async () => {
    const a = await siap();
    await a.ubahTersimpan(a.id, ds(f("x", 5), f("y")), { tambah: ["x", "y"], hapus: [] });
    const baru = ds(f("x", 2));
    const { radar } = await a.bacaTersimpan(a.id, baru);
    expect(radar.map((r) => [r.formasiId, r.perubahan[0]]).sort()).toEqual([["x", "Kuota 5 → 2"], ["y", "Tidak ada lagi di data SSCASN terbaru"]]);
    await a.tandaiDibaca(a.id, baru);
    expect(await a.bacaTersimpan(a.id, baru)).toEqual({ ids: ["x"], radar: [] });
  });

  it("tidak menganggap semua formasi hilang saat data kosong, dan menjaga batas jumlah", async () => {
    const a = await siap();
    const banyak = Array.from({ length: a.MAX_TERSIMPAN + 5 }, (_, i) => f(`f${i}`));
    await a.ubahTersimpan(a.id, ds(...banyak), { tambah: banyak.map((x) => x.id), hapus: [] });
    expect((await a.bacaTersimpan(a.id, ds())).ids).toHaveLength(a.MAX_TERSIMPAN);
    await a.tandaiDibaca(a.id, ds());
    expect((await a.bacaTersimpan(a.id, ds())).radar).toEqual([]);
    expect((await a.bacaTersimpan(a.id, ds())).ids).toHaveLength(a.MAX_TERSIMPAN);
  });
});
