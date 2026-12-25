import fs from "node:fs";
import path from "node:path";

const REPO = process.cwd();
const BANK_DIR = path.join(REPO, "data", "bank-soal");
const KEYS = ["A", "B", "C", "D", "E"];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleOptions(rawOptions, rng) {
  const arr = [...rawOptions];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.map((o, idx) => ({ ...o, key: KEYS[idx] }));
}

// Pemasyarakatan tidak mengawasi izin tinggal, dan pendidikan tinggi tidak membina Kurikulum Merdeka
const LOKASI_WNA = { "Lapas Kelas I": "kawasan industri", Rutan: "bandara internasional", Bapas: "pelabuhan internasional" };
const SEKOLAH = { Kemdiktisaintek: "di SMP", "Perguruan Tinggi Negeri": "di SMA", LLDIKTI: "di SMK" };

// Kemampuan Umum ASN & Tata Kelola Sektor (dipakai sebagai 30% pembuka per rumpun dengan variasi konteks instansi)
const UMUM_BANK = [
  (ctx) => ({
    stem: `Berdasarkan UU Nomor 20 Tahun 2023 tentang Aparatur Sipil Negara dalam konteks pengelolaan SDM di ${ctx}, nilai dasar ASN yang menjadi pedoman perilaku utama adalah...`,
    ans: "BerAKHLAK (Berorientasi Pelayanan, Akuntabel, Kompeten, Harmonis, Loyal, Adaptif, dan Kolaboratif).",
    wrongs: [
      "ANEKA (Akuntabilitas, Nasionalisme, Etika Publik, Komitmen Mutu, dan Anti Korupsi).",
      "SMART (Spesifik, Measurable, Achievable, Relevant, dan Time-bound).",
      "Panca Prasetya Korpri sebagai satu-satunya indikator penilaian kinerja SKP.",
      "Disiplin ketat tanpa fleksibilitas pengembangan kompetensi pegawai.",
    ],
    exp: "Pasal 4 UU Nomor 20 Tahun 2023 menetapkan Core Values ASN BerAKHLAK sebagai nilai dasar yang wajib diinternalisasi seluruh ASN.",
    tip: "UU ASN 20/2023 mengkodifikasi BerAKHLAK secara eksplisit dalam undang-undang.",
    ref: "UU Nomor 20 Tahun 2023 tentang ASN",
  }),
  (ctx) => ({
    stem: `Dalam tata kelola pemerintahan yang baik (good governance) pada unit kerja ${ctx}, asas penyelenggaraan pemerintahan yang mewajibkan setiap keputusan didasarkan pada peraturan perundang-undangan dan fakta objektif disebut...`,
    ans: "Asas Kepastian Hukum (UU Nomor 30 Tahun 2014 tentang Administrasi Pemerintahan).",
    wrongs: [
      "Asas Diskresi Bebas tanpa batas kewenangan pejabat.",
      "Asas Kemudahan Administrasi di luar prosedur baku.",
      "Asas Praduga Tidak Bersalah dalam hukum acara pidana.",
      "Asas Otonomi Mutlak satuan kerja pelaksana.",
    ],
    exp: "Asas Kepastian Hukum dalam AUPB (Pasal 10 UU 30/2014) mengutamakan landasan ketentuan peraturan perundang-undangan, kepatutan, keajegan, dan keadilan.",
    tip: "Hafalkan AUPB UU 30/2014: kepastian hukum, kemanfaatan, ketidakberpihakan, kecermatan, keterbukaan.",
    ref: "UU Nomor 30 Tahun 2014 tentang Administrasi Pemerintahan",
  }),
  (ctx) => ({
    stem: `Sesuai UU Nomor 25 Tahun 2009 tentang Pelayanan Publik yang diterapkan di ${ctx}, komponen standar pelayanan yang wajib disusun bersama masyarakat dan dipublikasikan meliputi...`,
    ans: "Persyaratan, sistem/mekanisme/prosedur, jangka waktu penyelesaian, biaya/tarif, produk pelayanan, serta penanganan pengaduan.",
    wrongs: [
      "Hanya jam operasional loket dan daftar nama pejabat struktural unit.",
      "Besaran tunjangan kinerja pegawai dan rencana pengadaan barang tahunan.",
      "Daftar sanksi pidana bagi pemohon yang berkasnya kurang lengkap.",
      "Ringkasan laporan keuangan audit BPK tanpa prosedur layanan.",
    ],
    exp: "Pasal 21 UU 25/2009 merinci komponen standar pelayanan publik (service delivery & manufacturing) yang wajib transparan kepada masyarakat.",
    tip: "Ingat 6 komponen inti service delivery: syarat, prosedur, waktu, biaya, produk, pengaduan.",
    ref: "UU Nomor 25 Tahun 2009 tentang Pelayanan Publik",
  }),
  (ctx) => ({
    stem: `Menurut PP Nomor 94 Tahun 2021 tentang Disiplin PNS, hukuman disiplin tingkat berat bagi PNS di ${ctx} yang tidak masuk kerja tanpa alasan sah secara kumulatif selama 28 hari kerja atau lebih dalam 1 tahun berupa...`,
    ans: "Pemberhentian dengan hormat tidak atas permintaan sendiri sebagai PNS.",
    wrongs: [
      "Teguran tertulis dan penundaan kenaikan gaji berkala selama 1 tahun.",
      "Pemotongan tunjangan kinerja sebesar 25% selama 6 bulan.",
      "Penurunan jabatan setingkat lebih rendah selama 12 bulan.",
      "Pembebasan dari jabatan pelaksana selama 3 bulan berturut-turut.",
    ],
    exp: "Pasal 11 ayat (2) huruf d PP 94/2021 menetapkan bahwa bolos tanpa alasan sah ≥ 28 hari kerja kumulatif dalam 1 tahun (atau 10 hari kerja berturut-turut) dijatuhi pemberhentian dengan hormat tidak atas permintaan sendiri.",
    tip: "PP 94/2021: 10 hari berturut-turut ATAU 28 hari kumulatif/tahun → pemberhentian.",
    ref: "PP Nomor 94 Tahun 2021 tentang Disiplin PNS",
  }),
  (ctx) => ({
    stem: `Dalam sistem akuntabilitas kinerja instansi pemerintah (SAKIP) pada ${ctx}, dokumen perencanaan kinerja tahunan yang memuat target indikator kinerja utama dan ditandatangani pimpinan unit disebut...`,
    ans: "Perjanjian Kinerja (PK).",
    wrongs: [
      "Daftar Urut Kepangkatan (DUK).",
      "Berita Acara Serah Terima Barang (BAST).",
      "Kartu Kendali Surat Masuk.",
      "Nota Dinas Penugasan Harian.",
    ],
    exp: "Berdasarkan Perpres 29/2014 tentang SAKIP, Perjanjian Kinerja adalah lembar/dokumen penugasan dan kesepakatan kinerja antara penerima dan pemberi amanah.",
    tip: "Siklus SAKIP: Renstra → Perjanjian Kinerja → Pengukuran → Pengelolaan Data → Pelaporan (LKjIP) → Evaluasi.",
    ref: "Perpres Nomor 29 Tahun 2014 tentang SAKIP",
  }),
];

