import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getCurrentUser, verifyPassword } from "@/lib/auth/session";
import { checkRateLimitAsync } from "@/lib/cache/store";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { readRuntimeStore } from "@/lib/tryout/runtime";

const BodySchema = z.object({
  currentPassword: z.string().min(1).max(128),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = await checkRateLimitAsync(`verify-pwd:${user.id}`, 30, 300);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Terlalu banyak percobaan. Tunggu sebentar." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ matched: false }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ matched: false }, { status: 400 });
  }

  const { currentPassword } = parsed.data;

  if (!isDbConfigured()) {
    const runtime = await readRuntimeStore();
    const found = runtime.users.find((u) => u.id === user.id);
    if (!found?.passwordHash) {
      return NextResponse.json({ matched: false, hasLocalPassword: false });
    }
    const matched = await verifyPassword(currentPassword, found.passwordHash);
    return NextResponse.json({ matched, hasLocalPassword: true });
  }

  const db = getDb();
  const rows = await db.select().from(schema.users).where(eq(schema.users.id, user.id)).limit(1);
  const dbUser = rows[0];
  if (!dbUser?.passwordHash) {
    return NextResponse.json({ matched: false, hasLocalPassword: false });
  }
  const matched = await verifyPassword(currentPassword, dbUser.passwordHash);
  return NextResponse.json({ matched, hasLocalPassword: true });
}
