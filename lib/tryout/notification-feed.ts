import { desc, eq } from "drizzle-orm";
import type { SessionUser } from "@/lib/auth/session";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { listAttemptsForUser, unfinishedPackages } from "./attempts";
import { readBankStore, type LocalBankStore } from "./bank";
import { broadcastsFor, listBroadcasts } from "./broadcasts";
import { getAnnouncement } from "./growth";
import { buildNoticeFeed } from "./notifications";
import { listOrdersForUser } from "./orders";
import { publicPackages } from "./taxonomy";

// Polls only need report metadata, never answers or scores.
async function reports(email: string) {
  if (!isDbConfigured()) return listAttemptsForUser(email);
  const t = schema.appAttempts;
  const rows = await getDb().select({ id: t.id, packageTitle: t.packageTitle, submittedAt: t.submittedAt })
    .from(t).where(eq(t.userEmail, email.trim().toLowerCase())).orderBy(desc(t.submittedAt)).limit(10);
  return rows.map(row => ({ ...row, submittedAt: row.submittedAt.toISOString() }));
}

export async function loadNoticeFeed(user: SessionUser, bank?: LocalBankStore) {
  const [announcement, orders, sessions, attempts, broadcasts] = await Promise.all([
    getAnnouncement(user.activeTier !== "FREE"), listOrdersForUser(user.email, user.id), unfinishedPackages(user.email), reports(user.email), listBroadcasts(),
  ]);
  if (!bank && (!attempts.length || sessions.length || orders.some(o => o.status === "PENDING" && !o.snapshot))) {
    bank = await readBankStore();
  }
  return buildNoticeFeed({ user, announcement, orders, sessions, attempts,
    broadcasts: broadcastsFor(broadcasts, { paid: user.activeTier !== "FREE", tried: attempts.length > 0 }),
    packages: bank ? publicPackages(bank) : [], products: bank?.products ?? [] });
}
