/** Fase ajakan menurut jadwal seleksi, supaya beranda dan dashboard berganti sendiri tanpa deploy. */
import { TIMELINE_STAGES } from "@/data/timeline-cpns-2026";
import { PENDAFTARAN_WINDOW } from "./jadwal";

export type Momen = {
  phase: "daftar" | "latihan" | "lolos" | "sanggah";
  title: string;
  detail: string;
  action: string;
  href: string;
  /** Jalur kedua, ditampilkan sebagai tautan kecil. */
  other?: { label: string; href: string };
};

const wib = (date: string, time: string) => new Date(`${date}T${time}+07:00`).getTime();
const stage = (no: number) => TIMELINE_STAGES.find((s) => s.no === no)!;
/** Pengumuman hasil seleksi administrasi (5–8 Januari 2027). */
const HASIL = stage(4);
export const HASIL_WINDOW = { start: wib(HASIL.startDate, "00:00:00"), end: wib(HASIL.endDate, "23:59:59") };

/** Masa sanggah administrasi (9–11 Januari 2027). */
const SANGGAH = stage(5);
const SANGGAH_END = wib(SANGGAH.endDate, "23:59:59");

const day = (ms: number) => Math.floor((ms + 7 * 3_600_000) / 86_400_000);

export function momen(now = Date.now(), practiceHref = "/tryout"): Momen | null {
  const close = PENDAFTARAN_WINDOW.end.getTime();
  if (now >= PENDAFTARAN_WINDOW.start.getTime() && now <= close) {
    const left = day(close) - day(now);
    return {
      phase: "daftar",
      title: left === 0 ? "Pendaftaran CPNS ditutup hari ini" : `Pendaftaran CPNS ditutup ${left} hari lagi`,
      detail: "Cek syarat instansi tujuanmu sebelum mengirim berkas.",
      action: "Cek syarat",
      href: "/informasi",
    };
  }
  if (now > close && now < HASIL_WINDOW.start) {
    return {
      phase: "latihan",
      title: "Sambil menunggu hasil administrasi, latihan SKD gratis",
      detail: "Kerjakan simulasi CAT dan lihat bagian yang masih perlu dikejar.",
      action: "Coba tryout gratis",
      href: practiceHref,
    };
  }
  if (now >= HASIL_WINDOW.start && now <= HASIL_WINDOW.end) {
    return {
      phase: "lolos",
      title: "Hasil administrasi diumumkan 5–8 Januari",
      detail: "Sudah lolos? Mulai latihan SKD dari sekarang.",
      action: "Latihan SKD",
      href: practiceHref,
      other: { label: "TMS? Cek sanggah", href: "/sanggah" },
    };
  }
  if (now > HASIL_WINDOW.end && now <= SANGGAH_END) {
    const left = day(SANGGAH_END) - day(now);
    return {
      phase: "sanggah",
      title: left === 0 ? "Masa sanggah berakhir hari ini" : `Masa sanggah berakhir ${left} hari lagi`,
      detail: "Dinyatakan TMS? Cek dulu apakah hasilmu layak disanggah.",
      action: "Cek sanggah",
      href: "/sanggah",
      other: { label: "Lolos? Latihan SKD", href: practiceHref },
    };
  }
  return null;
}
