import { REC_SYARAT, extractSyaratRec } from "./syarat";
import type { Formasi, Jenjang } from "./types";

/**
 * Cek Siap Daftar: mencocokkan jawaban pelamar dengan syarat satu formasi.
 * Prinsipnya hanya menilai yang benar-benar tertulis di data SSCASN. Selebihnya berstatus CEK, bukan ditebak.
 */
export type StatusCek = "COCOK" | "TIDAK" | "CEK";
export type HasilCek = { id: string; label: string; status: StatusCek; detail: string };

/** Bagian formasi yang dikirim ke browser. */
export type SyaratFormasi = {
  prodi: { jenjang: Jenjang; nama: string[] }[];
  semuaJurusan: Jenjang[];
  usiaMin: number | null;
  usiaMax: number | null;
  butuhStr: boolean;
  jenisFormasi: string;
  khusus: { id: string; label: string }[];
};

export type JawabanPelamar = {
  jenjang: Jenjang | "";
  prodi: string;
  /** YYYY-MM-DD (opsional, untuk kompatibilitas lama) */
  lahir: string;
  /** Usia penuh dalam tahun (pilihan dropdown usia) */
  usia?: number | null;
  str: boolean | null;
  jalur: boolean | null;
  khusus: Record<string, boolean>;
};

export const JAWABAN_KOSONG: JawabanPelamar = { jenjang: "", prodi: "", lahir: "", usia: null, str: null, jalur: null, khusus: {} };

const JENJANG_PREFIX = /^(SLTA|SMA|SMK|D\s?-?\s?(?:IV|III|II|I|[1-4])|S\s?-?\s?[1-3]|PROFESI|DOKTER|SPESIALIS|SUBSPESIALIS)(?=\s|$)\s*/;

