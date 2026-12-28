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
    updatedAt: "2026-12-27",
    keywords: ["passing grade SKD CPNS 2026", "nilai ambang batas CPNS 2026", "passing grade TWK TIU TKP 2026"],
    summary:
      "Lolos Passing Grade saja belum otomatis meloloskan ke tahap SKB — peserta juga wajib masuk peringkat terbaik maksimal 3× jumlah kuota formasi yang dilamar.",
    sections: [
      {
        heading: "1. Nilai Ambang Batas Jalur Umum",
        paragraphs: [
          "Pada SKD CAT CPNS 2026, total terdapat 110 butir soal yang dikerjakan dalam waktu 100 menit (130 menit untuk penyandang disabilitas sensorik netra yang melamar di kebutuhan khusus disabilitas) dengan skor maksimal 550.",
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
          "Olahragawan Berprestasi (hanya di Kementerian Pemuda dan Olahraga): mengikuti nilai terendah dari pelamar di jalur ini.",
        ],
      },
      {
        heading: "3. Mengapa Wajib Mengejar Zona Aman Top 3×?",
        paragraphs: [
          "Peserta yang lolos Passing Grade akan diperingkat berdasarkan formasi yang sama. Hanya peringkat terbaik sebanyak maksimal 3 kali jumlah kebutuhan formasi yang berhak melaju ke tahap SKB. Artinya, untuk formasi berkuota 2 orang, maksimal 6 peserta terbaik yang lanjut ke SKB.",
        ],
      },
      {
        heading: "4. Memakai Nilai SKD 2024",
        paragraphs: [
          "Kamu boleh memakai nilai SKD tahun 2024 tanpa ikut SKD lagi. Kalau memilih nilai 2024, kamu tidak bisa ikut SKD 2026. Kalau ikut SKD 2026, yang dipakai adalah nilai 2026. Syaratnya:",
        ],
        bullets: [
          "Melamar dengan NIK yang sama seperti tahun 2024 dan di jenjang pendidikan yang sama. Jabatan dan instansinya boleh berbeda.",
          "Nilainya memenuhi ambang batas 2026 untuk jalur yang kamu lamar.",
          "Lulus seleksi administrasi tahun 2026.",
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
    updatedAt: "2026-12-27",
    keywords: ["cara hitung nilai SKD SKB 40 60", "rumus integrasi nilai CPNS", "aturan tie breaker BKN"],
    summary:
      "Bobot SKB sebesar 60% membuat selisih nilai SKD yang tipis masih sangat mungkin dikejar di tahap SKB — pahami rumus konversi skala 100-nya.",
    sections: [
      {
        heading: "1. Rumus Integrasi Nilai Akhir CPNS",
        paragraphs: [
          "Sebelum digabungkan, skor mentah SKD (skala 0–550) dan skor SKB (skala 0–500 untuk 100 soal CAT, 0–400 untuk 80 soal, atau bobot gabungan jika instansi mengadakan SKB tambahan) dikonversi terlebih dahulu ke skala 100.",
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
          "Saat nilai SKD sama di batas 3× kuota, peringkat ditentukan berurutan dari nilai TKP, TIU, lalu TWK. Kalau ketiganya tetap sama, semua peserta itu ikut SKB.",
          "Saat nilai akhir (gabungan SKD dan SKB) sama, kelulusan ditentukan berurutan dari nilai kumulatif SKD, nilai TKP, TIU, TWK, IPK, lalu usia yang lebih tua. Di peringkat tryout Portal CPNS, nilai yang tetap sama dibedakan dengan waktu pengerjaan tercepat.",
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
          "Bila instansi tujuanmu mewajibkan kemampuan bahasa Inggris, pastikan masa berlaku sertifikat (umumnya maksimal 2 tahun sejak tanggal tes) masih aktif saat pendaftaran SSCASN.",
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
          "Di Portal CPNS, kamu tidak perlu membuka puluhan halaman PDF satu per satu. Buka halaman Informasi & Jadwal CPNS 2026, pilih instansi incaranmu, dan langsung baca rangkuman syarat khusus (usia, akreditasi, TOEFL, dan tes SKB tambahan) plus unduh PDF aslinya.",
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
          "TIU (35 soal): target 35–40 menit — dahulukan Silogisme, Deret Angka, dan Figural cepat; sisakan 5–10 menit terakhir untuk soal Analitis & Cerita yang ditandai Ragu.",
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
      "Memilih jalur kebutuhan yang tepat sangat memengaruhi tingkat persaingan dan ambang batas kelulusan SKD kamu.",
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
      "Rincian submateri resmi SKD CPNS 2026 berdasarkan KepmenPANRB 674/2026: 5 materi TWK, 10 subtopik TIU (Verbal, Numerik, Figural), dan 6 aspek TKP.",
    category: "SKD & Passing Grade",
    readMinutes: 5,
    updatedAt: "2026-12-27",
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
          "Terbagi menjadi tiga kemampuan utama. Menurut KepmenPANRB 674/2026, materinya adalah:",
        ],
        bullets: [
          "Kemampuan Verbal: Silogisme, Penalaran Induktif, dan Analitis",
          "Kemampuan Numerik: Berhitung, Deret Angka, Perbandingan Kuantitatif, dan Soal Cerita",
          "Kemampuan Figural: Serial, Analogi, dan Penalaran Matriks",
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
    ctaLabel: "Mulai Tryout SKD Gratis (110 Soal)",
    ctaHref: "/tryout",
  },
  {
    slug: "tips-lulus-seleksi-administrasi-sscasn",
    title: "Hasil Administrasi CPNS 2026: Arti MS, TMS & Cara Sanggah",
    description:
      "Hasil administrasi CPNS 2026 diumumkan 5–8 Januari 2027. Pahami arti MS dan TMS, cara membaca alasannya, dan kapan sanggah layak diajukan.",
    category: "Formasi & Syarat",
    readMinutes: 4,
    updatedAt: "2026-12-28",
    keywords: ["hasil seleksi administrasi CPNS 2026", "arti TMS SSCASN", "sanggah administrasi CPNS 2026"],
    summary:
      "Hasilnya hanya dua: Memenuhi Syarat (MS) atau Tidak Memenuhi Syarat (TMS). Kalau MS, lanjut siapkan SKD. Kalau TMS, baca alasannya dulu sebelum memutuskan menyanggah, karena waktunya cuma tiga hari.",
    sections: [
      {
        heading: "1. Tempat Melihat Hasil dan Artinya",
        paragraphs: [
          "Hasil seleksi administrasi dijadwalkan terbit 5–8 Januari 2027. Tanggal tiap instansi bisa berbeda di rentang itu. Cek akun SSCASN-mu dan pengumuman di situs resmi instansi yang kamu lamar.",
        ],
        bullets: [
          "MS (Memenuhi Syarat): berkasmu diterima dan kamu lanjut ke SKD.",
          "TMS (Tidak Memenuhi Syarat): ada syarat yang dinilai tidak terpenuhi. Catat alasannya persis seperti yang tertulis.",
          "Abaikan pesan yang meminta uang atau kata sandi untuk mengubah hasil.",
        ],
      },
      {
        heading: "2. Kalau TMS, Cocokkan Alasannya dengan Berkasmu",
        paragraphs: [
          "Buka lagi berkas yang kamu unggah, lalu bandingkan dengan alasan panitia dan surat edaran instansi. Alasan yang sering muncul:",
        ],
        bullets: [
          "Nama prodi atau jenjang di ijazah tidak tercantum di formasi yang dilamar.",
          "Surat lamaran atau pernyataan tidak mengikuti format instansi.",
          "Meterai tidak sah atau dipakai untuk lebih dari satu dokumen.",
          "Berkas buram, terpotong, tertukar, atau tidak bisa dibuka.",
          "Bukti akreditasi tidak sesuai dengan tahun kelulusan.",
        ],
      },
      {
        heading: "3. Kapan Sanggah Layak Diajukan",
        paragraphs: [
          "Masa sanggah berlangsung 9–11 Januari 2027 lewat akun SSCASN. Sanggah layak diajukan kalau berkasmu sudah benar sejak awal dan panitia keliru menilainya. Berkas tidak bisa diganti atau ditambah, jadi sanggah tidak menolong kalau dokumennya memang kurang.",
          "Jawaban sanggah dijadwalkan sampai 13 Januari, lalu pengumuman pascasanggah 14–16 Januari 2027. Halaman Bantuan Sanggah bisa membantumu mengecek kelayakan dan menyusun kalimatnya.",
        ],
      },
      {
        heading: "4. Kalau Lolos, Mulai Siapkan SKD",
        paragraphs: [
          "Daftar peserta, waktu, dan tempat SKD diumumkan 27 Januari–1 Februari 2027. Tesnya sendiri berlangsung 2–21 Februari. Kerjakan satu tryout penuh dulu, lalu fokus ke subtes yang nilainya paling jauh dari ambang batas.",
        ],
      },
    ],
    ctaLabel: "Cek Kelayakan Sanggah",
    ctaHref: "/sanggah",
  },
  {
    slug: "persiapan-skb-cpns-dan-bobot-tambahan",
    title: "Panduan Persiapan SKB CPNS 2026: SKB CAT BKN vs SKB Tambahan Instansi",
    description:
      "Pahami perbedaan SKB CAT BKN dan SKB Tambahan (wawancara, psikotes, praktik kerja, kesamaptaan) serta cara memaksimalkan bobot 60% SKB.",
    category: "SKB & Nilai Akhir",
    readMinutes: 4,
    updatedAt: "2026-12-27",
    keywords: ["persiapan SKB CPNS 2026", "SKB CAT dan SKB tambahan", "bobot nilai SKB CPNS"],
    summary:
      "Di instansi pusat, SKB CAT BKN minimal berbobot 50% dari total nilai SKB, sedangkan sisanya dapat diisi wawancara, psikotes, atau praktik kerja sesuai edaran instansi.",
    sections: [
      {
        heading: "1. Struktur SKB di Instansi Pusat vs Daerah",
        paragraphs: [
          "Pada instansi daerah, SKB umumnya menggunakan 100% CAT BKN selama 90 menit: 100 soal, atau 80 soal untuk jabatan yang materinya dominan hitungan. Pada kementerian/lembaga pusat, selain SKB CAT BKN (bobot minimal 50%), instansi dapat menambahkan paling banyak 3 jenis tes tambahan.",
        ],
        bullets: [
          "Psikotes / Tes Potensi Akademik lanjutan",
          "Wawancara substansi jabatan & komitmen kebangsaan",
          "Tes Praktik Kerja / Microteaching (guru/dosen) / Kesamaptaan (Kemenimipas/Kemenhut/Kejaksaan)",
          "Tambahan nilai 10% dari nilai maksimal SKB untuk peserta seleksi SDM Koperasi Desa/Kelurahan Merah Putih atau Kampung Nelayan Merah Putih dengan nilai Tes Potensi Kognitif minimal 120. Nilai akhirnya tetap dibatasi nilai maksimal SKB.",
        ],
      },
      {
        heading: "2. Strategi Belajar SKB Berbasis PermenPANRB Jabatan Fungsional",
        paragraphs: [
          "Kisi-kisi SKB CAT disusun langsung oleh instansi pembina jabatan fungsional. Mulailah dari memahami peraturan perundang-undangan inti rumpun jabatan kamu (mis. UU Keuangan Negara untuk Kemenkeu/BPK, UU Kesehatan 17/2023 untuk Kemenkes, atau SPBE & keamanan siber untuk Pranata Komputer).",
        ],
      },
    ],
    ctaLabel: "Coba 15 Paket Tryout SKB (13 Rumpun)",
    ctaHref: "/tryout",
  },
  {
    slug: "penerimaan-rekrutmen-cpns-2026-lengkap",
    title: "Penerimaan & Rekrutmen CPNS 2026: Rincian 142.954 Kuota, 23 Instansi, Syarat & Jadwal",
    description:
      "Panduan lengkap penerimaan dan rekrutmen CPNS 2026: rincian 142.954 kuota pada 23 instansi pusat, jadwal 27 tahapan BKN, syarat administrasi, dan simulasi CAT SKD/SKB.",
    category: "Formasi & Syarat",
    readMinutes: 5,
    updatedAt: "2026-12-19",
    keywords: [
      "penerimaan CPNS 2026",
      "rekrutmen CPNS 2026",
      "kuota CPNS 2026",
      "daftar instansi CPNS 2026",
      "syarat pendaftaran CPNS 2026",
      "PortalCPNS",
    ],
    summary:
      "Rekrutmen CPNS 2026 membuka 142.954 kuota pada 28.683 formasi di 23 instansi pusat, dengan 2.521.247 pelamar tercatat per update resmi BKN 19 Desember 2026.",
    sections: [
      {
        heading: "1. Gambaran Umum Penerimaan CPNS 2026",
        paragraphs: [
          "Seleksi penerimaan CPNS 2026 mengacu pada PermenPANRB No. 18/2026 dan KepmenPANRB No. 674/2026. Pendaftaran di portal SSCASN BKN sudah ditutup pada 27 Desember 2026 untuk 23 kementerian/lembaga pusat dengan total 142.954 kebutuhan kursi.",
        ],
        bullets: [
          "Total formasi aktif tercatat: 28.683 baris formasi lintas jenjang SLTA/SMA, D-III, D-IV, S-1, Profesi, hingga S-2/S-3.",
          "Batas usia umum: 18–35 tahun (maksimal 40 tahun untuk jabatan dokter spesialis/dosen S-3 tertentu; beberapa instansi menetapkan batas khusus lulusan SLTA).",
          "Setiap pelamar hanya dapat mendaftar pada 1 instansi dan 1 jabatan dalam satu periode seleksi.",
        ],
      },
      {
        heading: "2. Tahapan Utama Rekrutmen CPNS 2026",
        paragraphs: [
          "Rangkaian seleksi terdiri dari 27 tahapan resmi BKN mulai dari pengumuman, seleksi administrasi, masa sanggah, SKD CAT, SKB CAT/Non-CAT, hingga integrasi nilai akhir 40% SKD + 60% SKB dan penetapan NIP.",
        ],
        bullets: [
          "Seleksi Administrasi & Masa Sanggah: verifikasi kesesuaian ijazah, transkrip + bukti akreditasi saat lulus, dan dokumen wajib surat edaran instansi.",
          "SKD CAT BKN (bobot 40%): 110 soal dalam 100 menit (TWK 65, TIU 80, TKP 166 untuk jalur Umum); maksimal 3× kuota terbaik melaju ke SKB.",
          "SKB (bobot 60%): kombinasi SKB CAT BKN dan SKB tambahan instansi (psikotes, wawancara, kesamaptaan, atau praktik kerja sesuai instansi).",
        ],
      },
      {
        heading: "3. Cara Memilih Formasi yang Paling Rasional",
        paragraphs: [
          "Jangan hanya melihat total kuota besar tanpa memperhitungkan rasio pelamar dan jumlah jurusan pesaing. Bandingkan margin lolos SKB (3× kuota), kesesuaian nama prodi (atau cek daftar SK padanan jurusan instansi), dan syarat khusus seperti tinggi badan atau TOEFL sebelum finalisasi.",
        ],
      },
    ],
    ctaLabel: "Cari Formasi & Cek Jadwal 23 Instansi",
    ctaHref: "/informasi",
  },
  {
    slug: "daftar-kuota-cpns-2026-terbanyak",
    title: "Daftar Kuota CPNS 2026 Terbanyak per Instansi & Rasio Pelamar Resmi BKN",
    description:
      "Peringkat lengkap instansi dengan kuota CPNS 2026 terbanyak sekaligus perbandingan rasio pelamar per kursi berdasarkan data resmi BKN terbaru.",
    category: "Formasi & Syarat",
    readMinutes: 4,
    updatedAt: "2026-12-19",
    keywords: [
      "kuota CPNS 2026",
      "daftar kuota CPNS 2026 terbanyak",
      "rasio pelamar CPNS 2026",
      "instansi sepi peminat CPNS 2026",
      "statistik pelamar BKN 2026",
    ],
    summary:
      "Kuota terbesar CPNS 2026 berada di Kementerian Kehutanan (70.000 kursi), Kementerian Kesehatan (12.612 kursi), dan Kementerian Imigrasi & Pemasyarakatan (10.629 kursi), namun peluang terbaik ditentukan oleh rasio pelamar per kursi.",
    sections: [
      {
        heading: "1. Instansi dengan Kuota CPNS 2026 Terbesar",
        paragraphs: [
          "Berdasarkan sinkronisasi data publik SSCASN untuk 23 instansi pusat, lima instansi menyumbang lebih dari 70% total kuota penerimaan CPNS 2026:",
        ],
        bullets: [
          "Kementerian Kehutanan: 70.000 kuota — rasio BKN 19 Des sekitar 5,6× (salah satu paling longgar).",
          "Kementerian Kesehatan: 12.612 kuota — rasio BKN 19 Des sekitar 5,0× (peluang tertinggi secara rasio).",
          "Kementerian Imigrasi & Pemasyarakatan: 10.629 kuota — rasio sekitar 31,0×.",
          "Kemendiktisaintek: 10.456 kuota — rasio sekitar 10,7×.",
          "Badan Pusat Statistik (BPS): 7.285 kuota — rasio sekitar 31,8× (SKB 100% CAT BKN).",
        ],
      },
      {
        heading: "2. Mengapa Rasio Instansi Penting Dibaca Bersama Jumlah Prodi",
        paragraphs: [
          "BKN hanya merilis statistik pelamar dan submit di tingkat instansi, bukan per formasi. Karena itu, membaca rasio instansi tetap harus dipadukan dengan lebar gerbang kualifikasi pendidikan (misal 3 prodi vs 30 prodi) serta kuota masing-masing unit penempatan.",
        ],
      },
      {
        heading: "3. Pantau Tren Pelamar Harian & Bandingkan Formasi",
        paragraphs: [
          "Gunakan halaman Statistik Pelamar untuk memantau persentase submit dan lonjakan harian tiap instansi, lalu sandingkan hingga 4 formasi kandidat di fitur Bandingkan untuk melihat margin lolos SKB 3× dan syarat kritisnya.",
        ],
      },
    ],
    ctaLabel: "Buka Statistik Pelamar & Kuota 23 Instansi",
    ctaHref: "/statistik",
  },
  {
    slug: "formasi-kuota-cpns-2026-lulusan-sma-slta",
    title: "Formasi & Kuota CPNS 2026 Lulusan SMA/SLTA Sederajat: Instansi, Syarat & Peluang",
    description:
      "Daftar instansi pembuka formasi dan kuota CPNS 2026 untuk lulusan SMA/SMK/SLTA sederajat, lengkap dengan syarat usia, tinggi badan, dan strategi lolos CAT SKD.",
    category: "Formasi & Syarat",
    readMinutes: 4,
    updatedAt: "2026-12-19",
    keywords: [
      "formasi CPNS 2026 SMA",
      "CPNS 2026 lulusan SLTA",
      "kuota CPNS 2026 SMA sederajat",
      "rekrutmen CPNS 2026 SMA SMK",
      "syarat CPNS SMA 2026",
    ],
    summary:
      "Lulusan SMA/SMK/MA sederajat memiliki peluang besar di CPNS 2026 pada formasi operasional lapangan seperti Polhut Pemula, Pengaman Pemasyarakatan, Petugas Bea Cukai, hingga teknisi pertanian dan kelautan.",
    sections: [
      {
        heading: "1. Instansi Utama Pembuka Formasi Lulusan SMA/SLTA 2026",
        paragraphs: [
          "Sebagian besar kuota lulusan SMA/SMK/SLTA terkonsentrasi di instansi pusat yang membutuhkan tenaga operasional dan pengawasan lapangan:",
        ],
        bullets: [
          "Kementerian Kehutanan: Polisi Kehutanan (Polhut) Pemula & Manggala Agni Pemula — kuota sangat besar, perhatikan syarat fisik/kesamaptaan.",
          "Kementerian Imigrasi & Pemasyarakatan: Pengaman Pemasyarakatan Pemula & Pemeriksa Keimigrasian Pemula — wajib cek syarat tinggi badan dan tidak buta warna.",
          "Kementerian Keuangan (DJBC) & Kementerian Pertanian / KKP: jabatan pelaksana teknis operasional sesuai kualifikasi SMK/SLTA terkait.",
          "Kejaksaan RI & BIN / BSSN: formasi pengamanan, pengelola penanganan perkara, dan asisten teknis tertentu.",
        ],
      },
      {
        heading: "2. Syarat Kritis yang Sering Menjadi Penyebab TMS Lulusan SLTA",
        paragraphs: [
          "Pelamar lulusan SMA/SLTA wajib membaca surat edaran masing-masing instansi dengan teliti karena beberapa ketentuan berbeda dari formasi sarjana:",
        ],
        bullets: [
          "Batas usia khusus: beberapa instansi menetapkan batas maksimal 22–28 tahun untuk jabatan SLTA tertentu (tidak selalu 35 tahun).",
          "Tinggi badan & kesehatan: cek syarat tinggi minimal pria/wanita, bebas buta warna, dan status belum menikah jika disyaratkan.",
          "Nilai ijazah/rapor: unggah scan berwarna ijazah asli beserta daftar nilai di halaman belakang sesuai ketentuan ukuran SSCASN.",
        ],
      },
      {
        heading: "3. Cara Filter Cepat Formasi SLTA Tanpa Syarat Tinggi Badan",
        paragraphs: [
          "Di PortalCPNS, kamu dapat langsung menyaring jenjang SLTA di halaman Cari Formasi, lalu mengaktifkan filter bebas syarat tinggi badan atau bebas sertifikat khusus agar langsung menemukan formasi yang paling cocok dengan profilmu.",
        ],
      },
    ],
    ctaLabel: "Cari Semua Formasi CPNS 2026 Jenjang SLTA",
    ctaHref: "/cari?jenjang=SLTA",
  },
];

export function getPanduanBySlug(slug: string): PanduanArticle | undefined {
  return PANDUAN_ARTICLES.find((a) => a.slug === slug);
}
