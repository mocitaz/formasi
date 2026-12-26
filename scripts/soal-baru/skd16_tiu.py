"""27 soal teks TIU untuk SKD #16. Jawaban numerik dan analitis diperiksa ulang dengan assert."""
from fractions import Fraction as F
from itertools import permutations

A, S, T = "Verbal — Analogi", "Verbal — Silogisme", "Verbal — Analitis"
H, D, K, C = "Numerik — Berhitung & Pecahan", "Numerik — Deret Angka", "Numerik — Perbandingan Kuantitatif", "Numerik — Soal Cerita"

sandi = lambda w: "-".join(str(ord(c) - 64) for c in w)
assert sandi("BUKU") == "2-21-11-21" and sandi("KOTA") == "11-15-20-1"
x, y, a = 0, 0, 0                                      # arah 0 utara, 1 timur, 2 selatan, 3 barat
for p in ("3", "kanan", "2", "kanan", "5", "kiri", "1"):
    if p == "kanan": a = (a + 1) % 4
    elif p == "kiri": a = (a - 1) % 4
    else: x += (0, 1, 0, -1)[a] * int(p); y += (1, 0, -1, 0)[a] * int(p)
assert (x, y) == (3, -2)
assert 3 ** 2 == 9                                     # n penimbangan memisahkan paling banyak 3^n koin

