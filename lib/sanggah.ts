/**
 * Asisten Sanggah: alasan TMS yang umum, apa yang perlu dicocokkan, dan draf alasan sanggah.
 * Aturan dasar (pengumuman BKN CPNS 2024): saat masa sanggah dokumen tidak bisa diubah, ditambah, atau diunggah ulang,
 * dan alasan harus benar serta berdasarkan dokumen yang sudah diunggah. Karena itu draf hanya dibuat bila berkasnya sudah benar.
 */
export type AlasanTms = {
  id: string;
  label: string;
  /** Yang harus dicocokkan pelamar di berkas yang SUDAH diunggah. */
  cek: string[];
  /** Pertanyaan penentu: bila jawabannya tidak, sanggah hampir pasti tidak mengubah hasil. */
  syarat: string;
  /** Kalimat inti draf. Placeholder: {dokumen}. */
  inti: string;
  contohBukti: string;
};

export const ALASAN_TMS: AlasanTms[] = [
  {
    id: "prodi",
    label: "Kualifikasi pendidikan tidak sesuai",
    cek: ["Nama prodi di ijazah dan transkrip yang kamu unggah", "Daftar prodi di formasi SSCASN yang kamu lamar", "Jenjang: D-IV dan S-1 bisa diperlakukan berbeda"],
    syarat: "Nama prodi dan jenjang di ijazahku tercantum di daftar formasi",
    inti: "Program studi yang tertulis pada {dokumen} tercantum dalam kualifikasi pendidikan formasi yang saya lamar.",
    contohBukti: "Ijazah, S-1 Teknik Informatika, halaman 1",
  },
  {
    id: "terbaca",
    label: "Dokumen tidak terbaca atau tidak lengkap",
    cek: ["Buka ulang berkas di akun SSCASN dan perbesar", "Semua halaman ada, tidak terpotong, tidak buram", "Tanda tangan dan stempel terlihat"],
    syarat: "Berkas yang kuunggah terbuka normal, lengkap, dan jelas terbaca",
    inti: "Berkas {dokumen} yang saya unggah dapat dibuka, lengkap, dan terbaca jelas.",
    contohBukti: "Transkrip nilai, 2 halaman",
  },
  {
    id: "surat",
    label: "Surat lamaran atau pernyataan tidak sesuai format",
    cek: ["Format dan tujuan surat di pengumuman instansi", "Tanggal, nama jabatan, dan tanda tangan", "Isi surat tidak ada yang dihapus"],
    syarat: "Suratku memakai format instansi dan terisi lengkap",
    inti: "Surat yang saya unggah ({dokumen}) telah mengikuti format pada pengumuman instansi, ditandatangani, dan ditujukan ke instansi yang benar.",
    contohBukti: "Surat lamaran tertanggal 10 Desember 2026",
  },
  {
    id: "meterai",
    label: "Meterai atau e-meterai bermasalah",
    cek: ["Meterai terlihat utuh di hasil pindai", "Satu meterai tidak dipakai untuk dua dokumen", "e-Meterai dibubuhkan lewat kanal resmi"],
    syarat: "Meterainya sah, terlihat utuh, dan hanya dipakai di satu dokumen",
    inti: "Meterai pada {dokumen} sah, terlihat utuh, dan hanya digunakan pada dokumen tersebut.",
    contohBukti: "Surat pernyataan, nomor seri e-meterai",
  },
  {
    id: "akreditasi",
    label: "Akreditasi tidak memenuhi atau tidak terbukti",
    cek: ["Akreditasi yang berlaku pada tanggal kelulusan, bukan hari ini", "Nama prodi dan kampus di sertifikat sama dengan ijazah", "Yang diminta akreditasi prodi, kampus, atau keduanya"],
    syarat: "Bukti yang kuunggah menunjukkan akreditasi saat aku lulus dan memenuhi syarat",
    inti: "Bukti akreditasi yang saya unggah ({dokumen}) berlaku pada tanggal kelulusan saya dan memenuhi syarat yang diumumkan.",
    contohBukti: "Sertifikat BAN-PT prodi, berlaku 2021–2026",
  },
  {
    id: "ipk",
    label: "IPK atau nilai tidak memenuhi",
    cek: ["IPK di transkrip yang diunggah", "Batas IPK di pengumuman instansi untuk jalurmu", "Skala nilai kampus"],
    syarat: "IPK di transkripku sama dengan atau di atas batas instansi",
    inti: "IPK yang tertulis pada {dokumen} memenuhi batas minimal pada pengumuman instansi.",
    contohBukti: "Transkrip, IPK 3,21, halaman 2",
  },
  {
    id: "usia",
    label: "Usia tidak memenuhi",
    cek: ["Tanggal lahir di KTP dan ijazah sama", "Batas usia formasi", "Tanggal kamu mengakhiri pendaftaran"],
    syarat: "Usiaku masih dalam batas pada tanggal mendaftar",
    inti: "Berdasarkan tanggal lahir pada {dokumen}, usia saya masih dalam batas yang ditetapkan pada tanggal saya mendaftar.",
    contohBukti: "KTP, lahir 4 Mei 1995",
  },
  {
    id: "sertifikat",
    label: "STR, sertifikat bahasa, atau sertifikat lain",
    cek: ["Masa berlaku pada tanggal yang diminta pengumuman", "Jenis dan skor minimal", "Lembaga penerbit termasuk yang diterima"],
    syarat: "Sertifikatku masih berlaku dan jenis serta skornya sesuai",
    inti: "Sertifikat yang saya unggah ({dokumen}) masih berlaku serta memenuhi jenis dan ketentuan pada pengumuman instansi.",
    contohBukti: "STR Perawat, berlaku sampai 2028",
  },
];

export type DataSanggah = { alasanId: string; alasanPanitia: string; jabatan: string; instansi: string; dokumen: string };

const rapi = (s: string) => s.replace(/\s+/g, " ").trim().replace(/[.;,]+$/, "");

/** Draf hanya memakai fakta yang diketik pelamar. Bagian yang kosong ditandai, tidak diisi tebakan. */
export function susunSanggah(d: DataSanggah): string {
  const a = ALASAN_TMS.find((x) => x.id === d.alasanId);
  if (!a) return "";
  const isi = (v: string, kosong: string) => rapi(v) || `[${kosong}]`;
  return [
    `Yth. Panitia Seleksi ${isi(d.instansi, "nama instansi")},`,
    `Saya pelamar jabatan ${isi(d.jabatan, "nama jabatan")} yang dinyatakan tidak memenuhi syarat dengan keterangan “${isi(d.alasanPanitia, "salin alasan dari SSCASN")}”.`,
    `${a.inti.replace("{dokumen}", isi(d.dokumen, "sebutkan dokumen dan halamannya"))} Dokumen tersebut sudah saya unggah di SSCASN sebelum pendaftaran berakhir.`,
    "Mohon dokumen tersebut diverifikasi ulang. Terima kasih.",
  ].join("\n\n");
}
