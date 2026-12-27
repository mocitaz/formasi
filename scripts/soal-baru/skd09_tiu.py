"""35 soal TIU untuk SKD #09. Kunci numerik dan analitis dihitung di sini, bukan ditulis dari ingatan."""
from fractions import Fraction as F
from itertools import combinations, permutations

I, S, T = "Verbal — Penalaran Induktif", "Verbal — Silogisme", "Verbal — Analitis"
H, D, K, C = "Numerik — Berhitung & Pecahan", "Numerik — Deret Angka", "Numerik — Perbandingan Kuantitatif", "Numerik — Soal Cerita"

# ---------- pemeriksaan analitis ----------
# T1: lima pegawai duduk sebaris, kursi 1-5 dari kiri
t1 = [p for p in permutations("ABCDE")
      if p.index("C") == 2 and abs(p.index("A") - p.index("B")) == 1 and p.index("D") < p.index("A") and p.index("E") != 4]
assert t1 and all(p.index("A") > 2 for p in t1)
assert {p[0] for p in t1} == {"D", "E"} and {p[4] for p in t1} == {"A", "B"}  # pengecoh memang tidak pasti
# T2: lima kegiatan Senin-Jumat
t2 = [p for p in permutations(["Audit", "Rapat", "Pelatihan", "Kunjungan", "Evaluasi"])
      if p.index("Rapat") == p.index("Audit") + 1 and p.index("Evaluasi") == 4 and p.index("Kunjungan") < p.index("Audit") and p.index("Pelatihan") not in (0, 1)]
assert t2 == [("Kunjungan", "Audit", "Rapat", "Pelatihan", "Evaluasi")], t2
# T3: memilih 3 dari 6 anggota tim
t3 = [set(c) for c in combinations("PQRSTU", 3)
      if not ("P" in c and "Q" in c) and ("R" not in c or "S" in c) and (("T" in c) != ("U" in c)) and "P" in c]
assert sorted("".join(sorted(x)) for x in t3) == ["PST", "PSU"], t3
# T4: empat bidang, empat lantai
t4 = [p for p in permutations(["Hukum", "Keuangan", "Umum", "Data"])
      if p.index("Hukum") > p.index("Keuangan") and abs(p.index("Umum") - p.index("Data")) > 1 and p.index("Data") != 0]
assert [p for p in t4 if p[3] == "Hukum"] == [("Umum", "Keuangan", "Data", "Hukum")]

# ---------- pemeriksaan induktif ----------
paspor = {2023: (400, 600, 410), 2024: (500, 750, 505), 2025: (600, 900, 610)}
assert all(F(jun, mei) == F(3, 2) and mei < jul < jun for mei, jun, jul in paspor.values()) and F(3, 2) * 700 == 1050
unit = [(1, 1, 1), (1, 0, 1), (0, 1, 0), (0, 0, -1), (1, 1, 1)]                      # (target, rapat, kinerja)
assert all((k > 0) == bool(t) for t, _, k in unit)                                   # naik persis saat ada target
assert not all((k > 0) == bool(r) for _, r, k in unit) and unit[2][2] != unit[3][2]  # rapat bukan penentu, tetapi ada kaitannya

# ---------- pemeriksaan numerik ----------
assert F(3, 4) + F(35, 100) - F(20, 100) == F(9, 10)
assert F(2**7 * 4**2, 8**3) == 4
assert sum(all(n % d for d in range(2, n)) for n in range(31, 60)) == 7 and len(range(35, 60, 5)) == 5
assert sum([90, 90, 90, 50]) == sum([90, 80, 80, 70]) == 320
assert abs(0.81**.5 + 5 * 0.027**(1/3) - 2.4) < 1e-9
assert 7**2 - 2 == 47
assert [100, 94, 85, 73, 58, 40] == [100 - sum(3 * i + 3 for i in range(1, n + 1)) for n in range(6)]
assert [1, 2, 6, 15, 31, 56] == [1 + sum(i*i for i in range(1, n + 1)) for n in range(6)]
assert F(15, 100) * 240 == F(24, 100) * 150 == 36
assert F(12 * 15, 10) - 12 == 6
kunjungan = {"Jan": 400, "Feb": 500, "Mar": 450, "Apr": 600, "Mei": 750}
assert F(kunjungan["Mei"] - kunjungan["Feb"], kunjungan["Feb"]) == F(1, 2)
layanan = [("KTP", 40, 15), ("Kartu keluarga", 30, 20), ("Akta lahir", 30, 30)]
assert F(sum(n * m for _, n, m in layanan), sum(n for _, n, _ in layanan)) == 21
isi = F(1, 6) + F(1, 4) - F(1, 12); assert isi == F(1, 3) and (1 - isi) / (F(1, 4) - F(1, 12)) + 1 == 5

