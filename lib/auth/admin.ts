import { getCurrentUser, type SessionUser } from "./session";
import { isDbConfigured } from "@/lib/db";

export type AdminAccess =
  | { ok: true; mode: "db" | "local_preview"; user: SessionUser }
  | { ok: false; reason: "unauthenticated" | "forbidden" };

/**
 * Proteksi berlapis RBAC untuk /admin dan /api/admin/*.
 * Wajib login baik di mode PostgreSQL maupun Local Sandbox:
 * - Default mengizinkan ADMIN dan EDITOR (untuk CMS Bank Soal & Paket).
 * - Set `adminOnly: true` untuk endpoint sensitif (User, Pricing, Orders, Growth).
 */
export async function checkAdminAccess(opts: { adminOnly?: boolean } = {}): Promise<AdminAccess> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "unauthenticated" };
  const allowed = opts.adminOnly ? user.role === "ADMIN" : user.role === "ADMIN" || user.role === "EDITOR";
  if (!allowed) return { ok: false, reason: "forbidden" };
  return { ok: true, mode: isDbConfigured() ? "db" : "local_preview", user };
}
