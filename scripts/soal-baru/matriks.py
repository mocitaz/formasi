"""41 soal penalaran matriks pengganti ketidaksamaan gambar (kisi-kisi KepmenPANRB 674/2026). Dipasang oleh ganti_kepmen.py.
Tiap kisi 3x3 dihitung dari aturan f(baris, kolom), jadi kuncinya selalu f(2, 2) dan pengecohnya bisa diperiksa."""
from figural_skd09 import BENTUK, INK, RED, WARNA, cw, glif, jarum, petak, ruas, sarang, segi, shape
from figural_skd10 import batang, belah, dalam, dua, juring, tangga, tumpuk
from figural_ganti import balok, cermin, cincin, domino, gelas, kanan, kipas, kuad, lapis, sempoa, sinar, sudut
L, K, S = BENTUK; PUTIH, ABU, HITAM = WARNA
F_ = lambda *x: frozenset(x)
ABUABU = {"putih": "#FFFFFF", "abu": "#94A3B8", "hitam": INK}
warna = lambda s: shape(s[0], 34, ABUABU[s[1]])
ukuran = lambda s: shape(s[0], s[1], INK)                       # (bentuk, jari-jari)
def pojok(s):                                                   # (bentuk, warna, sudut titik merah searah jarum jam dari kiri atas)
    x, y = [(14, 14), (106, 14), (106, 106), (14, 106)][s[2]]
    return shape(s[0], 27, ABUABU[s[1]]) + f'<circle cx="{x}" cy="{y}" r="8" fill="{RED}"/>'
putar = lambda x, n=1: x if n % 4 == 0 else putar(cw(x), n - 1)
geser = lambda x, n: x[n % len(x):] + x[:n % len(x)]
def gabung(op, a, b, d, e):                                     # gambar ketiga = op(pertama, kedua), mendatar dan menurun
    g = [[a, b, op(a, b)], [d, e, op(d, e)], [op(a, d), op(b, e)]]
    g[2].append(op(g[2][0], g[2][1])); assert g[2][2] == op(g[0][2], g[1][2]); return lambda r, c: g[r][c]
baris = lambda *g: lambda r, c: g[r][c]
tiap = lambda op: lambda x, y: tuple(op(i, j) for i, j in zip(x, y))
DUA, MENDATAR = "Perhatikan pola pada setiap baris dan kolom. ", "Perhatikan pola pada setiap baris, dari kiri ke kanan. "
TANYA = "Gambar yang tepat untuk mengisi kotak bertanda tanya adalah..."

semua = F_(*[(r, c) for r in range(3) for c in range(3)])
kebalikan_beda = lambda x, y: semua - (x ^ y)
kk = ((L, True), (S, False), (K, False), (L, False))
rot_kuad = lambda n: tuple(kk[(i - n) % 4] for i in range(4))   # searah jarum jam
k7 = ((S, True), (L, False), (K, True), (6, False))
def kuad7(n, balik): return tuple((b, d != balik) for b, d in (k7[(i - n) % 4] for i in range(4)))
sudutL = lambda r, c: (F_(*[(0, j) for j in range(c + 1)], *[(i, 0) for i in range(r + 1)]), (0, c))
pola = [F_((0, 0), (0, 1), (1, 2)), F_((0, 0), (1, 0), (1, 1)), F_((0, 0), (1, 0), (0, 2))]
def putar_tengah(r, c): x = putar(pola[r], c); return x | {(1, 1)} if (((1, 1) in pola[r]) + c) % 2 else x - {(1, 1)}
b13 = [(F_((0, 0), (0, 1), (1, 1), (2, 1)), (0, 0)), (F_((0, 0), (1, 0), (1, 1), (2, 1)), (2, 1)), (F_((0, 0), (1, 0), (2, 0), (2, 1), (1, 1)), (0, 0))]
def polos(s): return (F_(*[(r - min(i for i, _ in s[0]), c - min(j for _, j in s[0])) for r, c in s[0]]), (s[1][0] - min(i for i, _ in s[0]), s[1][1] - min(j for _, j in s[0])))
dasar8 = F_(0, 1, 3)
geser8 = lambda n: F_(*[(i + n) % 8 for i in dasar8])

