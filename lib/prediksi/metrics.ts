import type { Formasi } from "@/lib/types";
import type { ZonaPersaingan } from "@/lib/prediksi/types";

export function normName(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

export function round1(v: number) {
  return Math.round(v * 10) / 10;
}

export function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function formasiGajiMid(f: Formasi): number | null {
  if (f.gaji.min && f.gaji.max) return (f.gaji.min + f.gaji.max) / 2;
  return f.gaji.max ?? f.gaji.min ?? null;
}

export function classifyZona(ratio: number | null, indeksStruktural: number): ZonaPersaingan {
  if (ratio !== null) {
    if (ratio < 10) return "LONGGAR";
    if (ratio < 25) return "SEDANG";
    if (ratio < 60) return "KETAT";
    return "SANGAT_KETAT";
  }
  if (indeksStruktural < 0.78) return "LONGGAR";
  if (indeksStruktural < 1.1) return "SEDANG";
  if (indeksStruktural < 1.45) return "KETAT";
  return "SANGAT_KETAT";
}

export function targetSkdFromRatio(ratio: number | null): { min: number; max: number } {
  if (ratio === null) return { min: 395, max: 415 };
  if (ratio >= 80) return { min: 435, max: 455 };
  if (ratio >= 40) return { min: 415, max: 435 };
  if (ratio >= 15) return { min: 395, max: 415 };
  return { min: 370, max: 390 };
}
