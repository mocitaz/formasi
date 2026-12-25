"""35 soal TIU untuk SKD #12. Kunci numerik dan analitis dihitung di sini, bukan ditulis dari ingatan."""
from fractions import Fraction as F
from itertools import combinations, permutations, product
from figural_skd12 import pohon

A, S, T = "Verbal — Analogi", "Verbal — Silogisme", "Verbal — Analitis"
H, D, K, C = "Numerik — Berhitung & Pecahan", "Numerik — Deret Angka", "Numerik — Perbandingan Kuantitatif", "Numerik — Soal Cerita"

# ---------- pemeriksaan analitis ----------
piket = [p for p in permutations("KLMNO") if p.index("L") == p.index("K") + 2 and p.index("N") == p.index("M") + 1 and p[0] != "M"]
assert piket == [tuple("KOLMN")]


duduk = set()
for p in permutations("BCDEF"):
    m = ("A",) + p; i = m.index
    if (i("B") - i("A")) % 6 == 3 and (i("C") - i("D")) % 6 in (1, 5) and (i("E") - i("B")) % 6 == 1 and (i("F") - i("D")) % 6 == 3: duduk.add(m)
assert duduk == {tuple("ACDBEF")}
hasil = []
laga = list(combinations("ABCD", 2))
for r in product((0, 1, 2), repeat=6):       # 0 tim pertama menang, 1 seri, 2 tim kedua menang
    n = dict.fromkeys("ABCD", 0); seri = dict.fromkeys("ABCD", 0)
    for (a, b), x in zip(laga, r):
        n[a] += (3, 1, 0)[x]; n[b] += (0, 1, 3)[x]
        if x == 1: seri[a] += 1; seri[b] += 1
    if n["A"] == 9 and n["B"] == 4 and n["C"] == 4: hasil.append((n["D"], dict(zip(laga, r))[("B", "C")]))
assert set(hasil) == {(0, 1)}

# ---------- pemeriksaan numerik ----------
assert F(2, 5) + F(6, 10) * F(1, 4) == F(55, 100)
assert F(3**5 - 3**4, 3**3) == 6
assert F(48, 100) * 25 + F(125, 1000) * 56 == 19
assert F(36, 99) == F(4, 11)
assert 60 - 7 == 53 and 12 * 2 + 5 == 29 and 29 * 2 + 12 == 70
assert [48, 52, 26, 30, 15] == [96/2, 48+4, 52/2, 26+4, 30/2]
assert 10 + 18 + 33 == 61 and 2 + 3 + 5 == 10 and 3 + 5 + 10 == 18 and 5 + 10 + 18 == 33
assert F(3, 8) * 160 == 60 and F(65, 100) * 90 == F(117, 2)
assert 2 / (F(1, 60) + F(1, 40)) == 48
assert 6 * 250000 == 15 * 100000
hadir, lulus = [40, 25, 35], [30, 20, 28]
assert F(sum(lulus), sum(hadir)) == F(78, 100)
assert sum(pohon) == 800 and max(pohon) - F(sum(pohon), 5) == 80
assert 1 - F(3, 10) == F(7, 10) and len(list(combinations("wwwpp", 2))) == 10