// Domain-Specific Technical Question Seeds per SKB Rumpun (Kemampuan Khusus 70%)
const DOMAIN_BANKS = {
  "Penelaah Teknis Kebijakan & Administrasi Publik": {
    tags: ["Kebijakan Publik", "Penelaah Teknis", "Administrasi"],
    contexts: ["BGN", "Kementerian Keuangan", "Mahkamah Agung", "Kemendikdasmen", "Kementerian Koperasi", "Kementerian Kesehatan"],
    seeds: [
      (c) => ({
        stem: `Sebagai Penelaah Teknis Kebijakan di ${c}, tahap pertama yang paling krusial sebelum merumuskan alternatif solusi dalam naskah telaahan staf (policy brief) adalah...`,
        ans: "Mengidentifikasi dan mendefinisikan akar masalah kebijakan secara berbasis bukti (evidence-based problem structuring).",
        wrongs: [
          "Langsung menyusun draf peraturan menteri sebelum mengumpulkan data lapangan.",
          "Menentukan besaran anggaran kegiatan terlebih dahulu lalu mencari masalahnya.",
          "Menyalin kebijakan dari instansi lain tanpa menguji kesesuaian konteks lokal.",
          "Menunggu keluhan viral di media sosial sebelum menyusun bahan telaahan.",
        ],
        exp: "Dalam siklus analisis kebijakan publik (William Dunn), perumusan masalah (problem structuring) yang akurat menentukan ketepatan rekomendasi kebijakan.",
        tip: "Urutan analisis kebijakan: identifikasi akar masalah → bukti/data → alternatif → kriteria evaluasi → rekomendasi.",
        ref: "Pedoman Analisis Kebijakan LAN RI & Kisi-kisi SKB Penelaah Teknis Kebijakan",
      }),
      (c) => ({
        stem: `Saat menyusun telaahan staf di ${c}, perbandingan beberapa alternatif kebijakan paling objektif dilakukan dengan menggunakan metode...`,
        ans: "Analisis multi-kriteria (efektivitas, efisiensi biaya, kelayakan hukum/politik, dan dampak sosial) disertai analisis biaya-manfaat.",
        wrongs: [
          "Pemilihan opsi berdasarkan preferensi pribadi penyusun naskah.",
          "Pengambilan opsi dengan biaya paling murah tanpa mempertimbangkan dampak layanan.",
          "Pengundian opsi secara acak agar dianggap netral oleh seluruh unit.",
          "Penggunaan satu-satunya opsi tanpa pembanding agar rapat cepat selesai.",
        ],
        exp: "Evaluasi alternatif kebijakan yang baik menilai efektivitas, efisiensi (cost-benefit), keadilan (equity), dan kelayakan implementasi secara terukur.",
        tip: "Telaahan staf berkualitas selalu membandingkan minimal 2–3 alternatif dengan kriteria terukur.",
        ref: "Modul Analisis Kebijakan Publik LAN RI",
      }),
      (c) => ({
        stem: `Dalam penyusunan SOP Administrasi Pemerintahan (SOP AP) di ${c} sesuai PermenPAN-RB Nomor 35 Tahun 2012, simbol flowchart berbentuk belah ketupat (diamond) digunakan untuk menggambarkan...`,
        ans: "Pengambilan keputusan (decision) yang bercabang seperti verifikasi 'Ya/Tidak' atau 'Lengkap/Tidak Lengkap'.",
        wrongs: [
          "Mulai atau berakhirnya suatu proses kerja (terminator).",
          "Aktivitas rutin pemrosesan dokumen tanpa percabangan.",
          "Aliran perpindahan berkas antar halaman yang berbeda.",
          "Penyimpanan arsip permanen di ruang berkas.",
        ],
        exp: "PermenPAN-RB 35/2012 menetapkan 5 simbol baku SOP AP: kapsul (mulai/selesai), persegi panjang (proses), belah ketupat (keputusan), panah (arah aliran), dan segilima (off-page connector).",
        tip: "Ingat 5 simbol baku SOP AP: kapsul=mulai/akhir, kotak=proses, belah ketupat=keputusan.",
        ref: "PermenPAN-RB Nomor 35 Tahun 2012 tentang Pedoman Penyusunan SOP AP",
      }),
      (c) => ({
        stem: `Ketika melakukan monitoring dan evaluasi (Monev) program prioritas di ${c}, perbedaan mendasar antara indikator 'Output' dan 'Outcome' adalah...`,
        ans: "Output adalah keluaran langsung kegiatan (misal jumlah pelatihan), sedangkan Outcome adalah manfaat/perubahan nyata yang dirasakan penerima layanan.",
        wrongs: [
          "Output adalah dana yang diserap, sedangkan Outcome adalah jumlah pegawai yang terlibat.",
          "Output selalu bersifat kualitatif, sedangkan Outcome selalu berupa dokumen surat.",
          "Output diukur 5 tahun setelah program selesai, sedangkan Outcome diukur sebelum program mulai.",
          "Output dan Outcome memiliki definisi identik dalam pelaporan SAKIP.",
        ],
        exp: "Dalam kerangka logis (logic model): Input (sumber daya) → Proses (aktivitas) → Output (keluaran langsung) → Outcome (manfaat/hasil) → Impact (dampak jangka panjang).",
        tip: "Output = produk langsung kegiatan; Outcome = manfaat/perubahan yang terjadi.",
        ref: "Pedoman Evaluasi Kinerja & SAKIP KemenPAN-RB",
      }),
      (c) => ({
        stem: `Dalam tata naskah dinas elektronik di ${c} (Peraturan ANRI No. 5 Tahun 2021), naskah dinas yang dibuat oleh pejabat/staf untuk menyampaikan analisis permasalahan dan saran tindak lanjut kepada atasan disebut...`,
        ans: "Telaahan Staf.",
        wrongs: [
          "Surat Edaran.",
          "Berita Acara.",
          "Surat Perintah Perjalanan Dinas.",
          "Piagam Penghargaan.",
        ],
        exp: "Telaahan Staf adalah bentuk uraian yang disampaikan pejabat atau staf yang memuat analisis singkat dan jelas mengenai suatu persoalan dengan memberikan jalan keluar/pemecahan yang disarankan.",
        tip: "Struktur Telaahan Staf: Persoalan, Praanggapan, Fakta yang Memengaruhi, Analisis, Kesimpulan, Saran.",
        ref: "Peraturan ANRI Nomor 5 Tahun 2021 tentang Pedoman Umum Tata Naskah Dinas",
      }),
    ],
  },

  "Hukum & Peraturan Perundang-undangan": {
    tags: ["Hukum", "PUU", "Peradilan"],
    contexts: ["Kementerian Hukum", "Kementerian HAM", "Mahkamah Agung", "Kejaksaan RI"],
    seeds: [
      (c) => ({
        stem: `Dalam praktik perancangan peraturan di ${c}, asas hukum 'Lex Posterior Derogat Legi Priori' bermakna...`,
        ans: "Peraturan perundang-undangan yang baru mengesampingkan peraturan lama yang setingkat apabila mengatur hal yang sama dan saling bertentangan.",
        wrongs: [
          "Peraturan khusus mengesampingkan peraturan umum yang setingkat.",
          "Peraturan lebih tinggi mengesampingkan peraturan lebih rendah.",
          "Peraturan pidana tidak berlaku surut bagi perbuatan sebelumnya.",
          "Setiap orang dianggap tahu hukum sejak peraturan diundangkan.",
        ],
        exp: "Tiga asas preferensi hukum: Lex Superior (tinggi mengalahkan rendah), Lex Specialis (khusus mengalahkan umum), dan Lex Posterior (baru mengalahkan lama yang setingkat).",
        tip: "Superior = tinggi, Specialis = khusus, Posterior = baru.",
        ref: "Ilmu Perundang-undangan & UU Nomor 12 Tahun 2011 jo. UU 13/2022",
      }),
      (c) => ({
        stem: `Berdasarkan UU Nomor 1 Tahun 2023 tentang KUHP Nasional yang menjadi acuan penegakan hukum di ${c}, jenis pidana pokok yang BARU diperkenalkan untuk menggantikan pendekatan pemenjaraan jangka pendek adalah...`,
        ans: "Pidana pengawasan dan pidana kerja sosial.",
        wrongs: [
          "Pidana kurungan badan minimal 10 tahun.",
          "Pidana pengasingan ke luar wilayah NKRI.",
          "Pidana pencabutan kewarganegaraan otomatis.",
          "Pidana denda wajib tanpa alternatif pembinaan.",
        ],
        exp: "Pasal 65 ayat (1) UU 1/2023 (KUHP Baru) mengatur 5 jenis pidana pokok: pidana penjara, pidana tutupan, pidana pengawasan, pidana denda, dan pidana kerja sosial.",
        tip: "KUHP Baru (UU 1/2023) menekankan keadilan restoratif lewat pidana pengawasan & kerja sosial.",
        ref: "UU Nomor 1 Tahun 2023 tentang KUHP",
      }),
      (c) => ({
        stem: `Dalam penyusunan Rancangan Undang-Undang di ${c} sesuai UU Nomor 13 Tahun 2022, metode penyusunan peraturan yang menggabungkan beberapa materi muatan terkait ke dalam satu undang-undang baru dikenal sebagai...`,
        ans: "Metode Omnibus.",
        wrongs: [
          "Metode Kodifikasi Tunggal.",
          "Metode Deregulasi Parsial.",
          "Metode Yurisprudensi Tetap.",
          "Metode Kompilasi Non-Mengikat.",
        ],
        exp: "UU 13/2022 secara resmi mengakui dan mengatur penggunaan metode omnibus dalam pembentukan peraturan perundang-undangan beserta partisipasi masyarakat bermakna (meaningful participation).",
        tip: "UU 13/2022 menambahkan 2 hal besar: Metode Omnibus & Meaningful Participation.",
        ref: "UU Nomor 13 Tahun 2022 tentang Perubahan Kedua UU 12/2011",
      }),
      (c) => ({
        stem: `Menurut UU Nomor 39 Tahun 1999 tentang Hak Asasi Manusia yang menjadi pedoman kerja di ${c}, hak yang TIDAK dapat dikurangi dalam keadaan apa pun (non-derogable rights) meliputi...`,
        ans: "Hak untuk hidup, hak tidak disiksa, hak kemerdekaan pikiran dan hati nurani, hak beragama, hak tidak diperbudak, serta hak tidak dituntut atas dasar hukum yang berlaku surut.",
        wrongs: [
          "Hak atas kebebasan berkumpul di ruang publik tanpa pemberitahuan.",
          "Hak atas izin usaha komersial bebas pajak.",
          "Hak atas mobilitas lintas batas negara tanpa dokumen paspor.",
          "Hak atas siaran media tanpa batasan etika publik.",
        ],
        exp: "Pasal 4 UU 39/1999 dan Pasal 28I ayat (1) UUD 1945 menegaskan daftar non-derogable rights yang tidak boleh dikurangi dalam keadaan darurat sekalipun.",
        tip: "Non-derogable rights = hak absolut (hidup, anti-penyiksaan, beragama, anti-perbudakan, non-retroaktif).",
        ref: "Pasal 28I ayat (1) UUD 1945 & UU Nomor 39 Tahun 1999",
      }),
    ],
  },

  "Keuangan Negara & APBN": {
    tags: ["Keuangan Negara", "APBN", "Perpajakan"],
    contexts: ["Kementerian Keuangan", "KPPN", "DJP", "DJPb", "Biro Keuangan"],
    seeds: [
      (c) => ({
        stem: `Berdasarkan UU Nomor 17 Tahun 2003 tentang Keuangan Negara yang dipedomani di ${c}, batas maksimal defisit APBN dan kumulatif pinjaman pemerintah secara berturut-turut ditetapkan sebesar...`,
        ans: "Defisit APBN maksimal 3% dari PDB dan jumlah pinjaman maksimal 60% dari PDB.",
        wrongs: [
          "Defisit APBN maksimal 5% dari PDB dan pinjaman maksimal 50% dari PDB.",
          "Defisit APBN maksimal 2% dari PDB dan pinjaman maksimal 40% dari PDB.",
          "Defisit APBN maksimal 3% dari total penerimaan pajak dan pinjaman 100% dari PDB.",
          "Tidak ada batas persentase PDB selama disetujui oleh Menteri Keuangan.",
        ],
        exp: "Penjelasan Pasal 12 ayat (3) UU 17/2003 menetapkan disiplin fiskal (fiscal rule): defisit maksimal 3% PDB dan rasio utang maksimal 60% PDB.",
        tip: "Fiscal rule Indonesia: Defisit ≤ 3% PDB, Utang ≤ 60% PDB.",
        ref: "UU Nomor 17 Tahun 2003 tentang Keuangan Negara",
      }),
      (c) => ({
        stem: `Dalam pelaksanaan anggaran di ${c} sesuai UU Nomor 1 Tahun 2004 tentang Perbendaharaan Negara, pejabat yang berwenang mengambil keputusan/tindakan yang mengakibatkan pengeluaran atas beban APBN pada satuan kerja adalah...`,
        ans: "Pejabat Pembuat Komitmen (PPK).",
        wrongs: [
          "Pejabat Penandatangan Surat Perintah Membayar (PPSPM).",
          "Bendahara Pengeluaran Pembantu.",
          "Kuasa Bendahara Umum Negara (KPPN).",
          "Auditor Eksternal BPK.",
        ],
        exp: "PPK bertanggung jawab membuat komitmen/perikatan yang mengakibatkan pengeluaran anggaran, PPSPM menguji tagihan dan menerbitkan SPM, sedangkan KPPN menerbitkan SP2D.",
        tip: "Alur belanja APBN: PPK (kontrak/SPP) → PPSPM (uji & terbit SPM) → KPPN (terbit SP2D).",
        ref: "UU Nomor 1 Tahun 2004 & PMK Tata Cara Pembayaran APBN",
      }),
      (c) => ({
        stem: `Sesuai UU Nomor 7 Tahun 2021 tentang Harmonisasi Peraturan Perpajakan (UU HPP) yang diterapkan di ${c}, tarif Pajak Penghasilan (PPh) Orang Pribadi lapisan pertama (penghasilan kena pajak sampai Rp60 juta/tahun) adalah...`,
        ans: "5%.",
        wrongs: ["0%.", "10%.", "15%.", "22%."],
        exp: "UU HPP memperlebar lapisan pertama PPh OP dari Rp50 juta menjadi sampai Rp60 juta dengan tarif 5%, diikuti 15% (>60–250 jt), 25% (>250–500 jt), 30% (>500 jt–5 M), dan 35% (>5 M).",
        tip: "Lapisan PPh OP UU HPP: 5% (≤60 jt), 15%, 25%, 30%, 35% (>5 M).",
        ref: "UU Nomor 7 Tahun 2021 tentang HPP",
      }),
      (c) => ({
        stem: `Berdasarkan PP Nomor 71 Tahun 2010 tentang Standar Akuntansi Pemerintahan (SAP) di ${c}, basis akuntansi yang digunakan pemerintah untuk menyusun Laporan Operasional (LO) dan Neraca adalah...`,
        ans: "Basis Akrual (accrual basis), sedangkan Laporan Realisasi Anggaran (LRA) tetap menggunakan Basis Kas.",
        wrongs: [
          "Basis Kas Murni untuk seluruh laporan keuangan pemerintah.",
          "Basis Akrual untuk LRA dan Basis Kas untuk Neraca.",
          "Basis Kas Menuju Akrual (CTA) secara permanen.",
          "Basis Modifikasi Bebas sesuai kebijakan masing-masing kementerian.",
        ],
        exp: "PP 71/2010 mewajibkan SAP Berbasis Akrual untuk pelaporan finansial (Neraca, LO, LPE, LAK), sementara pelaporan anggaran (LRA, LPSAL) menggunakan basis kas.",
        tip: "SAP PP 71/2010: Finansial (Neraca/LO) = Akrual; Anggaran (LRA) = Kas.",
        ref: "PP Nomor 71 Tahun 2010 tentang SAP",
      }),
    ],
  },

  "Statistika & Analisis Data": {
    tags: ["Statistika", "BPS", "Analisis Data"],
    contexts: ["Badan Pusat Statistik (BPS)", "Direktorat Statistik Sosial", "BPS Provinsi", "Pusdatin"],
    seeds: [
      (c) => ({
        stem: `Dalam survei rumah tangga yang dilaksanakan ${c}, jika populasi terdiri dari wilayah perkotaan dan perdesaan yang sangat heterogen antar-strata namun homogen di dalam masing-masing strata, teknik sampling probabilitas paling presisi adalah...`,
        ans: "Stratified Random Sampling (penarikan sampel acak berstrata).",
        wrongs: [
          "Convenience Sampling berdasarkan kemudahan akses pewawancara.",
          "Snowball Sampling untuk populasi umum yang kerangka sampelnya lengkap.",
          "Cluster Sampling satu tahap tanpa memperhatikan perbedaan karakteristik strata.",
          "Purposive Sampling tanpa mekanisme pengacakan.",
        ],
        exp: "Stratified Random Sampling meminimalkan varians estimasi ketika variasi antar-strata tinggi dan variasi dalam strata rendah.",
        tip: "Heterogen antar-kelompok & homogen di dalam kelompok → Stratified; sebaliknya → Cluster.",
        ref: "UU Nomor 16 Tahun 1997 tentang Statistik & Metodologi Survei BPS",
      }),
      (c) => ({
        stem: `Berdasarkan Perpres Nomor 39 Tahun 2019 tentang Satu Data Indonesia (SDI) yang dikoordinasikan bersama ${c}, peran utama Badan Pusat Statistik (BPS) dalam penyelenggaraan data statistik nasional adalah sebagai...`,
        ans: "Pembina Data Statistik tingkat pusat yang menetapkan standar data, metadata, dan rekomendasi kegiatan statistik.",
        wrongs: [
          "Satu-satunya Produsen Data untuk seluruh data geospasial dan keuangan negara.",
          "Lembaga audit pidana terhadap instansi yang terlambat merilis laporan.",
          "Pengelola tunggal seluruh transaksi perbankan nasional.",
          "Koordinator pelaksana pemilu dan penghitungan suara resmi.",
        ],
        exp: "Dalam Perpres 39/2019 (SDI): BPS adalah Pembina Data Statistik, BIG adalah Pembina Data Geospasial, dan Kemenkeu adalah Pembina Data Keuangan Negara.",
        tip: "Ingat 3 Pembina Data SDI: Statistik=BPS, Geospasial=BIG, Keuangan=Kemenkeu.",
        ref: "Perpres Nomor 39 Tahun 2019 tentang Satu Data Indonesia",
      }),
      (c) => ({
        stem: `Dalam analisis regresi linear berganda di ${c}, apabila ditemukan nilai Variance Inflation Factor (VIF) > 10 pada dua variabel independen, pelanggaran asumsi klasik yang terjadi adalah...`,
        ans: "Multikolinearitas tinggi antarvariabel independen.",
        wrongs: [
          "Heteroskedastisitas pada varians residual.",
          "Autokorelasi serial pada data deret waktu.",
          "Ketidaknormalan distribusi variabel dependen.",
          "Underfitting akibat kekurangan variabel prediktor.",
        ],
        exp: "VIF > 10 (atau Tolerance < 0,1) menandakan korelasi linear yang sangat kuat antarvariabel bebas (multikolinearitas), yang membuat varians koefisien regresi membengkak.",
        tip: "VIF > 10 → Multikolinearitas; Durbin-Watson → Autokorelasi; Breusch-Pagan/Glejser → Heteroskedastisitas.",
        ref: "Ekonometrika & Kisi-kisi SKB Statistisi Ahli Pertama",
      }),
      (c) => ({
        stem: `Jika distribusi data pendapatan rumah tangga yang dikumpulkan ${c} sangat menceng ke kanan (right-skewed) karena adanya beberapa outlier ekstrem bernilai sangat tinggi, ukuran pemusatan yang paling representatif adalah...`,
        ans: "Median (nilai tengah).",
        wrongs: [
          "Mean aritmetika (rata-rata hitung).",
          "Range (jangkauan maksimum dikurangi minimum).",
          "Standar deviasi populasi.",
          "Varians sampel.",
        ],
        exp: "Median bersifat robust (tahan) terhadap nilai ekstrem/outlier, sedangkan mean mudah tertarik ke arah ekor distribusi yang menceng.",
        tip: "Ada outlier ekstrem / data menceng → pakai Median & IQR, bukan Mean & SD.",
        ref: "Statistika Deskriptif & Metodologi Analisis BPS",
      }),
    ],
  },

  "Teknologi Informasi & Keamanan Siber": {
    tags: ["TI", "Pranata Komputer", "Keamanan Siber"],
    contexts: ["BSSN", "Pusdatin Kementerian", "Tim CSIRT Pemerintah", "Direktorat TIK"],
    seeds: [
      (c) => ({
        stem: `Berdasarkan UU Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP) yang diterapkan di ${c}, apabila terjadi kegagalan pelindungan data pribadi (data breach), pengendali data wajib menyampaikan pemberitahuan tertulis paling lambat...`,
        ans: "3 × 24 jam sejak diketahui adanya kegagalan pelindungan data pribadi.",
        wrongs: [
          "14 hari kerja sejak insiden selesai diselidiki.",
          "30 hari kalender setelah audit tahunan selesai.",
          "1 × 12 jam secara lisan tanpa dokumen tertulis.",
          "Hanya jika diminta oleh subjek data yang terdampak.",
        ],
        exp: "Pasal 46 ayat (1) UU 27/2022 mewajibkan Pengendali Data Pribadi memberitahu secara tertulis kepada Subjek Data dan lembaga pengawas paling lambat 3 × 24 jam.",
        tip: "Angka wajib hafal UU PDP 27/2022: notifikasi kebocoran data maksimal 3 × 24 jam.",
        ref: "UU Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi",
      }),
      (c) => ({
        stem: `Untuk mencegah kerentanan SQL Injection pada aplikasi layanan publik yang dikembangkan ${c}, mekanisme mitigasi paling fundamental di sisi kode backend adalah...`,
        ans: "Menggunakan Parameterized Queries (Prepared Statements) agar input pengguna selalu diperlakukan sebagai data, bukan instruksi SQL.",
        wrongs: [
          "Menyembunyikan nama tabel database di kode JavaScript sisi klien.",
          "Mengubah metode HTTP dari GET menjadi POST saja tanpa validasi query.",
          "Menambahkan CAPTCHA di halaman login tanpa mengubah concatenasi string SQL.",
          "Menggunakan enkripsi Base64 pada parameter URL.",
        ],
        exp: "Parameterized queries / prepared statements memisahkan struktur perintah SQL dari nilai input sehingga karakter khusus seperti tanda kutip tidak bisa mengubah logika query.",
        tip: "Anti SQL Injection #1 = Prepared Statements / Parameterized Query.",
        ref: "OWASP Top 10 & Kisi-kisi SKB Pranata Komputer / Manggala Informatika",
      }),
      (c) => ({
        stem: `Dalam tata kelola Sistem Pemerintahan Berbasis Elektronik (SPBE) sesuai Perpres Nomor 95 Tahun 2018 di ${c}, tiga pilar utama keamanan informasi yang dikenal sebagai CIA Triad adalah...`,
        ans: "Confidentiality (Kerahasiaan), Integrity (Keutuhan), dan Availability (Ketersediaan).",
        wrongs: [
          "Compliance, Inspection, dan Administration.",
          "Cloud, Internet, dan Automation.",
          "Coding, Integration, dan Architecture.",
          "Capacity, Intensity, dan Accessibility.",
        ],
        exp: "CIA Triad (Confidentiality, Integrity, Availability) adalah fondasi standar ISO/IEC 27001 dan keamanan SPBE di Indonesia.",
        tip: "CIA Triad = Confidentiality (rahasia), Integrity (utuh/tidak diubah), Availability (selalu tersedia).",
        ref: "Perpres Nomor 95 Tahun 2018 tentang SPBE & ISO/IEC 27001",
      }),
      (c) => ({
        stem: `Dalam perancangan basis data relasional di ${c}, syarat agar sebuah tabel memenuhi Bentuk Normal Ketiga (3NF) adalah sudah memenuhi 2NF dan...`,
        ans: "Tidak terdapat ketergantungan transitif antara atribut non-kunci terhadap kunci utama (primary key).",
        wrongs: [
          "Setiap kolom boleh menyimpan beberapa nilai sekaligus dalam satu sel.",
          "Semua tabel digabung menjadi satu tabel besar tanpa foreign key.",
          "Setiap tabel hanya boleh memiliki maksimal tiga kolom atribut.",
          "Tidak diperbolehkan membuat indeks pada kolom pencarian.",
        ],
        exp: "Normalisasi: 1NF (nilai atomik), 2NF (bebas ketergantungan parsial), 3NF (bebas ketergantungan transitif antar atribut non-kunci).",
        tip: "1NF=atomik, 2NF=tanpa parsial, 3NF=tanpa transitif.",
        ref: "Kisi-kisi SKB Pranata Komputer Ahli Pertama",
      }),
    ],
  },

  "Kehutanan & Lingkungan": {
    tags: ["Kehutanan", "Polhut", "Manggala Agni"],
    contexts: ["Kementerian Kehutanan", "Balai Taman Nasional", "BKSDA", "Balai Gakkum Kehutanan", "Daops Manggala Agni"],
    seeds: [
      (c) => ({
        stem: `Berdasarkan UU Nomor 41 Tahun 1999 tentang Kehutanan yang menjadi dasar tugas di ${c}, pembagian fungsi pokok kawasan hutan Indonesia terdiri atas...`,
        ans: "Hutan Konservasi, Hutan Lindung, dan Hutan Produksi.",
        wrongs: [
          "Hutan Kota, Hutan Wisata, dan Hutan Industri.",
          "Hutan Rakyat, Hutan Adat, dan Hutan Swasta.",
          "Hutan Tropis, Hutan Mangrove, dan Hutan Sabana.",
          "Hutan Primer, Hutan Sekunder, dan Hutan Tanaman.",
        ],
        exp: "Pasal 6 ayat (2) UU 41/1999 menetapkan 3 fungsi pokok hutan: Hutan Konservasi (pengawetan keanekaragaman hayati), Hutan Lindung (sistem penyangga kehidupan), dan Hutan Produksi (hasil hutan).",
        tip: "3 Fungsi Pokok Hutan UU 41/1999: Konservasi, Lindung, Produksi.",
        ref: "UU Nomor 41 Tahun 1999 tentang Kehutanan",
      }),
      (c) => ({
        stem: `Dalam tugas pengendalian kebakaran hutan dan lahan (Dalkarhutla) oleh Manggala Agni di ${c}, tiga unsur utama 'Segitiga Api' yang harus diputus salah satunya untuk memadamkan api adalah...`,
        ans: "Bahan bakar (fuel), panas (heat), dan oksigen (oxygen).",
        wrongs: [
          "Angin, kelembapan tanah, dan curah hujan.",
          "Asap, bara, dan abu vulkanik.",
          "Air, busa pemadam, dan sekat bakar.",
          "Sinar matahari, vegetasi basah, dan nitrogen.",
        ],
        exp: "Prinsip dasar pemadaman karhutla adalah memutus segitiga api: menghilangkan bahan bakar (membuat sekat bakar), menurunkan panas (pendinginan air), atau mengisolasi oksigen.",
        tip: "Segitiga Api = Fuel (bahan bakar) + Heat (panas) + Oxygen (oksigen).",
        ref: "PermenLHK tentang Pengendalian Karhutla & Kisi-kisi SKB Manggala Agni",
      }),
      (c) => ({
        stem: `Sesuai UU Nomor 18 Tahun 2013 tentang Pencegahan dan Pemberantasan Perusakan Hutan (UU P3H), kewenangan utama Polisi Kehutanan (Polhut) di ${c} dalam operasi patroli kawasan mencakup...`,
        ans: "Melakukan patroli/perondaan, memeriksa surat/dokumen angkut hasil hutan, serta menangkap tangan tersangka pelaku tindak pidana kehutanan untuk diserahkan ke penyidik (PPNS/Polri).",
        wrongs: [
          "Memutus vonis pidana penjara langsung di tempat kejadian perkara.",
          "Menerbitkan izin pelepasan kawasan hutan untuk perkebunan swasta.",
          "Menetapkan tarif pajak ekspor kayu olahan secara mandiri.",
          "Melakukan penyitaan rekening bank tanpa koordinasi aparat penegak hukum.",
        ],
        exp: "Polhut berwenang melakukan tindakan preventif (patroli, penjagaan) dan represif terbatas (tangkap tangan, pengamanan barang bukti) untuk diserahkan kepada PPNS Kehutanan atau Polri.",
        tip: "Polhut = patroli, periksa dokumen, tangkap tangan → serahkan ke PPNS/Polri.",
        ref: "UU Nomor 18 Tahun 2013 tentang P3H & PP 45/2004 Perlindungan Hutan",
      }),
      (c) => ({
        stem: `Dalam skema Perhutanan Sosial yang dijalankan ${c} untuk meningkatkan kesejahteraan masyarakat sekitar hutan secara lestari, lima skema resmi yang diakui pemerintah adalah...`,
        ans: "Hutan Desa (HD), Hutan Kemasyarakatan (HKm), Hutan Tanaman Rakyat (HTR), Kemitraan Kehutanan, dan Hutan Adat.",
        wrongs: [
          "Hutan Kota, Taman Safari, Kebun Raya, Cagar Alam, dan Suaka Margasatwa.",
          "Hutan Industri, Hutan Perkebunan Sawit, Hutan Pertambangan, dan Hutan Lindung.",
          "Taman Nasional, Taman Hutan Raya, dan Taman Wisata Alam.",
          "Hutan Hak, Hutan Milik Pribadi, dan Hutan Korporasi.",
        ],
        exp: "Perhutanan Sosial mencakup 5 skema akses kelola legal bagi masyarakat: HD, HKm, HTR, Kemitraan Kehutanan, dan Hutan Adat.",
        tip: "5 Skema Perhutanan Sosial: HD, HKm, HTR, Kemitraan, Hutan Adat.",
        ref: "PP Nomor 23 Tahun 2021 tentang Penyelenggaraan Kehutanan",
      }),
    ],
  },

  "Keimigrasian & Pemasyarakatan": {
    tags: ["Imigrasi", "Pemasyarakatan", "Kemenimipas"],
    contexts: ["Kantor Imigrasi", "Lapas Kelas I", "Rutan", "Bapas", "Kanwil Kemenimipas"],
    seeds: [
      (c) => ({
        stem: `Berdasarkan UU Nomor 6 Tahun 2011 tentang Keimigrasian yang dipedomani di ${c}, empat pilar fungsi keimigrasian (Tri Fungsi + Fasilitator) meliputi...`,
        ans: "Pelayanan keimigrasian, penegakan hukum, keamanan negara, dan fasilitator pembangunan kesejahteraan masyarakat.",
        wrongs: [
          "Pemungutan bea masuk barang impor, pengawasan karantina hewan, dan patroli laut.",
          "Penyidikan tindak pidana korupsi, penuntutan di pengadilan, dan eksekusi putusan.",
          "Penerbitan KTP elektronik, akta kelahiran, dan kartu keluarga warga negara.",
          "Pengelolaan lalu lintas udara, keselamatan pelayaran, dan kepelabuhanan.",
        ],
        exp: "Pasal 1 angka 3 UU 6/2011 menegaskan fungsi keimigrasian: pelayanan, penegakan hukum, keamanan negara, dan fasilitator pembangunan kesejahteraan masyarakat.",
        tip: "4 Fungsi Imigrasi: Pelayanan, Penegakan Hukum, Keamanan Negara, Fasilitator Pembangunan.",
        ref: "UU Nomor 6 Tahun 2011 tentang Keimigrasian",
      }),
      (c) => ({
        stem: `Sesuai UU Nomor 22 Tahun 2022 tentang Pemasyarakatan yang diterapkan di ${c}, syarat administratif dan substantif utama bagi narapidana untuk memperoleh hak Remisi atau Pembebasan Bersyarat adalah...`,
        ans: "Berkelakuan baik, aktif mengikuti program pembinaan, dan telah menunjukkan penurunan tingkat risiko sesuai asesmen.",
        wrongs: [
          "Mampu membayar uang jaminan khusus kepada kepala lembaga pemasyarakatan.",
          "Memiliki surat rekomendasi dari tokoh politik daerah setempat.",
          "Baru menjalani masa pidana kurang dari 1 bulan tanpa asesmen perilaku.",
          "Bebas dari kewajiban mengikuti program pembinaan kepribadian.",
        ],
        exp: "Pasal 10 ayat (2) UU 22/2022 mensyaratkan perilaku baik, aktif program pembinaan, dan penurunan tingkat risiko untuk hak bersyarat narapidana.",
        tip: "UU Pemasyarakatan 22/2022 menekankan pembinaan + penurunan tingkat risiko (SPPN).",
        ref: "UU Nomor 22 Tahun 2022 tentang Pemasyarakatan",
      }),
      (c) => ({
        stem: `Dalam pengawasan orang asing di ${LOKASI_WNA[c] ?? c}, tindakan administratif keimigrasian (TAK) yang dapat dikenakan Pejabat Imigrasi terhadap WNA yang melanggar izin tinggal (overstay > 60 hari) tanpa melalui proses pengadilan adalah...`,
        ans: "Pendeportasian dari wilayah Indonesia dan pencantuman dalam daftar penangkalan.",
        wrongs: [
          "Penjatuhan vonis pidana penjara 5 tahun langsung oleh kepala kantor imigrasi.",
          "Pencabutan kewarganegaraan negara asal WNA tersebut.",
          "Penyitaan seluruh aset perusahaan lokal mitra kerja tanpa izin pengadilan.",
          "Pemberian izin tinggal tetap (KITAP) sebagai kompensasi denda.",
        ],
        exp: "Pasal 75 & 78 UU 6/2011 memberikan kewenangan TAK berupa deportasi dan penangkalan bagi WNA yang melampaui masa izin tinggal lebih dari 60 hari.",
        tip: "Overstay ≤ 60 hari = biaya beban (denda); Overstay > 60 hari = Deportasi + Penangkalan.",
        ref: "UU Nomor 6 Tahun 2011 tentang Keimigrasian",
      }),
    ],
  },

  "Kesehatan Masyarakat": {
    tags: ["Kesehatan", "Ners", "Medis"],
    contexts: ["Kementerian Kesehatan", "RSUP Vertikal", "Puskesmas", "Balai Kekarantinaan Kesehatan"],
    seeds: [
      (c) => ({
        stem: `Dalam Transformasi Sistem Kesehatan Indonesia yang dijalankan ${c}, enam pilar utama transformasi kesehatan mencakup...`,
        ans: "Layanan Primer, Layanan Rujukan, Sistem Ketahanan Kesehatan, Sistem Pembiayaan Kesehatan, SDM Kesehatan, dan Teknologi Kesehatan.",
        wrongs: [
          "Hanya pembangunan rumah sakit baru dan penambahan jumlah apotek swasta.",
          "Pengurangan layanan puskesmas untuk memusatkan seluruh pasien di RS pusat.",
          "Penghapusan program imunisasi dasar dan jaminan kesehatan nasional.",
          "Sentralisasi seluruh dokter spesialis di ibu kota negara saja.",
        ],
        exp: "Kemenkes RI menetapkan 6 Pilar Transformasi Kesehatan: Layanan Primer, Rujukan, Ketahanan, Pembiayaan, SDM, dan Teknologi Kesehatan (termasuk SATUSEHAT).",
        tip: "Hafalkan 6 Pilar Transformasi Kemenkes: Primer, Rujukan, Ketahanan, Pembiayaan, SDM, Teknologi.",
        ref: "UU Nomor 17 Tahun 2023 tentang Kesehatan & Renstra Kemenkes",
      }),
      (c) => ({
        stem: `Pada praktik asuhan keperawatan (Profesi Ners) di ${c}, urutan lima tahapan proses keperawatan yang sistematis sesuai standar SDKI-SLKI-SIKI adalah...`,
        ans: "Pengkajian → Diagnosis Keperawatan → Perencanaan (Luaran & Intervensi) → Implementasi → Evaluasi.",
        wrongs: [
          "Diagnosis → Implementasi → Pengkajian → Evaluasi → Perencanaan.",
          "Implementasi → Pengkajian → Perencanaan → Diagnosis → Evaluasi.",
          "Perencanaan → Pengkajian → Evaluasi → Diagnosis → Implementasi.",
          "Evaluasi → Pengkajian → Diagnosis → Implementasi → Perencanaan.",
        ],
        exp: "Proses keperawatan baku terdiri atas 5 tahap berurutan: Pengkajian (Assessment), Diagnosis (SDKI), Perencanaan (SLKI & SIKI), Implementasi, dan Evaluasi.",
        tip: "Ingat singkatan ADPIE: Assessment, Diagnosis, Planning, Implementation, Evaluation.",
        ref: "Standar Asuhan Keperawatan PPNI (SDKI-SLKI-SIKI) & UU 17/2023",
      }),
      (c) => ({
        stem: `Dalam keselamatan pasien (Patient Safety) di ${c}, enam sasaran keselamatan pasien (SKP) yang wajib diterapkan tenaga kesehatan diawali dengan sasaran pertama yaitu...`,
        ans: "Mengidentifikasi pasien dengan benar menggunakan minimal dua identitas (nama lengkap dan tanggal lahir/nomor rekam medis).",
        wrongs: [
          "Mengidentifikasi pasien cukup berdasarkan nomor kamar atau nomor tempat tidur.",
          "Memberikan obat langsung tanpa konfirmasi nama pasien agar antrean cepat.",
          "Mengurangi pencucian tangan untuk menghemat waktu antar-pasien.",
          "Mendelegasikan seluruh verifikasi obat high-alert kepada keluarga pasien.",
        ],
        exp: "Sasaran Keselamatan Pasien (SKP) 1 mewajibkan identifikasi pasien secara akurat memakai minimal 2 identitas aktif (bukan nomor kamar/bed).",
        tip: "SKP 1 = Identifikasi benar (min. 2 identitas, JANGAN pakai nomor kamar!).",
        ref: "Permenkes Nomor 11 Tahun 2017 tentang Keselamatan Pasien",
      }),
    ],
  },

  "Pendidikan & Pedagogik": {
    tags: ["Pendidikan", "Dosen", "Pedagogik"],
    contexts: ["Kemendikdasmen", "Kemdiktisaintek", "Perguruan Tinggi Negeri", "LLDIKTI"],
    seeds: [
      (c) => ({
        stem: `Dalam penyelenggaraan pendidikan tinggi di lingkungan ${c === "Kemendikdasmen" ? "Kemdiktisaintek" : c} sesuai UU Nomor 12 Tahun 2012, kewajiban utama dosen yang dikenal sebagai Tridharma Perguruan Tinggi meliputi...`,
        ans: "Pendidikan dan pengajaran, penelitian, serta pengabdian kepada masyarakat.",
        wrongs: [
          "Pengajaran di kelas, manajemen keuangan kampus, dan pengadaan barang.",
          "Penelitian laboratorium, publikasi media sosial, dan promosi mahasiswa baru.",
          "Administrasi kepegawaian, akreditasi gedung, dan pelaporan pajak.",
          "Pengajaran daring, penyusunan jadwal ujian, dan pengawasan asrama.",
        ],
        exp: "Pasal 1 angka 9 UU 12/2012 menegaskan Tridharma Perguruan Tinggi terdiri dari pendidikan, penelitian, dan pengabdian kepada masyarakat.",
        tip: "Tridharma = Pendidikan + Penelitian + Pengabdian Masyarakat.",
        ref: "UU Nomor 12 Tahun 2012 tentang Pendidikan Tinggi",
      }),
      (c) => ({
        stem: `Pada implementasi Kurikulum Merdeka ${SEKOLAH[c] ?? `yang dibina ${c}`}, asesmen yang dilakukan di awal pembelajaran untuk memetakan kesiapan, minat, dan kebutuhan belajar peserta didik disebut...`,
        ans: "Asesmen diagnostik (asesmen awal pembelajaran) sebagai bagian dari asesmen formatif.",
        wrongs: [
          "Asesmen sumatif akhir jenjang untuk penentuan kelulusan.",
          "Evaluasi akreditasi sekolah oleh BAN-PDM.",
          "Penilaian kinerja kepala sekolah tahunan.",
          "Ujian standarisasi nasional berisiko tinggi.",
        ],
        exp: "Asesmen diagnostik/awal membantu pendidik merancang pembelajaran berdiferensiasi sesuai tingkat capaian peserta didik.",
        tip: "Diagnostik = awal (petakan kebutuhan); Formatif = selama proses (perbaikan); Sumatif = akhir (nilai/kelulusan).",
        ref: "Permendikbudristek tentang Standar Penilaian & Kurikulum Merdeka",
      }),
      (c) => ({
        stem: `Dalam taksonomi Bloom revisi Anderson & Krathwohl yang menjadi acuan penyusunan soal HOTS di ${c}, tiga level kognitif tertinggi (C4–C6) secara berurutan adalah...`,
        ans: "Menganalisis (C4), Mengevaluasi (C5), dan Mencipta (C6).",
        wrongs: [
          "Mengingat (C1), Memahami (C2), dan Menerapkan (C3).",
          "Memahami (C2), Menganalisis (C4), dan Menghafal (C1).",
          "Menerapkan (C3), Mengulang (C1), dan Meniru (C2).",
          "Mencipta (C6), Mengingat (C1), dan Mengevaluasi (C5).",
        ],
        exp: "Level kognitif HOTS dalam Taksonomi Bloom revisi meliputi C4 (Analyze), C5 (Evaluate), dan C6 (Create).",
        tip: "LOTS = C1–C3 (Ingat, Paham, Terapkan); HOTS = C4–C6 (Analisis, Evaluasi, Cipta).",
        ref: "Pedoman Penulisan Soal HOTS Kemendikdasmen",
      }),
    ],
  },

  "Auditor & Pengawasan (BPKP / BPK / Itjen)": {
    tags: ["Auditor", "BPKP", "BPK", "Itjen"],
    contexts: ["BPKP", "Badan Pemeriksa Keuangan (BPK)", "Inspektorat Jenderal", "APIP"],
    seeds: [
      (c) => ({
        stem: `Dalam sistem pengawasan keuangan negara di ${c}, perbedaan mendasar antara peran BPK dan BPKP/Inspektorat Jenderal (APIP) adalah...`,
        ans: "BPK merupakan auditor eksternal yang independen di luar eksekutif, sedangkan BPKP dan Itjen adalah Aparat Pengawasan Intern Pemerintah (APIP) di bawah eksekutif.",
        wrongs: [
          "BPK berada di bawah Menteri Keuangan, sedangkan BPKP berada di bawah DPR.",
          "BPK hanya memeriksa BUMN, sedangkan BPKP hanya memeriksa desa.",
          "BPK menerbitkan opini WTP secara internal, sedangkan Itjen melapor langsung ke MPR.",
          "Keduanya memiliki kewenangan penuntutan pidana yang sama dengan kejaksaan.",
        ],
        exp: "Berdasarkan UUD 1945 dan UU 15/2006, BPK adalah lembaga tinggi negara pemeriksa eksternal yang bebas dan mandiri, sedangkan BPKP/Itjen merupakan pengawas internal (APIP) berdasarkan PP 60/2008.",
        tip: "BPK = Auditor Eksternal (opini LKPP/LKPD); BPKP/Itjen = APIP (Auditor Internal).",
        ref: "UU Nomor 15 Tahun 2006 tentang BPK & PP Nomor 60 Tahun 2008 tentang SPIP",
      }),
      (c) => ({
        stem: `Berdasarkan PP Nomor 60 Tahun 2008 tentang Sistem Pengendalian Intern Pemerintah (SPIP) yang diaudit ${c}, lima unsur utama SPIP meliputi...`,
        ans: "Lingkungan Pengendalian, Penilaian Risiko, Kegiatan Pengendalian, Informasi dan Komunikasi, serta Pemantauan Pengendalian Intern.",
        wrongs: [
          "Perencanaan, Penganggaran, Pelaksanaan, Pelaporan, dan Penghapusan Aset.",
          "Rekrutmen, Pelatihan, Promosi, Mutasi, dan Pensiun Pegawai.",
          "Penerimaan Pajak, Belanja Modal, Pembiayaan Utang, dan Transfer Daerah.",
          "Inspeksi Mendadak, Sanksi Pidana, Penyitaan, dan Lelang Aset.",
        ],
        exp: "Pasal 3 ayat (1) PP 60/2008 mengadopsi kerangka COSO dengan 5 unsur SPIP: Lingkungan Pengendalian, Penilaian Risiko, Kegiatan Pengendalian, Informasi & Komunikasi, dan Pemantauan.",
        tip: "5 Unsur SPIP (COSO): Lingkungan, Risiko, Kegiatan, Info-Komunikasi, Pemantauan.",
        ref: "PP Nomor 60 Tahun 2008 tentang SPIP",
      }),
      (c) => ({
        stem: `Dalam audit keuangan sektor publik oleh ${c} sesuai SPKN, opini yang diberikan ketika laporan keuangan disajikan secara wajar dalam semua hal yang material sesuai SAP, kecuali untuk dampak satu pos tertentu yang material namun tidak pervasif, disebut...`,
        ans: "Wajar Dengan Pengecualian (WDP / Qualified Opinion).",
        wrongs: [
          "Wajar Tanpa Pengecualian (WTP / Unqualified Opinion).",
          "Tidak Wajar (TW / Adverse Opinion).",
          "Tidak Menyatakan Pendapat (TMP / Disclaimer of Opinion).",
          "Opini Kepatuhan Bersyarat.",
        ],
        exp: "Empat jenis opini audit: WTP (wajar semua hal material), WDP (material tapi tidak pervasif), Tidak Wajar (material & pervasif), dan TMP (pembatasan lingkup material & pervasif).",
        tip: "Material + TIDAK pervasif → WDP; Material + PERVASIF → Tidak Wajar (salah saji) atau TMP (bukti dibatasi).",
        ref: "Standar Pemeriksaan Keuangan Negara (SPKN) BPK RI",
      }),
      (c) => ({
        stem: `Saat auditor ${c} menyusun temuan hasil pemeriksaan yang kuat dan dapat ditindaklanjuti, empat atribut wajib temuan audit (4C + Rekomendasi) terdiri atas...`,
        ans: "Kondisi (Condition), Kriteria (Criteria), Sebab (Cause), dan Akibat (Effect/Consequence).",
        wrongs: [
          "Anggaran, Jadwal, Nama Pejabat, dan Foto Lokasi.",
          "Opini Pribadi, Rumor, Dugaan Awal, dan Sanksi.",
          "Input, Proses, Output, dan Outcome.",
          "Debet, Kredit, Saldo Awal, dan Saldo Akhir.",
        ],
        exp: "Struktur temuan audit baku: Kondisi (fakta lapangan), Kriteria (aturan seharusnya), Sebab (akar penyimpangan), Akibat (dampak/kerugian), lalu diikuti Rekomendasi.",
        tip: "Atribut temuan audit = Kondisi, Kriteria, Sebab, Akibat + Rekomendasi.",
        ref: "Standar Audit Intern Pemerintah Indonesia (SAIPI) AAIPI",
      }),
    ],
  },

  "Pertanian, Pangan & Penyuluhan": {
    tags: ["Pertanian", "Pangan", "Kementan"],
    contexts: ["Kementerian Pertanian", "Balai Penyuluhan Pertanian", "Karantina Pertanian", "Dinas Ketahanan Pangan"],
    seeds: [
      (c) => ({
        stem: `Berdasarkan UU Nomor 18 Tahun 2012 tentang Pangan yang dipedomani ${c}, perbedaan mendasar antara 'Kedaulatan Pangan' dan 'Kemandirian Pangan' adalah...`,
        ans: "Kedaulatan Pangan adalah hak negara dan bangsa menentukan kebijakan pangan secara mandiri, sedangkan Kemandirian Pangan adalah kemampuan memproduksi pangan beraneka ragam dari dalam negeri.",
        wrongs: [
          "Kedaulatan Pangan berarti melarang seluruh ekspor komoditas, sedangkan Kemandirian Pangan mewajibkan impor.",
          "Keduanya hanya berlaku untuk komoditas beras tanpa mencakup hortikultura dan peternakan.",
          "Kemandirian Pangan ditentukan oleh organisasi perdagangan internasional.",
          "Kedaulatan Pangan hanya menjadi kewenangan pemerintah kabupaten/kota.",
        ],
        exp: "Pasal 1 UU 18/2012 membedakan Kedaulatan Pangan (hak menentukan kebijakan secara mandiri), Kemandirian Pangan (kemampuan produksi dalam negeri), dan Ketahanan Pangan (terpenuhinya pangan merata dan terjangkau).",
        tip: "Kedaulatan = hak kebijakan mandiri; Kemandirian = mampu produksi sendiri; Ketahanan = cukup, aman, terjangkau.",
        ref: "UU Nomor 18 Tahun 2012 tentang Pangan",
      }),
      (c) => ({
        stem: `Dalam prinsip Pengendalian Hama Terpadu (PHT) yang diterapkan penyuluh dan POPT di ${c}, penggunaan pestisida kimia sintetik diposisikan sebagai...`,
        ans: "Alternatif terakhir apabila populasi hama telah melampaui ambang ekonomi dan pengendalian hayati/mekanis tidak mencukupi.",
        wrongs: [
          "Langkah pencegahan utama yang wajib disemprotkan setiap minggu meski tanpa hama.",
          "Satu-satunya cara yang diakui dalam pertanian berkelanjutan.",
          "Pengganti penuh pemupukan berimbang dan rotasi tanaman.",
          "Tindakan bebas dosis tanpa memperhatikan musuh alami hama.",
        ],
        exp: "PHT mengutamakan budidaya tanaman sehat, pelestarian musuh alami, pemantauan rutin, dan menempatkan pestisida kimia sebagai opsi terakhir secara bijaksana (6 Tepat).",
        tip: "Prinsip PHT: budidaya sehat + musuh alami dulu; pestisida kimia = jalan terakhir.",
        ref: "UU Nomor 22 Tahun 2019 tentang Sistem Budidaya Pertanian Berkelanjutan",
      }),
      (c) => ({
        stem: `Pada pemupukan berimbang tanaman pangan yang disosialisasikan ${c}, tiga unsur hara makro primer yang paling banyak dibutuhkan tanaman untuk pertumbuhan vegetatif, perakaran, dan pembuahan adalah...`,
        ans: "Nitrogen (N), Fosfor (P), dan Kalium (K).",
        wrongs: [
          "Besi (Fe), Seng (Zn), dan Boron (B).",
          "Natrium (Na), Klorin (Cl), dan Silikon (Si).",
          "Timbal (Pb), Merkuri (Hg), dan Kadmium (Cd).",
          "Helium (He), Neon (Ne), dan Argon (Ar).",
        ],
        exp: "Unsur hara makro primer adalah N (pertumbuhan daun/vegetatif), P (akar & pembungaan), dan K (kualitas buah & ketahanan penyakit).",
        tip: "N = daun/vegetatif, P = akar/bunga, K = buah/ketahanan.",
        ref: "Pedoman Pemupukan Berimbang Kementerian Pertanian",
      }),
    ],
  },

  "Kelautan, Perikanan & Pengawasan SDKP": {
    tags: ["Kelautan", "Perikanan", "KKP"],
    contexts: ["Kementerian Kelautan dan Perikanan (KKP)", "Ditjen PSDKP", "Pelabuhan Perikanan", "Balai Perikanan Budidaya"],
    seeds: [
      (c) => ({
        stem: `Dalam kebijakan Ekonomi Biru yang dijalankan ${c} sesuai PP Nomor 11 Tahun 2023 tentang Penangkapan Ikan Terukur (PIT), tujuan utama penerapan sistem kuota penangkapan berbasis zona adalah...`,
        ans: "Menjaga keberlanjutan stok sumber daya ikan sekaligus meningkatkan pertumbuhan ekonomi kelautan dan kesejahteraan nelayan secara adil.",
        wrongs: [
          "Membuka penangkapan ikan tanpa batas kuota bagi seluruh kapal asing.",
          "Menghentikan seluruh aktivitas nelayan kecil di perairan pantai Indonesia.",
          "Menghapus kewajiban pelaporan hasil tangkapan di pelabuhan pangkalan.",
          "Memusatkan seluruh hasil perikanan hanya untuk ekspor bahan mentah.",
        ],
        exp: "PP 11/2023 mengatur Penangkapan Ikan Terukur (PIT) berbasis kuota industri, nelayan lokal, dan non-komersial agar pemanfaatan ikan tetap di bawah batas lestari (MSY).",
        tip: "5 Program Ekonomi Biru KKP: perluasan konservasi, PIT berbasis kuota, budidaya berkelanjutan, pengawasan pesisir, bulan cinta laut.",
        ref: "PP Nomor 11 Tahun 2023 tentang Penangkapan Ikan Terukur",
      }),
      (c) => ({
        stem: `Dalam operasi pengawasan sumber daya kelautan dan perikanan di ${c}, istilah IUU Fishing yang menjadi fokus pemberantasan KKP merupakan singkatan dari...`,
        ans: "Illegal, Unreported, and Unregulated Fishing (penangkapan ikan ilegal, tidak dilaporkan, dan tidak diatur).",
        wrongs: [
          "International, Unlimited, and Universal Fishing.",
          "Industrial, Urban, and Underwater Fishing.",
          "Internal, Unlicensed, and Unregistered Farming.",
          "Integrated, Unified, and Upgraded Fisheries.",
        ],
        exp: "IUU Fishing merusak ekosistem laut dan merugikan negara secara ekonomi; diberantas melalui pengawasan kapal (VMS), patroli PSDKP, dan penegakan hukum UU Perikanan.",
        tip: "IUU = Illegal (melanggar hukum), Unreported (tidak lapor), Unregulated (tidak diatur).",
        ref: "UU Nomor 31 Tahun 2004 jo. UU Nomor 45 Tahun 2009 tentang Perikanan",
      }),
      (c) => ({
        stem: `Dalam manajemen kualitas air budidaya perikanan di ${c}, parameter kunci yang secara langsung menentukan ketersediaan oksigen bagi respirasi ikan di kolam/tambak adalah...`,
        ans: "Dissolved Oxygen (DO / oksigen terlarut) serta keseimbangan pH, suhu, dan amonia.",
        wrongs: [
          "Warna dasar kolam dan ketinggian pagar pengaman.",
          "Jarak kolam dari jalan raya utama saja.",
          "Jumlah lampu penerangan di pos jaga tambak.",
          "Berat kosong kemasan pakan sebelum dibuka.",
        ],
        exp: "Oksigen terlarut (DO), pH (umumnya 6,5–8,5), suhu, salinitas, dan kadar amonia (NH3) adalah parameter kualitas air vital yang menentukan tingkat kelangsungan hidup (survival rate) ikan/udang.",
        tip: "Parameter kualitas air budidaya: DO tinggi, amonia rendah, pH & suhu stabil.",
        ref: "Standar Cara Budidaya Ikan yang Baik (CBIB) KKP",
      }),
    ],
  },

  "Arsiparis, Pengadministrasi & Pranata Humas": {
    tags: ["Arsiparis", "Pranata Humas", "Pengadministrasi"],
    contexts: ["Biro Umum & Arsip", "Biro Humas Kementerian", "Unit Kearsipan", "Sekretariat Jenderal"],
    seeds: [
      (c) => ({
        stem: `Berdasarkan UU Nomor 43 Tahun 2009 tentang Kearsipan yang dipedomani Arsiparis di ${c}, arsip yang frekuensi penggunaannya tinggi dan/atau terus menerus dalam pelaksanaan kegiatan sehari-hari disebut...`,
        ans: "Arsip Aktif (bagian dari Arsip Dinamis).",
        wrongs: [
          "Arsip Statis yang disimpan permanen di ANRI.",
          "Arsip Inaktif yang sudah dipindahkan ke pusat arsip.",
          "Arsip Musnah yang telah habis masa retensinya.",
          "Arsip Terbuka yang dipublikasikan di papan pengumuman.",
        ],
        exp: "UU 43/2009 membagi arsip dinamis menjadi Arsip Vital, Arsip Aktif (frekuensi pakai tinggi), dan Arsip Inaktif (frekuensi pakai menurun). Arsip bernilai guna kesejarahan menjadi Arsip Statis.",
        tip: "Aktif = sering dipakai; Inaktif = jarang dipakai; Vital = syarat keberlangsungan organisasi; Statis = nilai sejarah permanen.",
        ref: "UU Nomor 43 Tahun 2009 tentang Kearsipan",
      }),
      (c) => ({
        stem: `Dalam penyusutan arsip di ${c}, instrumen resmi yang memuat jangka waktu penyimpanan dan keterangan nasib akhir arsip (musnah, permanen, atau dinilai kembali) disebut...`,
        ans: "Jadwal Retensi Arsip (JRA).",
        wrongs: [
          "Buku Agenda Surat Keluar.",
          "Daftar Hadir Rapat Bulanan.",
          "Katalog Perpustakaan Instansi.",
          "Lembar Disposisi Pimpinan.",
        ],
        exp: "JRA adalah daftar yang berisi sekurang-kurangnya jangka waktu penyimpanan atau retensi, jenis arsip, dan keterangan yang berisi rekomendasi penetapan suatu jenis arsip dimusnahkan, dinilai kembali, atau dipermanenkan.",
        tip: "4 Instrumen Kearsipan: Tata Naskah Dinas, Klasifikasi Arsip, JRA, dan SKKAD.",
        ref: "UU Nomor 43 Tahun 2009 & Aplikasi SRIKANDI ANRI",
      }),
      (c) => ({
        stem: `Berdasarkan UU Nomor 14 Tahun 2008 tentang Keterbukaan Informasi Publik (UU KIP) yang menjadi acuan Pranata Humas & PPID di ${c}, informasi mengenai bencana alam, wabah, atau gangguan layanan vital yang dapat mengancam hajat hidup orang banyak wajib diklasifikasikan sebagai...`,
        ans: "Informasi yang Wajib Diumumkan Secara Serta Merta.",
        wrongs: [
          "Informasi yang Dikecualikan secara permanen.",
          "Informasi Berkala yang baru diumumkan 6 bulan sekali.",
          "Informasi Internal yang hanya dibagikan ke pejabat eselon I.",
          "Informasi Rahasia Negara yang dilarang diakses publik.",
        ],
        exp: "Pasal 10 UU 14/2008 mewajibkan Badan Publik mengumumkan secara serta merta informasi yang dapat mengancam hajat hidup orang banyak dan ketertiban umum.",
        tip: "Kategori UU KIP: Berkala (rutin), Serta Merta (darurat/mengancam hajat hidup), Setiap Saat (tersedia), Dikecualikan (uji konsekuensi).",
        ref: "UU Nomor 14 Tahun 2008 tentang Keterbukaan Informasi Publik",
      }),
      (c) => ({
        stem: `Dalam manajemen krisis komunikasi publik oleh Pranata Humas di ${c}, prinsip utama penyampaian siaran pers resmi saat terjadi isu negatif adalah...`,
        ans: "Cepat, akurat berbasis data terverifikasi, empatik terhadap publik terdampak, serta konsisten melalui satu pintu juru bicara (one gate policy).",
        wrongs: [
          "Menutup seluruh saluran komunikasi hingga berita hilang sendiri.",
          "Menyalahkan pihak lain secara emosional sebelum verifikasi fakta.",
          "Membiarkan setiap pegawai memberi keterangan berbeda-beda di media sosial.",
          "Menunda klarifikasi selama berminggu-minggu tanpa penjelasan awal.",
        ],
        exp: "Komunikasi krisis pemerintah mengutamakan kecepatan, transparansi fakta, empati, dan kesatuan pesan melalui juru bicara resmi/PPID.",
        tip: "Krisis Humas = Cepat + Akurat + Empati + Satu Pintu (One Gate).",
        ref: "PermenPAN-RB tentang Jabatan Fungsional Pranata Humas",
      }),
    ],
  },
};