/** Samakan huruf besar, spasi, dan awalan jenjang. Ejaan nama prodi sengaja tidak diubah. */
export function namaProdi(s: string): string {
  const t = s.toUpperCase().replace(/[’ʼ`‘´]/g, "'").replace(/\s+/g, " ").trim();
  const tanpa = t.replace(JENJANG_PREFIX, "");
  // "SMK KEHUTANAN" dan sejenisnya: nama tetap utuh bila awalan adalah satu-satunya isi
  return tanpa || t;
}

export function syaratFormasi(f: Formasi): SyaratFormasi {
  const wajib = extractSyaratRec(f.persyaratan, f.jenisFormasi).wajib;
  return {
    prodi: f.prodi.map((p) => ({ jenjang: p.jenjang, nama: [...new Set([p.label, p.raw, ...p.rawLain].map(namaProdi))] })),
    semuaJurusan: f.terbukaSemuaJurusan,
    usiaMin: f.usia.min,
    usiaMax: f.usia.max,
    butuhStr: f.butuhStr,
    jenisFormasi: f.jenisFormasi,
    khusus: wajib.map((id) => ({ id, label: REC_SYARAT.find((r) => r.id === id)?.label ?? id })),
  };
}

export const JALUR_KHUSUS: Record<string, string> = {
  "LULUSAN TERBAIK": "Lulus cum laude dari prodi dan kampus terakreditasi A/Unggul",
  "PENYANDANG DISABILITAS": "Penyandang disabilitas dengan surat keterangan resmi",
  "PUTRA/PUTRI PAPUA": "Putra/putri asli Papua dengan surat keterangan",
  DIASPORA: "Diaspora sesuai ketentuan instansi",
};

function cekProdi(s: SyaratFormasi, j: JawabanPelamar): HasilCek {
  const base = { id: "prodi", label: "Kualifikasi pendidikan" };
  if (!j.jenjang) return { ...base, status: "CEK", detail: "Pilih jenjang ijazahmu." };
  if (s.semuaJurusan.includes(j.jenjang)) return { ...base, status: "COCOK", detail: "Formasi ini terbuka untuk semua jurusan di jenjangmu." };
  if (!s.prodi.length) return { ...base, status: "CEK", detail: "Data SSCASN tidak mencantumkan prodi. Lihat pengumuman instansi." };

  const sejenjang = s.prodi.filter((p) => p.jenjang === j.jenjang);
  if (!sejenjang.length) return { ...base, status: "TIDAK", detail: "Jenjang ijazahmu tidak ada di daftar formasi ini." };
  const nama = namaProdi(j.prodi);
  if (!nama) return { ...base, status: "CEK", detail: "Tulis nama prodi persis seperti di ijazah." };
  if (sejenjang.some((p) => p.nama.includes(nama))) return { ...base, status: "COCOK", detail: "Nama prodimu tercantum persis di daftar." };

  const mirip = sejenjang.flatMap((p) => p.nama).find((n) => n.includes(nama) || nama.includes(n));
  return mirip
    ? { ...base, status: "CEK", detail: `Yang tercantum “${mirip}”, tidak persis sama dengan ijazahmu. Tanyakan ke helpdesk instansi sebelum mendaftar.` }
    : { ...base, status: "TIDAK", detail: "Nama prodimu tidak ada di daftar formasi ini." };
}

/** Usia penuh dalam tahun, dan apakah sudah lewat dari hari ulang tahun terakhir. */
export function usiaPada(lahir: string, tanggal: string): { tahun: number; lewatUltah: boolean } | null {
  const [a, b] = [lahir, tanggal].map((t) => /^(\d{4})-(\d{2})-(\d{2})$/.exec(t)?.slice(1).map(Number));
  if (!a || !b || lahir >= tanggal) return null;
  const selisih = (b[1] - a[1]) * 100 + (b[2] - a[2]);
  return { tahun: b[0] - a[0] - (selisih < 0 ? 1 : 0), lewatUltah: selisih !== 0 };
}

function cekUsia(s: SyaratFormasi, j: JawabanPelamar, hariIni: string): HasilCek {
  const base = { id: "usia", label: "Usia" };
  if (typeof j.usia === "number" && Number.isFinite(j.usia) && j.usia > 0) {
    if (s.usiaMin !== null && j.usia < s.usiaMin) return { ...base, status: "TIDAK", detail: `Usiamu ${j.usia} tahun, minimal ${s.usiaMin} tahun.` };
    if (s.usiaMax !== null && j.usia > s.usiaMax) return { ...base, status: "TIDAK", detail: `Usiamu ${j.usia} tahun, maksimal ${s.usiaMax} tahun.` };
    if (s.usiaMax !== null && j.usia === s.usiaMax) {
      return { ...base, status: "CEK", detail: `Usiamu tepat di batas maksimal ${s.usiaMax} tahun. Pastikan perhitungan hari/bulan di pengumuman instansi.` };
    }
    return { ...base, status: "COCOK", detail: `Usiamu ${j.usia} tahun, memenuhi batas syarat.` };
  }
  const u = usiaPada(j.lahir, hariIni);
  if (!u) return { ...base, status: "CEK", detail: "Pilih usiamu saat mendaftar." };
  if (s.usiaMin !== null && u.tahun < s.usiaMin) return { ...base, status: "TIDAK", detail: `Usiamu ${u.tahun} tahun, minimal ${s.usiaMin}.` };
  if (s.usiaMax !== null && u.tahun > s.usiaMax) return { ...base, status: "TIDAK", detail: `Usiamu ${u.tahun} tahun, maksimal ${s.usiaMax}.` };
  if (s.usiaMax !== null && u.tahun === s.usiaMax && u.lewatUltah) {
    return { ...base, status: "CEK", detail: `Kamu sudah lewat ${s.usiaMax} tahun sekian hari. Banyak instansi menghitung batas tepat di hari mendaftar, jadi pastikan di pengumuman.` };
  }
  return { ...base, status: "COCOK", detail: `Usiamu ${u.tahun} tahun hari ini.` };
}

export function cekKesiapan(s: SyaratFormasi, j: JawabanPelamar, hariIni: string): HasilCek[] {
  const out = [cekProdi(s, j), cekUsia(s, j, hariIni)];
  if (s.butuhStr) {
    out.push({
      id: "str",
      label: "STR",
      status: j.str === null ? "CEK" : j.str ? "COCOK" : "TIDAK",
      detail: j.str ? "Pastikan masih berlaku dan jenisnya sesuai jabatan." : "Formasi ini mensyaratkan STR.",
    });
  }
  const jalur = JALUR_KHUSUS[s.jenisFormasi];
  if (jalur) {
    out.push({ id: "jalur", label: "Jalur khusus", status: j.jalur === null ? "CEK" : j.jalur ? "COCOK" : "TIDAK", detail: `${jalur}.` });
  }
  for (const k of s.khusus) {
    const v = j.khusus[k.id];
    out.push({
      id: `khusus-${k.id}`,
      label: k.label,
      status: v === undefined ? "CEK" : v ? "COCOK" : "TIDAK",
      detail: "Baca rincian, masa berlaku, dan skor minimalnya di Dokumen persyaratan.",
    });
  }
  out.push({
    id: "ipk",
    label: "IPK dan akreditasi",
    status: "CEK",
    detail: "Data SSCASN tidak mencantumkan batas IPK. Lihat pengumuman resmi instansi.",
  });
  return out;
}

export function ringkasKesiapan(hasil: HasilCek[]): { nada: StatusCek; teks: string } {
  const tidak = hasil.filter((h) => h.status === "TIDAK").length;
  const cek = hasil.filter((h) => h.status === "CEK").length;
  if (tidak) return { nada: "TIDAK", teks: `${tidak} syarat tidak cocok` };
  return { nada: cek > 1 ? "CEK" : "COCOK", teks: `Belum ada yang tidak cocok, ${cek} perlu kamu pastikan` };
}
