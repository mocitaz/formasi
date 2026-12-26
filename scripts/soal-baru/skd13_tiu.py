"""27 soal teks TIU untuk SKD #13. Jawaban numerik dan analitis diperiksa ulang dengan assert."""
from fractions import Fraction as F
from itertools import permutations, product
from math import prod
from figural_skd13 import RATA, peserta

A, S, T = "Verbal — Analogi", "Verbal — Silogisme", "Verbal — Analitis"
H, D, K, C = "Numerik — Berhitung & Pecahan", "Numerik — Deret Angka", "Numerik — Perbandingan Kuantitatif", "Numerik — Soal Cerita"

# ---------- pemeriksaan analitis ----------
urut = [p for p in permutations("GHIJKL") if p.index("G") < p.index("H") and p.index("I") == p.index("H") + 1 and p.index("I") == p.index("L") + 2 and p.index("J") in (0, 5) and p.index("K") > p.index("I")]
assert len(urut) == 2 and all(p.index("I") - p.index("G") == 3 for p in urut)
for salah in (lambda p: p[0] == "J", lambda p: p[5] == "K", lambda p: p[1] == "L", lambda p: p[2] == "H"): assert not all(map(salah, urut))
pergi = [(k, n) for k in permutations(("Bogor", "Cirebon", "Demak")) for n in permutations(("bus", "kereta", "mobil"))   # urutan: Ani, Bimo, Citra
         if n[0] != "bus" and k[0] != "Demak" and n[k.index("Cirebon")] == "kereta" and n[1] == "mobil" and n[k.index("Demak")] != "mobil"]
assert pergi == [(("Cirebon", "Bogor", "Demak"), ("kereta", "mobil", "bus"))]
sandi = [p for p in permutations(range(1, 7), 3) if sum(p) == 11 and p[0] == 2 * p[2] and p[1] > p[0]]
assert sandi == [(4, 5, 2)]
def capai(awal, rute):
    lihat = {awal}
    while (baru := {b for a, b in rute if a in lihat} - lihat): lihat |= baru
    return lihat
rute = {("P", "Q"), ("Q", "R"), ("R", "P"), ("R", "S"), ("S", "T"), ("T", "Q")}
assert capai("Q", rute) == set("PQRST") and capai("Q", rute - {("R", "P")}) == set("QRST")

# ---------- pemeriksaan numerik ----------
assert F(35, 100) * 60 + F(4, 5) * 20 == 37
assert (F(1, 2) + F(1, 3)) / F(5, 12) == 2
assert pow(7, 2026, 10) == 9
assert prod(1 + F(1, i) for i in range(2, 30)) == 15
assert [5 - 4, 8 - 5, 17 - 8, 44 - 17, 125 - 44] == [1, 3, 9, 27, 81] and [2 * 3 + 1, 7 * 3 + 1, 22 * 3 + 1, 67 * 3 + 1] == [7, 22, 67, 202]
assert [n * n * (n + 1) for n in range(1, 7)] == [2, 12, 36, 80, 150, 252]
assert [chr(64 + 26 - n * (n - 1)) + str(n * n) for n in range(1, 6)] == ["Z1", "X4", "T9", "N16", "F25"]
assert 2 ** 30 == 8 ** 10 and all(a * (20 - a) < 100 for a in range(1, 20) if a != 10)
assert 250000 * F(8, 10) * F(11, 10) == 220000
assert RATA * 5 - sum(peserta) == 140
assert min(n for n in range(1, 200) if 500 + 20 * n < 200 + 26 * n) == 51
assert F(180 - 40, 100) * 60 == 84