/* =========================================================================
 * BUILDER: Generate Exact Questions Needed to Reach 1,450 Unique SKB Questions
 * ========================================================================= */

const rng = mulberry32(2026121977);
const existingSkb = JSON.parse(fs.readFileSync(path.join(BANK_DIR, "skb.json"), "utf8")).filter((q) => Number(q.id.slice(-3)) <= 240);
let idCounter = 241;
const nextId = () => `q-skb-${String(idCounter++).padStart(4, "0")}`;

const allNewSkb = [];

function generateForSubtopic(subTopic, countNeeded) {
  const domain = DOMAIN_BANKS[subTopic];
  if (!domain) throw new Error(`Missing domain bank for ${subTopic}`);
  const created = [];
  const umumCount = Math.round(countNeeded * 0.3); // 30% Kemampuan Umum
  const khususCount = countNeeded - umumCount; // 70% Kemampuan Khusus

  // 30% Kemampuan Umum
  for (let i = 0; i < umumCount; i++) {
    const ctx = domain.contexts[i % domain.contexts.length];
    const tpl = UMUM_BANK[i % UMUM_BANK.length](ctx);
    const diff = i % 3 === 0 ? "EASY" : "MEDIUM";
    created.push({
      id: nextId(),
      examType: "SKB",
      category: "SKB",
      subTopic,
      difficulty: diff,
      stem: tpl.stem,
      imageUrl: null,
      options: shuffleOptions([{ text: tpl.ans, score: 5 }, ...tpl.wrongs.map((w) => ({ text: w, score: 0 }))], rng),
      explanation: tpl.exp,
      quickTip: tpl.tip,
      reference: tpl.ref,
      skbTags: [...domain.tags, "Kemampuan Umum"],
      status: "PUBLISHED",
    });
  }

  // 70% Kemampuan Khusus
  for (let i = 0; i < khususCount; i++) {
    const ctx = domain.contexts[i % domain.contexts.length];
    const tpl = domain.seeds[i % domain.seeds.length](ctx);
    const diff = i % 5 === 0 ? "EASY" : i % 5 >= 3 ? "HOTS" : "MEDIUM";
    created.push({
      id: nextId(),
      examType: "SKB",
      category: "SKB",
      subTopic,
      difficulty: diff,
      stem: tpl.stem,
      imageUrl: null,
      options: shuffleOptions([{ text: tpl.ans, score: 5 }, ...tpl.wrongs.map((w) => ({ text: w, score: 0 }))], rng),
      explanation: tpl.exp,
      quickTip: tpl.tip,
      reference: tpl.ref,
      skbTags: [...domain.tags, "Kemampuan Khusus"],
      status: "PUBLISHED",
    });
  }

  allNewSkb.push(...created);
  return created;
}