TIU = [
(I, "EASY", "Perhatikan catatan empat kantor layanan berikut.\n(1) Kantor A memakai antrean daring, lalu waktu tunggu warga turun.\n(2) Kantor B memakai antrean daring, lalu waktu tunggu warga turun.\n(3) Kantor C tetap memakai antrean manual, dan waktu tunggunya tidak berubah.\n(4) Kantor D memakai antrean daring, lalu waktu tunggu warga turun.\n\nSimpulan yang paling mungkin benar adalah...",
 ["Antrean daring cenderung mempersingkat waktu tunggu.", "Semua kantor layanan akan beralih ke antrean daring.", "Antrean manual selalu membuat waktu tunggu bertambah.", "Waktu tunggu hanya dipengaruhi oleh jenis antrean.", "Warga lebih menyukai kantor yang antreannya daring."],
 "Tiga kantor yang memakai antrean daring mengalami penurunan waktu tunggu, sedangkan kantor yang tetap manual tidak berubah. Pola itu mendukung simpulan bahwa antrean daring cenderung mempersingkat waktu tunggu. Pilihan lain memakai kata \"semua\", \"selalu\", atau \"hanya\" tanpa bukti, atau membahas kesukaan warga yang tidak dicatat.",
 "Pilih simpulan yang sebatas pola datanya. Curigai kata \"selalu\", \"semua\", dan \"hanya\"."),
(I, "MEDIUM", "Sebuah perpustakaan daerah mencatat hal berikut selama tiga bulan.\n(1) Jumlah pengunjung turun sejak awal bulan kedua.\n(2) Peminjaman buku digital naik pada waktu yang sama.\n(3) Jumlah anggota aktif tidak berubah.\n(4) Jam buka dan koleksi buku cetak tetap sama.\n\nPenjelasan yang paling mungkin untuk seluruh catatan itu adalah...",
 ["Sebagian anggota beralih meminjam buku secara digital.", "Banyak anggota berhenti memakai layanan perpustakaan.", "Koleksi buku cetak berkurang sehingga pengunjung turun.", "Minat baca anggota menurun sejak awal bulan kedua.", "Jam layanan dipersingkat sehingga warga sulit datang."],
 "Peralihan ke buku digital menjelaskan semua catatan sekaligus: pengunjung turun, peminjaman digital naik, dan anggota aktif tetap. Anggota yang berhenti bertentangan dengan catatan (3), minat baca yang menurun tidak menjelaskan catatan (2), sedangkan dugaan tentang koleksi dan jam layanan dibantah catatan (4).",
 "Uji tiap penjelasan pada semua catatan. Coret begitu ada satu yang bertentangan."),
(I, "MEDIUM", "Jumlah permohonan paspor di sebuah kantor tercatat sebagai berikut.\n2023: Mei 400, Juni 600, Juli 410\n2024: Mei 500, Juni 750, Juli 505\n2025: Mei 600, Juni 900, Juli 610\n\nPada Mei 2026 tercatat 700 permohonan. Perkiraan yang paling mungkin untuk Juni dan Juli 2026 adalah...",
 ["Juni sekitar 1.050, lalu turun lagi pada Juli.", "Juni sekitar 1.050, lalu terus naik pada Juli.", "Juni sekitar 900, lalu turun lagi pada Juli.", "Juni sekitar 700, lalu mulai naik pada Juli.", "Juni sekitar 600, lalu naik lagi pada Juli."],
 "Setiap tahun angka Juni adalah 1,5 kali angka Mei, lalu Juli turun kembali mendekati angka Mei. Dengan Mei 2026 sebanyak 700, Juni diperkirakan 1,5 × 700 = 1.050 dan Juli turun lagi ke sekitar 700. Angka 900 hanya mengulang Juni 2025 tanpa memperhitungkan kenaikan tahunan.",
 "Cari pola yang berulang tiap tahun dulu, lalu terapkan pada angka terbaru."),
(I, "HOTS", "Lima unit kerja mencoba sistem kerja fleksibel dengan hasil berikut.\nUnit 1: ada target mingguan, ada rapat rutin, kinerja naik.\nUnit 2: ada target mingguan, tanpa rapat rutin, kinerja naik.\nUnit 3: tanpa target mingguan, ada rapat rutin, kinerja tetap.\nUnit 4: tanpa target mingguan, tanpa rapat rutin, kinerja turun.\nUnit 5: ada target mingguan, ada rapat rutin, kinerja naik.\n\nGeneralisasi yang paling didukung oleh hasil itu adalah...",
 ["Kenaikan kinerja lebih terkait dengan target mingguan daripada rapat rutin.", "Kenaikan kinerja lebih terkait dengan rapat rutin daripada target mingguan.", "Kinerja hanya naik jika target mingguan dan rapat rutin berjalan bersama.", "Rapat rutin sama sekali tidak ada kaitannya dengan kinerja unit kerja.", "Sistem kerja fleksibel menaikkan kinerja di semua unit yang mencobanya."],
 "Semua unit yang punya target mingguan kinerjanya naik, termasuk Unit 2 yang tanpa rapat rutin. Unit 3 punya rapat rutin, tetapi kinerjanya hanya tetap. Rapat rutin tidak bisa disebut tanpa kaitan: di antara unit tanpa target, kinerja unit yang punya rapat bertahan, sedangkan yang tanpa rapat turun.",
 "Bandingkan unit yang hanya berbeda pada satu hal, misalnya Unit 1 dengan Unit 2 dan Unit 3 dengan Unit 4."),

(S, "EASY", "Semua pegawai yang lulus uji kompetensi menerima sertifikat.\nRani tidak menerima sertifikat.\n\nSimpulan yang tepat adalah...",
 ["Rani tidak lulus uji kompetensi.", "Rani tidak mengikuti uji kompetensi.", "Rani bukan seorang pegawai.", "Semua pegawai menerima sertifikat.", "Rani akan mengulang uji kompetensi."],
 "Bentuknya modus tollens: jika lulus maka menerima sertifikat; tidak menerima sertifikat, maka tidak lulus. Rani bisa saja ikut ujian tetapi gagal, sehingga \"tidak mengikuti\" tidak dapat dipastikan.",
 "Jika P maka Q; bukan Q, maka bukan P."),
(S, "MEDIUM", "Semua arsip vital disimpan di ruang tahan api.\nSebagian dokumen kontrak adalah arsip vital.\n\nSimpulan yang tepat adalah...",
 ["Sebagian dokumen kontrak disimpan di ruang tahan api.", "Semua dokumen kontrak disimpan di ruang tahan api.", "Semua yang ada di ruang tahan api adalah arsip vital.", "Sebagian arsip vital tidak disimpan di ruang tahan api.", "Dokumen kontrak yang bukan arsip vital boleh dimusnahkan."],
 "Dokumen kontrak yang termasuk arsip vital pasti disimpan di ruang tahan api, sehingga simpulannya \"sebagian\". Ruang tahan api mungkin juga berisi barang selain arsip vital.",
 "Premis \"semua\" + \"sebagian\" menghasilkan simpulan \"sebagian\"."),
(S, "MEDIUM", "Jika hujan deras berlangsung semalam, permukaan sungai naik.\nJika permukaan sungai naik, jembatan ditutup.\nPagi ini jembatan tidak ditutup.\n\nSimpulan yang tepat adalah...",
 ["Hujan deras tidak berlangsung semalam.", "Permukaan sungai naik, tetapi tidak tinggi.", "Jembatan akan ditutup jika hujan turun lagi.", "Semalam hujan turun, tetapi hanya sebentar.", "Permukaan sungai turun sejak kemarin malam."],
 "Gabungan premisnya: hujan deras semalam menyebabkan jembatan ditutup. Karena jembatan tidak ditutup, sungai tidak naik dan hujan deras tidak berlangsung semalam. Pilihan lain menambah keterangan yang tidak ada di premis.",
 "Rangkai dulu P → Q → R, lalu tarik mundur dari bukan R."),
(S, "HOTS", "Tidak ada relawan yang menerima honor.\nSemua anggota tim survei menerima honor.\nSebagian mahasiswa adalah relawan.\n\nSimpulan yang pasti benar adalah...",
 ["Sebagian mahasiswa bukan anggota tim survei.", "Sebagian mahasiswa adalah anggota tim survei.", "Semua anggota tim survei adalah mahasiswa.", "Sebagian relawan adalah anggota tim survei.", "Semua mahasiswa yang bukan relawan menerima honor."],
 "Relawan tidak menerima honor, sedangkan semua anggota tim survei menerimanya, sehingga relawan pasti bukan anggota tim survei. Karena sebagian mahasiswa adalah relawan, sebagian mahasiswa itu pasti bukan anggota tim survei.",
 "Temukan dua kelompok yang tidak mungkin beririsan, lalu masukkan kelompok ketiga."),

(T, "EASY", "Lima pegawai, A, B, C, D, dan E, duduk sebaris di kursi 1 sampai 5 dari kiri ke kanan.\n(1) C duduk di kursi tengah.\n(2) A dan B duduk bersebelahan.\n(3) D duduk di sebelah kiri A.\n(4) E tidak duduk di kursi paling kanan.\n\nPernyataan yang pasti benar adalah...",
 ["A duduk di sebelah kanan C.", "B duduk di kursi paling kanan.", "D duduk di kursi paling kiri.", "E duduk di kursi kedua.", "A duduk di kursi keempat."],
 "C di kursi 3, sehingga A dan B menempati kursi 1–2 atau 4–5. Jika di 1–2, D harus di kiri A, padahal di sana hanya ada B. Jadi A dan B di kursi 4–5, di kanan C. Urutan A–B dan D–E masih bisa bertukar, sehingga pilihan lain tidak pasti.",
 "Uji dua kemungkinan pasangan yang berdampingan, lalu coret yang melanggar syarat."),
(T, "MEDIUM", "Lima kegiatan dijadwalkan dari Senin sampai Jumat, satu kegiatan setiap hari.\n(1) Rapat dilaksanakan tepat sehari setelah audit.\n(2) Evaluasi dilaksanakan pada hari Jumat.\n(3) Kunjungan dilaksanakan sebelum audit.\n(4) Pelatihan tidak dilaksanakan pada hari Senin maupun Selasa.\n\nKegiatan pada hari Kamis adalah...",
 ["Pelatihan", "Kunjungan", "Audit", "Rapat", "Evaluasi"],
 "Evaluasi mengisi Jumat. Pelatihan bukan Senin atau Selasa, dan urutan kunjungan–audit–rapat harus berjalan dengan audit–rapat berdampingan. Satu-satunya susunan: Senin kunjungan, Selasa audit, Rabu rapat, Kamis pelatihan, Jumat evaluasi.",
 "Isi yang pasti dulu, lalu tempatkan pasangan yang harus berdampingan."),
(T, "HOTS", "Tiga orang akan dipilih dari enam pegawai: P, Q, R, S, T, dan U.\n(1) P dan Q tidak boleh dipilih bersama.\n(2) Jika R dipilih, S juga harus dipilih.\n(3) Tepat satu orang di antara T dan U harus dipilih.\n\nJika P terpilih, pegawai yang pasti ikut terpilih adalah...",
 ["S", "Q", "R", "T", "U"],
 "P dan salah satu dari T atau U mengisi dua tempat, sehingga tersisa satu tempat. Q dilarang bersama P. R membutuhkan S sehingga perlu dua tempat. Yang tersisa hanya S. T atau U masih bisa saling menggantikan, jadi keduanya tidak pasti.",
 "Hitung sisa tempat, lalu coret yang membutuhkan tempat lebih banyak."),
(T, "MEDIUM", "Empat bidang, yaitu Hukum, Keuangan, Umum, dan Data, menempati lantai 1 sampai 4, satu bidang di tiap lantai.\n(1) Hukum berada di atas Keuangan.\n(2) Umum dan Data tidak berada di lantai yang berurutan.\n(3) Data tidak berada di lantai 1.\n\nJika Hukum berada di lantai 4, bidang yang berada di lantai 1 adalah...",
 ["Umum", "Data", "Keuangan", "Hukum", "Tidak dapat ditentukan"],
 "Lantai 1–3 diisi Keuangan, Umum, dan Data. Umum dan Data tidak boleh berurutan, jadi keduanya di lantai 1 dan 3 dengan Keuangan di lantai 2. Karena Data tidak boleh di lantai 1, Umum berada di lantai 1.",
 "Dua bidang yang tidak boleh berurutan pasti mengapit bidang ketiga."),

(H, "EASY", r"Nilai dari $\frac{3}{4} + 0{,}35 - 20\%$ adalah...", ["$0{,}90$", "$0{,}80$", "$0{,}95$", "$1{,}08$", "$1{,}30$"],
 r"Samakan bentuknya: $0{,}75 + 0{,}35 - 0{,}20 = 0{,}90$.", "Ubah semua ke desimal sebelum menghitung."),
(H, "MEDIUM", r"Nilai dari $\frac{2^7 \times 4^2}{8^3}$ adalah...", ["$4$", "$2$", "$8$", "$16$", "$32$"],
 r"Ubah semuanya ke bilangan pokok 2: $4^2 = 2^4$ dan $8^3 = 2^9$. Maka $2^{7+4-9} = 2^2 = 4$.", "Samakan bilangan pokoknya, lalu jumlahkan dan kurangkan pangkatnya."),
(H, "MEDIUM", r"Hasil dari $\sqrt{0{,}81} + 5 \times \sqrt[3]{0{,}027}$ adalah...", ["$2{,}4$", "$1{,}05$", "$1{,}2$", "$1{,}59$", "$5{,}9$"],
 r"$\sqrt{0{,}81} = 0{,}9$ dan $\sqrt[3]{0{,}027} = 0{,}3$. Maka $0{,}9 + 5 \times 0{,}3 = 0{,}9 + 1{,}5 = 2{,}4$.", "Akar pangkat tiga dari tiga angka desimal menghasilkan satu angka desimal."),
(H, "HOTS", r"Jika $x + \frac{1}{x} = 7$, nilai $x^2 + \frac{1}{x^2}$ adalah...", ["$47$", "$45$", "$49$", "$51$", "$14$"],
 r"Kuadratkan kedua ruas: $x^2 + 2 + \frac{1}{x^2} = 49$. Suku tengahnya selalu 2 karena $x \times \frac{1}{x} = 1$. Jadi $x^2 + \frac{1}{x^2} = 47$.", "Kuadratkan, lalu kurangi 2."),

(D, "EASY", "100, 94, 85, 73, 58, ...", ["40", "37", "43", "46", "49"], "Selisihnya −6, −9, −12, −15, lalu −18. Maka 58 − 18 = 40.", "Cek selisihnya dulu; di sini pengurangnya bertambah 3."),
(D, "MEDIUM", "3, 50, 6, 45, 12, 40, 24, ..., ...", ["35 dan 48", "48 dan 35", "35 dan 36", "36 dan 48", "30 dan 48"], "Ada dua larik berselang. Larik pertama 3, 6, 12, 24, 48 (dikali 2). Larik kedua 50, 45, 40, 35 (dikurangi 5). Suku berikutnya 35 lalu 48.", "Angka naik-turun bergantian menandakan dua larik."),
(D, "MEDIUM", "1, 2, 6, 15, 31, ...", ["56", "47", "52", "62", "67"], "Selisihnya 1, 4, 9, 16, yaitu bilangan kuadrat. Selisih berikutnya 25, sehingga 31 + 25 = 56.", "Kenali selisih 1, 4, 9, 16 sebagai bilangan kuadrat."),
(D, "HOTS", "4, 6, 12, 18, 36, 54, 108, ...", ["162", "126", "144", "180", "216"], "Polanya bergantian dikali 1,5 dan dikali 2: 4 → 6 → 12 → 18 → 36 → 54 → 108. Langkah berikutnya dikali 1,5, sehingga 108 × 1,5 = 162.", "Jika selisih tidak rapi, periksa hasil baginya."),

(K, "EASY", r"Diketahui:" + "\n" + r"$P = 15\%$ dari $240$" + "\n" + r"$Q = 24\%$ dari $150$" + "\n\nHubungan yang benar adalah...", ["$P = Q$", "$P > Q$", "$P < Q$", "$P = 2Q$", "Hubungan $P$ dan $Q$ tidak dapat ditentukan"],
 r"$P = 0{,}15 \times 240 = 36$ dan $Q = 0{,}24 \times 150 = 36$, sehingga $P = Q$.", r"$a\%$ dari $b$ sama dengan $b\%$ dari $a$: $24\% \times 150 = 150\% \times 24$."),
(K, "MEDIUM", "$P$ = banyak bilangan prima antara 30 dan 60\n$Q$ = banyak bilangan kelipatan 5 antara 30 dan 60\n\nHubungan yang benar adalah...", ["$P > Q$", "$P < Q$", "$P = Q$", "$P = 2Q$", "Hubungan $P$ dan $Q$ tidak dapat ditentukan"],
 "Bilangan prima antara 30 dan 60 adalah 31, 37, 41, 43, 47, 53, dan 59, sehingga $P = 7$. Kelipatan 5 di antaranya adalah 35, 40, 45, 50, dan 55, sehingga $Q = 5$. Maka $P > Q$.", "Daftar langsung bilangannya; kata \"antara\" tidak menghitung 30 dan 60."),
(K, "HOTS", "Rata-rata nilai empat peserta adalah 80, dan nilai tertinggi di antara mereka adalah 90.\n\n$P$ = nilai terendah di antara mereka\n$Q$ = 50\n\nHubungan yang benar adalah...", ["Hubungan $P$ dan $Q$ tidak dapat ditentukan", "$P > Q$", "$P < Q$", "$P = Q$", "$P = 2Q$"],
 "Jumlah nilainya 320. Jika tiga peserta mendapat 90, nilai terendah 320 − 270 = 50 sehingga $P = Q$. Jika nilainya 90, 80, 80, dan 70, maka $P > Q$. Karena keduanya mungkin, hubungannya tidak dapat ditentukan.", "Cari susunan paling ekstrem, lalu bandingkan dengan satu susunan biasa."),

(C, "EASY", "Pengarsipan dokumen dapat diselesaikan 12 petugas dalam 15 hari. Agar selesai dalam 10 hari dengan kecepatan kerja yang sama, jumlah petugas yang perlu ditambahkan adalah...", ["6 orang", "3 orang", "5 orang", "8 orang", "18 orang"],
 "Total pekerjaan 12 × 15 = 180 orang-hari. Untuk 10 hari dibutuhkan 180 : 10 = 18 orang, sehingga tambahannya 18 − 12 = 6 orang.", "Baca yang ditanya: tambahan, bukan jumlah seluruhnya."),
(C, "MEDIUM", "Perhatikan grafik jumlah pengunjung mal pelayanan publik berikut.\n\nPersentase kenaikan jumlah pengunjung dari Februari ke Mei adalah...", ["50%", "25%", "33%", "67%", "150%"],
 "Februari 500 orang dan Mei 750 orang. Kenaikannya 250 orang, sehingga 250 : 500 × 100% = 50%.", "Kenaikan dibagi nilai awal, bukan nilai akhir."),
(C, "MEDIUM", "Perhatikan tabel berikut.\n\nTabel: Layanan kependudukan dalam satu hari\n| Layanan | Jumlah pemohon | Waktu rata-rata per pemohon |\n| --- | --- | --- |\n| KTP | 40 orang | 15 menit |\n| Kartu keluarga | 30 orang | 20 menit |\n| Akta lahir | 30 orang | 30 menit |\n\nWaktu rata-rata per pemohon untuk ketiga layanan adalah...", ["21,0 menit", "19,5 menit", "20,5 menit", "21,7 menit", "22,5 menit"],
 "Rata-ratanya harus memperhitungkan jumlah pemohon: (40 × 15 + 30 × 20 + 30 × 30) : 100 = (600 + 600 + 900) : 100 = 21 menit. Menjumlahkan 15, 20, dan 30 lalu membagi 3 menghasilkan 21,7 dan itu keliru.", "Jumlah pemohon berbeda, jadi pakai rata-rata berbobot."),
(C, "HOTS", "Pompa A mengisi penuh sebuah tandon kosong dalam 6 jam dan pompa B dalam 4 jam. Kebocoran di dasar tandon dapat mengosongkannya dari keadaan penuh dalam 12 jam. Kedua pompa dinyalakan bersama saat tandon kosong. Setelah 1 jam, pompa A rusak dan berhenti. Dihitung dari awal, tandon penuh dalam waktu...", ["5 jam", "3 jam", "4 jam", "6 jam", "7 jam"],
 r"Pada jam pertama terisi $\frac{1}{6} + \frac{1}{4} - \frac{1}{12} = \frac{1}{3}$ bagian. Sisanya $\frac{2}{3}$ bagian diisi pompa B sambil bocor: $\frac{1}{4} - \frac{1}{12} = \frac{1}{6}$ bagian per jam, sehingga butuh 4 jam. Totalnya $1 + 4 = 5$ jam.", "Misalkan isi tandon 12 bagian: A +2, B +3, bocor −1 setiap jam."),
]
