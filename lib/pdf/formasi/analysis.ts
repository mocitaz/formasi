import type { Formasi } from "@/lib/types";
import { num } from "@/lib/format";

export type InstansiCompareStat = {
  pelamar: number | null;
  submit: number | null;
  submitPct: number | null;
  totalKuota: number;
  rasio: number | null;
  padananStatus: "resmi" | "info" | "tidak_tersedia";
  padananLabel: string | null;
  skbMode: "CAT_ONLY" | "CAT_PLUS_NON_CAT" | "STANDARD";
  skbLabel: string;
};

export type RationalVerdict = {
  winner: Formasi;
  reasons: string[];
  scoreById: Map<string, number>;
};

export function rasioTier(rasio: number | null): { label: string; badgeBg: string; badgeText: string } {
  if (rasio === null) return { label: "Belum rilis", badgeBg: "#F1F5F9", badgeText: "#64748B" };
  if (rasio <= 15) return { label: "Longgar", badgeBg: "#ECFDF5", badgeText: "#047857" };
  if (rasio <= 35) return { label: "Sedang", badgeBg: "#EFF6FF", badgeText: "#1D4ED8" };
  if (rasio <= 65) return { label: "Ketat", badgeBg: "#FFFBEB", badgeText: "#B45309" };
  return { label: "Sangat Ketat", badgeBg: "#FEF2F2", badgeText: "#DC2626" };
}

export function extractToeflSummary(f: Formasi): string {
  const joined = f.persyaratan.map((p) => p.nama).join(" ");
  const m550 = joined.match(/toefl[^.]{0,30}?(550|525|500|475|450|425|400)/i);
  if (m550) return `Wajib (min. ${m550[1]})`;
  if (/\b(toefl|ielts|toeic|sertifikat bahasa)\b/i.test(joined)) return "Wajib sertifikat bahasa";
  return "Tidak disyaratkan";
}

export function computeRationalVerdict(
  items: Formasi[],
  stats: Record<string, InstansiCompareStat>,
): RationalVerdict | null {
  if (items.length < 2) return null;

  const scoreById = new Map<string, number>();
  const reasonsById = new Map<string, string[]>();

  const maxKuota = Math.max(...items.map((f) => f.jumlah));
  const maxGaji = Math.max(...items.map((f) => f.gaji.max ?? f.gaji.min ?? 0));
  const prodiIndices = items.map((f) => (f.prodi.length > 0 ? f.jumlah / f.prodi.length : f.jumlah));
  const maxProdiIdx = Math.max(...prodiIndices);
  const rasios = items.map((f) => stats[f.instansi.slug]?.rasio ?? null);
  const validRasios = rasios.filter((r): r is number => r !== null);
  const minRasio = validRasios.length ? Math.min(...validRasios) : null;

  for (let i = 0; i < items.length; i++) {
    const f = items[i];
    const st = stats[f.instansi.slug];
    let score = 0;
    const reasons: string[] = [];

    if (f.jumlah === maxKuota && new Set(items.map((x) => x.jumlah)).size > 1) {
      score += 30;
      reasons.push(`margin lolos SKB paling lega (${num(f.jumlah * 3)} besar dari ${num(f.jumlah)} kuota)`);
    } else if (maxKuota > 0) {
      score += Math.round((f.jumlah / maxKuota) * 20);
    }

    if (st?.rasio !== null && st?.rasio !== undefined && minRasio !== null) {
      if (st.rasio === minRasio && new Set(validRasios).size > 1) {
        score += 32;
        reasons.push(`rasio instansi paling longgar (${st.rasio.toFixed(1).replace(".", ",")}× di data BKN)`);
      } else if (st.rasio > 0) {
        score += Math.round((minRasio / st.rasio) * 22);
      }
    }

    const pIdx = prodiIndices[i];
    if (pIdx === maxProdiIdx && new Set(prodiIndices).size > 1) {
      score += 22;
      reasons.push(`saingan jurusan lebih terfokus (${num(f.prodi.length)} prodi untuk ${num(f.jumlah)} kursi)`);
    } else if (maxProdiIdx > 0) {
      score += Math.round((pIdx / maxProdiIdx) * 14);
    }

    const g = f.gaji.max ?? f.gaji.min ?? 0;
    if (g > 0 && g === maxGaji && new Set(items.map((x) => x.gaji.max ?? x.gaji.min ?? 0)).size > 1) {
      score += 10;
      reasons.push("kisaran penghasilan tertinggi");
    }

    if (st?.skbMode === "CAT_ONLY") {
      score += 6;
      reasons.push("SKB 100% CAT BKN");
    }

    scoreById.set(f.id, score);
    reasonsById.set(f.id, reasons);
  }

  const sorted = [...items].sort((a, b) => (scoreById.get(b.id) ?? 0) - (scoreById.get(a.id) ?? 0));
  const winner = sorted[0];
  const reasons = reasonsById.get(winner.id) ?? [];

  return { winner, reasons, scoreById };
}
