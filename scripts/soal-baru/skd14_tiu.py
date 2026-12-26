"""25 soal teks TIU untuk SKD #14 (numerik lebih banyak, ditambah 10 figural). Jawaban diperiksa ulang dengan assert."""
from fractions import Fraction as F
from itertools import permutations
from math import factorial, isqrt, lcm
from figural_skd14 import keluar, masuk

A, S, T = "Verbal — Analogi", "Verbal — Silogisme", "Verbal — Analitis"
H, D, K, C = "Numerik — Berhitung & Pecahan", "Numerik — Deret Angka", "Numerik — Perbandingan Kuantitatif", "Numerik — Soal Cerita"

kotak = [p for p in permutations((10, 20, 30, 40)) if p[0] == 2 * p[1] and p[2] > p[3] and p[0] != 20]      # merah, biru, hijau, kuning
assert kotak == [(40, 20, 30, 10)]
sandi = [(a, b) for a in range(1, 10) for b in range(1, 10) if 11 * (a + b) == 121 and a - b == 3]
assert sandi == [(7, 4)]
juara = [p for p in permutations("ABCDE") if p.index("A") < p.index("B") and p.index("C") == p.index("D") + 1 and p.index("E") not in (0, 4) and p[0] != "A"]
assert len(juara) == 2 and all(p[4] == "B" for p in juara)
for salah in (lambda p: p[2] == "A", lambda p: p[3] == "E", lambda p: p.index("E") < p.index("A"), lambda p: p[0] == "C"): assert not all(map(salah, juara))

assert F(75, 100) * 48 - F(2, 3) * 21 == 22
assert F(isqrt(25), isqrt(16)) + F(275, 100) == 4
assert sorted([F(7, 12), F(6, 10), F(62, 100), F(5, 8)]) == [F(7, 12), F(6, 10), F(62, 100), F(5, 8)]
assert F(18, 36) == F(1, 2)
assert len(str(factorial(30))) - len(str(factorial(30)).rstrip("0")) == 7
assert 28 + 8 == 36 and [6, 7, 10, 15, 22, 31] == [6 + n * n for n in range(6)]
assert [a * (a + b) for a, b in ((2, 3), (4, 5), (3, 6), (5, 2))] == [10, 36, 27, 35]
x = [5]
for n in range(1, 6): x.append((x[-1] + 1) * n)
assert x == [5, 6, 14, 45, 184, 925]
assert {n % 2 for n in range(20) if 3 * n % 2 == 0} == {0} and all((n * n + n) % 2 == 0 for n in range(20))
assert F(60, 5) == 12 == 14 - 2
assert lcm(12, 18) == 36 and 6 * 60 + 3 * 36 == 7 * 60 + 48 and 6 * 60 + 2 * 36 < 7 * 60 + 25
assert 30 + sum(masuk) - sum(keluar) == 80
lulus = {"Asri": 40000 * 30, "Bina": 25000 * 44, "Cita": 50000 * 22, "Dewi": 20000 * 52, "Elok": 30000 * 38}
assert max(lulus, key=lulus.get) == "Asri" and len([v for v in lulus.values() if v == max(lulus.values())]) == 1
assert F(19, 20) > F(90, 100) and F(60, 100) > F(10, 20) and F(79, 120) < F(100, 120)
assert F(30, 100) * 4 / F(20, 100) - 4 == 2

DS = ["Pernyataan (1) dan (2) bersama-sama cukup, tetapi masing-masing tidak cukup", "Pernyataan (1) saja cukup, tetapi pernyataan (2) saja tidak cukup", "Pernyataan (2) saja cukup, tetapi pernyataan (1) saja tidak cukup", "Pernyataan (1) saja cukup, dan pernyataan (2) saja juga cukup", "Pernyataan (1) dan (2) bersama-sama tetap tidak cukup"]
ds = lambda i: [DS[i]] + DS[:i] + DS[i+1:]
cukup = lambda tanya, a, b: f"{tanya}\n\n(1) {a}\n(2) {b}\n\nKecukupan kedua pernyataan itu untuk menjawab pertanyaan adalah..."

