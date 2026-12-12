export type TimelinePhase = "Pendaftaran" | "Administrasi" | "SKD" | "SKB" | "Kelulusan & NIP";

export type TimelineStage = {
  no: number;
  kegiatan: string;
  phase: TimelinePhase;
  startDate: string; // YYYY-MM-DD (WIB)
  endDate: string; // YYYY-MM-DD (WIB)
  jadwalText: string; // Teks persis sesuai Surat BKN 7758/B-KS.04.01/SD/K/2026
  isHighlight?: boolean;
};

export type TimelineMeta = {
  nomorSurat: string;
  tanggalSurat: string;
  penandatangan: string;
  dasarHukum: string;
  pdfPath: string;
};

export type InstansiEdaranInfo = {
  slug: string;
  namaResmi: string;
  singkatan: string;
  hasPdf: boolean;
  pdfPath: string | null;
  nomorPengumuman: string | null;
  tanggalPengumuman: string | null;
  totalKuota: number | null;
  kuotaCatatan: string;
  situsResmi: string | null;
  rangkumanEksekutif: string[];
  persyaratanKhusus: string[];
  tahapanDanBobot: string[];
  dokumenWajib: string[];
  jadwalKhusus: string;
};
