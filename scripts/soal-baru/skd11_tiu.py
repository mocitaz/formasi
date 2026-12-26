"""35 soal TIU untuk SKD #11. Kunci numerik dan analitis dihitung di sini, bukan ditulis dari ingatan."""
from fractions import Fraction as F
from itertools import combinations, permutations, product
from figural_skd11 import masuk, selesai

A, S, T = "Verbal — Analogi", "Verbal — Silogisme", "Verbal — Analitis"
H, D, K, C = "Numerik — Berhitung & Pecahan", "Numerik — Deret Angka", "Numerik — Perbandingan Kuantitatif", "Numerik — Soal Cerita"

# ---------- pemeriksaan analitis ----------
berat = [p for p in permutations("PQRST") if p.index("P") < p.index("Q") < p.index("R") and p.index("S") < p.index("P") and p.index("Q") < p.index("T") < p.index("R")]
assert berat == [tuple("SPQTR")]
sandi = lambda k: "".join(chr((ord(c) - 65 + (1 if i % 2 == 0 else -1)) % 26 + 65) for i, c in enumerate(k))
assert sandi("MEJA") == "NDKZ" and sandi("ARSIP") == "BQTHQ"
mobil = [set(m) for m in combinations("ABCDEF", 3) if "A" in m and "B" in m and ("C" in m) != ("D" in m) and "E" not in m]
assert len(mobil) == 2 and all("F" not in m and "E" not in m for m in mobil)
rapat = [(h, r) for h, r in product(("Selasa", "Rabu", "Kamis"), ("Melati", "Mawar")) if all((h == a) != (r == b) for a, b in (("Selasa", "Melati"), ("Kamis", "Mawar"), ("Rabu", "Melati")))]
assert rapat == [("Kamis", "Melati")]

# ---------- pemeriksaan numerik ----------
assert F(15, 100) * 80 + F(3, 4) * 24 == 30
assert F(24, 100) * F(3, 2) / F(6, 100) == 6
assert 98 * 102 + 4 == 10000
op = lambda a, b: 2 * a - b
assert [x for x in range(-50, 50) if op(x, 2) == op(5, x)] == [4]
assert [5 * 3**i for i in range(5)] == [5, 15, 45, 135, 405]
r = [1]
for _ in range(5): r.append(r[-1] * 2 + 2)
assert r == [1, 4, 10, 22, 46, 94]
assert [3 * 2**i for i in range(4)] == [3, 6, 12, 24]
assert [chr(64 + n * n + 1) for n in range(1, 6)] == list("BEJQZ")
assert F(3, 7) < F(4, 9) and (5 - 2) * 180 == 3 * 180
assert 8 * 60 + 45 + 75 + 15 + 60 == 11 * 60 + 15
persen = [F(b, a) for a, b in zip(masuk, selesai)]
assert max(range(5), key=lambda i: persen[i]) == 2 and persen[2] == F(9, 10) and sorted(persen)[-2] < F(9, 10)
nilai = {n: a * F(5, 10) + b * F(3, 10) + c * F(2, 10) for n, a, b, c in (("Ayu", 80, 70, 90), ("Bram", 76, 90, 75), ("Cakra", 84, 75, 70), ("Dina", 70, 95, 75), ("Eko", 78, 80, 74))}
assert max(nilai, key=nilai.get) == "Bram" and nilai["Bram"] == 80 and all(v < 80 for n, v in nilai.items() if n != "Bram")
assert F(120 + 380, 25) * F(36, 10) == 72