TIU = [
(A, "EASY", "HAKIM : MEMUTUS = JAKSA : ...", ["MENUNTUT", "MEMBELA", "MENAHAN", "MENCATAT", "MENENGAHI"],
 "Tugas utama hakim dalam sidang adalah memutus perkara, sedangkan tugas utama jaksa adalah menuntut.", "Buat kalimat: tugas X dalam sidang adalah Y."),
(A, "MEDIUM", "PROLOG : EPILOG = FAJAR : ...", ["SENJA", "SIANG", "MATAHARI", "PAGI", "MALAM"],
 "Prolog membuka dan epilog menutup sebuah pertunjukan. Fajar membuka hari terang, dan senja menutupnya.", "Pasangannya adalah pembuka dan penutup, bukan urutan berikutnya."),
(A, "MEDIUM", "HAUS : MINUM : SEGAR = ... : ... : ...", ["LELAH : ISTIRAHAT : BUGAR", "SAKIT : DEMAM : OBAT", "LAPAR : NASI : MAKAN", "KOTOR : SABUN : MANDI", "DINGIN : HUJAN : BASAH"],
 "Haus adalah keadaan yang diatasi dengan minum dan menghasilkan keadaan segar. Lelah diatasi dengan istirahat dan menghasilkan keadaan bugar. Pada pilihan lain, urutan keadaan, tindakan, dan hasil tidak terpenuhi.", "Urutannya: keadaan, tindakan, hasil."),
(A, "HOTS", "AKSIOMA : TEOREMA = PREMIS : ...", ["SIMPULAN", "HIPOTESIS", "DEFINISI", "PERTANYAAN", "ANGGAPAN"],
 "Aksioma adalah pernyataan yang diterima sebagai dasar, lalu teorema diturunkan darinya. Premis menjadi dasar penalaran, dan simpulan diturunkan darinya. Anggapan setara dengan premis, bukan hasilnya.", "Cari yang diturunkan dari kata pertama."),

(S, "EASY", "Jika stok kertas habis, pencetakan surat ditunda.\nHari ini stok kertas habis.\n\nSimpulan yang tepat adalah...",
 ["Hari ini pencetakan surat ditunda.", "Hari ini pencetakan surat tetap berjalan.", "Stok kertas habis karena pencetakan surat.", "Pencetakan surat hanya ditunda bila kertas habis.", "Besok stok kertas akan tersedia."],
 "Syaratnya terpenuhi, jadi akibatnya berlaku: pencetakan surat ditunda. Aturan itu tidak menyatakan bahwa kertas habis adalah satu-satunya penyebab.", "Syarat terpenuhi, akibat berlaku."),
(S, "MEDIUM", "Setiap arsip disimpan secara digital atau cetak.\nSemua arsip digital memiliki cadangan.\nArsip pajak tidak disimpan secara cetak.\n\nSimpulan yang tepat adalah...",
 ["Arsip pajak memiliki cadangan.", "Arsip pajak tidak memiliki cadangan.", "Semua arsip cetak tidak memiliki cadangan.", "Semua arsip yang memiliki cadangan adalah arsip digital.", "Arsip pajak disimpan secara digital dan cetak."],
 "Arsip pajak tidak cetak, jadi pasti digital. Semua arsip digital memiliki cadangan, sehingga arsip pajak memiliki cadangan. Keadaan arsip cetak tidak disebutkan.", "Coret pilihan yang tidak berlaku, lalu lanjutkan ke aturan berikutnya."),
(S, "MEDIUM", "\"Jika semua anggota hadir, rapat dimulai tepat waktu.\"\n\nPernyataan yang senilai dengan pernyataan itu adalah...",
 ["Jika rapat tidak dimulai tepat waktu, ada anggota yang tidak hadir.", "Jika rapat dimulai tepat waktu, semua anggota hadir.", "Jika ada anggota yang tidak hadir, rapat tidak dimulai tepat waktu.", "Jika rapat tidak dimulai tepat waktu, semua anggota tidak hadir.", "Semua anggota hadir dan rapat dimulai tepat waktu."],
 "Pernyataan jika P maka Q senilai dengan jika bukan Q maka bukan P. Ingkaran semua anggota hadir adalah ada anggota yang tidak hadir, bukan semua anggota tidak hadir.", "Balik urutannya, lalu ingkari keduanya."),
(S, "HOTS", "Setiap panitia yang bisa berbahasa isyarat bertugas di pintu utama.\nTidak ada petugas pintu utama yang bekerja malam.\nSemua panitia dari kampus bekerja malam.\n\nSimpulan yang tepat adalah...",
 ["Tidak ada panitia dari kampus yang bisa berbahasa isyarat.", "Semua petugas pintu utama bisa berbahasa isyarat.", "Sebagian panitia dari kampus bertugas di pintu utama.", "Semua panitia yang bekerja malam berasal dari kampus.", "Semua panitia yang tidak bekerja malam bisa berbahasa isyarat."],
 "Panitia dari kampus bekerja malam, jadi tidak ada yang bertugas di pintu utama. Karena semua yang bisa berbahasa isyarat bertugas di sana, tidak ada panitia kampus yang bisa berbahasa isyarat.", "Rangkai dari panitia kampus: malam, bukan pintu utama, bukan isyarat."),

(T, "EASY", "Sepuluh orang mengantre dalam satu baris. Dito berada di urutan keempat dari depan, sedangkan Eka di urutan ketiga dari belakang. Banyak orang di antara Dito dan Eka adalah...",
 ["3 orang", "2 orang", "4 orang", "5 orang", "7 orang"],
 "Urutan ketiga dari belakang pada antrean sepuluh orang adalah urutan kedelapan dari depan. Di antara urutan keempat dan kedelapan ada urutan 5, 6, dan 7, yaitu tiga orang.", "Ubah dahulu semua letak menjadi hitungan dari depan."),
(T, "MEDIUM", "Lima petugas, K, L, M, N, dan O, piket dari Senin sampai Jumat, satu orang setiap hari.\n(1) L piket dua hari setelah K.\n(2) N piket tepat sehari setelah M.\n(3) M tidak piket pada hari Senin.\n\nPetugas yang piket pada hari Selasa adalah...",
 ["O", "K", "L", "M", "N"],
 "Bila K Senin, L Rabu, lalu M dan N mengisi Kamis dan Jumat sehingga O Selasa. Bila K Selasa dan L Kamis, tidak ada dua hari berurutan untuk M dan N. Bila K Rabu dan L Jumat, M harus Senin, padahal dilarang.", "Letakkan pasangan yang berjarak tetap dahulu, lalu cari dua hari berurutan."),
(T, "MEDIUM", "Enam orang, A, B, C, D, E, dan F, duduk mengelilingi meja bundar dengan jarak yang sama dan menghadap ke meja.\n(1) A berhadapan dengan B.\n(2) E duduk tepat di sebelah B searah jarum jam.\n(3) F berhadapan dengan D.\n(4) C duduk di sebelah D.\n\nOrang yang duduk berhadapan dengan E adalah...",
 ["C", "D", "F", "A", "B"],
 "Beri nomor kursi 1 sampai 6 searah jarum jam dengan A di kursi 1. B di kursi 4 dan E di kursi 5. F dan D berhadapan, jadi menempati kursi 3 dan 6, dan C di kursi 2. Kursi 2 berhadapan dengan kursi 5, sehingga C berhadapan dengan E.", "Tetapkan satu orang di kursi pertama, lalu isi pasangan yang berhadapan."),
(T, "HOTS", "Empat tim, A, B, C, dan D, saling bertanding satu kali. Menang bernilai 3, seri bernilai 1, dan kalah bernilai 0. Nilai akhir A adalah 9, sedangkan B dan C masing-masing 4.\n\nPernyataan yang pasti benar adalah...",
 ["Pertandingan B melawan C berakhir seri.", "Pertandingan B melawan C dimenangi B.", "Tim D memperoleh nilai 1.", "Tim D pernah bermain seri.", "Tim C mengalahkan tim A."],
 "Nilai A 9 berarti A menang atas B, C, dan D. B memperoleh 4 dari dua laga tersisa, yaitu satu kali menang dan satu kali seri, begitu juga C. Karena B dan C tidak mungkin sama-sama menang saat bertemu, keduanya seri dan masing-masing mengalahkan D. Nilai D adalah 0.", "Mulai dari tim bernilai penuh, lalu uraikan nilai 4 menjadi 3 + 1."),

(H, "EASY", "Nilai dari $\\frac{2}{5} + 0{,}6 \\times 25\\%$ adalah...", ["$0{,}55$", "$0{,}25$", "$0{,}65$", "$1{,}90$", "$0{,}40$"],
 "Perkalian dikerjakan dahulu: $0{,}6 \\times 0{,}25 = 0{,}15$. Hasilnya $0{,}4 + 0{,}15 = 0{,}55$.", "Kerjakan perkalian sebelum penjumlahan."),
(H, "MEDIUM", "Nilai dari $\\frac{3^5 - 3^4}{3^3}$ adalah...", ["$6$", "$3$", "$9$", "$2$", "$18$"],
 "Keluarkan faktor $3^4$: $\\frac{3^4(3 - 1)}{3^3} = 3 \\times 2 = 6$.", "Keluarkan pangkat yang lebih kecil sebagai faktor."),
(H, "MEDIUM", "Nilai dari $48\\% \\times 25 + 12{,}5\\% \\times 56$ adalah...", ["$19$", "$17$", "$20$", "$18$", "$21$"],
 "$48\\% \\times 25 = 25\\% \\times 48 = 12$ dan $12{,}5\\% \\times 56 = \\frac{1}{8} \\times 56 = 7$. Jumlahnya $19$.", "Persen boleh ditukar: a% dari b sama dengan b% dari a."),
(H, "HOTS", "Bilangan desimal berulang $0{,}363636\\ldots$ sama dengan pecahan paling sederhana $\\frac{a}{b}$. Nilai $a + b$ adalah...", ["$15$", "$34$", "$45$", "$135$", "$11$"],
 "Misalkan $n = 0{,}3636\\ldots$, maka $100n = 36{,}3636\\ldots$ dan $99n = 36$. Jadi $n = \\frac{36}{99} = \\frac{4}{11}$, sehingga $a + b = 15$.", "Dua angka yang berulang berarti penyebutnya 99, lalu sederhanakan."),

(D, "EASY", "81, 74, 67, 60, ...", ["53", "54", "52", "55", "51"], "Setiap bilangan berkurang 7, sehingga berikutnya $60 - 7 = 53$.", "Cek selisih dua pasang pertama."),
(D, "MEDIUM", "1, 2, 5, 12, 29, ...", ["70", "58", "63", "46", "87"], "Setiap bilangan adalah dua kali bilangan sebelumnya ditambah bilangan sebelum itu: $2 \\times 29 + 12 = 70$.", "Coba kalikan dua, lalu lihat kekurangannya."),
(D, "MEDIUM", "96, 48, 52, 26, 30, ...", ["15", "34", "13", "60", "26"], "Polanya bergantian dibagi 2 dan ditambah 4. Setelah 30 giliran dibagi 2, sehingga hasilnya 15.", "Tulis operasi di antara tiap pasangan."),
(D, "HOTS", "2, 3, 5, 10, 18, 33, ...", ["61", "51", "56", "66", "48"], "Mulai suku keempat, setiap bilangan adalah jumlah tiga bilangan sebelumnya. Suku berikutnya $10 + 18 + 33 = 61$.", "Bila jumlah dua suku tidak cocok, coba tiga suku."),

(K, "EASY", "Diketahui:\n$P = \\frac{3}{8} \\times 160$\n$Q = 65\\% \\times 90$\n\nHubungan yang benar adalah...", ["$P > Q$", "$P < Q$", "$P = Q$", "$P = 2Q$", "Hubungan $P$ dan $Q$ tidak dapat ditentukan"],
 "$P = 60$ dan $Q = 58{,}5$, sehingga $P > Q$.", "Hitung keduanya; angkanya sederhana."),
(K, "MEDIUM", "Seorang kurir berangkat dengan kecepatan 60 km/jam dan pulang lewat jalan yang sama dengan kecepatan 40 km/jam.\n\n$P$ = kecepatan rata-rata pergi dan pulang (km/jam)\n$Q$ = 50\n\nHubungan yang benar adalah...", ["$P < Q$", "$P = Q$", "$P > Q$", "$P = 2Q$", "Hubungan $P$ dan $Q$ tidak dapat ditentukan"],
 "Misalkan jaraknya 120 km. Waktu pergi 2 jam dan pulang 3 jam, sehingga kecepatan rata-ratanya $\\frac{240}{5} = 48$ km/jam. Nilai ini berlaku untuk jarak berapa pun.", "Waktu pulang lebih lama, jadi rata-ratanya tertarik ke 40."),
(K, "HOTS", "Bilangan $a$ dan $b$ memenuhi $a < b < 0$.\n\n$P = a^2$\n$Q = ab$\n\nHubungan yang benar adalah...", ["$P > Q$", "$P < Q$", "$P = Q$", "$P = -Q$", "Hubungan $P$ dan $Q$ tidak dapat ditentukan"],
 "$P - Q = a(a - b)$. Nilai $a$ negatif dan $a - b$ juga negatif, sehingga hasil kalinya positif. Jadi $P > Q$. Contohnya $a = -3$ dan $b = -2$: $9 > 6$.", "Coba dua bilangan negatif, lalu pastikan dengan tanda selisihnya."),

(C, "EASY", "Pada peta berskala 1 : 250.000, jarak dua kantor kecamatan adalah 6 cm. Jarak sebenarnya adalah...", ["15 km", "1,5 km", "150 km", "24 km", "42 km"],
 "$6 \\times 250.000 = 1.500.000$ cm, sama dengan 15 km.", "1 km sama dengan 100.000 cm."),
(C, "MEDIUM", "Perhatikan grafik jumlah pohon yang ditanam di lima desa berikut. Selisih antara jumlah pohon di desa terbanyak dan rata-rata kelima desa adalah...", ["80 pohon", "90 pohon", "70 pohon", "150 pohon", "40 pohon"],
 "Jumlah seluruhnya $120 + 200 + 150 + 90 + 240 = 800$, sehingga rata-ratanya $160$. Selisihnya $240 - 160 = 80$ pohon.", "Hitung rata-rata dahulu, baru selisihnya."),
(C, "MEDIUM", "Perhatikan tabel berikut.\n\nTabel: Hasil pelatihan\n| Kelas | Hadir | Lulus |\n| --- | --- | --- |\n| Pagi | 40 | 30 |\n| Siang | 25 | 20 |\n| Malam | 35 | 28 |\n\nPersentase peserta hadir yang lulus dari ketiga kelas adalah...", ["78%", "80%", "75%", "77%", "82%"],
 "Jumlah lulus $30 + 20 + 28 = 78$ dan jumlah hadir $40 + 25 + 35 = 100$. Persentasenya $78\\%$. Merata-ratakan persentase tiap kelas memberi hasil keliru karena jumlah pesertanya berbeda.", "Jumlahkan orangnya dahulu, jangan rata-ratakan persennya."),
(C, "HOTS", "Dua orang dipilih secara acak dari tiga perempuan dan dua laki-laki. Peluang terpilih sedikitnya satu laki-laki adalah...", ["$\\frac{7}{10}$", "$\\frac{3}{10}$", "$\\frac{3}{5}$", "$\\frac{2}{5}$", "$\\frac{9}{10}$"],
 "Banyak cara memilih dua dari lima orang adalah 10. Pilihan tanpa laki-laki, yaitu dua dari tiga perempuan, ada 3. Peluangnya $1 - \\frac{3}{10} = \\frac{7}{10}$.", "Sedikitnya satu sama dengan satu dikurangi tidak ada."),
]
