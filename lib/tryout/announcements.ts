/** Beberapa pengumuman dengan jadwal dan sasaran; dashboard menampilkan yang terbaru yang cocok. */
import type { DashboardAnnouncement } from "./runtime";

export type Audience = "ALL" | "FREE" | "PAID";

export function pickAnnouncement(list: DashboardAnnouncement[], paid: boolean, now = Date.now()): DashboardAnnouncement | undefined {
  return list
    .filter((a) => a.isActive &&
      (!a.startsAt || Date.parse(a.startsAt) <= now) &&
      (!a.endsAt || Date.parse(a.endsAt) > now) &&
      (!a.audience || a.audience === "ALL" || (a.audience === "PAID") === paid))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
}