// Group existing 240 SKB questions by subTopic (each of the 8 legacy subtopics has 30 Qs)
const existingBySub = new Map();
for (const q of existingSkb) {
  existingBySub.set(q.subTopic, [...(existingBySub.get(q.subTopic) || []), q]);
}

// Target pools per subTopic so ZERO overlap across ALL 15 SKB packages!
// 1. Diagnostik Lintas Rumpun (FREE #01, 50 soal): takes 4 Qs from 12 subtopics + 2 from Kebijakan = 50 unique Qs!
// 2. Gratis #02 Kebijakan (100 soal) -> needs 102 total (2 for Diagnostik + 100 for pkg)
// 3. Gratis #03 Kehutanan (100 soal) + Paid #05 Kehutanan HOTS (100 soal) -> needs 204 total (30 old + 174 new)
// 4. Each of the other 7 legacy subtopics (100 soal each + 4 for Diagnostik = 104 -> 30 old + 74 new each)
// 5. Each of the 4 new paid subtopics (100 soal each + 4 for Diagnostik = 104 new each)

const pools = new Map();
const subTopics = Object.keys(DOMAIN_BANKS);
for (const sub of subTopics) {
  const old = existingBySub.get(sub) || [];
  let targetTotal = 104;
  if (sub === "Penelaah Teknis Kebijakan & Administrasi Publik") targetTotal = 106; // 6 for Diagnostik + 100 for Gratis #02
  if (sub === "Kehutanan & Lingkungan") targetTotal = 204; // 4 for Diagnostik + 100 Gratis #03 + 100 Paid #05
  const needNew = Math.max(0, targetTotal - old.length);
  const created = generateForSubtopic(sub, needNew);
  pools.set(sub, [...old, ...created]);
}