TIU = [
(A, "MEDIUM", "RAWAN : AMAN = LANGKA : ...", ["MELIMPAH", "TERBATAS", "BERHARGA", "PUNAH", "JARANG"],
 "Rawan berlawanan makna dengan aman. Lawan kata langka adalah melimpah, sedangkan jarang dan terbatas justru sejalan dengannya.", "Tentukan dahulu apakah pasangannya bersinonim atau berlawanan."),
(A, "MEDIUM", "KARAT : BESI = JAMUR : ...", ["ROTI", "TANAH", "SPORA", "RAGI", "LEMBAP"],
 "Karat adalah kerusakan yang tumbuh pada besi yang dibiarkan. Jamur adalah kerusakan yang tumbuh pada roti yang dibiarkan. Lembap adalah penyebabnya, bukan benda yang rusak.", "Buat kalimat: X merusak Y yang dibiarkan."),
(A, "HOTS", "GERSANG : TUMBUHAN = GEGABAH : ...", ["PERTIMBANGAN", "KEBERANIAN", "KESALAHAN", "KECEPATAN", "TINDAKAN"],
 "Gersang adalah keadaan tanpa tumbuhan. Gegabah adalah bertindak tanpa pertimbangan. Kesalahan adalah akibat yang mungkin muncul, bukan sesuatu yang tidak ada.", "Hubungannya: kata pertama berarti ketiadaan kata kedua."),
(A, "HOTS", "KELUHAN : DIAGNOSIS : TERAPI = ... : ... : ...", ["MASALAH : ANALISIS : SOLUSI", "GEJALA : PENYAKIT : DOKTER", "SOLUSI : MASALAH : ANALISIS", "RENCANA : ANGGARAN : RAPAT", "LAPORAN : ARSIP : LEMARI"],
 "Urutannya adalah keadaan awal, penelusuran penyebab, lalu penanganan. Masalah, analisis, dan solusi memiliki urutan yang sama.", "Periksa urutan ketiganya, bukan hanya kedekatan bidangnya."),

(S, "MEDIUM", "Semua penerima beasiswa wajib membuat laporan.\nSebagian mahasiswa tidak wajib membuat laporan.\n\nSimpulan yang tepat adalah...",
 ["Sebagian mahasiswa bukan penerima beasiswa.", "Semua mahasiswa bukan penerima beasiswa.", "Sebagian mahasiswa adalah penerima beasiswa.", "Semua yang membuat laporan menerima beasiswa.", "Sebagian penerima beasiswa tidak membuat laporan."],
 "Orang yang tidak wajib membuat laporan pasti bukan penerima beasiswa. Karena sebagian mahasiswa termasuk di dalamnya, sebagian mahasiswa bukan penerima beasiswa. Keadaan mahasiswa lainnya tidak diketahui.", "Sebagian dalam premis menghasilkan sebagian dalam simpulan."),
(S, "HOTS", "Jika jalan utama ditutup, bus lewat jalan pantai.\nJika jembatan ditutup, bus lewat jalan bukit.\nHari ini bus tidak lewat jalan pantai dan tidak lewat jalan bukit.\n\nSimpulan yang tepat adalah...",
 ["Jalan utama dan jembatan tidak ditutup.", "Jalan utama ditutup, tetapi jembatan dibuka.", "Hanya salah satu dari keduanya yang ditutup.", "Hari ini bus tidak beroperasi sama sekali.", "Bus akan lewat jalan pantai bila jembatan ditutup."],
 "Kedua akibat tidak terjadi, jadi kedua penyebabnya juga tidak terjadi. Tidak ada keterangan bahwa bus berhenti beroperasi.", "Akibat tidak terjadi berarti syaratnya tidak terpenuhi."),
(S, "HOTS", "\"Rini pasti lulus ujian praktik mengemudi karena ia memiliki SIM.\"\n\nPernyataan yang harus ditambahkan agar penalaran itu sah adalah...",
 ["Semua pemilik SIM lulus ujian praktik mengemudi.", "Semua yang lulus ujian praktik mengemudi memiliki SIM.", "Sebagian pemilik SIM lulus ujian praktik mengemudi.", "Rini sudah lama belajar mengemudi sebelum ujian.", "Tidak semua orang yang bisa mengemudi memiliki SIM."],
 "Penalaran itu bergerak dari memiliki SIM menuju lulus ujian praktik. Jembatannya harus menyatakan bahwa semua pemilik SIM lulus. Bila arahnya dibalik, Rini dapat memiliki SIM tanpa pasti lulus.", "Samakan arah panahnya: dari alasan ke simpulan."),
(S, "HOTS", "Kepala bagian berkata, \"Setiap pegawai memiliki sedikitnya satu sertifikat.\" Ternyata pernyataan itu salah. Simpulan yang pasti benar adalah...",
 ["Ada pegawai yang tidak memiliki sertifikat.", "Semua pegawai tidak memiliki sertifikat.", "Ada pegawai yang hanya memiliki satu sertifikat.", "Setiap pegawai memiliki lebih dari satu sertifikat.", "Sebagian besar pegawai tidak memiliki sertifikat."],
 "Pernyataan tentang setiap pegawai menjadi salah cukup dengan satu pengecualian, yaitu seorang pegawai tanpa sertifikat. Banyaknya pegawai seperti itu tidak diketahui.", "Lawan dari setiap adalah ada yang tidak."),

(T, "HOTS", "Enam berkas, G, H, I, J, K, dan L, diperiksa satu per satu.\n(1) G diperiksa sebelum H.\n(2) I diperiksa tepat setelah H.\n(3) L diperiksa tepat dua urutan sebelum I.\n(4) J diperiksa pertama atau terakhir.\n(5) K diperiksa setelah I.\n\nPernyataan yang pasti benar adalah...",
 ["Tepat dua berkas diperiksa di antara G dan I.", "J diperiksa paling pertama.", "K diperiksa paling terakhir.", "L diperiksa pada urutan kedua.", "H diperiksa pada urutan ketiga."],
 "Aturan 2 dan 3 membentuk rangkaian L, H, I. G harus berada sebelum H, sehingga susunannya G, L, H, I, K dengan J di awal atau di akhir. Pada kedua susunan, L dan H selalu berada di antara G dan I. Urutan pasti berkas lain bergantung pada letak J.", "Buat semua susunan yang mungkin, lalu uji tiap pilihan."),
(T, "HOTS", "Ani, Bimo, dan Citra pergi ke tiga kota berbeda, yaitu Bogor, Cirebon, dan Demak. Mereka memakai kendaraan berbeda, yaitu bus, kereta, dan mobil.\n(1) Ani tidak naik bus dan tidak pergi ke Demak.\n(2) Orang yang pergi ke Cirebon naik kereta.\n(3) Bimo naik mobil.\n(4) Orang yang pergi ke Demak tidak naik mobil.\n\nOrang yang pergi ke Demak dan kendaraannya adalah...",
 ["Citra, naik bus", "Citra, naik kereta", "Bimo, naik mobil", "Ani, naik kereta", "Bimo, naik bus"],
 "Bimo naik mobil dan Ani tidak naik bus, jadi Ani naik kereta ke Cirebon. Citra naik bus. Tujuan Demak tidak dengan mobil, sehingga bukan Bimo. Jadi, Citra pergi ke Demak naik bus.", "Buat tabel orang, kota, dan kendaraan, lalu coret yang tidak mungkin."),
(T, "HOTS", "Kode brankas terdiri atas tiga angka berbeda dari 1 sampai 6.\n(1) Jumlah ketiga angkanya 11.\n(2) Angka pertama dua kali angka ketiga.\n(3) Angka kedua lebih besar daripada angka pertama.\n\nKode brankas itu adalah...",
 ["452", "254", "623", "425", "263"],
 "Pasangan angka pertama dan ketiga yang mungkin adalah 2 dan 1, 4 dan 2, atau 6 dan 3. Angka keduanya berturut-turut 8, 5, dan 2. Angka 8 di luar batas, dan 2 tidak lebih besar daripada 6. Jadi, kodenya 452.", "Mulai dari aturan yang paling sedikit kemungkinannya."),
(T, "HOTS", "Bus antarkota hanya berjalan satu arah pada rute berikut.\nP ke Q, Q ke R, R ke P, R ke S, S ke T, dan T ke Q.\n\nJika rute R ke P dihentikan, kota yang tidak lagi dapat dicapai dari Q adalah...",
 ["P saja", "S saja", "P dan T", "T saja", "P, S, dan T"],
 "Satu-satunya bus yang menuju P berasal dari R. Bila rute itu dihentikan, P tidak dapat dicapai. Dari Q penumpang masih dapat menuju R, lalu S, lalu T.", "Cari semua panah yang masuk ke tiap kota."),

(H, "EASY", "Nilai dari $35\\% \\times 60 + \\frac{4}{5} \\times 20$ adalah...", ["$37$", "$36$", "$41$", "$29$", "$33$"],
 "$35\\% \\times 60 = 21$ dan $\\frac{4}{5} \\times 20 = 16$. Jumlahnya $37$.", "Kerjakan kedua perkalian dahulu, baru jumlahkan."),
(H, "MEDIUM", "Nilai dari $\\left(\\frac{1}{2} + \\frac{1}{3}\\right) : \\frac{5}{12}$ adalah...", ["$2$", "$\\frac{1}{2}$", "$\\frac{25}{72}$", "$\\frac{12}{5}$", "$1$"],
 "$\\frac{1}{2} + \\frac{1}{3} = \\frac{5}{6}$. Lalu $\\frac{5}{6} \\times \\frac{12}{5} = 2$.", "Membagi dengan pecahan sama dengan mengalikan kebalikannya."),
(H, "HOTS", "Angka satuan dari $7^{2026}$ adalah...", ["$9$", "$7$", "$3$", "$1$", "$6$"],
 "Angka satuan pangkat 7 berulang setiap empat langkah: 7, 9, 3, 1. Sisa pembagian 2026 oleh 4 adalah 2, jadi angka satuannya sama dengan $7^2 = 49$, yaitu 9.", "Cari pola angka satuannya, lalu pakai sisa pembagian pangkat."),
(H, "HOTS", "Nilai dari $\\left(1 + \\frac{1}{2}\\right)\\left(1 + \\frac{1}{3}\\right)\\left(1 + \\frac{1}{4}\\right) \\cdots \\left(1 + \\frac{1}{29}\\right)$ adalah...", ["$15$", "$30$", "$29$", "$\\frac{29}{2}$", "$\\frac{30}{29}$"],
 "Bentuknya menjadi $\\frac{3}{2} \\times \\frac{4}{3} \\times \\frac{5}{4} \\times \\cdots \\times \\frac{30}{29}$. Pembilang dan penyebut yang berdekatan saling menghapus, sehingga tersisa $\\frac{30}{2} = 15$.", "Tulis tiga faktor pertama, lalu lihat apa yang saling menghapus."),

(D, "MEDIUM", "4, 5, 8, 17, 44, ...", ["125", "71", "98", "116", "132"], "Selisihnya 1, 3, 9, 27, lalu 81. Jadi, 44 + 81 = 125.", "Tulis selisihnya, lalu lihat kelipatannya."),
(D, "MEDIUM", "2, 7, 22, 67, ...", ["202", "134", "171", "199", "205"], "Setiap bilangan dikali 3, lalu ditambah 1. Jadi, 67 × 3 + 1 = 202.", "Bila kenaikannya mendekati tiga kali lipat, coba kali tiga lalu lihat sisanya."),
(D, "HOTS", "Z1, X4, T9, N16, ...", ["F25", "G25", "F24", "H25", "L20"], "Letak hurufnya 26, 24, 20, 14, lalu 6 karena berkurang 2, 4, 6, 8, jadi hurufnya F. Angkanya adalah kuadrat 1, 2, 3, 4, lalu 5, yaitu 25.", "Kerjakan pola huruf dan pola angka secara terpisah."),
(D, "HOTS", "2, 12, 36, 80, 150, ...", ["252", "220", "240", "250", "294"], "Suku ke-$n$ adalah $n^2(n+1)$: $1 \\times 2$, $4 \\times 3$, $9 \\times 4$, $16 \\times 5$, dan $25 \\times 6$. Suku berikutnya $36 \\times 7 = 252$.", "Bila selisih tidak membantu, bagi tiap suku dengan kuadrat nomor urutnya."),

(K, "MEDIUM", "Diketahui:\n$P = 2^{30}$\n$Q = 8^{10}$\n\nHubungan yang benar adalah...",
 ["$P = Q$", "$P > Q$", "$P < Q$", "$P = 3Q$", "Hubungan $P$ dan $Q$ tidak dapat ditentukan"], "Karena $8 = 2^3$, $8^{10} = 2^{30}$. Jadi, $P = Q$.", "Samakan bilangan pokoknya."),
(K, "HOTS", "Keliling sebuah persegi panjang adalah 40 cm. Panjang dan lebarnya tidak sama.\n\n$P$ = luas persegi panjang itu (dalam cm²)\n$Q = 100$\n\nHubungan yang benar adalah...",
 ["$P < Q$", "$P > Q$", "$P = Q$", "$P = 2Q$", "Hubungan $P$ dan $Q$ tidak dapat ditentukan"], "Jumlah panjang dan lebarnya 20. Bila panjangnya $10 + d$ dan lebarnya $10 - d$, luasnya $100 - d^2$. Karena $d$ tidak nol, luasnya selalu kurang dari 100.", "Pada keliling yang sama, persegi memiliki luas terbesar."),
(K, "HOTS", "Bilangan $x$ memenuhi $x > 0$.\n\n$P = x^2$\n$Q = x^3$\n\nHubungan yang benar adalah...",
 ["Hubungan $P$ dan $Q$ tidak dapat ditentukan", "$P < Q$", "$P > Q$", "$P = Q$", "$Q = 3P$"], "Bila $x = 2$, $P = 4$ dan $Q = 8$, sehingga $P < Q$. Bila $x = \\frac{1}{2}$, $P = \\frac{1}{4}$ dan $Q = \\frac{1}{8}$, sehingga $P > Q$. Hubungannya berubah-ubah.", "Coba bilangan yang lebih besar dan lebih kecil daripada 1."),

(C, "MEDIUM", "Sebuah meja berharga Rp250.000 mendapat potongan 20%. Harga setelah potongan dikenai pajak 10%. Uang yang harus dibayar adalah...",
 ["Rp220.000", "Rp225.000", "Rp200.000", "Rp230.000", "Rp245.000"], "Harga setelah potongan adalah 80% × 250.000 = Rp200.000. Pajaknya 10% × 200.000 = Rp20.000. Jumlah yang dibayar Rp220.000.", "Pajak dihitung dari harga setelah potongan, bukan dari harga awal."),
(C, "HOTS", f"Perhatikan grafik jumlah peserta pelatihan berikut.\n\nRata-rata peserta dari kelima angkatan adalah {RATA} orang. Jumlah peserta Angkatan 5 adalah...",
 ["140 orang", "110 orang", "116 orang", "130 orang", "144 orang"], "Jumlah seluruh peserta adalah 5 × 116 = 580 orang. Jumlah empat angkatan pertama 80 + 120 + 100 + 140 = 440 orang. Jadi, Angkatan 5 berisi 140 orang.", "Kalikan rata-rata dengan banyak data, lalu kurangi yang sudah diketahui."),
(C, "HOTS", "Perhatikan tabel berikut.\n\nTabel: Biaya dua jasa pengiriman\n| Jasa | Biaya tetap | Biaya per paket |\n| --- | --- | --- |\n| Cepat | Rp500.000 | Rp20.000 |\n| Hemat | Rp200.000 | Rp26.000 |\n\nJasa Cepat mulai lebih murah daripada jasa Hemat bila jumlah paketnya sedikitnya...",
 ["51 paket", "50 paket", "49 paket", "30 paket", "26 paket"], "Selisih biaya tetapnya Rp300.000 dan selisih biaya per paketnya Rp6.000. Pada 300.000 : 6.000 = 50 paket biayanya sama. Jasa Cepat lebih murah mulai paket ke-51.", "Cari titik biaya yang sama, lalu tambah satu."),
(C, "HOTS", "Jarak dua kota 180 km. Pukul 08.00 Adi berangkat dari kota pertama dengan kecepatan 40 km/jam. Pukul 09.00 Budi berangkat dari kota kedua menuju Adi dengan kecepatan 60 km/jam. Mereka berpapasan pukul...",
 ["10.24", "09.48", "10.14", "10.40", "10.48"], "Pada pukul 09.00 Adi sudah menempuh 40 km, sehingga jarak mereka tinggal 140 km. Mereka saling mendekat 100 km/jam, jadi bertemu setelah 1,4 jam atau 1 jam 24 menit, yaitu pukul 10.24.", "Kurangi dahulu jarak yang ditempuh sebelum keduanya bergerak."),
]
assert len(TIU) == 27
