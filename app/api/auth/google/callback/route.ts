import { recordRegistration } from "@/lib/analytics/events";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { createSession } from "@/lib/auth/session";
import { ensureUserStatusColumn, getDb, isDbConfigured, schema } from "@/lib/db";
import { sendWelcomeEmail } from "@/lib/email/brevo";
import { SITE_URL } from "@/lib/site";

const GOOGLE_TIMEOUT_MS = 15_000;

/** Null bila Google tidak merespons, menolak, atau mengirim isi yang tidak terbaca. */
async function googleJson<T>(url: string, init: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  const store = await cookies();
  const savedState = store.get("formasi_oauth_state")?.value;
  store.delete("formasi_oauth_state");

  if (!code || !state || state !== savedState) {
    return NextResponse.redirect(new URL("/masuk?error=oauth_state", SITE_URL));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret || !isDbConfigured()) {
    return NextResponse.redirect(new URL("/masuk?error=oauth_config", SITE_URL));
  }

  const redirectUri = `${SITE_URL.replace(/\/$/, "")}/api/auth/google/callback`;
  const tokens = await googleJson<{ access_token?: string }>("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  if (!tokens?.access_token) return NextResponse.redirect(new URL("/masuk?error=oauth_token", SITE_URL));

  const profile = await googleJson<{ sub: string; email?: string; email_verified?: boolean | string; name?: string; picture?: string }>(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    { headers: { Authorization: `Bearer ${tokens.access_token}` } },
  );

  // Akun dicocokkan lewat email, jadi email yang belum diverifikasi Google tidak boleh dipakai masuk
  if (!profile?.email || String(profile.email_verified) !== "true") return NextResponse.redirect(new URL("/masuk?error=oauth_profile", SITE_URL));

  await ensureUserStatusColumn();
  const db = getDb();
  const email = profile.email.toLowerCase();
  const existing = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);

  let userId: string;
  let userRole = "USER";
  if (existing.length > 0) {
    if (existing[0].status === "SUSPENDED") {
      return NextResponse.redirect(new URL("/masuk?error=account_suspended", SITE_URL));
    }
    userId = existing[0].id;
    userRole = existing[0].role;
    // Foto Google hanya mengisi akun yang baru ditautkan. Setelah itu, foto kosong berarti sengaja dihapus.
    if (!existing[0].googleId) {
      await db
        .update(schema.users)
        .set({
          googleId: profile.sub,
          avatarUrl: existing[0].avatarUrl ?? profile.picture ?? null,
          updatedAt: new Date(),
        })
        .where(eq(schema.users.id, userId));
    }
  } else {
    const [created] = await db
      .insert(schema.users)
      .values({
        email,
        googleId: profile.sub,
        name: profile.name?.trim() || email.split("@")[0],
        avatarUrl: profile.picture ?? null,
        emailVerifiedAt: new Date(),
      })
      .returning({ id: schema.users.id, name: schema.users.name });
    userId = created.id;
    await recordRegistration(created.id);
    void sendWelcomeEmail({ toEmail: email, toName: created.name });
  }

  await createSession(userId, { method: "google", registered: existing.length === 0 });
  const savedNext = store.get("formasi_oauth_next")?.value?.trim() ?? "";
  store.delete("formasi_oauth_next");
  const safeNext =
    savedNext.startsWith("/") && !savedNext.startsWith("//") && !savedNext.startsWith("/\\")
      ? savedNext
      : null;
  const dest = safeNext ?? (userRole === "ADMIN" || userRole === "EDITOR" ? "/admin" : "/dashboard");
  return NextResponse.redirect(new URL(dest, SITE_URL));
}
