import { TIMELINE_STAGES } from "@/data/timeline-cpns-2026";

/** Rentang tahapan resmi dalam waktu WIB, diambil dari satu sumber: data/timeline-cpns-2026.ts. */
function stageWindow(no: number): { start: Date; end: Date } {
  const stage = TIMELINE_STAGES.find((s) => s.no === no);
  if (!stage) throw new Error(`Tahapan ${no} tidak ada di timeline CPNS.`);
  return {
    start: new Date(`${stage.startDate}T00:00:00+07:00`),
    end: new Date(`${stage.endDate}T23:59:59+07:00`),
  };
}

/** Tanggal resmi satu tahapan dalam bentuk teks, mis. "09 s.d. 11 Januari 2027". */
export const jadwalTahap = (no: number) => TIMELINE_STAGES.find((s) => s.no === no)?.jadwalText ?? "";

export const PENDAFTARAN_WINDOW = stageWindow(2);
export const SKD_WINDOW = stageWindow(11);
export const SKB_WINDOW = stageWindow(18);

const wibDay = (d: Date) => Math.floor((d.getTime() + 7 * 3_600_000) / 86_400_000);

/** Tonggak seleksi terdekat untuk hitung mundur. Null setelah semua tahapan yang dipantau lewat. */
export function nextMilestone(now: Date): { label: string; days: number } | null {
  const milestones: [label: string, at: Date][] = [
    ["Pendaftaran ditutup", PENDAFTARAN_WINDOW.end],
    ["SKD dimulai", SKD_WINDOW.start],
    ["SKD berakhir", SKD_WINDOW.end],
    ["SKB dimulai", SKB_WINDOW.start],
  ];
  const next = milestones.find(([, at]) => now <= at);
  return next ? { label: next[0], days: Math.max(0, wibDay(next[1]) - wibDay(now)) } : null;
}