TIU = [
(A, "EASY", "HELM : BENTURAN = PAYUNG : ...", ["HUJAN", "KAIN", "TANGAN", "AWAN", "MUSIM"],
 "Helm melindungi pemakainya dari benturan. Payung melindungi pemakainya dari hujan.", "Buat kalimat: X melindungi dari Y."),
(A, "MEDIUM", "KATA : KALIMAT = NADA : ...", ["MELODI", "SUARA", "PENYANYI", "GITAR", "TELINGA"],
 "Kata disusun menjadi kalimat. Nada disusun menjadi melodi. Suara adalah bahan nada, bukan hasil susunannya.", "Hubungannya: unsur dan susunan yang dibentuknya."),
(S, "MEDIUM", "Tidak ada barang pecah belah yang dikirim lewat kargo biasa.\nSemua vas adalah barang pecah belah.\n\nSimpulan yang tepat adalah...",
 ["Tidak ada vas yang dikirim lewat kargo biasa.", "Semua barang kargo biasa adalah vas.", "Sebagian vas dikirim lewat kargo biasa.", "Semua barang pecah belah adalah vas.", "Barang yang bukan vas dikirim lewat kargo biasa."],
 "Vas termasuk barang pecah belah, dan semua barang pecah belah tidak dikirim lewat kargo biasa. Barang selain vas tidak dapat disimpulkan.", "Sifat kelompok besar berlaku bagi semua anggotanya."),
(S, "HOTS", "Alarm berbunyi hanya jika ada asap dan listrik menyala.\nSaat ini listrik mati.\n\nSimpulan yang pasti benar adalah...",
 ["Saat ini alarm tidak berbunyi.", "Saat ini tidak ada asap.", "Saat ini ada asap, tetapi alarm rusak.", "Alarm akan berbunyi ketika listrik menyala.", "Bila ada asap, alarm pasti berbunyi."],
 "Alarm memerlukan dua syarat sekaligus. Karena listrik mati, salah satu syarat tidak terpenuhi, sehingga alarm tidak berbunyi. Ada atau tidaknya asap tidak diketahui.", "Hanya jika berarti syarat itu wajib, belum tentu cukup."),
(T, "MEDIUM", "Empat kotak memiliki berat 10 kg, 20 kg, 30 kg, dan 40 kg.\n(1) Berat kotak merah dua kali berat kotak biru.\n(2) Kotak hijau lebih berat daripada kotak kuning.\n(3) Berat kotak merah bukan 20 kg.\n\nBerat kotak hijau adalah...",
 ["30 kg", "10 kg", "20 kg", "40 kg", "20 kg atau 30 kg"],
 "Merah dua kali biru berarti 20 dan 10, atau 40 dan 20. Merah bukan 20 kg, jadi merah 40 kg dan biru 20 kg. Sisanya 10 dan 30. Hijau lebih berat daripada kuning, sehingga hijau 30 kg.", "Mulai dari pasangan yang kemungkinannya paling sedikit."),
(T, "HOTS", "Huruf A dan B mewakili dua angka berbeda. Bilangan dua angka AB dijumlahkan dengan bilangan BA hasilnya 121. Selisih A dan B adalah 3, dan A lebih besar daripada B. Bilangan AB adalah...",
 ["74", "47", "85", "63", "92"],
 "AB + BA = 11 × (A + B) = 121, sehingga A + B = 11. Karena A − B = 3, diperoleh A = 7 dan B = 4. Pilihan 85, 63, dan 92 tidak memenuhi kedua syarat.", "Ubah AB menjadi 10A + B."),
(T, "HOTS", "Lima peserta, A, B, C, D, dan E, menempati peringkat 1 sampai 5 tanpa ada yang sama.\n(1) Peringkat A lebih baik daripada B.\n(2) C tepat satu peringkat di bawah D.\n(3) E bukan peringkat pertama dan bukan peringkat terakhir.\n(4) A bukan peringkat pertama.\n\nPernyataan yang pasti benar adalah...",
 ["B menempati peringkat terakhir.", "A menempati peringkat ketiga.", "E menempati peringkat keempat.", "E lebih baik daripada A.", "C menempati peringkat pertama."],
 "Peringkat pertama bukan A, B, C, atau E, jadi D pertama dan C kedua. Peringkat terakhir bukan E dan bukan A, jadi B terakhir. A dan E dapat bertukar di peringkat ketiga dan keempat.", "Tentukan siapa yang tidak mungkin di tempat pertama dan terakhir."),

(H, "EASY", "Nilai dari $0{,}75 \\times 48 - \\frac{2}{3} \\times 21$ adalah...", ["$22$", "$20$", "$24$", "$36$", "$50$"],
 "$0{,}75 \\times 48 = 36$ dan $\\frac{2}{3} \\times 21 = 14$. Selisihnya $22$.", "Ubah 0,75 menjadi tiga perempat."),
(H, "MEDIUM", "Nilai dari $\\sqrt{1\\frac{9}{16}} + 2{,}75$ adalah...", ["$4$", "$3{,}5$", "$3{,}75$", "$4{,}25$", "$4{,}5$"],
 "$1\\frac{9}{16} = \\frac{25}{16}$ dan akarnya $\\frac{5}{4} = 1{,}25$. Jumlahnya $1{,}25 + 2{,}75 = 4$.", "Ubah pecahan campuran dahulu, baru tarik akarnya."),
(H, "MEDIUM", "Urutan bilangan dari yang terkecil sampai yang terbesar adalah...",
 ["$\\frac{7}{12};\\ 0{,}6;\\ 62\\%;\\ \\frac{5}{8}$", "$0{,}6;\\ \\frac{7}{12};\\ 62\\%;\\ \\frac{5}{8}$", "$\\frac{7}{12};\\ 0{,}6;\\ \\frac{5}{8};\\ 62\\%$", "$\\frac{5}{8};\\ 62\\%;\\ 0{,}6;\\ \\frac{7}{12}$", "$0{,}6;\\ 62\\%;\\ \\frac{7}{12};\\ \\frac{5}{8}$"],
 "Dalam desimal, $\\frac{7}{12} \\approx 0{,}583$, lalu $0{,}6$, $62\\% = 0{,}62$, dan $\\frac{5}{8} = 0{,}625$.", "Ubah semuanya menjadi desimal."),
(H, "MEDIUM", "Diketahui $a + b = 18$ dan $ab = 36$. Nilai $\\frac{1}{a} + \\frac{1}{b}$ adalah...", ["$\\frac{1}{2}$", "$2$", "$\\frac{1}{18}$", "$\\frac{1}{36}$", "$\\frac{1}{54}$"],
 "$\\frac{1}{a} + \\frac{1}{b} = \\frac{a + b}{ab} = \\frac{18}{36} = \\frac{1}{2}$. Nilai $a$ dan $b$ tidak perlu dicari.", "Samakan penyebutnya sebelum mencari nilai a dan b."),
(H, "HOTS", "Hasil perkalian $1 \\times 2 \\times 3 \\times \\cdots \\times 30$ berakhir dengan sejumlah angka nol. Banyak angka nol itu adalah...", ["$7$", "$6$", "$3$", "$5$", "$10$"],
 "Angka nol di akhir terbentuk dari pasangan 2 dan 5, dan faktor 5 lebih sedikit. Ada 6 kelipatan 5 sampai 30, lalu 25 menyumbang satu faktor 5 lagi. Jumlahnya 7.", "Hitung faktor 5, dan ingat bahwa 25 memiliki dua."),

(D, "EASY", "4, 12, 20, 28, ...", ["36", "32", "34", "38", "40"], "Setiap bilangan bertambah 8. Jadi, 28 + 8 = 36.", "Hitung selisih dua bilangan berdekatan."),
(D, "MEDIUM", "6, 7, 10, 15, 22, ...", ["31", "27", "29", "30", "33"], "Selisihnya bilangan ganjil 1, 3, 5, 7, lalu 9. Jadi, 22 + 9 = 31.", "Tulis selisihnya dan lanjutkan polanya."),
(D, "HOTS", "Perhatikan tabel berikut.\n\nTabel: Bilangan dengan aturan yang sama pada setiap baris\n| Pertama | Kedua | Ketiga |\n| --- | --- | --- |\n| 2 | 3 | 10 |\n| 4 | 5 | 36 |\n| 3 | 6 | 27 |\n| 5 | 2 | ? |\n\nBilangan yang tepat untuk mengganti tanda tanya adalah...",
 ["35", "10", "14", "25", "45"], "Bilangan ketiga adalah bilangan pertama dikali jumlah bilangan pertama dan kedua: 2 × 5 = 10, 4 × 9 = 36, dan 3 × 9 = 27. Jadi, 5 × 7 = 35.", "Bagi bilangan ketiga dengan bilangan pertama, lalu lihat hasilnya."),
(D, "HOTS", "5, 6, 14, 45, 184, ...", ["925", "740", "920", "921", "1.105"], "Polanya dikali 1 tambah 1, dikali 2 tambah 2, dikali 3 tambah 3, lalu dikali 4 tambah 4. Berikutnya 184 × 5 + 5 = 925.", "Bila kenaikannya makin cepat, coba pengali yang bertambah satu."),

(K, "MEDIUM", cukup("Berapa umur Sinta sekarang?", "Umur Sinta dua kali umur Doni.", "Umur Doni sekarang 14 tahun."), ds(0),
 "Pernyataan (1) memerlukan umur Doni, dan pernyataan (2) tidak menyebut Sinta. Bila digabung, umur Sinta 2 × 14 = 28 tahun.", "Uji tiap pernyataan sendiri dahulu, baru gabungkan."),
(K, "HOTS", cukup("Apakah bilangan bulat $n$ genap?", "$3n$ adalah bilangan genap.", "$n^2 + n$ adalah bilangan genap."), ds(1),
 "Karena 3 ganjil, $3n$ hanya genap bila $n$ genap, jadi pernyataan (1) cukup. Bentuk $n^2 + n = n(n + 1)$ selalu genap untuk semua bilangan bulat, sehingga pernyataan (2) tidak memberi keterangan apa pun.", "Pernyataan yang selalu benar tidak membantu menjawab."),
(K, "MEDIUM", cukup("Berapa rata-rata lima bilangan?", "Jumlah kelima bilangan itu 60.", "Bila setiap bilangan ditambah 2, rata-ratanya menjadi 14."), ds(3),
 "Dari pernyataan (1), rata-ratanya 60 : 5 = 12. Dari pernyataan (2), menambah 2 pada setiap bilangan menaikkan rata-rata sebesar 2, sehingga rata-rata semula 14 − 2 = 12.", "Cukup berarti jawabannya pasti, tidak perlu dihitung sampai akhir."),
(K, "HOTS", cukup("Berapa harga sebuah pensil?", "Harga 2 pensil dan 3 buku adalah Rp19.000.", "Harga 4 pensil dan 6 buku adalah Rp38.000."), ds(4),
 "Pernyataan (2) hanyalah dua kali pernyataan (1), jadi keduanya memberi satu keterangan yang sama. Harga pensil dan buku masih memiliki banyak kemungkinan.", "Periksa apakah pernyataan kedua benar-benar baru."),

(C, "MEDIUM", "Kereta berangkat setiap 12 menit dan bus berangkat setiap 18 menit. Keduanya berangkat bersamaan pukul 06.00. Rani tiba di stasiun pukul 07.25. Keberangkatan bersama berikutnya setelah Rani tiba adalah pukul...",
 ["07.48", "07.30", "07.36", "08.00", "08.24"], "Kelipatan persekutuan terkecil 12 dan 18 adalah 36. Keduanya berangkat bersama pukul 06.00, 06.36, 07.12, dan 07.48. Yang pertama setelah 07.25 adalah 07.48.", "Cari KPK, lalu tulis jamnya sampai melewati waktu tiba."),
(C, "MEDIUM", "Perhatikan grafik berkas berikut.\n\nPada awal Januari terdapat 30 berkas yang belum selesai. Banyak berkas yang belum selesai pada akhir April adalah...",
 ["80 berkas", "50 berkas", "55 berkas", "25 berkas", "110 berkas"], "Berkas masuk seluruhnya 60 + 80 + 50 + 90 = 280 dan berkas selesai 40 + 70 + 55 + 65 = 230. Sisanya 30 + 280 − 230 = 80 berkas.", "Jangan lupa menambahkan berkas yang sudah ada pada awal Januari."),
(C, "MEDIUM", "Perhatikan tabel berikut.\n\nTabel: Penduduk dewasa dan lulusan SMA\n| Kecamatan | Penduduk dewasa | Lulusan SMA |\n| --- | --- | --- |\n| Asri | 40.000 | 30% |\n| Bina | 25.000 | 44% |\n| Cita | 50.000 | 22% |\n| Dewi | 20.000 | 52% |\n| Elok | 30.000 | 38% |\n\nKecamatan dengan jumlah lulusan SMA terbanyak adalah...",
 ["Asri", "Bina", "Cita", "Dewi", "Elok"], "Jumlah lulusannya: Asri 12.000, Bina 11.000, Cita 11.000, Dewi 10.400, dan Elok 11.400 orang. Persentase terbesar maupun penduduk terbanyak tidak otomatis menghasilkan jumlah terbesar.", "Kalikan persentase dengan jumlah penduduknya."),
(C, "HOTS", "Perhatikan tabel berikut.\n\nTabel: Berkas yang selesai tepat waktu\n| Loket | Berkas mudah | Berkas sulit |\n| --- | --- | --- |\n| 1 | 90 dari 100 | 10 dari 20 |\n| 2 | 19 dari 20 | 60 dari 100 |\n\nPernyataan yang benar adalah...",
 ["Loket 2 lebih baik pada kedua jenis berkas, tetapi persentase gabungannya lebih rendah", "Loket 1 lebih baik pada kedua jenis berkas dan persentase gabungannya lebih tinggi", "Loket 2 lebih baik pada kedua jenis berkas dan persentase gabungannya lebih tinggi", "Loket 1 lebih baik pada berkas mudah, sedangkan Loket 2 lebih baik pada berkas sulit", "Kedua loket memiliki persentase gabungan yang sama karena berkasnya sama-sama 120"],
 "Berkas mudah: 90% dan 95%. Berkas sulit: 50% dan 60%. Loket 2 unggul pada keduanya. Namun, gabungannya 100 dari 120 untuk Loket 1 dan 79 dari 120 untuk Loket 2, karena Loket 2 lebih banyak menerima berkas sulit.", "Hitung persentase tiap jenis dan gabungannya secara terpisah."),
(C, "HOTS", "Sebuah wadah berisi 4 liter larutan pembersih dengan kadar sabun 30%. Agar kadarnya menjadi 20%, air yang harus ditambahkan adalah...",
 ["2 liter", "1 liter", "1,2 liter", "1,5 liter", "4 liter"], "Sabunnya 30% × 4 = 1,2 liter dan tidak berubah. Agar 1,2 liter menjadi 20%, isi seluruhnya harus 1,2 : 0,2 = 6 liter. Jadi, airnya ditambah 2 liter.", "Pegang jumlah sabunnya, karena hanya airnya yang bertambah."),
]
assert len(TIU) == 25
