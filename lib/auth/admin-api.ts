import { NextResponse } from "next/server";
import { ContentError, type Staff } from "@/lib/tryout/content";
import { checkAdminAccess } from "./admin";
import type { SessionUser } from "./session";

type Ctx = { req: Request; user: SessionUser; staff: Staff };

/**
 * Pembungkus semua rute /api/admin/*. Login dan peran diperiksa sebelum isi permintaan dibaca, jadi rute baru
 * tidak bisa lupa memeriksanya.
 */
export function staffRoute(allow: "ADMIN" | "STAFF", handler: (ctx: Ctx) => Promise<Response>) {
  return async (req: Request): Promise<Response> => {
    const access = await checkAdminAccess({ adminOnly: allow === "ADMIN" });
    if (!access.ok) {
      return access.reason === "unauthenticated"
        ? NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 })
        : NextResponse.json({ error: allow === "ADMIN" ? "Khusus admin." : "Khusus admin atau editor." }, { status: 403 });
    }
    const role = access.user.role === "ADMIN" ? "ADMIN" : "EDITOR";
    try {
      return await handler({ req, user: access.user, staff: { email: access.user.email, role } });
    } catch (e) {
      if (e instanceof ContentError) return NextResponse.json({ error: e.message }, { status: e.status });
      throw e;
    }
  };
}

export const badRequest = (error: string) => NextResponse.json({ error }, { status: 400 });