# id: (tingkat, gambar, f, pengecoh, petunjuk arah, pembahasan, trik)
MATRIKS = {
# ---------- Diagnostik, #01, #02 ----------
"q-tiu-f-029": ("EASY", tangga, lambda r, c: (r + c + 1, True), [(4, True), (3, True), (5, False), (4, False)], DUA,
 "Jumlah anak tangga bertambah satu setiap bergeser ke kanan dan setiap turun satu baris. Baris ketiga berisi 3 lalu 4 anak tangga, jadi berikutnya 5. Arah naiknya tetap ke kanan.", "Hitung anak tangganya, lalu pastikan arahnya tidak berubah."),
"q-tiu-f-046": ("MEDIUM", sempoa, gabung(tiap(lambda x, y: x + y), (1, 0, 2), (1, 1, 0), (0, 1, 1), (1, 1, 1)), [(3, 3, 3), (2, 3, 4), (3, 2, 4), (1, 1, 2)], DUA,
 "Jumlah manik di tiap tiang pada gambar ketiga adalah hasil penjumlahan gambar pertama dan kedua. Pada baris ketiga: 1 + 2 = 3, 1 + 2 = 3, dan 3 + 1 = 4 manik.", "Jumlahkan tiang demi tiang. Tiang pertama saja sudah bisa mencoret beberapa pilihan."),
"q-tiu-f-047": ("MEDIUM", sinar, lambda r, c: (3 + r + c, (r + c) % 2 == 0), [(7, False), (6, True), (8, True), (6, False)], DUA,
 "Jumlah garis bertambah satu ke kanan dan ke bawah, sedangkan pusatnya bergantian hitam dan putih. Setelah 6 garis berpusat putih, berikutnya 7 garis berpusat hitam.", "Tentukan warna pusatnya dulu, baru hitung garisnya."),
"q-tiu-f-048": ("MEDIUM", kipas, lambda r, c: (90 * ((r + 2 * c) % 4), False, c == 1), [(180, False, True), (90, False, False), (0, False, False), (270, False, False)], DUA,
 "Ke kanan, gambar berputar 180° setiap langkah. Ke bawah, gambar berputar 90° searah jarum jam. Warna hitam hanya ada di kolom tengah, jadi kotak terakhir putih dan arahnya sama dengan gambar pertama di baris itu.", "Gambar pertama dan ketiga di tiap baris selalu sama."),
"q-tiu-f-033": ("EASY", warna, lambda r, c: (BENTUK[r], WARNA[c]), [(S, ABU), (S, PUTIH), (K, HITAM), (L, HITAM)], DUA,
 "Bentuk sama di setiap baris, dan warna sama di setiap kolom. Baris ketiga berisi segitiga dan kolom ketiga berwarna hitam, jadi jawabannya segitiga hitam.", "Ambil bentuk dari barisnya dan warna dari kolomnya."),
"q-tiu-f-055": ("HOTS", petak, gabung(lambda x, y: x ^ y, F_((0, 0), (0, 1), (1, 1)), F_((0, 1), (2, 2)), F_((0, 0), (1, 0), (2, 1)), F_((2, 1), (2, 2), (0, 2))),
 [F_((0, 1), (1, 0), (1, 1), (2, 1), (0, 2)), F_((2, 1)), F_((1, 0), (1, 1), (0, 2), (0, 1)), F_((1, 0), (1, 1))], DUA,
 "Petak pada gambar ketiga berwarna hitam jika petak itu hitam di tepat satu dari dua gambar sebelumnya. Petak yang hitam di keduanya menjadi putih. Aturan ini berlaku mendatar dan menurun.", "Tumpuk dua gambar, lalu hapus petak yang hitam dua kali."),
"q-tiu-f-056": ("HOTS", glif, lambda r, c: ("F", 90 * c, r == 1, (r + c) % 2 == 0), [("F", 180, True, True), ("F", 90, False, True), ("F", 180, False, False), ("F", 0, False, True)], DUA,
 "Ke kanan, gambar berputar 90° searah jarum jam. Baris kedua adalah bayangan cermin, sedangkan baris pertama dan ketiga tidak dicerminkan. Bulatannya bergantian hitam dan putih, jadi kotak terakhir terputar 180° dengan bulatan hitam.", "Tentukan putarannya, lalu bandingkan dengan gambar pertama di baris yang sama."),
# ---------- #03, #04 ----------
"q-tiu-f-030": ("EASY", gelas, lambda r, c: (r + c, c), [(3, 2), (4, 0), (4, 1), (2, 2)], DUA,
 "Isi gelas bertambah satu bagian ke kanan dan ke bawah, sehingga kotak terakhir berisi empat bagian. Bola merah berada di kiri, tengah, lalu kanan sesuai kolomnya, jadi pada kolom ketiga bola berada di kanan.", "Letak bola ditentukan oleh kolom. Setelah itu hitung isinya."),
"q-tiu-f-040": ("MEDIUM", petak, gabung(lambda x, y: x | y, F_((0, 0)), F_((0, 1), (1, 1)), F_((2, 0)), F_((1, 2), (2, 2))),
 [F_((0, 0), (0, 1), (2, 0), (1, 2), (2, 2)), F_((0, 0), (0, 1), (1, 1), (1, 2), (2, 2)), F_((0, 0), (0, 1), (0, 2), (1, 1), (2, 0), (1, 2), (2, 2)), F_((0, 0), (0, 1), (1, 0), (1, 1), (1, 2), (2, 2))], DUA,
 "Gambar ketiga menggabungkan semua petak hitam dari gambar pertama dan kedua. Pada baris ketiga, dua petak dari gambar pertama ditambah empat petak dari gambar kedua menjadi enam petak hitam.", "Hitung jumlah petak hitamnya dulu, lalu cocokkan letaknya."),
"q-tiu-f-049": ("HOTS", cincin, gabung(lambda x, y: x ^ y, F_(0, 2, 5), F_(2, 4), F_(1, 5, 6), F_(4, 6, 7)), [F_(0, 1, 2, 6, 7), F_(2, 6), F_(0, 1, 2), F_(0, 2, 6, 7)], DUA,
 "Bulatan pada gambar ketiga hitam jika bulatan itu hitam di tepat satu dari dua gambar sebelumnya. Bulatan yang hitam di keduanya menjadi putih. Pada baris ketiga, bulatan paling kanan dan paling kiri hitam di keduanya sehingga menjadi putih.", "Cari dulu bulatan yang hitam di kedua gambar, lalu hapus."),
"q-tiu-f-031": ("EASY", sudut, lambda r, c: (45 * (c + 1), 90 * r), [(135, 90), (90, 180), (45, 180), (135, 0)], DUA,
 "Besar sudut bertambah ke kanan: 45°, 90°, lalu 135°. Setiap turun satu baris, gambarnya berputar 90° searah jarum jam. Kotak terakhir bersudut 135° dengan arah yang sama seperti baris ketiga.", "Kolom menentukan besar sudut, baris menentukan arahnya."),
"q-tiu-f-041": ("MEDIUM", sarang, lambda r, c: (BENTUK[(r + c) % 3], BENTUK[(r + 2 * c) % 3], False), [(K, S, False), (L, K, False), (S, L, False), (K, K, False)], DUA,
 "Di setiap baris dan kolom, ketiga bentuk luar muncul sekali, begitu juga ketiga bentuk dalam. Baris ketiga sudah memakai segitiga dan lingkaran di luar serta segitiga dan persegi di dalam. Yang kurang adalah persegi berisi lingkaran.", "Kerjakan bentuk luar dan bentuk dalam secara terpisah."),
"q-tiu-f-050": ("HOTS", juring, lambda r, c: ((2 * r) % 8, [[1, 2, 3], [2, 2, 4], [3, 4, 7]][r][c], c == 2), [(4, 6, True), (4, 7, False), (2, 7, True), (4, 5, True)], DUA,
 "Jumlah juring hitam pada gambar ketiga adalah jumlah dari dua gambar sebelumnya: 3 + 4 = 7. Titik merah hanya muncul di kolom ketiga. Juring hitam di setiap baris dimulai dari tempat yang sama, dan pada baris ketiga dimulai dari bawah.", "Jumlahkan juringnya, periksa titik tengah, lalu periksa letak awalnya."),
# ---------- #05, #06 ----------
"q-tiu-f-032": ("EASY", ukuran, lambda r, c: ((K, L, 6)[r], (12, 24, 38)[c]), [(6, 24), (6, 12), (K, 38), (L, 38)], DUA,
 "Bentuk sama di setiap baris, sedangkan ukurannya membesar dari kolom pertama ke kolom ketiga. Baris ketiga berisi segi enam, jadi jawabannya segi enam berukuran paling besar.", "Bentuk ikut baris, ukuran ikut kolom."),
"q-tiu-f-042": ("MEDIUM", jarum, lambda r, c: ((2 * c) % 8, 5 + r, True), [(4, 6, True), (2, 7, True), (4, 5, True), (6, 7, True)], DUA,
 "Jarum hitam berputar 90° searah jarum jam setiap bergeser ke kanan, sehingga di kolom ketiga menunjuk ke bawah. Jarum merah berputar 45° searah jarum jam setiap turun satu baris, sehingga di baris ketiga menunjuk ke kiri atas.", "Jarum hitam ikut kolom, jarum merah ikut baris."),
"q-tiu-f-051": ("HOTS", batang, gabung(lambda x, y: (*map(max, x[:4], y[:4]), 0), (1, 3, 2, 1, 0), (2, 1, 2, 4, 0), (3, 1, 1, 2, 0), (1, 2, 4, 1, 0)), [(3, 3, 4, 2, 0), (2, 3, 4, 4, 0), (4, 4, 4, 4, 0), (2, 2, 2, 2, 0)], DUA,
 "Tinggi tiap batang pada gambar ketiga mengikuti batang yang lebih tinggi dari dua gambar sebelumnya. Pada baris ketiga: 3 dan 2 menjadi 3, 3 dan 2 menjadi 3, 2 dan 4 menjadi 4, 2 dan 4 menjadi 4.", "Bandingkan batang di letak yang sama dan ambil yang lebih tinggi."),
"q-tiu-f-037": ("MEDIUM", lapis, lambda r, c: (*geser(BENTUK, r), c), [(S, L, K, 1), (S, L, K, 0), (K, S, L, 2), (L, K, S, 2)], DUA,
 "Susunan bentuk dari luar ke dalam sama di setiap baris. Lapisan yang hitam berpindah dari luar, ke tengah, lalu ke dalam. Baris ketiga tersusun dari segitiga, lingkaran, dan persegi, jadi kotak terakhir berpersegi hitam di bagian paling dalam.", "Pertahankan susunan bentuk di baris itu, lalu pindahkan warna hitamnya."),
"q-tiu-f-043": ("MEDIUM", domino, gabung(tiap(lambda x, y: x - y), (6, 6, 0), (3, 2, 0), (4, 2, 0), (2, 1, 0)), [(3, 5, 0), (1, 2, 0), (2, 3, 0), (1, 4, 0)], DUA,
 "Jumlah titik pada gambar ketiga adalah gambar pertama dikurangi gambar kedua, dihitung terpisah untuk bagian atas dan bawah. Pada baris ketiga: atas 2 − 1 = 1 dan bawah 4 − 1 = 3.", "Hitung bagian atas dulu, coret pilihan yang tidak cocok, lalu bagian bawah."),
"q-tiu-f-052": ("HOTS", petak, putar_tengah, None, MENDATAR,
 "Setiap bergeser ke kanan, pola petak berputar 90° searah jarum jam dan warna petak tengah berubah. Setelah dua langkah, pola gambar pertama terputar 180° dan warna petak tengahnya kembali seperti semula, yaitu putih.", "Dua langkah berarti putar 180°, sedangkan petak tengah berubah dua kali sehingga kembali semula."),
# ---------- #07, #08 ----------
"q-tiu-f-038": ("MEDIUM", cincin, lambda r, c: F_(c, 4 + r), [F_(1, 6), F_(2, 5), F_(2, 4), F_(3, 6)], DUA,
 "Satu bulatan hitam berpindah satu tempat searah jarum jam setiap bergeser ke kanan. Bulatan hitam lainnya berpindah satu tempat searah jarum jam setiap turun satu baris. Di kotak terakhir, keduanya berada di kanan dan kiri.", "Ikuti satu bulatan mendatar dan satu bulatan menurun."),
"q-tiu-f-044": ("MEDIUM", juring, lambda r, c: (2 * r, 1 + r + c, (r + c) % 2 == 0), [(4, 5, False), (4, 4, True), (0, 5, True), (4, 6, True)], DUA,
 "Jumlah juring hitam bertambah satu ke kanan dan ke bawah, sehingga kotak terakhir berisi 5. Titik merah muncul bergantian, dan pada kotak terakhir muncul lagi. Juring di baris ketiga selalu dimulai dari bawah.", "Periksa tiga hal: jumlah juring, titik tengah, dan letak awal."),
"q-tiu-f-053": ("HOTS", kuad, lambda r, c: kuad7(c, r == 1), [kuad7(1, False), kuad7(2, True), kuad7(3, False), kuad7(0, False)], DUA,
 "Ke kanan, keempat bentuk berpindah satu petak searah jarum jam. Warna di baris kedua adalah kebalikan dari baris pertama, dan di baris ketiga kembali seperti semula. Kotak terakhir memuat susunan yang sudah berpindah dua petak dengan warna asli.", "Ikuti satu bentuk saja, misalnya segi enam, lalu periksa warnanya."),
"q-tiu-f-039": ("MEDIUM", batang, lambda r, c: (*geser([(1, 2, 3, 4), (4, 2, 1, 3), (2, 4, 1, 3)][r], -c), r % 2), [(2, 4, 1, 3, 0), (3, 2, 4, 1, 0), (1, 3, 2, 4, 1), (4, 1, 3, 2, 0)], MENDATAR,
 "Setiap bergeser ke kanan, batang paling kanan berpindah ke paling kiri. Pada baris ketiga, gambar kedua adalah 3, 2, 4, 1, sehingga batang setinggi 1 pindah ke depan menjadi 1, 3, 2, 4. Letak warna hitamnya tetap di urutan pertama dan ketiga.", "Tulis tinggi batangnya sebagai angka, lalu pindahkan angka terakhir ke depan."),
"q-tiu-f-045": ("MEDIUM", ruas, gabung(lambda x, y: x & y, F_("atas", "kiri", "tegak", "datar"), F_("atas", "kiri", "datar", "kanan"), F_("atas", "datar", "miring", "tegak"), F_("atas", "datar", "miring", "kanan")),
 [F_("atas", "datar", "tegak", "kanan"), F_("atas"), F_("atas", "datar", "kiri"), F_("tegak", "kanan")], DUA,
 "Gambar ketiga hanya memuat garis yang ada di gambar pertama dan kedua sekaligus. Pada baris ketiga, garis yang sama adalah garis atas dan garis datar di tengah. Garis tegak dan garis kanan hilang karena masing-masing hanya muncul sekali.", "Cari garis yang sama di kedua gambar. Hanya itu yang bertahan."),
"q-tiu-f-054": ("HOTS", dua, lambda r, c: ((90 * c + 45 * r) % 360, (180 - 45 * c + 45 * r) % 360), [(270, 135), (270, 225), (225, 180), (90, 180)], DUA,
 "Ke kanan, panah hitam berputar 90° searah jarum jam dan panah merah berputar 45° berlawanan arah jarum jam. Ke bawah, keduanya berputar 45° searah jarum jam. Di kotak terakhir, panah hitam menunjuk ke kiri dan panah merah ke bawah.", "Kerjakan panah hitam dulu, lalu gunakan panah merah untuk memilih sisanya."),
# ---------- #10 sampai #13 ----------
"q-skd10-tiu-31": ("MEDIUM", kuad, lambda r, c: rot_kuad(r + 2 * c), [rot_kuad(0), rot_kuad(1), rot_kuad(3), tuple((b, not d) for b, d in rot_kuad(2))], DUA,
 "Ke bawah, isi keempat petak berpindah satu petak searah jarum jam. Ke kanan, isinya berpindah dua petak atau ke petak seberangnya. Karena itu, gambar ketiga di setiap baris sama dengan gambar pertama.", "Ikuti lingkaran hitam saja, lalu periksa bentuk di sebelahnya."),
"q-skd10-tiu-32": ("HOTS", domino, gabung(lambda x, y: (x[0] + y[0], x[1] - y[1], 0), (1, 6, 0), (2, 2, 0), (2, 3, 0), (1, 1, 0)), [(6, 4, 0), (6, 3, 0), (3, 2, 0), (5, 2, 0)], DUA,
 "Titik di bagian atas dijumlahkan, sedangkan titik di bagian bawah dikurangkan. Pada baris ketiga: atas 3 + 3 = 6 dan bawah 3 − 1 = 2.", "Uji bagian atas dan bawah secara terpisah, karena aturannya bisa berbeda."),
"q-skd11-tiu-31": ("MEDIUM", dua, lambda r, c: (90 * c, 225 + 45 * r), [(180, 270), (90, 315), (180, 225), (270, 315)], DUA,
 "Panah hitam berputar 90° searah jarum jam setiap bergeser ke kanan. Panah merah berputar 45° searah jarum jam setiap turun satu baris. Kotak terakhir memuat panah hitam ke bawah dan panah merah ke kiri atas.", "Panah hitam ikut kolom, panah merah ikut baris."),
"q-skd11-tiu-32": ("HOTS", cincin, lambda r, c: geser8(c + 2 * r), [geser8(5), geser8(7), geser8(4), F_(6, 5, 3)], DUA,
 "Ketiga bulatan hitam bergerak bersama sebagai satu pola. Ke kanan, pola itu berputar satu tempat searah jarum jam, dan ke bawah berputar dua tempat. Jarak antarbulatannya tidak berubah.", "Ikuti bulatan yang terpisah dari pasangannya, lalu cocokkan pasangannya."),
"q-skd12-tiu-31": ("MEDIUM", tumpuk, lambda r, c: (*geser(BENTUK, c), r), [(S, L, K, 1), (S, L, K, 0), (K, S, L, 2), (L, K, S, 2)], DUA,
 "Urutan bentuk sama di setiap kolom, dan setiap bergeser ke kanan bentuk teratas pindah ke bawah. Letak bentuk yang hitam ditentukan oleh baris: atas, tengah, lalu bawah. Kotak terakhir berurutan segitiga, lingkaran, dan persegi hitam.", "Lihat kolomnya untuk urutan bentuk, lalu barisnya untuk letak warna hitam."),
"q-skd12-tiu-32": ("HOTS", sempoa, gabung(tiap(min), (4, 2, 3), (2, 3, 4), (3, 4, 1), (4, 1, 5)), [(3, 2, 4), (2, 2, 1), (2, 1, 3), (3, 1, 1)], DUA,
 "Jumlah manik di tiap tiang mengikuti jumlah yang lebih sedikit dari dua gambar sebelumnya. Pada baris ketiga: 3 dan 2 menjadi 2, 2 dan 1 menjadi 1, 1 dan 4 menjadi 1.", "Bandingkan tiang di letak yang sama dan ambil yang lebih sedikit."),
"q-skd13-tiu-31": ("MEDIUM", dalam, lambda r, c: (4 + c, 3 + r), [(5, 6), (6, 4), (6, 6), (5, 5)], DUA,
 "Jumlah sisi bentuk luar bertambah satu ke kanan: 4, 5, lalu 6. Jumlah sisi bentuk dalam bertambah satu ke bawah: 3, 4, lalu 5. Kotak terakhir adalah segi enam berisi segi lima.", "Hitung sisi luar dari kolom dan sisi dalam dari baris."),
"q-skd13-tiu-32": ("HOTS", balok, lambda r, c: polos([b13[r], cermin(b13[r]), kanan(cermin(b13[r]))][c]), None, MENDATAR,
 "Gambar kedua adalah bayangan cermin kiri-kanan dari gambar pertama. Gambar ketiga adalah gambar kedua yang diputar 90° searah jarum jam. Petak merah ikut berpindah bersama bentuknya.", "Mulai dari gambar kedua, lalu putar sekali. Pakai petak merah sebagai penanda."),
# ---------- #14 sampai #16 ----------
"q-skd14-tiu-30": ("MEDIUM", belah, lambda r, c: (BENTUK[r], c, (r + c) % 3 + 1), [(S, 2, 3), (S, 1, 2), (L, 2, 2), (S, 2, 1)], DUA,
 "Bentuk sama di setiap baris. Bagian yang hitam ditentukan oleh kolom: atas, kanan, lalu bawah. Garis merah berjumlah 1, 2, dan 3, masing-masing sekali di setiap baris. Baris ketiga sudah memuat 3 dan 1 garis, jadi kurang 2.", "Periksa bentuk, letak warna, lalu jumlah garis yang belum muncul."),
"q-skd14-tiu-31": ("HOTS", petak, gabung(kebalikan_beda, F_((0, 0), (0, 1), (1, 1), (2, 2)), F_((0, 0), (1, 1), (1, 2), (2, 0)), F_((0, 1), (0, 2), (1, 1), (2, 0)), F_((0, 0), (0, 2), (1, 0), (2, 2))), None, DUA,
 "Jika suatu petak berwarna sama di gambar pertama dan kedua, petak itu hitam pada gambar ketiga. Jika warnanya berbeda, petak itu putih. Aturan ini berlaku untuk hitam-hitam maupun putih-putih, mendatar dan menurun.", "Sama menjadi hitam, beda menjadi putih. Uji satu petak yang putih di kedua gambar."),
"q-skd14-tiu-32": ("HOTS", lapis, lambda r, c: (*geser(BENTUK, r + c), (r + 2 * c) % 3), [(K, S, L, 1), (K, S, L, 2), (L, K, S, 0), (S, L, K, 0)], DUA,
 "Setiap bergeser ke kanan atau ke bawah, bentuk terluar pindah ke paling dalam. Lapisan yang hitam juga berpindah, dan tiap letaknya muncul sekali di setiap baris dan kolom. Pada baris ketiga, lapisan dalam dan tengah sudah hitam, jadi berikutnya lapisan luar.", "Tentukan bentuk terluar dulu, lalu cari lapisan hitam yang belum muncul."),
"q-skd15-tiu-31": ("MEDIUM", balok, sudutL, [(sudutL(1, 2)), (sudutL(2, 1)), (sudutL(2, 2)[0], (0, 0)), (sudutL(2, 2)[0], (2, 0))], DUA,
 "Ke kanan, lengan mendatar bertambah satu petak. Ke bawah, lengan tegak bertambah satu petak. Petak merah selalu berada di ujung kanan lengan mendatar, jadi kotak terakhir memiliki dua lengan sepanjang tiga petak dengan petak merah di kanan atas.", "Hitung panjang tiap lengan, lalu periksa letak petak merah."),
"q-skd15-tiu-32": ("HOTS", sempoa, gabung(tiap(lambda x, y: x - y), (5, 4, 5), (2, 1, 3), (3, 2, 2), (1, 1, 2)), [(3, 2, 4), (1, 2, 1), (2, 2, 2), (1, 1, 2)], DUA,
 "Jumlah manik di tiap tiang pada gambar ketiga adalah gambar pertama dikurangi gambar kedua. Pada baris ketiga: 2 − 1 = 1, 2 − 0 = 2, dan 3 − 1 = 2.", "Kurangkan tiang demi tiang, termasuk tiang yang kosong."),
"q-skd16-tiu-31": ("MEDIUM", segi, lambda r, c: (3 + c, r % 2 == 0, (r + c) % 4), [(5, True, 3), (5, False, 0), (4, True, 0), (6, True, 0)], DUA,
 "Jumlah sisi bertambah satu ke kanan: 3, 4, lalu 5. Lingkaran tengah hitam di baris pertama dan ketiga. Titik merah berpindah satu sudut searah jarum jam, dan setelah kiri bawah kembali ke kiri atas.", "Pisahkan tiga hal: jumlah sisi, warna tengah, dan letak titik."),
"q-skd16-tiu-32": ("HOTS", pojok, lambda r, c: (BENTUK[(r + c) % 3], WARNA[(r + 2 * c) % 3], (r + c) % 4), [(K, PUTIH, 3), (K, ABU, 0), (S, PUTIH, 0), (K, PUTIH, 1)], DUA,
 "Setiap bentuk dan setiap warna muncul sekali di tiap baris dan kolom, sehingga yang kurang adalah persegi putih. Titik merah berpindah satu sudut searah jarum jam ke kanan maupun ke bawah, jadi setelah kiri bawah kembali ke kiri atas.", "Selesaikan bentuk dan warna dulu, lalu ikuti perjalanan titik merah."),
# ---------- latihan gratis (di luar paket) ----------
"q-tiu-f-034": ("EASY", pojok, lambda r, c: (BENTUK[r], PUTIH, c), [(S, PUTIH, 1), (S, PUTIH, 3), (K, PUTIH, 2), (L, PUTIH, 2)], DUA,
 "Bentuk sama di setiap baris, sehingga baris ketiga berisi segitiga. Titik merah berpindah satu sudut searah jarum jam setiap bergeser ke kanan: kiri atas, kanan atas, lalu kanan bawah.", "Ambil bentuk dari barisnya dan letak titik dari kolomnya."),
}
def susun(id):                                                  # -> tingkat, 8 ubin, kunci, 4 pengecoh (sudah berupa SVG), soal, pembahasan, trik
    d, draw, f, salah, arah, e, t = MATRIKS[id]
    k = f(2, 2)
    if id == "q-tiu-f-052": salah = [putar(pola[2], 1), putar(pola[2], 3), putar(pola[2], 2) | {(1, 1)}, pola[2]]
    if id == "q-skd13-tiu-32": x = b13[2]; salah = [polos(kanan(x)), polos(cermin(x)), polos(kanan(kanan(kanan(cermin(x))))), polos(kanan(kanan(cermin(x))))]
    if id == "q-skd14-tiu-31": salah = [semua - k, k ^ {(1, 1)}, k ^ {(0, 0), (2, 2)}, f(2, 0) & f(2, 1)]
    ubin = [draw(f(r, c)) for r in range(3) for c in range(3)]
    assert k not in salah and len(salah) == 4 and len({draw(x) for x in (k, *salah)}) == 5, (id, k, salah)
    if draw in (dua, jarum): assert all(len({*f(r, c)[:2]}) == 2 for r in range(3) for c in range(3)), id
    return d, ubin[:8], ubin[8], [draw(x) for x in salah], arah + TANYA, e, t
assert len(MATRIKS) == 41
if __name__ == "__main__":
    import sys
    from figural_skd09 import matriks, tile
    ids = list(MATRIKS); per = 10
    for h in range(0, len(ids), per):                                 # lembar contoh untuk diperiksa mata; pilihan paling kiri adalah kunci
        o = ""
        for n, id in enumerate(ids[h:h + per]):
            _, u, k, w, *_ = susun(id); x, y = n % 5 * 400, n // 5 * 520
            o += f'<text x="{x+10}" y="{y+22}" font-size="20" font-family="sans-serif">{id}</text><svg x="{x+10}" y="{y+32}" width="372" height="372" viewBox="0 0 372 372">{matriks(u).split(">",1)[1].rsplit("</svg>",1)[0]}</svg>'
            for j, z in enumerate([k, *w]): o += f'<svg x="{x+8+j*76}" y="{y+415}" width="74" height="74" viewBox="0 0 120 120">{tile(z).split(">",1)[1].rsplit("</svg>",1)[0]}</svg>'
        open(f"{sys.argv[1]}/lembar-{h//per}.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2000 1040" width="2000" height="1040"><rect width="2000" height="1040" fill="#fff"/>{o}</svg>')
