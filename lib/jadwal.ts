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

export const PENDAFTARAN_WINDOW = stageWindow(2);
export const SKD_WINDOW = stageWindow(11);
export const SKB_WINDOW = stageWindow(18);