// Reserve 50 unique Qs for Diagnostik Lintas Rumpun (FREE #01)
const diagIds = [];
for (const sub of subTopics) {
  const take = sub === "Penelaah Teknis Kebijakan & Administrasi Publik" ? 6 : 4;
  const arr = pools.get(sub);
  // Take from front (mix of easy/medium) and remove from pool so zero overlap!
  const picked = arr.splice(0, take);
  diagIds.push(...picked.map((q) => q.id));
}
// Make sure diagIds is exactly 50 (12*4 + 6 = 54 -> trim 4 extras from pools back)
while (diagIds.length > 50) {
  const extraId = diagIds.pop();
  // put back not needed since each pkg slices exact 100
  void extraId;
}

const take100 = (sub) => {
  const arr = pools.get(sub);
  if (!arr || arr.length < 100) throw new Error(`Pool ${sub} has only ${arr?.length}`);
  const picked = arr.splice(0, 100);
  // Sort: Kemampuan Umum first (EASY -> MEDIUM), then Kemampuan Khusus (EASY -> MEDIUM -> HOTS)
  const diffRank = { EASY: 0, MEDIUM: 1, HOTS: 2 };
  picked.sort((a, b) => {
    const aUmum = (a.skbTags || []).includes("Kemampuan Umum") ? 0 : 1;
    const bUmum = (b.skbTags || []).includes("Kemampuan Umum") ? 0 : 1;
    if (aUmum !== bUmum) return aUmum - bUmum;
    return (diffRank[a.difficulty] ?? 1) - (diffRank[b.difficulty] ?? 1) || a.id.localeCompare(b.id);
  });
  return picked.map((q) => q.id);
};

