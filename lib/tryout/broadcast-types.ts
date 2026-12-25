/** Dipakai server dan komponen klien, jadi tanpa impor database. */
export const SEGMENTS = { ALL: "Semua peserta", FREE: "Peserta gratis", PAID: "Peserta berbayar", NEVER: "Belum pernah tryout" } as const;
export type Segment = keyof typeof SEGMENTS;
export type Broadcast = {
  id: string; title: string; detail: string; href: string | null; segment: Segment;
  createdAt: string; expiresAt: string; createdBy: string;
};
export type Reader = { paid: boolean; tried: boolean };

