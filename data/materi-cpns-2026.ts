export type MateriSubtopic = {
  id: string;
  category: "TWK" | "TIU" | "TKP";
  title: string;
  weightHint: string;
  summary: string;
  keyPoints: string[];
  cheatSheet: string;
  drillTopic: string;
};

export const MATERI_CPNS_2026: MateriSubtopic[] = [
  {
    id: "twk-nasionalisme",
    category: "TWK",
    title: "Nasionalisme & Integritas ASN",
    weightHint: "6–8 soal · PG TWK 65",
    summary:
      "Mengukur kemampuan mewujudkan kepentingan nasional melalui cita-cita dan tujuan yang sama dengan tetap mempertahankan identitas nasional serta kejujuran dalam jabatan.",
    keyPoints: [
      "Bedakan Nasionalisme (cinta tanah air dalam tindakan nyata) vs Chauvinisme (fanatisme sempit merendahkan bangsa lain).",
      "Integritas ASN selalu menuntut konsistensi antara ucapan, tindakan, dan nilai antikorupsi (UU 20/2023 tentang ASN).",
      "Bila dihadapkan konflik antara kepentingan pribadi/keluarga vs kepentingan publik, jawaban benar selalu memprioritaskan aturan & kepentingan publik.",
    ],
    cheatSheet:
      "**Kata Kunci Skor 5:** Objektif, transparan, menolak gratifikasi secara tegas namun santun, dan mengutamakan persatuan bangsa di atas golongan.",
    drillTopic: "Nasionalisme",
  },
  {
    id: "twk-pilar-negara",
    category: "TWK",
    title: "Pilar Negara (Pancasila, UUD 1945, NKRI, Bhinneka)",
    weightHint: "8–10 soal · Sering keluar penalaran pasal",
    summary:
      "Penerapan nilai-nilai Pancasila, dinamika pasal UUD 1945 pasca-amandemen, kewenangan lembaga negara, serta otonomi daerah dalam kerangka NKRI.",
    keyPoints: [
      "Hafalkan pengelompokan pasal UUD 1945: Kekuasaan Presiden (Pasal 4–15), DPR (Pasal 19–22B), BPK (Pasal 23E), Kekuasaan Kehakiman MA/MK/KY (Pasal 24–24C), HAM (Pasal 28A–28J).",
      "Hierarki perundang-undangan (UU 12/2011): UUD 1945 → Tap MPR → UU/Perppu → PP → Perpres → Perda Provinsi → Perda Kab/Kota.",
      "Pengamalan Sila 1–5: Sila 2 fokus martabat & HAM universal; Sila 5 fokus keadilan distributif, fasilitas umum, dan hak sosial-ekonomi.",
    ],
    cheatSheet:
      "**Trik Cepat Sila 2 vs Sila 5:** Sila 2 = kemanusiaan/empati individu & kesetaraan derajat; Sila 5 = keadilan sosial, pemerataan, dan tidak boros/merugikan kepentingan umum.",
    drillTopic: "Pilar Negara",
  },
  {
    id: "twk-bahasa",
    category: "TWK",
    title: "Bahasa Negara & Kalimat Efektif (EYD V)",
    weightHint: "4–6 soal · Ide pokok & ketepatan ejaan",
    summary:
      "Kemampuan menangkap gagasan utama paragraf panjang, menyimpulkan bacaan secara logis, serta mengidentifikasi kalimat efektif sesuai EYD Edisi V.",
    keyPoints: [
      "Ide pokok biasanya berada di kalimat pertama (deduktif) atau kalimat terakhir (induktif) — baca kalimat awal & akhir dulu sebelum seluruh paragraf.",
      "Syarat kalimat efektif: memiliki minimal Subjek + Predikat jelas, tidak pleonasme (mis. 'para hadirin sekalian'), dan paralelisme imbuhan.",
      "Kata baku yang sering menjebak: *risiko* (bukan resiko), *analisis* (bukan analisa), *praktik* (bukan praktek), *karier* (bukan karir), *sistem* (bukan sistim).",
    ],
    cheatSheet:
      "**Cek Cepat Kalimat Baku:** Hindari preposisi (*di, dalam, bagi, untuk*) di awal kalimat jika membuat kalimat kehilangan Subjek.",
    drillTopic: "Bahasa Negara",
  },
  {
    id: "tiu-verbal",
    category: "TIU",
    title: "Verbal: Analogi, Silogisme & Penalaran Analitis",
    weightHint: "10–12 soal · PG TIU 80",
    summary:
      "Mengukur ketajaman logika bahasa, penarikan kesimpulan sahih dari premis majemuk, serta pemetaan urutan/posisi pada soal analitis.",
    keyPoints: [
      "Modus Ponens: $P \\Rightarrow Q$, $P$ benar $\\therefore Q$ benar. Modus Tollens: $P \\Rightarrow Q$, $\\neg Q$ benar $\\therefore \\neg P$ benar.",
      "Negasi kuantor: negasi dari 'Semua A adalah B' adalah 'Ada/Sebagian A bukan B' (BUKAN 'Semua A bukan B').",
      "Untuk soal analitis (meja bundar/urutan antrean), langsung gambar skema singkat di kertas buram mulai dari syarat yang paling pasti (paling mengunci posisi).",
    ],
    cheatSheet:
      "**Aturan Emas Silogisme:** Jika ada satu premis partikular (*sebagian/beberapa*), kesimpulan WAJIB partikular. Jangan pernah menambah asumsi di luar teks!",
    drillTopic: "Silogisme",
  },
  {
    id: "tiu-numerik",
    category: "TIU",
    title: "Numerik: Berhitung, Deret & Perbandingan Kuantitatif",
    weightHint: "14–16 soal · Fokus kecepatan < 50 dtk/soal",
    summary:
      "Operasi pecahan/persen cepat, pola deret bertingkat/larik, perbandingan senilai vs berbalik nilai, serta kecepatan-jarak-waktu.",
    keyPoints: [
      "Hafal pecahan istimewa: $\\frac{1}{8} = 12{,}5\\%$, $\\frac{1}{6} \\approx 16{,}67\\%$, $\\frac{1}{3} \\approx 33{,}33\\%$, $\\frac{3}{8} = 37{,}5\\%$, $\\frac{5}{8} = 62{,}5\\%$.",
      "Perbandingan berbalik nilai (pekerja × hari): $P_1 \\times H_1 = P_2 \\times H_2$. Bila pekerjaan terhenti $t$ hari, sisa beban $= P_1 \\times (H_{\\text{sisa}}) = P_{\\text{baru}} \\times (H_{\\text{sisa}} - t)$.",
      "Deret 2 larik/loncat sering muncul saat selisih antarsuku bersebelahan naik-turun tidak beraturan — langsung cek indeks ganjil & genap terpisah.",
    ],
    cheatSheet:
      "**Rumus Cepat Berpapasan (waktu sama):** $t = \\frac{S_{\\text{total}}}{v_1 + v_2}$. **Menyusul:** $t = \\frac{\\Delta S}{v_2 - v_1}$.",
    drillTopic: "Numerik",
  },
  {
    id: "tiu-figural",
    category: "TIU",
    title: "Figural: Analogi, Ketidaksamaan & Serial Gambar",
    weightHint: "8–10 soal · Skor cepat jika tahu polanya",
    summary:
      "Kemampuan melihat pola rotasi, pencerminan, penambahan/pengurangan elemen, dan perubahan warna (hitam-putih) pada bangun datar.",
    keyPoints: [
      "Periksa 1 elemen saja per langkah (mis. fokus pada titik hitam dulu: apakah berputar $90^\\circ$ searah jarum jam atau melompat 2 sudut?).",
      "Gunakan fitur **Coret Opsi (Strikethrough)** di ruang CAT untuk langsung mengeliminasi 2–3 pilihan yang jelas melanggar pola rotasi.",
      "Waspadai jebakan pencerminan vertikal vs horizontal dan perubahan jumlah sisi bangun (segitiga → segiempat → segilima).",
    ],
    cheatSheet:
      "**Strategi 20 Detik Figural:** Jangan amati seluruh gambar sekaligus. Pecah jadi 3 cek cepat: (1) Arah rotasi, (2) Jumlah sisi/elemen, (3) Warna/arsiran.",
    drillTopic: "Figural",
  },
  {
    id: "tkp-pelayanan-jejaring",
    category: "TKP",
    title: "Pelayanan Publik, Jejaring Kerja & Sosial Budaya",
    weightHint: "22–25 soal · PG TKP 166 (Skala 1–5)",
    summary:
      "Mengukur sikap ramah, solutif, kolaboratif lintas instansi/latar belakang, serta empati tinggi dalam melayani masyarakat tanpa diskriminasi.",
    keyPoints: [
      "Pelayanan Publik: pilih opsi yang **cepat, solutif, sesuai SOP, dan empatik** — bukan melempar tanggung jawab ke loket lain tanpa membantu.",
      "Jejaring Kerja: pilih opsi yang proaktif membangun relasi profesional, berbagi informasi bermanfaat, dan terbuka pada masukan rekan.",
      "Sosial Budaya: hormati keberagaman adat/agama/bahasa dengan sikap inklusif, tidak memaksakan kebiasaan pribadi, dan tetap menjaga etika kantor.",
    ],
    cheatSheet:
      "**Pola Poin 5 TKP:** Selalu ada unsur *inisiatif nyata + tetap taat aturan + menguntungkan publik/tim* (hindari sikap pasif 'diam saja' atau agresif 'langsung memarahi').",
    drillTopic: "Pelayanan Publik",
  },
  {
    id: "tkp-tik-profesional-antiradikalisme",
    category: "TKP",
    title: "TIK, Profesionalisme & Anti-Radikalisme",
    weightHint: "20–23 soal · Pembeda utama ranking BKN",
    summary:
      "Adaptasi terhadap transformasi digital pemerintahan, keteguhan menjalankan tugas di bawah tekanan, serta pencegahan paham intoleran/radikal di lingkungan kerja.",
    keyPoints: [
      "TIK: selalu sambut positif sistem digital baru, mau belajar mandiri/membantu rekan senior beradaptasi, serta menjaga keamanan data (tidak sembarang klik tautan/berbagi password).",
      "Profesionalisme: tuntaskan target kerja tepat waktu meski ada gangguan pribadi; jika ada konflik jadwal, cari solusi konstruktif tanpa mengorbankan tugas utama.",
      "Anti-Radikalisme: tolak tegas konten provokatif/ujaran kebencian, lakukan klarifikasi/edukasi persuasif berbasis Pancasila, dan laporkan indikasi terstruktur melalui jalur resmi.",
    ],
    cheatSheet:
      "**Ingat Tie-Breaker BKN:** Jika total skor sama dengan pesaing lain, nilai **TKP lebih tinggi menang duluan** sebelum TIU dan TWK. Targetkan rata-rata $\\ge 4{,}3$ per soal (TKP $\\ge 195$).",
    drillTopic: "Anti-Radikalisme",
  },
];