const SKB_PACKAGES = [
  // === 3 PAKET SKB GRATIS ===
  {
    id: "pkg-skb-rumpun-populer",
    slug: "skb-2026-rumpun-populer",
    title: "SKB Gratis #01 — Diagnostik Lintas Rumpun",
    description: "Simulasi diagnostik 50 soal SKB gratis lintas 13 rumpun jabatan CPNS 2026 untuk mengukur kesiapan awal sebelum masuk paket penuh 100 soal.",
    examType: "SKB",
    durationMinutes: 45,
    isFree: true,
    isScheduled: false,
    status: "PUBLISHED",
    questionIds: diagIds,
  },
  {
    id: "pkg-skb-gratis-kebijakan",
    slug: "skb-2026-gratis-penelaah-kebijakan",
    title: "SKB Gratis #02 — Penelaah Teknis Kebijakan & Administrasi Publik",
    description: "Simulasi penuh standar CAT BKN (100 soal · 90 menit: 30% Kemampuan Umum + 70% Teknis Kebijakan, SOP AP, SAKIP & Tata Naskah) untuk formasi lintas jurusan terbanyak 2026.",
    examType: "SKB",
    durationMinutes: 90,
    isFree: true,
    isScheduled: false,
    status: "PUBLISHED",
    questionIds: take100("Penelaah Teknis Kebijakan & Administrasi Publik"),
  },
  {
    id: "pkg-skb-gratis-kehutanan",
    slug: "skb-2026-gratis-kehutanan-polhut",
    title: "SKB Gratis #03 — Kehutanan, Polhut & Lingkungan",
    description: "Simulasi penuh standar CAT BKN (100 soal · 90 menit) khusus pelamar Kementerian Kehutanan (Polhut, Manggala Agni, PEH & Penyuluh) sesuai UU 41/1999 & UU P3H.",
    examType: "SKB",
    durationMinutes: 90,
    isFree: true,
    isScheduled: false,
    status: "PUBLISHED",
    questionIds: take100("Kehutanan & Lingkungan"),
  },
  // === 12 PAKET SKB BERBAYAR (SEMUA 100 SOAL · 90 MENIT STANDAR BKN) ===
  {
    id: "pkg-skb-hukum",
    slug: "skb-2026-hukum",
    title: "SKB #01 — Hukum, PUU & Peradilan",
    description: "Full 100 soal · 90 menit standar CAT BKN (Kemenkum, KemenHAM, MA, Kejaksaan): asas PUU, KUHP Baru UU 1/2023, HAM, dan hukum acara.",
    examType: "SKB",
    durationMinutes: 90,
    isFree: false,
    isScheduled: false,
    status: "PUBLISHED",
    questionIds: take100("Hukum & Peraturan Perundang-undangan"),
  },
  {
    id: "pkg-skb-keuangan",
    slug: "skb-2026-keuangan",
    title: "SKB #02 — Keuangan Negara, APBN & Perpajakan",
    description: "Full 100 soal · 90 menit standar CAT BKN (Kemenkeu & Analis APBN): UU 17/2003, perbendaharaan, SAP Akrual PP 71/2010, dan UU HPP.",
    examType: "SKB",
    durationMinutes: 90,
    isFree: false,
    isScheduled: false,
    status: "PUBLISHED",
    questionIds: take100("Keuangan Negara & APBN"),
  },
  {
    id: "pkg-skb-statistika",
    slug: "skb-2026-statistika",
    title: "SKB #03 — Statistika, Sensus & Analisis Data",
    description: "Full 100 soal · 90 menit standar CAT BKN (BPS Statistisi): teknik sampling, Satu Data Indonesia, regresi/inferensia, dan analisis indikator makro.",
    examType: "SKB",
    durationMinutes: 90,
    isFree: false,
    isScheduled: false,
    status: "PUBLISHED",
    questionIds: take100("Statistika & Analisis Data"),
  },
  {
    id: "pkg-skb-ti-siber",
    slug: "skb-2026-ti-siber",
    title: "SKB #04 — TI, Pranata Komputer & Keamanan Siber",
    description: "Full 100 soal · 90 menit standar CAT BKN (BSSN, Pranata Komputer, Pengolah Data): UU PDP 27/2022, SPBE, OWASP, jaringan, dan basis data.",
    examType: "SKB",
    durationMinutes: 90,
    isFree: false,
    isScheduled: false,
    status: "PUBLISHED",
    questionIds: take100("Teknologi Informasi & Keamanan Siber"),
  },
  {
    id: "pkg-skb-kehutanan",
    slug: "skb-2026-kehutanan",
    title: "SKB #05 — Kehutanan, Polhut & Manggala Agni",
    description: "Full 100 soal · 90 menit campuran mudah, sedang, dan HOTS untuk Kementerian Kehutanan: Dalkarhutla, patroli Polhut, konservasi KSDAE, dan Perhutanan Sosial.",
    examType: "SKB",
    durationMinutes: 90,
    isFree: false,
    isScheduled: false,
    status: "PUBLISHED",
    questionIds: take100("Kehutanan & Lingkungan"),
  },
  {
    id: "pkg-skb-imigrasi",
    slug: "skb-2026-imigrasi",
    title: "SKB #06 — Keimigrasian & Pemasyarakatan",
    description: "Full 100 soal · 90 menit standar CAT BKN (Kemenimipas): UU 6/2011 Keimigrasian, TAK/pengawasan orang asing, dan UU 22/2022 Pemasyarakatan.",
    examType: "SKB",
    durationMinutes: 90,
    isFree: false,
    isScheduled: false,
    status: "PUBLISHED",
    questionIds: take100("Keimigrasian & Pemasyarakatan"),
  },
  {
    id: "pkg-skb-kesehatan",
    slug: "skb-2026-kesehatan",
    title: "SKB #07 — Kesehatan, Keperawatan (Ners) & Medis Klinis",
    description: "Full 100 soal · 90 menit standar CAT BKN (Kemenkes, RSUP, Ners, Dokter): UU 17/2023 Kesehatan, 6 Pilar Transformasi, SDKI-SLKI-SIKI, dan Patient Safety.",
    examType: "SKB",
    durationMinutes: 90,
    isFree: false,
    isScheduled: false,
    status: "PUBLISHED",
    questionIds: take100("Kesehatan Masyarakat"),
  },
  {
    id: "pkg-skb-pendidikan",
    slug: "skb-2026-pendidikan",
    title: "SKB #08 — Pendidikan, Dosen & Pedagogik",
    description: "Full 100 soal · 90 menit standar CAT BKN (Kemendikdasmen & Kemdiktisaintek): Tridharma PT, Kurikulum Merdeka, asesmen diagnostik, dan pedagogik HOTS.",
    examType: "SKB",
    durationMinutes: 90,
    isFree: false,
    isScheduled: false,
    status: "PUBLISHED",
    questionIds: take100("Pendidikan & Pedagogik"),
  },
  {
    id: "pkg-skb-auditor",
    slug: "skb-2026-auditor-pengawasan",
    title: "SKB #09 — Auditor & Pengawasan (BPKP / BPK / Itjen)",
    description: "Full 100 soal · 90 menit standar CAT BKN (BPKP, BPK, Inspektorat Jenderal): SPIP PP 60/2008, SPKN, SAIPI, opini audit, dan penyusunan temuan 4C.",
    examType: "SKB",
    durationMinutes: 90,
    isFree: false,
    isScheduled: false,
    status: "PUBLISHED",
    questionIds: take100("Auditor & Pengawasan (BPKP / BPK / Itjen)"),
  },
  {
    id: "pkg-skb-pertanian",
    slug: "skb-2026-pertanian-pangan",
    title: "SKB #10 — Pertanian, Pangan & Penyuluhan",
    description: "Full 100 soal · 90 menit standar CAT BKN (Kementerian Pertanian): UU 18/2012 Pangan, budidaya berkelanjutan, PHT, pemupukan berimbang, dan penyuluhan.",
    examType: "SKB",
    durationMinutes: 90,
    isFree: false,
    isScheduled: false,
    status: "PUBLISHED",
    questionIds: take100("Pertanian, Pangan & Penyuluhan"),
  },
  {
    id: "pkg-skb-kelautan",
    slug: "skb-2026-kelautan-perikanan",
    title: "SKB #11 — Kelautan, Perikanan & Pengawasan SDKP",
    description: "Full 100 soal · 90 menit standar CAT BKN (KKP): Ekonomi Biru, Penangkapan Ikan Terukur PP 11/2023, pemberantasan IUU Fishing, dan CBIB budidaya.",
    examType: "SKB",
    durationMinutes: 90,
    isFree: false,
    isScheduled: false,
    status: "PUBLISHED",
    questionIds: take100("Kelautan, Perikanan & Pengawasan SDKP"),
  },
  {
    id: "pkg-skb-arsip-humas",
    slug: "skb-2026-arsiparis-humas",
    title: "SKB #12 — Arsiparis, Pengadministrasi & Pranata Humas",
    description: "Full 100 soal · 90 menit standar CAT BKN (lintas kementerian): UU 43/2009 Kearsipan, JRA & SRIKANDI, UU KIP 14/2008, dan komunikasi krisis humas.",
    examType: "SKB",
    durationMinutes: 90,
    isFree: false,
    isScheduled: false,
    status: "PUBLISHED",
    questionIds: take100("Arsiparis, Pengadministrasi & Pranata Humas"),
  },
];

