import { and, inArray, isNotNull } from "drizzle-orm";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { readRuntimeStore } from "@/lib/tryout/runtime";

export type Avatars = Record<string, string>;

/** Foto per email (huruf kecil), satu kali per orang supaya tidak berulang di setiap baris. */
export async function avatarsFor(emails: (string | null | undefined)[]): Promise<Avatars> {
  const wanted = [...new Set(emails.flatMap((e) => (e ? [e.toLowerCase()] : [])))];
  if (!wanted.length) return {};
  const u = schema.users;
  const users = isDbConfigured()
    ? await getDb().select({ email: u.email, avatarUrl: u.avatarUrl }).from(u).where(and(inArray(u.email, wanted), isNotNull(u.avatarUrl)))
    : (await readRuntimeStore()).users.filter((x) => wanted.includes(x.email.toLowerCase()));
  return Object.fromEntries(users.flatMap((x) => (x.avatarUrl ? [[x.email.toLowerCase(), x.avatarUrl]] : [])));
}
