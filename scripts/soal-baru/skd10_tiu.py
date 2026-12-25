"""35 soal TIU untuk SKD #10. Kunci numerik dan analitis dihitung di sini, bukan ditulis dari ingatan."""
from fractions import Fraction as F
from itertools import permutations
from math import sqrt

A, S, T = "Verbal — Analogi", "Verbal — Silogisme", "Verbal — Analitis"
H, D, K, C = "Numerik — Berhitung & Pecahan", "Numerik — Deret Angka", "Numerik — Perbandingan Kuantitatif", "Numerik — Soal Cerita"

# ---------- pemeriksaan analitis ----------
# loket: (Rina, Sari, Tono) -> nomor loket
assert [p for p in permutations((1, 2, 3)) if p[0] != 1 and p[1] not in (1, 3)] == [(3, 2, 1)]
# posisi di jalan lurus (meter, timur positif)
letak = {"P": 0, "Q": 300}; letak["R"] = letak["Q"] - 500; letak["S"] = (letak["P"] + letak["Q"]) / 2
assert abs(letak["R"] - letak["S"]) == 350
# lima lampu A-E: tepat tiga menyala, A -> B, C dan D berlawanan, D -> bukan A, dan E padam
lampu = [n for n in range(32) if (l := [bool(n >> k & 1) for k in range(5)]) and sum(l) == 3 and (not l[0] or l[1]) and l[2] != l[3] and not (l[3] and l[0]) and not l[4]]
assert lampu == [0b00111]
# tepat satu pernyataan benar: A "bukan saya", B "C pelakunya", C "bukan saya"
assert [x for x in "ABC" if sum((x != "A", x == "C", x != "C")) == 1] == ["A"]
# 30 pegawai, 18 dan 20 hadir: irisan minimum
assert 18 + 20 - 30 == 8

