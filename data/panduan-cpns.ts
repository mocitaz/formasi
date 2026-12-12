export type GuideSection = {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
};

export type PanduanArticle = {
  slug: string;
  title: string;
  description: string;
  category: "SKD & Passing Grade" | "Strategi CAT" | "Formasi & Syarat" | "SKB & Nilai Akhir";
  readMinutes: number;
  updatedAt: string;
  keywords: string[];
  summary: string;
  sections: GuideSection[];
  ctaLabel: string;
  ctaHref: string;
};

export const PANDUAN_ARTICLES: PanduanArticle[] = [
  {
    slug: "passing-grade-skd-cpns-2026",
    title: "Passing Grade SKD CPNS 2026: Jalur Umum, Cumlaude, Disabilitas, Papua & Diaspora",
    description:
      "Daftar lengkap nilai ambang batas (Passing Grade) SKD CPNS 2026 untuk semua jalur kebutuhan mengacu KepmenPANRB 674/2026, lengkap dengan aturan peringkat Top 3× formasi.",
    category: "SKD & Passing Grade",
    readMinutes: 4,
    updatedAt: "2026-12-13",
    keywords: ["passing grade SKD CPNS 2026", "nilai ambang batas CPNS 2026", "passing grade TWK TIU TKP 2026"],
    summary:
      "Lolos Passing Grade saja belum otomatis meloloskan ke tahap SKB — peserta juga wajib masuk peringkat terbaik maksimal 3× jumlah kuota formasi yang dilamar.",
    sections: [
      {
        heading: "1. Nilai Ambang Batas Jalur Umum",
        paragraphs: [
          "Pada SKD CAT CPNS 2026, total terdapat 110 butir soal yang dikerjakan dalam waktu 100 menit (130 menit khusus penyandang disabilitas netra) dengan skor maksimal 550.",
        ],
        bullets: [
          "TWK (Tes Wawasan Kebangsaan): 30 soal · Benar +5, Salah/Kosong 0 · Ambang batas 65 (maks 150)",
          "TIU (Tes Intelegensia Umum): 35 soal · Benar +5, Salah/Kosong 0 · Ambang batas 80 (maks 175)",
          "TKP (Tes Karakteristik Pribadi): 45 soal · Skala 1–5, Kosong 0 · Ambang batas 166 (maks 225)",
        ],
      },
      {
        heading: "2. Nilai Ambang Batas Jalur Khusus",
        paragraphs: [
          "Untuk formasi kebutuhan khusus, penilaian difokuskan pada nilai kumulatif SKD dan batas minimal TIU:",
        ],
        bullets: [
          "Lulusan Terbaik (Cumlaude) & Diaspora: Nilai kumulatif SKD minimal 311 dengan nilai TIU minimal 85.",
          "Penyandang Disabilitas & Putra/Putri Papua: Nilai kumulatif SKD minimal 286 dengan nilai TIU minimal 60.",
        ],
      },
      {
        heading: "3. Mengapa Wajib Mengejar Zona Aman Top 3×?",
        paragraphs: [
          "Peserta yang lolos Passing Grade akan diperingkat berdasarkan formasi yang sama. Hanya peringkat terbaik sebanyak maksimal 3 kali jumlah kebutuhan formasi yang berhak melaju ke tahap SKB. Artinya, untuk formasi berkuota 2 orang, maksimal 6 peserta terbaik yang lanjut ke SKB.",
        ],
      },
    ],
    ctaLabel: "Ukur Skor SKD Gratis (110 Soal)",
    ctaHref: "/tryout",
  },
  {
    slug: "cara-hitung-skor-skd-skb-40-60",
    title: "Cara Menghitung Integrasi Nilai SKD (40%) dan SKB (60%) + Aturan Tie-Breaker BKN",
    description:
      "Rumus resmi perhitungan nilai akhir kelulusan CPNS 2026 dari bobot SKD 40% dan SKB 60%, contoh perhitungan nyata, serta urutan tie-breaker saat skor sama.",
    category: "SKB & Nilai Akhir",
    readMinutes: 4,
    updatedAt: "2026-12-13",
    keywords: ["cara hitung nilai SKD SKB 40 60", "rumus integrasi nilai CPNS", "aturan tie breaker BKN"],
    summary:
      "Bobot SKB sebesar 60% membuat selisih nilai SKD yang tipis masih sangat mungkin dikejar di tahap SKB — pahami rumus konversi skala 100-nya.",
    sections: [
      {
        heading: "1. Rumus Integrasi Nilai Akhir CPNS",
        paragraphs: [
          "Sebelum digabungkan, skor mentah SKD (skala 0–550) dan skor SKB (skala 0–500 untuk 100 soal CAT, atau bobot gabungan jika instansi mengadakan SKB tambahan) dikonversi terlebih dahulu ke skala 100.",
        ],
        bullets: [
          "Nilai SKD (40%) = (Skor SKD ÷ 550) × 100 × 40%",
          "Nilai SKB (60%) = (Skor SKB ÷ Skor Maks SKB) × 100 × 60%",
          "Nilai Akhir = Nilai SKD (40%) + Nilai SKB (60%)",
        ],
      },
      {
        heading: "2. Contoh Simulasi Perhitungan",
        paragraphs: [
          "Misalnya Peserta A memperoleh skor SKD 440 dan skor SKB 400 (dari 500): kontribusi SKD = (440/550) × 40 = 32,00; kontribusi SKB = (400/500) × 60 = 48,00; sehingga Nilai Akhir = 80,00.",
          "Sementara Peserta B dengan SKD 412,5 (kontribusi 30,00) namun SKB 435 (kontribusi 52,20) memperoleh Nilai Akhir 82,20 — melampaui Peserta A meski tertinggal 27,5 poin di SKD.",
        ],
      },
      {
        heading: "3. Urutan Tie-Breaker Resmi Jika Nilai Sama",
        paragraphs: [
          "Apabila dua peserta memiliki skor akhir SKD yang persis sama, penentuan peringkat mengikuti urutan prioritas: (1) Nilai TKP tertinggi, (2) Nilai TIU tertinggi, (3) Nilai TWK tertinggi, dan pada simulasi CAT juga mempertimbangkan kecepatan waktu pengerjaan.",
        ],
      },
    ],
    ctaLabel: "Buka Kalkulator SKB 40/60",
    ctaHref: "/skb",
  },
  {
    slug: "daftar-instansi-cpns-tanpa-toefl-2026",
    title: "Syarat TOEFL & Sertifikat Bahasa Inggris di 23 Instansi CPNS 2026",
    description:
      "Panduan mengecek instansi pusat CPNS 2026 yang mewajibkan skor TOEFL/IELTS dan instansi yang tidak mensyaratkan TOEFL berdasarkan rangkuman 23 surat edaran resmi.",
    category: "Formasi & Syarat",
    readMinutes: 5,
    updatedAt: "2026-12-13",
    keywords: ["instansi CPNS tanpa TOEFL 2026", "syarat TOEFL CPNS 2026", "edaran instansi CPNS 2026"],
    summary:
      "Tidak semua kementerian/lembaga mewajibkan TOEFL; beberapa instansi hanya mensyaratkannya untuk jabatan tertentu seperti Analis Kebijakan, Diplomat, atau Peneliti.",
    sections: [
      {
        heading: "1. Perbedaan Kebijakan TOEFL Antar Instansi",
        paragraphs: [
          "Setiap instansi memiliki kewenangan menetapkan persyaratan khusus di dalam surat edaran pengadaan CPNS masing-masing. Ada instansi yang mewajibkan TOEFL ITP/Prediction minimal 450–500 di seluruh formasi, ada yang hanya membatasi pada jabatan tertentu, dan ada pula yang tidak mewajibkan sama sekali.",
        ],
      },
      {
        heading: "2. Jenis Sertifikat yang Umumnya Diakui",
        paragraphs: [
          "Bila instansi tujuan Anda mewajibkan kemampuan bahasa Inggris, pastikan masa berlaku sertifikat (umumnya maksimal 2 tahun sejak tanggal tes) masih aktif saat pendaftaran SSCASN.",
        ],
        bullets: [
          "TOEFL ITP / PBT / iBT dari lembaga resmi ETS atau pusat bahasa perguruan tinggi terakreditasi",
          "TOEFL Prediction / EPT (hanya diterima oleh sebagian instansi — wajib cek surat edaran masing-masing)",
          "IELTS atau TOEIC dengan konversi skor setara sesuai ketentuan pengumuman",
        ],
      },
      {
        heading: "3. Cara Cepat Cek Syarat 23 Instansi 2026",
        paragraphs: [
          "Di Portal CPNS, Anda tidak perlu membuka puluhan halaman PDF satu per satu. Buka halaman Informasi & Jadwal CPNS 2026, pilih instansi incaran Anda, dan langsung baca rangkuman syarat khusus (usia, akreditasi, TOEFL, dan tes SKB tambahan) plus unduh PDF aslinya.",
        ],
      },
    ],
    ctaLabel: "Cek Rangkuman 23 Edaran Instansi",
    ctaHref: "/informasi",
  },
  {
    slug: "strategi-manajemen-waktu-cat-100-menit",
    title: "Strategi Manajemen Waktu CAT BKN: Menaklukkan 110 Soal dalam 100 Menit",
    description:
      "Pembagian alokasi waktu ideal per subtes TWK, TIU, dan TKP agar tidak kehabisan waktu di ruang ujian CAT CPNS 2026, lengkap dengan trik menandai soal Ragu-Ragu.",
    category: "Strategi CAT",
    readMinutes: 4,
    updatedAt: "2026-12-13",
    keywords: ["strategi manajemen waktu CAT BKN", "tips mengerjakan 110 soal 100 menit", "urutan mengerjakan SKD CPNS"],
    summary:
      "Rata-rata waktu per soal hanya 54 detik. Kunci skor tinggi di atas 420 adalah disiplin melewati soal numerik/analitis yang memakan >90 detik dan mengamankan poin TKP lebih dulu.",
    sections: [
      {
        heading: "1. Alokasi Waktu Ideal (Total 100 Menit)",
        paragraphs: [
          "Jangan membagi waktu rata untuk semua soal. Soal TWK dan TKP berbasis bacaan cepat, sedangkan TIU Analitis dan Numerik membutuhkan coretan.",
        ],
        bullets: [
          "TKP (45 soal): target 30–35 menit (~45 detik/soal) — pastikan 100% terjawab karena tidak ada nilai 0 untuk jawaban terisi.",
          "TWK (30 soal): target 20–25 menit (~45 detik/soal) — baca pertanyaan di kalimat terakhir dulu sebelum membaca narasi panjang.",
          "TIU (35 soal): target 35–40 menit — dahulukan Verbal Analogi, Deret Angka, dan Figural cepat; sisakan 5–10 menit terakhir untuk soal Analitis & Cerita yang ditandai Ragu.",
        ],
      },
      {
        heading: "2. Aturan 60 Detik & Fitur Ragu-Ragu",
        paragraphs: [
          "Jika satu soal TIU tidak menemukan pola dalam 60 detik, pilih jawaban paling mendekati lalu tandai Ragu-Ragu (kuning) dan lanjut ke nomor berikutnya. Jangan pernah membiarkan lembar jawaban kosong karena tidak ada sistem pengurangan nilai (minus) pada CAT CPNS.",
        ],
      },
    ],
    ctaLabel: "Latihan Simulasi 100 Menit Sekarang",
    ctaHref: "/tryout/skd-2026-akbar-nasional-1",
  },
  {
    slug: "perbedaan-formasi-umum-cumlaude-disabilitas-papua",
    title: "Perbedaan Formasi Umum, Cumlaude, Disabilitas, Putra/Putri Papua & Diaspora",
    description:
      "Penjelasan lengkap syarat pendaftaran, dokumen tambahan, dan perbedaan passing grade untuk setiap jalur kebutuhan formasi CPNS 2026.",
    category: "Formasi & Syarat",
    readMinutes: 4,
    updatedAt: "2026-12-13",
    keywords: ["perbedaan formasi umum dan cumlaude CPNS", "syarat formasi cumlaude CPNS 2026", "jalur kebutuhan khusus CPNS"],
    summary:
      "Memilih jalur kebutuhan yang tepat sangat memengaruhi tingkat persaingan dan ambang batas kelulusan SKD Anda.",
    sections: [
      {
        heading: "1. Formasi Umum vs Kebutuhan Khusus Cumlaude",
        paragraphs: [
          "Formasi Umum terbuka bagi seluruh WNI yang memenuhi kualifikasi pendidikan dan batas usia. Sementara Formasi Cumlaude (Lulusan Terbaik) dikhususkan bagi lulusan S-1/D-IV berpredikat Dengan Pujian (Cumlaude) dari perguruan tinggi terakreditasi A/Unggul DAN program studi terakreditasi A/Unggul pada saat kelulusan.",
        ],
      },
      {
        heading: "2. Formasi Disabilitas, Putra/Putri Papua & Diaspora",
        paragraphs: [
          "Setiap jalur khusus memiliki syarat dokumen pembuktian tersendiri yang diverifikasi pada tahap seleksi administrasi:",
        ],
        bullets: [
          "Disabilitas: melampirkan surat keterangan dokter RS Pemerintah/Puskesmas yang menerangkan jenis dan derajat kedisabilitasan + video singkat aktivitas sehari-hari sesuai jabatan.",
          "Putra/Putri Papua: dibuktikan dengan akta kelahiran/surat keterangan lahir dan surat keterangan dari Kepala Desa/Kepala Suku yang menerangkan garis keturunan orang asli Papua.",
          "Diaspora: WNI yang menetap di luar negeri dan bekerja sebagai tenaga profesional di bidangnya minimal 2 tahun.",
        ],
      },
    ],
    ctaLabel: "Cari Formasi Sesuai Jalur & Jurusanmu",
    ctaHref: "/cari",
  },
  {
    slug: "kisi-kisi-twk-tiu-tkp-cpns-2026",
    title: "Kisi-Kisi Lengkap TWK, TIU, dan TKP SKD CPNS 2026 + Bobot Nilai",
    description:
      "Rincian submateri resmi SKD CPNS 2026 berdasarkan PermenPANRB: 5 pilar TWK, 10 subtopik TIU (Verbal, Numerik, Figural), dan 6 aspek TKP.",
    category: "SKD & Passing Grade",
    readMinutes: 5,
    updatedAt: "2026-12-13",
    keywords: ["kisi-kisi SKD CPNS 2026", "materi TWK TIU TKP 2026", "subtopik CAT BKN"],
    summary:
      "Tren soal SKD terbaru menggeser hafalan murni ke arah penalaran kontekstual (HOTS) — kenali seluruh 21 subtopik resminya sebelum mulai berlatih.",
    sections: [
      {
        heading: "1. Kisi-Kisi TWK (30 Soal)",
        paragraphs: [
          "Menguji penguasaan pengetahuan dan kemampuan mengimplementasikan nilai kebangsaan dalam studi kasus nyata:",
        ],
        bullets: [
          "Nasionalisme, Integritas, dan Bela Negara",
          "Pilar Negara (Pancasila, UUD NRI 1945, Bhinneka Tunggal Ika, NKRI)",
          "Bahasa Negara (EYD Edisi V, kalimat efektif, simpulan & penalaran paragraf)",
        ],
      },
      {
        heading: "2. Kisi-Kisi TIU (35 Soal)",
        paragraphs: [
          "Terbagi menjadi tiga kemampuan utama yang seluruhnya tersedia di bank soal Portal CPNS:",
        ],
        bullets: [
          "Kemampuan Verbal: Analogi, Silogisme, dan Penalaran Analitis",
          "Kemampuan Numerik: Berhitung & Pecahan, Deret Angka, Perbandingan Kuantitatif, dan Soal Cerita",
          "Kemampuan Figural: Analogi Gambar, Ketidaksamaan Gambar, dan Serial Pola",
        ],
      },
      {
        heading: "3. Kisi-Kisi TKP (45 Soal)",
        paragraphs: [
          "Seluruh opsi bernilai 1 hingga 5 sesuai kedekatannya dengan Core Values ASN BerAKHLAK:",
        ],
        bullets: [
          "Pelayanan Publik, Jejaring Kerja, dan Sosial Budaya",
          "Teknologi Informasi & Komunikasi (TIK), Profesionalisme, dan Anti-Radikalisme",
        ],
      },
    ],
    ctaLabel: "Latihan Per Subtopik (1.100+ Soal)",
    ctaHref: "/latihan",
  },
  {
    slug: "tips-lulus-seleksi-administrasi-sscasn",
    title: "Checklist Dokumen & Tips Lolos Seleksi Administrasi SSCASN 2026",
    description:
      "Hindari status TMS (Tidak Memenuhi Syarat)! Cek daftar dokumen wajib, aturan e-Meterai, kesesuaian akreditasi, dan format unggahan SSCASN 2026.",
    category: "Formasi & Syarat",
    readMinutes: 4,
    updatedAt: "2026-12-13",
    keywords: ["tips lolos seleksi administrasi CPNS 2026", "penyebab TMS SSCASN", "syarat dokumen CPNS 2026"],
    summary:
      "Sebagian besar kegagalan di tahap administrasi bukan karena kurang syarat, melainkan kesalahan teknis: salah format surat lamaran, materai tidak sesuai, atau ijazah/transkrip terpotong.",
    sections: [
      {
        heading: "1. Dokumen Dasar yang Wajib Disiapkan Sejak Awal",
        paragraphs: [
          "Pastikan seluruh hasil pindai (scan) berwarna asli (bukan fotokopi), jelas terbaca, tidak miring, dan sesuai batas ukuran file di portal SSCASN:",
        ],
        bullets: [
          "KTP elektronik asli atau Surat Keterangan perekaman Dukcapil",
          "Pas foto formal berlatar belakang merah terbaru",
          "Ijazah asli & Transkrip Nilai asli (bukan Surat Keterangan Lulus kecuali diizinkan surat edaran)",
          "Sertifikat Akreditasi Kampus & Prodi sesuai tahun kelulusan (BAN-PT / LAM)",
          "Surat Lamaran & Surat Pernyataan sesuai format resmi instansi (bermeterai)",
        ],
      },
      {
        heading: "2. 4 Penyebab TMS Paling Sering Terjadi",
        paragraphs: [
          "Lakukan pengecekan ulang sebelum klik Akhiri Pendaftaran (Resume):",
        ],
        bullets: [
          "Kualifikasi jurusan tidak persis cocok dengan syarat formasi yang dilamar",
          "Surat lamaran ditujukan ke instansi/jabatan yang salah atau format tidak sesuai lampiran pengumuman",
          "Penggunaan satu e-Meterai/meterai yang sama untuk lebih dari satu dokumen",
          "File PDF corrupt, terproteksi password, atau bagian tanda tangan/stempel terpotong",
        ],
      },
    ],
    ctaLabel: "Lihat Jadwal & Dokumen 23 Instansi",
    ctaHref: "/informasi",
  },
  {
    slug: "persiapan-skb-cpns-dan-bobot-tambahan",
    title: "Panduan Persiapan SKB CPNS 2026: SKB CAT BKN vs SKB Tambahan Instansi",
    description:
      "Pahami perbedaan SKB CAT BKN dan SKB Tambahan (wawancara, psikotes, praktik kerja, kesamaptaan) serta cara memaksimalkan bobot 60% SKB.",
    category: "SKB & Nilai Akhir",
    readMinutes: 4,
    updatedAt: "2026-12-13",
    keywords: ["persiapan SKB CPNS 2026", "SKB CAT dan SKB tambahan", "bobot nilai SKB CPNS"],
    summary:
      "Di instansi pusat, SKB CAT BKN minimal berbobot 50% dari total nilai SKB, sedangkan sisanya dapat diisi wawancara, psikotes, atau praktik kerja sesuai edaran instansi.",
    sections: [
      {
        heading: "1. Struktur SKB di Instansi Pusat vs Daerah",
        paragraphs: [
          "Pada instansi daerah, SKB umumnya menggunakan 100% CAT BKN (100 soal dalam 90 menit). Pada kementerian/lembaga pusat, selain SKB CAT BKN (bobot minimal 50%), instansi dapat menambahkan paling banyak 3 jenis tes tambahan.",
        ],
        bullets: [
          "Psikotes / Tes Potensi Akademik lanjutan",
          "Wawancara substansi jabatan & komitmen kebangsaan",
          "Tes Praktik Kerja / Microteaching (guru/dosen) / Kesamaptaan (Kemenimipas/Kemenhut/Kejaksaan)",
        ],
      },
      {
        heading: "2. Strategi Belajar SKB Berbasis PermenPANRB Jabatan Fungsional",
        paragraphs: [
          "Kisi-kisi SKB CAT disusun langsung oleh instansi pembina jabatan fungsional. Mulailah dari memahami peraturan perundang-undangan inti rumpun jabatan Anda (mis. UU Keuangan Negara untuk Kemenkeu/BPK, UU Kesehatan 17/2023 untuk Kemenkes, atau SPBE & keamanan siber untuk Pranata Komputer).",
        ],
      },
    ],
    ctaLabel: "Coba Tryout SKB 8 Rumpun Spesialis",
    ctaHref: "/tryout",
  },
];

export function getPanduanBySlug(slug: string): PanduanArticle | undefined {
  return PANDUAN_ARTICLES.find((a) => a.slug === slug);
}
