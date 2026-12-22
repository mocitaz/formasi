import type { JalurKebutuhan } from "@/lib/tryout/taxonomy";

export const JALUR_META: Record<
  JalurKebutuhan,
  { label: string; shortPg: string; twk: string; tiu: string; tkp: string; note: string }
> = {
  UMUM: {
    label: "Kebutuhan Umum",
    shortPg: "65 / 80 / 166",
    twk: "PG 65",
    tiu: "PG 80",
    tkp: "PG 166",
    note: "Wajib memenuhi ambang batas TWK, TIU, dan TKP sekaligus.",
  },
  CUMLAUDE: {
    label: "Lulusan Terbaik (Cumlaude)",
    shortPg: "Total 311 · TIU 85",
    twk: "Bebas PG",
    tiu: "PG 85",
    tkp: "Bebas PG",
    note: "Nilai kumulatif SKD minimal 311 dengan skor TIU minimal 85.",
  },
  DIASPORA: {
    label: "Diaspora",
    shortPg: "Total 311 · TIU 85",
    twk: "Bebas PG",
    tiu: "PG 85",
    tkp: "Bebas PG",
    note: "Nilai kumulatif SKD minimal 311 dengan skor TIU minimal 85.",
  },
  DISABILITAS: {
    label: "Penyandang Disabilitas",
    shortPg: "Total 286 · TIU 60",
    twk: "Bebas PG",
    tiu: "PG 60",
    tkp: "Bebas PG",
    note: "Nilai kumulatif SKD minimal 286 dengan skor TIU minimal 60.",
  },
  PAPUA: {
    label: "Putra/Putri Papua",
    shortPg: "Total 286 · TIU 60",
    twk: "Bebas PG",
    tiu: "PG 60",
    tkp: "Bebas PG",
    note: "Nilai kumulatif SKD minimal 286 dengan skor TIU minimal 60.",
  },
};