# ---------- pemeriksaan numerik ----------
assert F(125, 1000) * 64 + F(2, 5) * 45 == 26
assert F(3, 2) / F(3, 4) * F(6, 10) - F(1, 5) == 1
assert sqrt(25**2 - 24**2) + sqrt(13**2 - 12**2) == 12
assert F(8 + 15, 12) == F(23, 12) and F(8, 12) == F(2, 3) and F(12, 15) == F(4, 5)
r = [13]
for i in range(5): r.append(r[-1] + (5 if i % 2 == 0 else -2))
assert r == [13, 18, 16, 21, 19, 24]
assert 2 * 3 == 6 and 3 * 6 == 18 and 6 * 18 == 108 and 18 * 108 == 1944
assert [720 // 2, 360 // 3, 120 // 4, 30 // 5, 6 // 6] == [360, 120, 30, 6, 1]
s = [1]
for i in range(8): s.append(s[-1] * 3 if i % 2 == 0 else s[-1] + 1)
assert s == [1, 3, 4, 12, 13, 39, 40, 120, 121]
assert F(4, 10) ** 2 < F(4, 10) * F(5, 10)
assert 2 * 14 - 5 == 23
assert all((x + y) / 2 > sqrt(x * y) for x in range(2, 40) for y in range(1, x))
assert F(64, 8) * (5 - 3) == 16
assert 10 * 3000 + 10 * 4500 + 6 * 6000 == 111000
assert 25 + 40 + 20 + 15 == 100 and 480 * F(40 - 20, 100) == 96
assert 1 - F(3, 6) == 2 * (1 - F(3, 4))

TIU = [
(A, "EASY", "GERGAJI : KAYU = GUNTING : ...", ["KAIN", "JARUM", "PENJAHIT", "BENANG", "LIPATAN"],
 "Gergaji dipakai untuk memotong kayu, sedangkan gunting dipakai untuk memotong kain. Penjahit adalah pemakai gunting, bukan bahan yang dipotong.",
 "Buat kalimatnya: \"... dipakai untuk memotong ...\"."),
(A, "MEDIUM", "JANGKAR : KAPAL = PASAK : ...", ["TENDA", "PALU", "TANAH", "KEMAH", "PENDAKI"],
 "Jangkar menahan kapal agar tidak bergeser, sedangkan pasak menahan tenda agar tidak bergeser. Tanah adalah tempat pasak ditancapkan, setara dengan dasar laut, bukan kapal. Kemah berarti kegiatan atau tempat bermalamnya.",
 "Ucapkan: \"... menahan ... agar tidak bergeser\"."),
(A, "MEDIUM", "SUMUR : AIR : MINUM = ... : ... : ...", ["TAMBANG : BATU BARA : MEMBAKAR", "SEKOLAH : GURU : MENGAJAR", "PASAR : PEDAGANG : MEMBELI", "JENDELA : KACA : MEMBUKA", "KUE : TEPUNG : MENGADUK"],
 "Sumur adalah tempat mengambil air, dan air dipakai untuk minum. Tambang adalah tempat mengambil batu bara, dan batu bara dipakai untuk membakar. Guru dan pedagang adalah pelaku kegiatan, bukan bahan yang diambil.",
 "Unsur kedua harus diambil dari unsur pertama, lalu dipakai untuk unsur ketiga."),
(A, "HOTS", "FANATIK : ANTUSIAS = ... : ...", ["KIKIR : HEMAT", "HEMAT : BOROS", "BERANI : NEKAT", "RAJIN : TEKUN", "SEDIH : GEMBIRA"],
 "Fanatik adalah bentuk berlebihan dari antusias, sehingga unsur pertama bernilai negatif dan unsur kedua wajar. Kikir adalah bentuk berlebihan dari hemat. Berani : nekat memiliki hubungan yang sama, tetapi urutannya terbalik.",
 "Periksa arahnya: yang berlebihan harus disebut lebih dahulu."),

(S, "EASY", "Tidak ada peserta yang datang terlambat boleh memasuki ruang ujian.\nDimas boleh memasuki ruang ujian.\n\nSimpulan yang tepat adalah...",
 ["Dimas tidak datang terlambat.", "Dimas datang paling awal.", "Dimas lulus dalam ujian itu.", "Semua peserta datang tepat waktu.", "Peserta yang terlambat boleh menyusul."],
 "Jika Dimas terlambat, ia tidak boleh masuk. Karena ia boleh masuk, ia pasti tidak terlambat. Tidak ada keterangan bahwa ia datang paling awal atau lulus.",
 "Bandingkan satu orang dengan aturan \"tidak ada\", lalu tarik kebalikannya."),
(S, "MEDIUM", "Lampu tanda menyala jika dan hanya jika pintu brankas terkunci.\nJika pintu brankas tidak terkunci, petugas jaga dipanggil.\nMalam ini lampu tanda tidak menyala.\n\nSimpulan yang tepat adalah...",
 ["Petugas jaga dipanggil.", "Lampu tanda rusak.", "Pintu brankas terkunci.", "Petugas jaga lupa mengunci pintu.", "Tidak dapat ditarik simpulan."],
 "Karena berlaku dua arah, lampu yang tidak menyala berarti pintu tidak terkunci. Pintu yang tidak terkunci membuat petugas jaga dipanggil. Kerusakan lampu atau kelalaian petugas tidak disebut dalam pernyataan.",
 "\"Jika dan hanya jika\" boleh dibaca dari dua arah."),
(S, "MEDIUM", "Sebuah kantor memiliki 30 pegawai. Pelatihan pertama diikuti 18 pegawai dan pelatihan kedua diikuti 20 pegawai kantor itu.\n\nPernyataan yang pasti benar adalah...",
 ["Paling sedikit 8 pegawai mengikuti kedua pelatihan.", "Tepat 8 pegawai mengikuti kedua pelatihan.", "Ada pegawai yang tidak mengikuti pelatihan apa pun.", "Semua pegawai mengikuti paling sedikit satu pelatihan.", "Paling banyak 8 pegawai mengikuti kedua pelatihan."],
 "Jumlah keikutsertaan 18 + 20 = 38, padahal pegawainya hanya 30. Kelebihan 8 pasti berasal dari orang yang ikut dua kali. Jumlah itu bisa lebih banyak jika ada pegawai yang tidak ikut sama sekali, sehingga \"tepat\" dan \"paling banyak\" tidak pasti.",
 "Jumlahkan, kurangi total orang: itulah irisan paling kecil."),
(S, "HOTS", "Semua arsitek di kota itu kreatif.\nSebagian orang kreatif di kota itu adalah pelukis.\n\nSimpulan yang tepat adalah...",
 ["Hubungan arsitek dengan pelukis tidak dapat dipastikan.", "Sebagian arsitek di kota itu adalah pelukis.", "Tidak ada arsitek di kota itu yang menjadi pelukis.", "Semua pelukis di kota itu adalah arsitek.", "Sebagian pelukis di kota itu pasti arsitek."],
 "Arsitek hanyalah bagian dari orang kreatif. Pelukis yang kreatif mungkin arsitek, mungkin bukan. Karena kedua keadaan sama-sama sesuai dengan premis, hubungannya tidak dapat dipastikan.",
 "Jika penghubungnya hanya \"sebagian\", dua kelompok lain belum tentu bertemu."),

(T, "EASY", "Rina, Sari, dan Tono bertugas di loket 1, 2, dan 3, masing-masing satu orang.\n(1) Rina tidak bertugas di loket 1.\n(2) Sari tidak bertugas di loket 1 maupun loket 3.\n\nPetugas di loket 3 adalah...",
 ["Rina", "Sari", "Tono", "Rina atau Tono", "Sari atau Tono"],
 "Sari hanya mungkin di loket 2. Rina tidak di loket 1 dan loket 2 sudah terisi, sehingga Rina di loket 3. Tono di loket 1.",
 "Mulai dari orang yang pilihannya paling sedikit."),
(T, "MEDIUM", "Empat kantor terletak di satu jalan lurus dari barat ke timur.\n(1) Kantor Q berada 300 meter di sebelah timur kantor P.\n(2) Kantor R berada 500 meter di sebelah barat kantor Q.\n(3) Kantor S berada tepat di tengah antara kantor P dan kantor Q.\n\nJarak kantor R ke kantor S adalah...",
 ["350 meter", "150 meter", "200 meter", "450 meter", "650 meter"],
 "Letakkan P di titik 0. Q berada di 300, R di 300 − 500 = −200, dan S di 150. Jarak R ke S adalah 150 + 200 = 350 meter.",
 "Gambar garis bilangan dan jadikan P sebagai titik 0."),
(T, "MEDIUM", "Sebuah panel memiliki lima lampu: A, B, C, D, dan E.\n(1) Tepat tiga lampu menyala.\n(2) Jika A menyala, B juga menyala.\n(3) Di antara C dan D, tepat satu yang menyala.\n(4) A dan D tidak pernah menyala bersamaan.\n\nJika E padam, lampu yang menyala adalah...",
 ["A, B, dan C", "A, B, dan D", "B, C, dan D", "A, C, dan D", "A dan C saja"],
 "E padam, sehingga ketiga lampu berasal dari A, B, C, dan D. Hanya satu dari C dan D yang menyala, jadi A dan B harus menyala. Karena A menyala, D padam, sehingga yang menyala C.",
 "Hitung sisa lampu setelah syarat \"tepat satu\" dipakai."),
(T, "HOTS", "Kunci gudang hilang dan pelakunya satu di antara Adi, Beni, dan Caca.\nAdi berkata, \"Bukan saya.\"\nBeni berkata, \"Caca pelakunya.\"\nCaca berkata, \"Bukan saya.\"\n\nJika hanya satu dari ketiga pernyataan itu yang benar, pelakunya adalah...",
 ["Adi", "Beni", "Caca", "Adi atau Beni", "Tidak dapat ditentukan"],
 "Andaikan Adi pelakunya: pernyataan Adi salah, Beni salah, Caca benar, jadi tepat satu benar. Jika Beni pelakunya, pernyataan Adi dan Caca benar. Jika Caca pelakunya, pernyataan Adi dan Beni benar. Hanya kemungkinan pertama yang sesuai.",
 "Andaikan setiap orang sebagai pelaku, lalu hitung pernyataan yang benar."),

(H, "EASY", r"Nilai dari $0{,}125 \times 64 + \frac{2}{5} \times 45$ adalah...", ["$26$", "$24$", "$22$", "$28$", "$34$"],
 r"$0{,}125 = \frac{1}{8}$, sehingga $\frac{1}{8} \times 64 = 8$. Lalu $\frac{2}{5} \times 45 = 18$. Jumlahnya $8 + 18 = 26$.", r"Ingat $0{,}125 = \frac{1}{8}$."),
(H, "MEDIUM", r"Nilai dari $1\frac{1}{2} : \frac{3}{4} \times 0{,}6 - \frac{1}{5}$ adalah...", ["$1$", "$1{,}4$", "$0{,}8$", "$3\\frac{2}{15}$", "$0{,}475$"],
 r"Kerjakan dari kiri: $\frac{3}{2} : \frac{3}{4} = 2$, lalu $2 \times 0{,}6 = 1{,}2$, kemudian $1{,}2 - 0{,}2 = 1$.", "Kali dan bagi setara, jadi kerjakan berurutan dari kiri."),
(H, "MEDIUM", r"Nilai dari $\sqrt{25^2 - 24^2} + \sqrt{13^2 - 12^2}$ adalah...", ["$12$", "$2$", "$10$", "$14$", "$74$"],
 r"$25^2 - 24^2 = (25-24)(25+24) = 49$ dan $13^2 - 12^2 = 25$. Maka $\sqrt{49} + \sqrt{25} = 7 + 5 = 12$.", r"Pakai $a^2 - b^2 = (a-b)(a+b)$; akar selisih bukan selisih akar."),
(H, "HOTS", r"Diketahui $a : b = 2 : 3$ dan $b : c = 4 : 5$. Nilai $\frac{a + c}{b}$ adalah...", [r"$\frac{23}{12}$", r"$\frac{7}{3}$", r"$\frac{7}{4}$", r"$\frac{22}{15}$", r"$\frac{12}{23}$"],
 r"Samakan nilai $b$ menjadi 12: $a : b = 8 : 12$ dan $b : c = 12 : 15$. Maka $\frac{a+c}{b} = \frac{8 + 15}{12} = \frac{23}{12}$.", "Samakan dahulu bilangan yang muncul di kedua perbandingan."),

(D, "EASY", "13, 18, 16, 21, 19, ...", ["24", "17", "22", "23", "26"], "Polanya bergantian ditambah 5 dan dikurangi 2. Setelah 19, giliran ditambah 5, sehingga hasilnya 24.", "Naik-turun yang teratur berarti dua operasi bergantian."),
(D, "MEDIUM", "2, 3, 6, 18, 108, ...", ["1.944", "126", "648", "1.296", "2.160"], "Setiap suku adalah hasil kali dua suku sebelumnya: 2 × 3 = 6, 3 × 6 = 18, 6 × 18 = 108. Maka 18 × 108 = 1.944.", "Jika suku melonjak cepat, coba kalikan dua suku sebelumnya."),
(D, "MEDIUM", "720, 360, 120, 30, 6, ...", ["1", "0", "2", "3", "5"], "Pembaginya bertambah satu: dibagi 2, 3, 4, 5, lalu 6. Maka 6 : 6 = 1.", "Tulis hasil bagi antarsuku: 2, 3, 4, 5, ..."),
(D, "HOTS", "1, 3, 4, 12, 13, 39, 40, ..., ...", ["120 dan 121", "41 dan 123", "80 dan 81", "120 dan 123", "120 dan 360"], "Polanya bergantian dikali 3 dan ditambah 1: 1 → 3 → 4 → 12 → 13 → 39 → 40. Berikutnya 40 × 3 = 120, lalu 120 + 1 = 121.", "Perhatikan pasangan yang hanya berselisih 1."),

(K, "EASY", "Diketahui:\n" + r"$P = 0{,}4^2$" + "\n" + r"$Q = 0{,}4 \times 0{,}5$" + "\n\nHubungan yang benar adalah...", ["$P < Q$", "$P > Q$", "$P = Q$", "$P = 2Q$", "Hubungan $P$ dan $Q$ tidak dapat ditentukan"],
 r"$P = 0{,}4 \times 0{,}4 = 0{,}16$ dan $Q = 0{,}4 \times 0{,}5 = 0{,}20$, sehingga $P < Q$.", "Faktor 0,4 sama; cukup bandingkan 0,4 dengan 0,5."),
(K, "MEDIUM", "Lima tahun lagi umur Tia sama dengan dua kali umur Raka sekarang. Umur Raka sekarang 14 tahun.\n\n$P$ = umur Tia sekarang dalam tahun\n$Q$ = 23\n\nHubungan yang benar adalah...", ["$P = Q$", "$P > Q$", "$P < Q$", "$P = 2Q$", "Hubungan $P$ dan $Q$ tidak dapat ditentukan"],
 "Lima tahun lagi umur Tia 2 × 14 = 28 tahun. Umurnya sekarang 28 − 5 = 23 tahun, sehingga $P = Q$.", "Bedakan umur \"lima tahun lagi\" dengan umur \"sekarang\"."),
(K, "HOTS", r"Bilangan $x$ dan $y$ memenuhi $x > y > 0$." + "\n\n" + r"$P = \frac{x + y}{2}$" + "\n" + r"$Q = \sqrt{xy}$" + "\n\nHubungan yang benar adalah...", ["$P > Q$", "$P < Q$", "$P = Q$", "$P = 2Q$", "Hubungan $P$ dan $Q$ tidak dapat ditentukan"],
 r"$(\sqrt{x} - \sqrt{y})^2 > 0$ karena $x \neq y$. Jika dijabarkan, $x + y > 2\sqrt{xy}$, sehingga $\frac{x+y}{2} > \sqrt{xy}$. Contoh: $x = 9$ dan $y = 4$ memberi $6{,}5 > 6$.", "Coba dua pasang angka kuadrat, misalnya 9 dan 4 serta 16 dan 1."),

(C, "EASY", "Perbandingan pegawai pria dan wanita di sebuah kantor adalah 3 : 5. Jumlah seluruh pegawainya 64 orang. Selisih jumlah pegawai wanita dan pria adalah...", ["16 orang", "8 orang", "24 orang", "32 orang", "40 orang"],
 "Jumlah bagian 3 + 5 = 8, sehingga satu bagian 64 : 8 = 8 orang. Selisihnya 5 − 3 = 2 bagian, yaitu 16 orang.", "Hitung langsung selisih bagiannya."),
(C, "MEDIUM", "Perhatikan tabel berikut.\n\nTabel: Tarif air bersih per bulan\n| Pemakaian | Tarif per m³ |\n| --- | --- |\n| 10 m³ pertama | Rp3.000 |\n| 10 m³ kedua | Rp4.500 |\n| Selebihnya | Rp6.000 |\n\nSebuah keluarga memakai 26 m³ air dalam sebulan. Biaya yang harus dibayar adalah...", ["Rp111.000", "Rp117.000", "Rp156.000", "Rp105.000", "Rp78.000"],
 "10 m³ pertama: 10 × 3.000 = 30.000. 10 m³ kedua: 10 × 4.500 = 45.000. Sisanya 6 m³: 6 × 6.000 = 36.000. Jumlahnya Rp111.000.", "Tarif tertinggi hanya berlaku untuk kelebihannya, bukan seluruh pemakaian."),
(C, "MEDIUM", "Perhatikan diagram pembagian anggaran sebuah dinas berikut.\n\nJika anggaran seluruhnya Rp480 juta, selisih anggaran sarana dan operasional adalah...", ["Rp96 juta", "Rp20 juta", "Rp72 juta", "Rp120 juta", "Rp192 juta"],
 "Selisih persentasenya 40% − 20% = 20%. Maka 20% × 480 juta = Rp96 juta.", "Kurangi persennya dahulu, baru kalikan sekali."),
(C, "HOTS", "Dua lilin sama panjang dinyalakan bersamaan saat listrik padam. Lilin pertama habis dalam 6 jam dan lilin kedua habis dalam 4 jam, masing-masing dengan laju tetap. Panjang lilin pertama menjadi dua kali panjang lilin kedua setelah...", ["3 jam", "1 jam", "2 jam", "2,5 jam", "3,5 jam"],
 r"Setelah $t$ jam, sisa lilin pertama $1 - \frac{t}{6}$ dan lilin kedua $1 - \frac{t}{4}$. Dari $1 - \frac{t}{6} = 2\left(1 - \frac{t}{4}\right)$ diperoleh $\frac{t}{2} - \frac{t}{6} = 1$, sehingga $t = 3$. Periksa: sisanya $\frac{1}{2}$ dan $\frac{1}{4}$.", "Coba langsung pilihan jawabannya: sisa pertama harus dua kali sisa kedua."),
]
