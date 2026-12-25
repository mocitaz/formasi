"""27 soal teks TIU untuk SKD #15. Jawaban numerik dan analitis diperiksa ulang dengan assert."""
from fractions import Fraction as F
from itertools import permutations

A, S, T = "Verbal — Analogi", "Verbal — Silogisme", "Verbal — Analitis"
H, D, K, C = "Numerik — Berhitung & Pecahan", "Numerik — Deret Angka", "Numerik — Perbandingan Kuantitatif", "Numerik — Soal Cerita"

baju = [p for p in permutations(("merah", "biru", "hijau", "kuning"))        # urutan: Dina, Eko, Fani, Gita
        if p[0] not in ("merah", "biru") and p[1] in ("hijau", "merah") and (p[2] != "kuning" or p[0] == "merah") and p[3] not in ("biru", "kuning")]
assert baju and {p[2] for p in baju} == {"biru"} and len({p[1] for p in baju}) == 2
kamar = [p for p in permutations("PQRSTU")                                   # indeks 0-2 lantai atas, 3-5 lantai bawah
         if p.index("P") < 3 and p.index("S") == p.index("P") + 3 and p.index("Q") in (0, 2)
         and p.index("R") // 3 == p.index("T") // 3 and abs(p.index("R") - p.index("T")) == 1]
assert kamar and {p[1] for p in kamar} == {"U"}
HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]
assert HARI[(HARI.index("Jumat") - 2 - 1 - 3) % 7] == "Sabtu" and 60 ** 2 + 80 ** 2 == 100 ** 2

assert F(5, 2) * 16 + 3 ** 2 == 49 and F(4, 9) / F(2, 3) + F(1, 3) == 1 and 12 * 12 == 144 and F(12, 100) * 50 == 6 and 4 * 5 ** 2 == 100
assert F(7, 8) * 96 == 84 and F(85, 100) * 100 == 85 and 12 * 12 == F(18 * 16, 2)
assert 4500 - 1500 - F(4, 10) * 4500 == 1200
assert [9*60+5-7*60-40, 9*60+35-8*60-15, 10*60+20-8*60-50, 10*60+50-9*60-25, 11*60+32-10*60-10] == [85, 80, 90, 85, 82]
assert 6 * 42 - 4 * 60 == 12
assert 1 / (F(1, 12) - F(1, 20)) == 30 and (1 - F(8, 20)) * 30 == 18
assert [200 / 5, 40 * 4, 160 / 5, 32 * 4, 128 / 5] == [40, 160, 32, 128, 25.6]
assert [70 - n * n for n in range(6)] == [70, 69, 66, 61, 54, 45]
assert [n ** 3 + 2 for n in range(6)] == [2, 3, 10, 29, 66, 127]
assert [p * p for p in (2, 3, 5, 7, 11, 13)] == [4, 9, 25, 49, 121, 169]