assert F(3, 5) * 250 - F(20, 100) * 350 == 80 and F(1, 2) ** 3 * 16 + F(3, 2) == F(7, 2) and 18 * 37 + 18 * 63 == 1800
assert [(a, a - 5) for a in range(1, 50) if a * a - (a - 5) ** 2 == 85] == [(11, 6)]
assert [4, 9, 19, 34, 54, 79] == [4 + 5 * n * (n + 1) // 2 for n in range(6)]
assert [2 * 3, 5 * 3, 14 * 3] == [6, 15, 42] and [6 - 1, 15 - 1, 42 - 1] == [5, 14, 41]
assert [sum(i * i for i in range(1, n + 1)) for n in range(1, 7)] == [1, 5, 14, 30, 55, 91]
assert 50 > 7 ** 2 and F(sum(range(1, 100)), 99) == F(sum(range(2, 99, 2)), 49) == 50 and F(11, 10) ** 3 - 1 == F(331, 1000)
assert F(3, 10) * 750 == 225 and F(4, 10) * 70 + F(6, 10) * 90 == 82
assert len([p for p in permutations("ABCDE", 3) if p[0] in "AE"]) == 24
naik = {"Madu": F(10, 40), "Teh": F(16, 80), "Kopi": F(24, 120), "Gula": F(11, 50), "Beras": F(46, 200)}
assert max(naik, key=naik.get) == "Madu" and sorted(naik.values())[-2] < F(1, 4)

TIU = [
(A, "EASY", "KAKI : SEPATU = KEPALA : ...", ["TOPI", "RAMBUT", "SISIR", "LEHER", "KALUNG"],
 "Sepatu dipakai di kaki. Topi dipakai di kepala. Sisir dipakai untuk rambut, tetapi tidak dikenakan di kepala.", "Buat kalimat: Y dikenakan di X."),
(A, "MEDIUM", "MIKROSKOP : KECIL = TELESKOP : ...", ["JAUH", "BESAR", "BINTANG", "LENSA", "TERANG"],
 "Mikroskop dipakai untuk melihat benda yang kecil. Teleskop dipakai untuk melihat benda yang jauh. Bintang adalah contoh bendanya, bukan sifatnya.", "Hubungannya: alat dan sifat benda yang dilihat."),
(A, "HOTS", "MENDUNG : HUJAN : BANJIR = ... : ... : ...", ["BEGADANG : MENGANTUK : KECELAKAAN", "KECELAKAAN : MENGANTUK : BEGADANG", "PAGI : SIANG : MALAM", "GURU : MURID : SEKOLAH", "API : AIR : TANAH"],
 "Mendung mendahului hujan, dan hujan dapat menyebabkan banjir. Begadang menyebabkan mengantuk, dan mengantuk dapat menyebabkan kecelakaan. Pagi, siang, dan malam berurutan, tetapi tidak saling menyebabkan.", "Bedakan urutan waktu dengan hubungan sebab-akibat."),
(A, "HOTS", "LATEN : TAMPAK = SEMENTARA : ...", ["TETAP", "SEBENTAR", "BERGANTI", "SEKARANG", "TERTUNDA"],
 "Laten berarti tersembunyi, lawannya tampak. Sementara berarti tidak untuk selamanya, lawannya tetap. Sebentar justru sejalan dengan sementara.", "Tentukan arti kata yang jarang dipakai lebih dahulu."),

(S, "EASY", "Semua laporan berkode M sudah diperiksa.\nLaporan di meja Rini belum diperiksa.\n\nSimpulan yang tepat adalah...",
 ["Laporan di meja Rini tidak berkode M.", "Laporan di meja Rini berkode M.", "Semua laporan yang sudah diperiksa berkode M.", "Laporan di meja Rini tidak perlu diperiksa.", "Rini belum menerima laporan berkode M."],
 "Laporan berkode M pasti sudah diperiksa. Laporan di meja Rini belum diperiksa, jadi tidak mungkin berkode M.", "Tidak memiliki sifatnya berarti bukan anggotanya."),
(S, "MEDIUM", "Setiap pegawai memilih tepat satu hari pelatihan, yaitu Senin atau Kamis.\nSemua peserta pelatihan Senin naik bus kantor.\nBudi, seorang pegawai, tidak naik bus kantor.\n\nSimpulan yang tepat adalah...",
 ["Budi memilih pelatihan hari Kamis.", "Budi memilih pelatihan hari Senin.", "Budi tidak mengikuti pelatihan.", "Semua peserta Kamis tidak naik bus kantor.", "Budi mengikuti pelatihan pada kedua hari."],
 "Budi tidak naik bus, jadi ia bukan peserta hari Senin. Karena setiap pegawai memilih tepat satu hari, Budi memilih Kamis. Peserta Kamis lainnya mungkin saja naik bus.", "Coret satu pilihan, sisanya pasti."),
(S, "HOTS", "\"Jika lampu hijau, kendaraan berjalan. Kendaraan berjalan. Jadi, lampu hijau.\"\n\nPenalaran yang memiliki kesalahan yang sama adalah...",
 ["Jika hujan, jalan basah. Jalan basah. Jadi, hujan.", "Jika hujan, jalan basah. Hujan. Jadi, jalan basah.", "Jika hujan, jalan basah. Jalan tidak basah. Jadi, tidak hujan.", "Semua kucing berkumis. Mimi kucing. Jadi, Mimi berkumis.", "Hari ini hujan atau cerah. Tidak hujan. Jadi, cerah."],
 "Kesalahannya adalah menyimpulkan sebab dari akibat. Kendaraan dapat berjalan karena alasan lain, dan jalan dapat basah karena disiram. Empat pilihan lain adalah penalaran yang sah.", "Tulis bentuknya: jika P maka Q; Q; jadi P."),
(S, "HOTS", "Hanya peserta yang lulus tahap satu dapat mengikuti tahap dua.\nHanya peserta yang mengikuti tahap dua dapat diwawancarai.\nSari diwawancarai, sedangkan Tuti lulus tahap satu.\n\nSimpulan yang pasti benar adalah...",
 ["Sari lulus tahap satu.", "Tuti mengikuti tahap dua.", "Tuti diwawancarai.", "Sari dan Tuti sama-sama diterima.", "Semua yang lulus tahap satu diwawancarai."],
 "Sari diwawancarai, jadi ia mengikuti tahap dua, sehingga pasti lulus tahap satu. Lulus tahap satu adalah syarat, bukan jaminan, jadi keadaan Tuti selanjutnya tidak diketahui.", "Kata hanya menunjukkan syarat yang wajib dipenuhi."),

(T, "MEDIUM", "Dalam sebuah sandi, BUKU ditulis 2-21-11-21. Dengan aturan yang sama, KOTA ditulis...",
 ["11-15-20-1", "11-14-20-1", "10-15-20-1", "11-15-19-1", "1-20-15-11"],
 "Setiap huruf diganti dengan nomor urutnya: K = 11, O = 15, T = 20, dan A = 1.", "Cocokkan huruf pertama contoh dengan urutan abjad."),
(T, "MEDIUM", "Citra seorang perempuan. Budi adalah satu-satunya saudara kandung Citra, dan Budi memiliki anak bernama Dodi. Hubungan Citra dengan Dodi adalah...",
 ["bibi", "ibu", "sepupu", "nenek", "kakak"],
 "Dodi adalah anak dari saudara kandung Citra. Saudara perempuan ayah disebut bibi.", "Gambar pohon keluarganya."),
(T, "HOTS", "Dari sembilan koin yang tampak sama, satu koin lebih ringan. Dengan timbangan dua lengan tanpa anak timbangan, banyak penimbangan paling sedikit yang pasti cukup untuk menemukan koin itu adalah...",
 ["2 kali", "1 kali", "3 kali", "4 kali", "8 kali"],
 "Timbang 3 koin melawan 3 koin. Sisi yang lebih ringan, atau 3 koin sisanya bila seimbang, memuat koin yang dicari. Dari 3 koin itu, timbang 1 melawan 1. Jadi, dua kali pasti cukup, sedangkan satu kali tidak.", "Bagi menjadi tiga kelompok, bukan dua."),
(T, "HOTS", "Sebuah robot menghadap utara. Ia maju 3 langkah, berbelok ke kanan, maju 2 langkah, berbelok ke kanan, maju 5 langkah, berbelok ke kiri, lalu maju 1 langkah. Letak robot sekarang dari titik awal adalah...",
 ["3 langkah ke timur dan 2 langkah ke selatan", "3 langkah ke timur dan 2 langkah ke utara", "1 langkah ke timur dan 2 langkah ke selatan", "2 langkah ke timur dan 3 langkah ke selatan", "3 langkah ke barat dan 2 langkah ke selatan"],
 "Robot ke utara 3, ke timur 2, ke selatan 5, lalu berbelok ke kiri sehingga menghadap timur dan maju 1. Jumlahnya timur 3 dan selatan 5 − 3 = 2.", "Catat arah hadapnya setiap kali berbelok."),

(H, "EASY", "Nilai dari $\\frac{3}{5} \\times 250 - 20\\% \\times 350$ adalah...", ["$80$", "$70$", "$90$", "$100$", "$220$"],
 "$\\frac{3}{5} \\times 250 = 150$ dan $20\\% \\times 350 = 70$. Selisihnya $80$.", "Kerjakan kedua perkalian sebelum mengurangkan."),
(H, "MEDIUM", "Nilai dari $0{,}5^3 \\times 16 + 1{,}5$ adalah...", ["$3{,}5$", "$2{,}5$", "$5{,}5$", "$9{,}5$", "$25{,}5$"],
 "$0{,}5^3 = 0{,}125$ dan $0{,}125 \\times 16 = 2$. Jumlahnya $2 + 1{,}5 = 3{,}5$.", "Ubah 0,5 menjadi setengah."),
(H, "MEDIUM", "Nilai dari $18 \\times 37 + 18 \\times 63$ adalah...", ["$1.800$", "$1.700$", "$1.818$", "$1.890$", "$3.600$"],
 "$18 \\times (37 + 63) = 18 \\times 100 = 1.800$.", "Keluarkan bilangan yang sama."),
(H, "HOTS", "Diketahui $a - b = 5$ dan $a^2 - b^2 = 85$. Nilai $a$ adalah...", ["$11$", "$6$", "$12$", "$17$", "$16$"],
 "$a^2 - b^2 = (a - b)(a + b)$, sehingga $a + b = 85 : 5 = 17$. Dari $a + b = 17$ dan $a - b = 5$, diperoleh $2a = 22$ dan $a = 11$.", "Selisih kuadrat selalu dapat difaktorkan."),

(D, "EASY", "64, 32, 16, 8, ...", ["4", "0", "2", "3", "6"], "Setiap bilangan dibagi 2. Jadi, 8 : 2 = 4.", "Bandingkan dua bilangan berdekatan."),
(D, "MEDIUM", "4, 9, 19, 34, 54, ...", ["79", "69", "74", "78", "84"], "Selisihnya kelipatan lima: 5, 10, 15, 20, lalu 25. Jadi, 54 + 25 = 79.", "Tulis selisihnya."),
(D, "HOTS", "2, 6, 5, 15, 14, 42, ...", ["41", "39", "40", "84", "126"], "Polanya bergantian dikali 3 dan dikurangi 1. Setelah 42 giliran dikurangi 1, sehingga hasilnya 41.", "Tentukan giliran operasi berikutnya, bukan hanya polanya."),
(D, "HOTS", "1, 5, 14, 30, 55, ...", ["91", "80", "85", "90", "96"], "Selisihnya 4, 9, 16, 25, yaitu bilangan kuadrat. Berikutnya 36, sehingga 55 + 36 = 91.", "Kenali selisihnya sebagai bilangan kuadrat."),

(K, "MEDIUM", "Diketahui:\n$P = \\sqrt{50}$\n$Q = 7$\n\nHubungan yang benar adalah...",
 ["$P > Q$", "$P < Q$", "$P = Q$", "$P = 5Q$", "Hubungan $P$ dan $Q$ tidak dapat ditentukan"], "$Q = \\sqrt{49}$. Karena $50 > 49$, $P > Q$.", "Bandingkan kuadratnya."),
(K, "MEDIUM", "$P$ = rata-rata semua bilangan bulat dari 1 sampai 99\n$Q$ = rata-rata semua bilangan genap dari 2 sampai 98\n\nHubungan yang benar adalah...",
 ["$P = Q$", "$P > Q$", "$P < Q$", "$P = 2Q$", "Hubungan $P$ dan $Q$ tidak dapat ditentukan"], "Rata-rata barisan yang jaraknya tetap sama dengan rata-rata suku pertama dan terakhir. $P = (1 + 99) : 2 = 50$ dan $Q = (2 + 98) : 2 = 50$.", "Cukup pakai suku pertama dan terakhir."),
(K, "HOTS", "Setiap rusuk sebuah kubus diperpanjang 10%.\n\n$P$ = persentase kenaikan volumenya\n$Q = 30\\%$\n\nHubungan yang benar adalah...",
 ["$P > Q$", "$P < Q$", "$P = Q$", "$Q = 3P$", "Hubungan $P$ dan $Q$ tidak dapat ditentukan"], "Volumenya menjadi $1{,}1^3 = 1{,}331$ kali semula, jadi naik 33,1%. Kenaikan itu lebih besar daripada 30%, berapa pun panjang rusuknya.", "Kenaikan berlipat dikalikan, bukan dijumlahkan."),

(C, "MEDIUM", "Dana Rp750.000 dibagi kepada tiga regu dengan perbandingan 2 : 3 : 5. Selisih bagian terbesar dan terkecil adalah...",
 ["Rp225.000", "Rp150.000", "Rp200.000", "Rp250.000", "Rp375.000"], "Jumlah bagiannya 10, jadi satu bagian Rp75.000. Selisihnya 5 − 2 = 3 bagian, yaitu Rp225.000.", "Hitung selisih bagiannya langsung."),
(C, "MEDIUM", "Perhatikan tabel berikut.\n\nTabel: Penjualan koperasi (kilogram)\n| Barang | 2025 | 2026 |\n| --- | --- | --- |\n| Madu | 40 | 50 |\n| Teh | 80 | 96 |\n| Kopi | 120 | 144 |\n| Gula | 50 | 61 |\n| Beras | 200 | 246 |\n\nBarang dengan persentase kenaikan penjualan terbesar adalah...",
 ["Madu", "Teh", "Kopi", "Gula", "Beras"], "Kenaikannya: Madu 25%, Teh 20%, Kopi 20%, Gula 22%, dan Beras 23%. Beras naik paling banyak dalam kilogram, tetapi bukan dalam persentase.", "Bagi kenaikannya dengan nilai awal."),
(C, "HOTS", "Nilai akhir dihitung dari 40% nilai tulis dan 60% nilai praktik. Dewi memperoleh nilai tulis 70. Agar nilai akhirnya sedikitnya 82, nilai praktik Dewi paling rendah...",
 ["90", "82", "85", "88", "94"], "Nilai tulis menyumbang 40% × 70 = 28. Kekurangannya 82 − 28 = 54, sehingga nilai praktiknya 54 : 0,6 = 90.", "Kurangi dahulu sumbangan nilai yang sudah diketahui."),
(C, "HOTS", "Kode ruangan terdiri atas tiga huruf berbeda yang diambil dari A, B, C, D, dan E. Huruf pertamanya harus huruf vokal. Banyak kode yang mungkin adalah...",
 ["24", "12", "40", "60", "125"], "Huruf pertama A atau E, jadi ada 2 pilihan. Huruf kedua memiliki 4 pilihan dan huruf ketiga 3 pilihan. Banyaknya 2 × 4 × 3 = 24.", "Isi dahulu tempat yang memiliki syarat."),
]
assert len(TIU) == 27
