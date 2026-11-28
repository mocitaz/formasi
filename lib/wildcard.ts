import type { Jenjang } from "./types";

const MAP: Record<string, Jenjang> = {
  "semua-jurusan-slta": "SLTA",
  "semua-jurusan-d3": "D-III",
  "semua-jurusan-d4": "D-IV",
  "semua-jurusan-s1": "S-1",
  "semua-jurusan-s2": "S-2",
};

export function wildcardSlug(j: Jenjang): string {
  return Object.entries(MAP).find(([, v]) => v === j)?.[0] ?? `semua-jurusan-${j.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
}

export function wildcardFromSlug(slug: string): Jenjang | null {
  return MAP[slug] ?? null;
}