TIU = [
(A, "EASY", "NELAYAN : JALA = PETANI : ...", ["CANGKUL", "SAWAH", "PADI", "PANEN", "PUPUK"],
 "Jala adalah alat kerja nelayan. Cangkul adalah alat kerja petani. Pupuk adalah bahan, bukan alat.", "Buat kalimat: X bekerja memakai alat Y."),
(A, "MEDIUM", "DERMAGA : KAPAL = LANDASAN : ...", ["PESAWAT", "PILOT", "PENUMPANG", "HANGAR", "SAYAP"],
 "Dermaga adalah tempat kapal datang dan berangkat. Landasan adalah tempat pesawat datang dan berangkat.", "Buat kalimat: X adalah tempat Y datang dan berangkat."),
(A, "MEDIUM", "OPTIMISTIS : PESIMISTIS = PROGRESIF : ...", ["KONSERVATIF", "MODERN", "AKTIF", "RADIKAL", "AGRESIF"],
 "Optimistis berlawanan dengan pesimistis. Progresif berarti menghendaki kemajuan dan perubahan, lawannya konservatif, yaitu mempertahankan keadaan lama.", "Cari lawan kata, bukan kata yang bunyinya mirip."),
(A, "HOTS", "BENIH : BIBIT : POHON = ... : ... : ...", ["DRAF : NASKAH : BUKU", "BUKU : NASKAH : DRAF", "PENULIS : PENERBIT : PEMBACA", "BUKU : BAB : PARAGRAF", "KERTAS : PENA : TINTA"],
 "Benih, bibit, dan pohon adalah tahap perkembangan satu hal dari awal sampai jadi. Draf, naskah, dan buku memiliki urutan yang sama. Pilihan dengan urutan terbalik tidak tepat.", "Periksa apakah ketiganya satu hal yang berkembang, lalu cek arahnya."),

(S, "EASY", "Semua peserta ujian membawa kartu identitas.\nAndi adalah peserta ujian.\n\nSimpulan yang tepat adalah...",
 ["Andi membawa kartu identitas.", "Andi mungkin tidak membawa kartu identitas.", "Semua yang membawa kartu identitas adalah peserta ujian.", "Hanya Andi yang membawa kartu identitas.", "Andi bukan peserta ujian."],
 "Yang berlaku bagi semua peserta juga berlaku bagi Andi. Orang yang bukan peserta mungkin juga membawa kartu identitas.", "Terapkan aturan umum kepada anggotanya."),
(S, "MEDIUM", "Jika listrik padam, petugas memakai lilin atau senter.\nMalam ini listrik padam, dan petugas tidak memakai lilin.\n\nSimpulan yang tepat adalah...",
 ["Malam ini petugas memakai senter.", "Malam ini petugas bekerja dalam gelap.", "Petugas hanya memakai senter saat listrik padam.", "Petugas tidak memiliki lilin di ruangannya.", "Listrik segera menyala kembali malam ini."],
 "Karena listrik padam, salah satu dari dua alat itu dipakai. Lilin tidak dipakai, jadi petugas memakai senter. Alasan lilin tidak dipakai tidak diketahui.", "Dua pilihan, satu dicoret, sisanya pasti."),
(S, "MEDIUM", "Pengunjung yang tidak memiliki tiket tidak dapat masuk ke museum.\nTono dapat masuk ke museum.\n\nSimpulan yang tepat adalah...",
 ["Tono memiliki tiket.", "Tono bekerja di museum.", "Semua pemilik tiket masuk ke museum.", "Tono masuk tanpa tiket.", "Museum itu ramai pengunjung."],
 "Orang tanpa tiket tidak dapat masuk. Tono dapat masuk, jadi ia pasti memiliki tiket.", "Balik dan ingkari kedua bagian aturannya."),
(S, "HOTS", "Di Sekolah Melati terdapat beberapa guru.\nSemua guru Sekolah Melati adalah sarjana.\nSemua guru Sekolah Melati adalah anggota koperasi.\n\nSimpulan yang pasti benar adalah...",
 ["Sebagian sarjana adalah anggota koperasi.", "Semua sarjana adalah anggota koperasi.", "Semua anggota koperasi adalah sarjana.", "Sebagian sarjana bukan anggota koperasi.", "Semua anggota koperasi adalah guru."],
 "Guru Sekolah Melati adalah sarjana sekaligus anggota koperasi, jadi pasti ada sarjana yang menjadi anggota koperasi. Keadaan sarjana dan anggota koperasi lainnya tidak diketahui.", "Kelompok yang sama menjadi jembatan antara dua sifat."),

(T, "MEDIUM", "Lusa adalah hari Jumat. Tiga hari sebelum kemarin adalah hari...",
 ["Sabtu", "Minggu", "Jumat", "Senin", "Kamis"],
 "Lusa Jumat berarti hari ini Rabu dan kemarin Selasa. Tiga hari sebelum Selasa adalah Sabtu.", "Tentukan hari ini dahulu."),
(T, "MEDIUM", "Dari kantornya, Rudi berjalan 60 meter ke utara, lalu 80 meter ke timur sampai di bank. Jarak lurus antara kantor dan bank adalah...",
 ["100 meter", "140 meter", "120 meter", "70 meter", "20 meter"],
 "Kedua arah membentuk sudut siku-siku. Jarak lurusnya adalah akar dari 60² + 80² = 10.000, yaitu 100 meter.", "Gambar rutenya, lalu kenali segitiga 6, 8, 10."),
(T, "HOTS", "Dina, Eko, Fani, dan Gita memakai baju berwarna merah, biru, hijau, dan kuning, masing-masing satu warna yang berbeda.\n(1) Dina tidak memakai merah atau biru.\n(2) Eko memakai hijau atau merah.\n(3) Jika Fani memakai kuning, Dina memakai merah.\n(4) Gita tidak memakai biru atau kuning.\n\nOrang yang memakai baju biru adalah...",
 ["Fani", "Dina", "Eko", "Gita", "Fani atau Gita"],
 "Dina, Eko, dan Gita tidak mungkin memakai biru menurut aturan 1, 2, dan 4. Jadi, Fani memakai biru. Warna Eko dan Gita masih dapat bertukar, tetapi tidak memengaruhi jawabannya.", "Cari siapa yang tidak mungkin memakai warna itu."),
(T, "HOTS", "Enam orang, P, Q, R, S, T, dan U, tinggal di rumah susun dua lantai. Setiap lantai memiliki tiga kamar sejajar.\n(1) Kamar P tepat di atas kamar S.\n(2) Kamar Q berada di lantai atas dan di ujung.\n(3) Kamar R dan T bersebelahan di lantai yang sama.\n\nPenghuni kamar tengah di lantai atas adalah...",
 ["U", "P", "Q", "R", "T"],
 "Lantai atas sudah berisi P dan Q, jadi R dan T hanya dapat berada di lantai bawah bersama S. Agar R dan T bersebelahan, S harus di ujung, sehingga P juga di ujung. Q di ujung lainnya, dan U mengisi kamar tengah atas.", "Gambar enam kotak, lalu tempatkan pasangan yang harus bersebelahan."),

(H, "EASY", "Nilai dari $2{,}5 \\times 16 + 3^2$ adalah...", ["$49$", "$46$", "$43$", "$41$", "$59$"],
 "$2{,}5 \\times 16 = 40$ dan $3^2 = 9$. Jumlahnya $49$.", "Kerjakan pangkat dan perkalian sebelum penjumlahan."),
(H, "MEDIUM", "Nilai dari $\\frac{4}{9} : \\frac{2}{3} + \\frac{1}{3}$ adalah...", ["$1$", "$\\frac{4}{9}$", "$\\frac{17}{27}$", "$\\frac{2}{3}$", "$\\frac{4}{3}$"],
 "$\\frac{4}{9} \\times \\frac{3}{2} = \\frac{2}{3}$. Lalu $\\frac{2}{3} + \\frac{1}{3} = 1$.", "Pembagian dikerjakan sebelum penjumlahan."),
(H, "MEDIUM", "Nilai dari $\\sqrt{0{,}0144} \\times 50$ adalah...", ["$6$", "$0{,}6$", "$60$", "$7{,}2$", "$0{,}72$"],
 "$\\sqrt{0{,}0144} = 0{,}12$ karena $0{,}12^2 = 0{,}0144$. Lalu $0{,}12 \\times 50 = 6$.", "Empat angka di belakang koma menjadi dua setelah ditarik akarnya."),
(H, "HOTS", "Jika $2^a = 5$, nilai $4^{a+1}$ adalah...", ["$100$", "$25$", "$40$", "$50$", "$20$"],
 "$4^{a+1} = 4 \\times 4^a = 4 \\times (2^a)^2 = 4 \\times 25 = 100$.", "Ubah 4 menjadi 2 pangkat 2. Nilai a tidak perlu dicari."),

(D, "MEDIUM", "200, 40, 160, 32, 128, ...", ["25,6", "24", "32,5", "64", "512"], "Polanya bergantian dibagi 5 dan dikali 4. Setelah 128 giliran dibagi 5, sehingga hasilnya 25,6.", "Tulis operasi di antara tiap pasangan."),
(D, "MEDIUM", "70, 69, 66, 61, 54, ...", ["45", "43", "44", "46", "47"], "Bilangan berkurang 1, 3, 5, 7, lalu 9. Jadi, 54 − 9 = 45.", "Tulis pengurangnya, lalu lanjutkan bilangan ganjilnya."),
(D, "HOTS", "2, 3, 10, 29, 66, ...", ["127", "103", "114", "125", "132"], "Setiap suku adalah bilangan kubik ditambah 2: 0 + 2, 1 + 2, 8 + 2, 27 + 2, 64 + 2. Berikutnya 125 + 2 = 127.", "Kurangi setiap suku dengan bilangan yang sama, lalu cari pangkatnya."),
(D, "HOTS", "4, 9, 25, 49, 121, ...", ["169", "144", "196", "225", "242"], "Semuanya kuadrat bilangan prima: 2, 3, 5, 7, 11. Prima berikutnya 13, dan kuadratnya 169.", "Tarik akarnya dahulu, lalu lihat bilangan apa yang dilewati."),

(K, "MEDIUM", "Diketahui:\n$P = \\frac{7}{8} \\times 96$\n$Q = 85\\% \\times 100$\n\nHubungan yang benar adalah...",
 ["$P < Q$", "$P > Q$", "$P = Q$", "$P = 2Q$", "Hubungan $P$ dan $Q$ tidak dapat ditentukan"], "$P = 84$ dan $Q = 85$, sehingga $P < Q$.", "Hitung keduanya sampai selesai karena nilainya berdekatan."),
(K, "MEDIUM", "$P$ = luas persegi dengan sisi 12 cm\n$Q$ = luas segitiga dengan alas 18 cm dan tinggi 16 cm\n\nHubungan yang benar adalah...",
 ["$P = Q$", "$P > Q$", "$P < Q$", "$Q = 2P$", "Hubungan $P$ dan $Q$ tidak dapat ditentukan"], "Luas persegi 12 × 12 = 144 cm². Luas segitiga $\\frac{1}{2}$ × 18 × 16 = 144 cm². Keduanya sama.", "Jangan lupa membagi dua pada luas segitiga."),
(K, "HOTS", "Bilangan $a$ dan $b$ adalah bilangan bulat positif dengan $a : b = 3 : 5$.\n\n$P = a + b$\n$Q = 8$\n\nHubungan yang benar adalah...",
 ["Hubungan $P$ dan $Q$ tidak dapat ditentukan", "$P = Q$", "$P > Q$", "$P < Q$", "$P = 2Q$"], "Bila $a = 3$ dan $b = 5$, $P = 8$ sehingga $P = Q$. Bila $a = 6$ dan $b = 10$, $P = 16$ sehingga $P > Q$. Hubungannya tidak tetap.", "Perbandingan tidak menunjukkan nilai sebenarnya."),

(C, "MEDIUM", "Penghasilan Sari Rp4.500.000 per bulan. Sepertiganya dipakai untuk sewa rumah dan 40% untuk kebutuhan makan. Sisa penghasilannya adalah...",
 ["Rp1.200.000", "Rp1.500.000", "Rp1.350.000", "Rp1.800.000", "Rp1.000.000"], "Sewa rumah Rp1.500.000 dan makan 40% × 4.500.000 = Rp1.800.000. Sisanya 4.500.000 − 3.300.000 = Rp1.200.000.", "Persentase dihitung dari penghasilan awal, bukan dari sisa."),
(C, "MEDIUM", "Perhatikan tabel berikut.\n\nTabel: Jadwal lima bus pada rute yang sama\n| Bus | Berangkat | Tiba |\n| --- | --- | --- |\n| Anggrek | 07.40 | 09.05 |\n| Bakung | 08.15 | 09.35 |\n| Cempaka | 08.50 | 10.20 |\n| Dahlia | 09.25 | 10.50 |\n| Edelweis | 10.10 | 11.32 |\n\nBus dengan waktu tempuh paling singkat adalah...",
 ["Bakung", "Anggrek", "Cempaka", "Dahlia", "Edelweis"], "Waktu tempuhnya: Anggrek 85 menit, Bakung 80 menit, Cempaka 90 menit, Dahlia 85 menit, dan Edelweis 82 menit.", "Ubah selisih waktunya menjadi menit."),
(C, "HOTS", "Harga sebuah buku Rp60.000. Toko A memberi promosi beli 3 bayar 2. Toko B memberi potongan 30% untuk setiap buku. Untuk membeli 6 buku, pilihan yang lebih hemat dan selisihnya adalah...",
 ["Toko A, Rp12.000", "Toko B, Rp12.000", "Toko A, Rp18.000", "Toko B, Rp18.000", "keduanya sama"], "Di Toko A, 6 buku dibayar 4 buku, yaitu Rp240.000. Di Toko B, harganya 6 × Rp42.000 = Rp252.000. Toko A lebih hemat Rp12.000.", "Beli 3 bayar 2 sama dengan potongan sepertiga."),
(C, "HOTS", "Andi dan Budi bersama-sama dapat menyelesaikan pekerjaan dalam 12 hari. Andi sendiri memerlukan 20 hari. Andi bekerja sendiri selama 8 hari, lalu Budi melanjutkan sendiri sampai selesai. Budi bekerja selama...",
 ["18 hari", "12 hari", "15 hari", "20 hari", "30 hari"], "Bagian Budi per hari $\\frac{1}{12} - \\frac{1}{20} = \\frac{1}{30}$, jadi ia memerlukan 30 hari sendiri. Andi menyelesaikan $\\frac{8}{20}$, sisanya $\\frac{12}{20}$. Budi bekerja $\\frac{12}{20}$ × 30 = 18 hari.", "Hitung bagian per hari, lalu kalikan sisa pekerjaannya."),
]
assert len(TIU) == 27
