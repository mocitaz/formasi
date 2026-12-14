import type { ContentStatus } from "./taxonomy";

/** Aturan wewenang staf. Dipakai API dan tampilan, tetapi yang menegakkan selalu API. */
export type StaffRole = "EDITOR" | "ADMIN";

/** Editor hanya bisa memberi status ini; menayangkan dan mengarsipkan adalah wewenang admin. */
export const EDITOR_STATUSES: ContentStatus[] = ["DRAFT", "REVIEW"];

/** Soal yang sudah pernah disetujui. Perubahan editor atasnya menjadi usulan, bukan langsung berlaku. */
export const isLive = (status: ContentStatus) => status === "PUBLISHED" || status === "ARCHIVED";

/** Laporan peserta disimpan sebagai "[email] alasan". Editor hanya perlu alasannya. */
export function hideReporter<T extends { reason: string }>(reports: T[]): T[] {
  return reports.map((r) => ({ ...r, reason: r.reason.replace(/^\[[^\]]*\]\s*/, "") }));
}