TIU = [
(A, "EASY", "TIMBANGAN : BERAT = ODOMETER : ...", ["JARAK", "MOBIL", "JALAN", "BENSIN", "PENGEMUDI"],
 "Timbangan adalah alat untuk mengukur berat, sedangkan odometer adalah alat untuk mengukur jarak tempuh. Mobil adalah tempat odometer dipasang, bukan yang diukur.",
 "Buat kalimatnya: \"... dipakai untuk mengukur ...\"."),
(A, "MEDIUM", "KUNCI : GEMBOK : TERBUKA = ... : ... : ...", ["SAKELAR : LAMPU : MENYALA", "PENA : TINTA : HABIS", "HUJAN : PAYUNG : BASAH", "ROTI : MENTEGA : MANIS", "GURU : MURID : SEKOLAH"],
 "Kunci dipakai untuk membuat gembok terbuka, dan sakelar dipakai untuk membuat lampu menyala. Pada pilihan lain, unsur pertama tidak membuat unsur kedua berada dalam keadaan pada unsur ketiga.",
 "Ucapkan: \"... dipakai agar ... menjadi ...\"."),
(A, "MEDIUM", "KOKI : RESEP = PEMAIN MUSIK : ...", ["PARTITUR", "PANGGUNG", "PENONTON", "GITAR", "KONSER"],
 "Koki mengikuti petunjuk tertulis berupa resep, sedangkan pemain musik mengikuti petunjuk tertulis berupa partitur. Gitar adalah alat, setara dengan wajan bagi koki.",
 "Cari petunjuk tertulisnya, bukan alat atau tempatnya."),
(A, "HOTS", "HIPOTESIS : PENELITIAN = DAKWAAN : ...", ["PERSIDANGAN", "TERDAKWA", "HUKUMAN", "PENJARA", "JAKSA"],
 "Hipotesis adalah dugaan yang diuji kebenarannya melalui penelitian. Dakwaan adalah tuduhan yang diuji kebenarannya melalui persidangan. Hukuman baru muncul setelah pengujian selesai, dan jaksa adalah penyusun dakwaannya.",
 "Ucapkan: \"kebenaran ... diuji melalui ...\"."),

(S, "EASY", "Semua bus malam berhenti di Terminal Timur.\nBus Melati adalah bus malam.\n\nSimpulan yang tepat adalah...",
 ["Bus Melati berhenti di Terminal Timur.", "Bus Melati hanya berhenti di Terminal Timur.", "Semua bus di Terminal Timur adalah bus malam.", "Bus Melati berangkat dari Terminal Timur.", "Sebagian bus malam tidak berhenti di Terminal Timur."],
 "Bus Melati termasuk bus malam, sehingga ketentuan bagi semua bus malam berlaku padanya. Tidak ada keterangan bahwa bus itu hanya berhenti di sana atau berangkat dari sana.",
 "Waspadai kata \"hanya\" yang tidak ada di premis."),
(S, "MEDIUM", "Hanya pegawai bersertifikat yang boleh mengoperasikan alat berat.\nSebagian teknisi boleh mengoperasikan alat berat.\n\nSimpulan yang tepat adalah...",
 ["Sebagian teknisi bersertifikat.", "Semua teknisi bersertifikat.", "Semua pegawai bersertifikat adalah teknisi.", "Sebagian teknisi tidak bersertifikat.", "Semua pegawai bersertifikat mengoperasikan alat berat."],
 "\"Hanya pegawai bersertifikat yang boleh\" berarti siapa pun yang boleh pasti bersertifikat. Sebagian teknisi boleh, jadi sebagian teknisi itu bersertifikat. Keadaan teknisi lainnya tidak diketahui.",
 "\"Hanya A yang B\" sama dengan \"semua B adalah A\"."),
(S, "MEDIUM", "Kepala kantor menyatakan, \"Semua loket buka dan tidak ada antrean.\" Ternyata pernyataan itu salah. Simpulan yang pasti benar adalah...",
 ["Ada loket yang tidak buka atau ada antrean.", "Semua loket tidak buka dan ada antrean.", "Ada loket yang tidak buka dan ada antrean.", "Semua loket buka, tetapi ada antrean.", "Semua loket tidak buka atau tidak ada antrean."],
 "Pernyataan dengan kata dan menjadi salah bila sedikitnya satu bagiannya salah. Ingkaran \"semua loket buka\" adalah \"ada loket yang tidak buka\", dan dan berubah menjadi atau.",
 "Mengingkari: semua menjadi ada, dan menjadi atau."),
(S, "HOTS", "Semua dokumen rahasia disegel.\nTidak ada dokumen bersegel yang dikirim lewat surel.\nSebagian laporan bulanan dikirim lewat surel.\n\nSimpulan yang tepat adalah...",
 ["Sebagian laporan bulanan bukan dokumen rahasia.", "Semua laporan bulanan bukan dokumen rahasia.", "Sebagian laporan bulanan disegel.", "Semua dokumen bersegel adalah dokumen rahasia.", "Sebagian dokumen rahasia dikirim lewat surel."],
 "Laporan yang dikirim lewat surel pasti tidak bersegel. Karena semua dokumen rahasia bersegel, laporan itu pasti bukan dokumen rahasia. Keadaan laporan yang tidak dikirim lewat surel tidak diketahui.",
 "Mulai dari kata sebagian, lalu telusuri mundur."),

(T, "EASY", "Lima paket memiliki berat yang berbeda.\n(1) P lebih berat daripada Q, dan Q lebih berat daripada R.\n(2) S lebih berat daripada P.\n(3) T lebih ringan daripada Q, tetapi lebih berat daripada R.\n\nPaket teringan kedua adalah...",
 ["T", "R", "Q", "P", "S"],
 "Urutan dari yang terberat adalah S, P, Q, T, R. Paket teringan adalah R, dan teringan kedua adalah T.",
 "Tulis urutannya dalam satu garis dari berat ke ringan."),
(T, "MEDIUM", "Dalam sebuah sandi, MEJA ditulis NDKZ. Dengan aturan yang sama, ARSIP ditulis...",
 ["BQTHQ", "BSTJQ", "ZQRHO", "BQTJQ", "ZSRJO"],
 "Huruf pertama maju satu, huruf kedua mundur satu, dan seterusnya bergantian: M ke N, E ke D, J ke K, A ke Z. Maka A ke B, R ke Q, S ke T, I ke H, dan P ke Q.",
 "Periksa arah pergeseran setiap huruf, jangan hanya huruf pertama."),
(T, "MEDIUM", "Enam pegawai, A, B, C, D, E, dan F, berangkat dengan dua mobil. Setiap mobil berisi tiga orang.\n(1) A dan B berada di mobil yang sama.\n(2) C dan D berada di mobil yang berbeda.\n(3) E tidak semobil dengan A.\n\nPasangan lain yang pasti semobil adalah...",
 ["E dan F", "A dan F", "C dan E", "D dan F", "A dan C"],
 "Mobil A dan B tinggal memiliki satu kursi. Karena C dan D berpisah, kursi itu pasti ditempati C atau D. Maka F tidak mungkin semobil dengan A, sehingga F berada di mobil E.",
 "Hitung kursi yang tersisa di mobil A dan B."),
(T, "HOTS", "Rapat berlangsung pada satu hari, yaitu Selasa, Rabu, atau Kamis, di ruang Melati atau Mawar. Tiga orang memberi keterangan, dan keterangan setiap orang tepat setengahnya benar.\nAni: \"Hari Selasa, di Melati.\"\nBudi: \"Hari Kamis, di Mawar.\"\nCici: \"Hari Rabu, di Melati.\"\n\nRapat itu berlangsung pada...",
 ["Kamis, di Melati", "Selasa, di Mawar", "Rabu, di Mawar", "Kamis, di Mawar", "Selasa, di Melati"],
 "Andaikan di Mawar: keterangan ruang Ani dan Cici salah, sehingga harinya harus Selasa sekaligus Rabu. Itu mustahil, jadi rapat di Melati. Keterangan ruang Budi salah, sehingga harinya benar, yaitu Kamis.",
 "Andaikan satu ruang, lalu cari pertentangannya."),

(H, "EASY", "Nilai dari $15\\% \\times 80 + \\frac{3}{4} \\times 24$ adalah...", ["$30$", "$27$", "$33$", "$28$", "$36$"],
 "$15\\% \\times 80 = 12$ dan $\\frac{3}{4} \\times 24 = 18$. Jumlahnya $12 + 18 = 30$.",
 "Kerjakan kedua perkalian dahulu, baru jumlahkan."),
(H, "MEDIUM", "Nilai dari $\\frac{0{,}24 \\times 1{,}5}{0{,}06}$ adalah...", ["$6$", "$0{,}6$", "$60$", "$4$", "$9$"],
 "$0{,}24 : 0{,}06 = 4$, lalu $4 \\times 1{,}5 = 6$.",
 "Bagi dahulu angka yang mudah, baru kalikan."),
(H, "MEDIUM", "Nilai dari $98 \\times 102 + 4$ adalah...", ["$10.000$", "$9.996$", "$10.004$", "$9.800$", "$10.200$"],
 "$98 \\times 102 = (100 - 2)(100 + 2) = 100^2 - 2^2 = 9.996$. Setelah ditambah 4, hasilnya $10.000$.",
 "Ubah menjadi $(100 - 2)(100 + 2)$."),
(H, "HOTS", "Operasi $\\oplus$ didefinisikan dengan $a \\oplus b = 2a - b$. Jika $x \\oplus 2 = 5 \\oplus x$, nilai $x$ adalah...", ["$4$", "$3$", "$8$", "$12$", "$6$"],
 "$x \\oplus 2 = 2x - 2$ dan $5 \\oplus x = 10 - x$. Dari $2x - 2 = 10 - x$ diperoleh $3x = 12$, sehingga $x = 4$.",
 "Ganti kedua sisi sesuai definisi, lalu selesaikan persamaannya."),

(D, "EASY", "5, 15, 45, 135, ...", ["405", "270", "395", "375", "540"],
 "Setiap bilangan dikali 3. Berikutnya $135 \\times 3 = 405$.",
 "Bagi bilangan kedua dengan bilangan pertama."),
(D, "MEDIUM", "1, 4, 10, 22, 46, ...", ["94", "92", "70", "96", "82"],
 "Setiap bilangan dikali 2 lalu ditambah 2: $46 \\times 2 + 2 = 94$. Dapat juga dilihat dari selisihnya: 3, 6, 12, 24, lalu 48.",
 "Selisihnya selalu menjadi dua kali lipat."),
(D, "MEDIUM", "3, 8, 20, 6, 10, 15, 12, 12, 10, ...", ["24", "14", "18", "5", "20"],
 "Ada tiga deret yang disusun bergiliran: 3, 6, 12, 24 dikali 2; 8, 10, 12 ditambah 2; dan 20, 15, 10 dikurangi 5. Giliran berikutnya adalah deret pertama, yaitu 24.",
 "Bila polanya kacau, ambil setiap bilangan ketiga."),
(D, "HOTS", "B, E, J, Q, ...", ["Z", "X", "Y", "V", "W"],
 "Nomor urut hurufnya 2, 5, 10, 17, dengan selisih 3, 5, 7, lalu 9. Berikutnya $17 + 9 = 26$, yaitu Z.",
 "Ubah huruf menjadi nomor urut abjad."),

(K, "EASY", "Diketahui:\n$P = \\frac{3}{7}$\n$Q = \\frac{4}{9}$\n\nHubungan yang benar adalah...", ["$P < Q$", "$P > Q$", "$P = Q$", "$P = 2Q$", "Hubungan $P$ dan $Q$ tidak dapat ditentukan"],
 "Kalikan silang: $3 \\times 9 = 27$ dan $4 \\times 7 = 28$. Karena $27 < 28$, maka $P < Q$.",
 "Kalikan silang untuk membandingkan dua pecahan."),
(K, "MEDIUM", "$P$ = jumlah semua sudut dalam sebuah segi lima (dalam derajat)\n$Q$ = tiga kali besar sudut lurus (dalam derajat)\n\nHubungan yang benar adalah...", ["$P = Q$", "$P > Q$", "$P < Q$", "$P = 2Q$", "Hubungan $P$ dan $Q$ tidak dapat ditentukan"],
 "Segi lima terbagi menjadi tiga segitiga, sehingga jumlah sudutnya $3 \\times 180 = 540$. Tiga kali sudut lurus juga $3 \\times 180 = 540$.",
 "Jumlah sudut segi-n adalah $(n - 2) \\times 180$."),
(K, "HOTS", "Bilangan $x$ memenuhi $x^2 = 49$.\n$P = x$\n$Q = 6$\n\nHubungan yang benar adalah...", ["Hubungan $P$ dan $Q$ tidak dapat ditentukan", "$P > Q$", "$P < Q$", "$P = Q$", "$P = Q + 1$"],
 "$x$ dapat bernilai $7$ atau $-7$. Jika $x = 7$, maka $P > Q$. Jika $x = -7$, maka $P < Q$. Karena hasilnya bisa berbeda, hubungannya tidak dapat ditentukan.",
 "Persamaan kuadrat bisa memiliki jawaban negatif."),

(C, "EASY", "Sebuah pelatihan dimulai pukul 08.45. Sesi pertama berlangsung 75 menit, lalu istirahat 15 menit, dan sesi kedua berlangsung 60 menit. Pelatihan selesai pukul...", ["11.15", "11.00", "11.30", "10.45", "11.45"],
 "Lama seluruhnya $75 + 15 + 60 = 150$ menit, atau 2 jam 30 menit. Pukul 08.45 ditambah 2 jam 30 menit adalah pukul 11.15.",
 "Jumlahkan menitnya dahulu, baru tambahkan ke jam mulai."),
(C, "MEDIUM", "Perhatikan grafik pengaduan warga berikut. Bulan dengan persentase penyelesaian tertinggi adalah...", ["Maret", "Januari", "Februari", "April", "Mei"],
 "Persentasenya: Januari $\\frac{60}{80} = 75\\%$, Februari $\\frac{90}{120} = 75\\%$, Maret $\\frac{90}{100} = 90\\%$, April $\\frac{105}{150} = 70\\%$, dan Mei $\\frac{100}{125} = 80\\%$. April memiliki jumlah selesai terbanyak, tetapi persentasenya terendah.",
 "Bandingkan bagian yang selesai dengan yang masuk, bukan jumlahnya saja."),
(C, "MEDIUM", "Nilai akhir seleksi dihitung dengan bobot tes tulis 50%, praktik 30%, dan wawancara 20%.\n\nTabel: Nilai lima peserta\n| Peserta | Tulis | Praktik | Wawancara |\n| --- | --- | --- | --- |\n| Ayu | 80 | 70 | 90 |\n| Bram | 76 | 90 | 75 |\n| Cakra | 84 | 75 | 70 |\n| Dina | 70 | 95 | 75 |\n| Eko | 78 | 80 | 74 |\n\nPeserta dengan nilai akhir tertinggi adalah...", ["Bram", "Ayu", "Cakra", "Dina", "Eko"],
 "Nilai Bram $38 + 27 + 15 = 80$. Ayu $40 + 21 + 18 = 79$, Cakra $42 + 22{,}5 + 14 = 78{,}5$, Dina $35 + 28{,}5 + 15 = 78{,}5$, dan Eko $39 + 24 + 14{,}8 = 77{,}8$.",
 "Kalikan tiap nilai dengan bobotnya, lalu jumlahkan."),
(C, "HOTS", "Kereta sepanjang 120 meter melintasi jembatan sepanjang 380 meter. Sejak bagian depannya masuk sampai bagian belakangnya keluar dari jembatan diperlukan 25 detik. Kecepatan kereta itu adalah...", ["72 km/jam", "54,72 km/jam", "37,44 km/jam", "60 km/jam", "90 km/jam"],
 "Jarak yang ditempuh adalah panjang jembatan ditambah panjang kereta, yaitu $380 + 120 = 500$ meter. Kecepatannya $500 : 25 = 20$ meter per detik, atau $20 \\times 3{,}6 = 72$ km/jam.",
 "Panjang kereta ikut dihitung sebagai jarak."),
]