// Keep only SKB questions that are actually used (clean & zero orphans) -> total 1,450 unique SKB questions!
const combinedSkb = [...existingSkb, ...allNewSkb];
const usedSkbIds = new Set(SKB_PACKAGES.flatMap((p) => p.questionIds));
const finalSkb = combinedSkb.filter((q) => usedSkbIds.has(q.id));

// Split cleanly into 3 modular files: skb.json, skb-2.json, skb-3.json
const chunk1 = finalSkb.slice(0, 500);
const chunk2 = finalSkb.slice(500, 1000);
const chunk3 = finalSkb.slice(1000);

fs.writeFileSync(path.join(BANK_DIR, "skb.json"), JSON.stringify(chunk1, null, 2) + "\n");
fs.writeFileSync(path.join(BANK_DIR, "skb-2.json"), JSON.stringify(chunk2, null, 2) + "\n");
fs.writeFileSync(path.join(BANK_DIR, "skb-3.json"), JSON.stringify(chunk3, null, 2) + "\n");

// Update packages.json (preserve all SKD packages untouched, replace SKB packages with our 15 upgraded BKN-standard SKB packages)
const pkgPath = path.join(BANK_DIR, "packages.json");
const currentPkgs = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
const skdPkgs = currentPkgs.filter((p) => p.examType !== "SKB");
const updatedPkgs = [...skdPkgs, ...SKB_PACKAGES];
fs.writeFileSync(pkgPath, JSON.stringify(updatedPkgs, null, 2) + "\n");

// Verify zero duplicates across all SKB packages
const seen = new Set();
let dupCount = 0;
for (const p of SKB_PACKAGES) {
  for (const id of p.questionIds) {
    if (seen.has(id)) dupCount++;
    seen.add(id);
  }
}

console.log(`SKB Bank generated: ${finalSkb.length} unique questions across 3 files (${chunk1.length} + ${chunk2.length} + ${chunk3.length})`);
console.log(`SKB Packages: ${SKB_PACKAGES.length} (${SKB_PACKAGES.filter((p) => p.isFree).length} Gratis + ${SKB_PACKAGES.filter((p) => !p.isFree).length} Premium) | Duplicates across SKB pkgs: ${dupCount}`);
console.log(`Total ALL Packages (SKD + SKB): ${updatedPkgs.length} (${updatedPkgs.filter((p) => p.isFree).length} Gratis, ${updatedPkgs.filter((p) => !p.isFree).length} Premium)`);
