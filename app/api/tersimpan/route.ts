import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, type SessionUser } from "@/lib/auth/session";
import { checkRateLimitAsync } from "@/lib/cache/store";
import { getDataset } from "@/lib/data";
import { isDbConfigured } from "@/lib/db";
import { bacaTersimpan, MAX_TERSIMPAN, tandaiDibaca, ubahTersimpan } from "@/lib/tersimpan";

const Ids = z.array(z.string().min(1).max(80)).max(MAX_TERSIMPAN).default([]);
const UbahSchema = z.object({ tambah: Ids, hapus: Ids, dibaca: z.boolean().default(false) });

const NO_STORE = { "Cache-Control": "private, no-store" };

async function balas(user: SessionUser) {
  return NextResponse.json(await bacaTersimpan(user.id, await getDataset()), { headers: NO_STORE });
}

function beda(req: Request, user: SessionUser): boolean {
  return req.headers.get("x-akun")?.toLowerCase() !== user.email.toLowerCase();
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  // Mode lokal tanpa database: simpanan tetap di browser tanpa error 501 di console
  if (!isDbConfigured()) return NextResponse.json({ ids: [], radar: [], localOnly: true }, { headers: NO_STORE });
  if (beda(req, user)) return NextResponse.json({ error: "Sesi sudah berpindah akun. Muat ulang halaman." }, { status: 409 });
  return balas(user);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  if (!isDbConfigured()) return NextResponse.json({ ids: [], radar: [], localOnly: true }, { headers: NO_STORE });
  if (beda(req, user)) return NextResponse.json({ error: "Sesi sudah berpindah akun. Muat ulang halaman." }, { status: 409 });
  const rl = await checkRateLimitAsync(`tersimpan:${user.id}`, 120, 300);
  if (!rl.allowed) return NextResponse.json({ error: "Terlalu banyak perubahan. Coba lagi nanti." }, { status: 429 });
  const parsed = UbahSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });

  const ds = await getDataset();
  if (parsed.data.tambah.length || parsed.data.hapus.length) await ubahTersimpan(user.id, ds, parsed.data);
  if (parsed.data.dibaca) await tandaiDibaca(user.id, ds);
  return balas(user);
}
