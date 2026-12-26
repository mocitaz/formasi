"""Pengganti 37 gambar kembar di SKD #01-#08. ID soal tetap; versi lamanya diarsipkan di data/soal-diganti.json oleh ganti.py.
Tiap gambar dibuat dari keadaan (tuple) dan aturan, jadi kunci dan pengecohnya bisa diperiksa."""
import math
from figural_skd09 import INK, RED, shape
from figural_skd10 import P, kotak
AN, KT, SR = "Figural — Analogi", "Figural — Ketidaksamaan", "Figural — Serial"
bulat = lambda x, y, r, f, w=2.4: f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{f}" stroke="{INK}" stroke-width="{w}"/>'
isi = lambda dark: INK if dark else "#FFFFFF"
grs = lambda x, y, u, v, c=INK, w=4: f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{u:.1f}" y2="{v:.1f}" stroke="{c}" stroke-width="{w}" stroke-linecap="round"/>'

def kuad(s):                        # empat petak searah jarum jam dari kiri atas: (bentuk, hitam?)
    tempat = [(35, 35), (85, 35), (85, 85), (35, 85)]
    return "".join(kotak(x - 25, y - 25, 50, 50, "#FFFFFF") + shape(b, 13, isi(d), x, y) for (b, d), (x, y) in zip(s, tempat))

PIP = {0: [], 1: [(0, 0)], 2: [(-1, 0), (1, 0)], 3: [(-1, 0), (0, 0), (1, 0)], 4: [(-1, -1), (1, -1), (-1, 1), (1, 1)], 5: [(-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)],
       6: [(-1, -1), (0, -1), (1, -1), (-1, 1), (0, 1), (1, 1)], 8: [(-1.4, -1), (-.47, -1), (.47, -1), (1.4, -1), (-1.4, 1), (-.47, 1), (.47, 1), (1.4, 1)]}
def domino(s):                      # (titik atas, titik bawah, setengah yang hitam: 0 tidak ada, 1 atas, 2 bawah)
    a, b, h = s; o = kotak(25, 12, 70, 48, isi(h == 1)) + kotak(25, 60, 70, 48, isi(h == 2))
    for n, y, dark in ((a, 36, h == 1), (b, 84, h == 2)):
        o += "".join(f'<circle cx="{60+dx*19:.1f}" cy="{y+dy*11}" r="5" fill="{"#FFFFFF" if dark else RED}"/>' for dx, dy in PIP[n])
    return o

def cincin(s):                      # himpunan nomor bulatan yang hitam, 0 di atas lalu searah jarum jam (8 bulatan)
    return f'<circle cx="60" cy="60" r="40" fill="none" stroke="#94A3B8" stroke-width="2"/>' + "".join(bulat(*P(i * 45, 40), 10, isi(i in s)) for i in range(8))

def lapis(s):                       # (luar, tengah, dalam, lapis hitam 0-2)
    *k, h = s
    return "".join(shape(b, r, isi(i == h)) for i, (b, r) in enumerate(zip(k, (44, 27, 11))))

def sinar(s):                       # (jumlah garis, pusat hitam?)
    n, d = s
    return "".join(grs(*P(i * 360 / n, 24), *P(i * 360 / n, 48)) for i in range(n)) + bulat(60, 60, 18, isi(d))

def gelas(s):                       # (tinggi isi 0-4, letak bola merah: 0 kiri 1 tengah 2 kanan, None tanpa bola)
    n, b = s
    o = "".join(kotak(32, 106 - (i + 1) * 17, 56, 17, INK if i < n else "#FFFFFF") for i in range(4))
    return o + (f'<circle cx="{40+b*20}" cy="25" r="8" fill="{RED}" stroke="{INK}" stroke-width="2"/>' if b is not None else "")

def sudut(s):                       # (besar sudut, arah kaki pertama)
    a, d = s
    (x, y), (u, v), (p, q), (m, n) = P(d, 48), P(d + a, 48), P(d, 20), P(d + a, 20)
    return (f'<path d="M60 60 L{p:.1f} {q:.1f} A20 20 0 {int(a > 180)} 1 {m:.1f} {n:.1f} Z" fill="{RED}" fill-opacity=".35"/>' + grs(60, 60, x, y, INK, 4.5) + grs(60, 60, u, v, INK, 4.5) + bulat(60, 60, 5, INK))

def sempoa(s):                      # jumlah manik di tiga tiang
    return grs(16, 106, 104, 106, INK, 5) + "".join(grs(32 + i * 28, 20, 32 + i * 28, 106, "#94A3B8", 3) + "".join(
        f'<rect x="{21+i*28}" y="{90-k*15}" width="22" height="13" rx="6" fill="{[INK, "#FFFFFF", RED][i]}" stroke="{INK}" stroke-width="2.2"/>' for k in range(n)) for i, n in enumerate(s))

def kipas(s):                       # (arah punggung lengkung, titik di sisi rata?, hitam?)
    a, rata, d = s
    x, y = P(a + 180 if rata else a, 24 if rata else 54)
    return (f'<g transform="rotate({a} 60 60)"><path d="M18 60 A42 42 0 0 1 102 60 Z" fill="{isi(d)}" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/></g>'
            f'<circle cx="{x:.1f}" cy="{y:.1f}" r="7" fill="{RED}"/>')

def balok(s):                       # (himpunan petak pada kisi 4x4, petak merah)
    sel, m = s; r0, r1 = min(r for r, _ in sel), max(r for r, _ in sel); c0, c1 = min(c for _, c in sel), max(c for _, c in sel)
    dx, dy = 60 - (c1 - c0 + 1) * 13, 60 - (r1 - r0 + 1) * 13
    return "".join(kotak(dx + (c - c0) * 26, dy + (r - r0) * 26, 26, 26, RED if (r, c) == m else "#CBD5E1") for r, c in sorted(sel))
kanan = lambda s: (frozenset((c, 3 - r) for r, c in s[0]), (s[1][1], 3 - s[1][0]))
cermin = lambda s: (frozenset((r, 3 - c) for r, c in s[0]), (s[1][0], 3 - s[1][1]))

def panah3(s):                      # tiga panah dari atas ke bawah, arah dalam derajat
    o = ""
    for i, d in enumerate(s):
        cy = 24 + i * 36; q = lambda a, r: (60 + r * math.sin(math.radians(a)), cy - r * math.cos(math.radians(a)))
        t = q(d, 15); a, b = q(d - 45, 5), q(d + 45, 5); c = [INK, RED, INK][i]
        o += grs(*q(d + 180, 15), *t, c, 4) + f'<polyline points="{a[0]:.1f},{a[1]:.1f} {t[0]:.1f},{t[1]:.1f} {b[0]:.1f},{b[1]:.1f}" fill="none" stroke="{c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
    return o

def bagi(s):                        # (bagian, banyak bagian hitam) lingkaran dibagi sama besar
    n, k = s; o = ""
    for i in range(n):
        (x, y), (u, v) = P(i * 360 / n, 44), P((i + 1) * 360 / n, 44)
        o += f'<path d="M60 60 L{x:.1f} {y:.1f} A44 44 0 0 1 {u:.1f} {v:.1f} Z" fill="{isi(i < k)}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
    return o

def tempel(s):                      # (bentuk, jumlah bulatan di atas, jumlah bulatan di bawah)
    b, a, c = s
    baris = lambda n, y, f: "".join(bulat(60 - (n - 1) * 9 + i * 18, y, 6.5, f, 2) for i in range(n))
    return shape(b, 21, "#FFFFFF") + baris(a, 16, INK) + baris(c, 104, RED)

# ---------- aturan ----------
O, S4, S3_, S5, S6 = "lingkaran", "persegi", "segitiga", 5, 6
putar = lambda s, n=1: s[-n:] + s[:-n]                           # isi petak maju searah jarum jam
tukar = lambda s: tuple((b, not d) for b, d in s)
geser = lambda s, k: frozenset((i + k) % 8 for i in s)
lawan = lambda s: frozenset(range(8)) - s
maju = lambda s: (s[2], s[0], s[1], (s[3] + 1) % 3)              # terdalam menjadi terluar, warna ikut
f_ = frozenset
k1, k2 = ((O, True), (S4, False), (S3_, False), (S5, False)), ((S3_, False), (S5, True), (O, False), (S4, False))
m1, m2 = ((O, True), (S4, False), (S3_, True), (S5, False)), ((S6, False), (O, False), (S4, True), (S3_, True))
bawah = lambda s: tukar((s[3], s[2], s[1], s[0]))                # baris atas dan bawah bertukar, warna dibalik
c1, c2 = f_({0, 1, 2}), f_({3, 5, 6, 7})
d1, d2 = f_({0, 1, 3}), f_({2, 5, 6})
L1, L2 = (S4, O, S3_, 2), (O, S5, S4, 1)
b1 = (f_({(0, 0), (1, 0), (2, 0), (2, 1)}), (0, 0)); b2 = (f_({(0, 0), (0, 1), (0, 2), (1, 1)}), (0, 0))
S = (f_({(0, 1), (0, 2), (1, 0), (1, 1), (2, 0)}), (0, 2))
balik3 = lambda s: tuple((d + 180) % 360 for d in reversed(s))
tambah = lambda s: tuple(v + 1 for v in reversed(s))
Z1 = [(3 + 1 * i, i % 2 == 0) for i in range(4)]
C1 = [geser(f_({0, 1}), 3 * i) for i in range(4)]
G1 = [(1 + i, i % 3) for i in range(4)]; G1[3] = (4, 0)
U1 = [(30 + 30 * i, 90 * i) for i in range(4)]
M1 = [(2, 0, 3)]
for _ in range(3): a_, b_, c_ = M1[-1]; M1.append((c_ + 1, a_, b_))
D1 = [(1, 6, 1), (2, 5, 2), (3, 4, 1), (4, 3, 2)]
Q0 = (O, S4, S3_, S5)
Q1 = [tuple((Q0[(j + i) % 4], j == i) for j in range(4)) for i in range(4)]   # bentuk mundur, hitam maju
V1 = [((45 * i) % 360, (90 * i) % 360, (180 * i) % 360) for i in range(4)]
W1 = [(S4, 1, 4), (S5, 2, 3), (S6, 3, 2), (7, 4, 1)]
B1 = [(4, 1), (4, 2), (4, 3), (4, 4)]
c = lambda *x: f_(x)
urut = ((O, True), (S4, False), (S3_, False), (S5, False))      # searah jarum jam

# id, subtopik, tingkat, gambar, soal, kunci, pengecoh, pembahasan, trik
GANTI = [
 ("058", AN, "EASY", kuad, [k1, putar(k1), k2], putar(k2), [putar(k2, 3), putar(k2, 2), tukar(putar(k2)), (putar(k2)[0], putar(k2)[2], putar(k2)[1], putar(k2)[3])],
  "Setiap bentuk pindah satu petak searah jarum jam dan warnanya tetap. Segi lima hitam di kanan atas pindah ke kanan bawah, dan persegi di kiri bawah pindah ke kiri atas.", "Ikuti satu bentuk yang hitam, lalu cek satu bentuk lain."),
 ("065", AN, "MEDIUM", kuad, [m1, bawah(m1), m2], bawah(m2), [tukar(bawah(m2)), tukar(m2), tukar((m2[1], m2[0], m2[3], m2[2])), tukar(putar(m2, 2))],
  "Baris atas dan baris bawah bertukar tempat, lalu warna hitam dan putih dibalik. Segi enam putih di kiri atas menjadi segi enam hitam di kiri bawah.", "Tentukan pertukaran baris dulu, baru balik warnanya."),
 ("060", AN, "EASY", domino, [(1, 4, 0), (4, 1, 0), (2, 5, 0)], (5, 2, 0), [(2, 5, 1), (5, 3, 0), (4, 2, 0), (2, 2, 0)],
  "Jumlah titik di bagian atas dan bawah bertukar: 1 dan 4 menjadi 4 dan 1. Maka 2 dan 5 menjadi 5 dan 2.", "Hitung titik atas dan bawah sebagai sepasang angka."),
 ("070", AN, "MEDIUM", domino, [(2, 3, 1), (3, 4, 2), (4, 1, 1)], (5, 2, 2), [(5, 2, 1), (2, 5, 2), (5, 1, 2), (4, 2, 2)],
  "Setiap bagian bertambah satu titik, dan bagian yang hitam pindah dari atas ke bawah. Angka 4 dan 1 menjadi 5 dan 2 dengan bagian bawah hitam.", "Pisahkan jumlah titik dari letak warna hitam."),
 ("069", AN, "MEDIUM", cincin, [c1, lawan(c1), c2], lawan(c2), [c2 - {5} | {4}, lawan(geser(c2, 1)), lawan(c2) - {0}, lawan(geser(c2, 4))],
  "Bulatan hitam menjadi putih dan bulatan putih menjadi hitam, tanpa ada yang berpindah. Pada gambar (3) ada empat bulatan putih, dan keempatnya menjadi hitam.", "Bandingkan bulatan paling atas lebih dahulu, lalu bulatan di sebelahnya."),
 ("081", AN, "HOTS", cincin, [d1, lawan(geser(d1, 2)), d2], lawan(geser(d2, 2)), [lawan(d2), lawan(geser(d2, 6)), geser(d2, 2), lawan(geser(d2, 4))],
  "Pola bulatan hitam berputar 90° searah jarum jam (dua bulatan), lalu semua warnanya dibalik. Bulatan 2, 5, dan 6 pindah ke 4, 7, dan 0, kemudian tiga tempat itu menjadi putih dan sisanya hitam.", "Kerjakan putarannya lebih dahulu, baru balik warnanya."),
 ("067", AN, "MEDIUM", lapis, [L1, maju(L1), L2], maju(L2), [(*maju(L2)[:3], 1), (L2[1], L2[2], L2[0], 0), (L2[2], L2[1], L2[0], 1), (L2[2], L2[0], L2[1], 0)],
  "Bangun terdalam pindah menjadi bangun terluar, sedangkan dua bangun lain masuk satu lapis. Warna hitam ikut bangunnya, sehingga segi lima hitam kini berada paling dalam.", "Cari bangun terdalam: itulah bangun terluar pada jawabannya."),
 ("082", AN, "HOTS", lapis, [(S6, S4, O, 0), (O, S4, S6, 1), (S3_, O, S5, 1)], (S5, O, S3_, 2), [(S5, O, S3_, 1), (S5, O, S3_, 0), (O, S3_, S5, 2), (S3_, O, S5, 2)],
  "Urutan bangun dari luar ke dalam dibalik, sedangkan lapis hitam masuk satu lapis tanpa mengikuti bangunnya. Lapis hitam di tengah pindah ke lapis terdalam.", "Di sini warna melekat pada lapis, bukan pada bangun. Cek dengan pasangan pertama."),
 ("059", AN, "EASY", sinar, [(8, True), (6, False), (7, True)], (5, False), [(5, True), (6, False), (9, False), (7, False)],
  "Jumlah garis berkurang dua dan pusatnya berubah dari hitam menjadi putih. Tujuh garis menjadi lima garis dengan pusat putih.", "Hitung garisnya, lalu cocokkan warna pusat."),
 ("071", AN, "MEDIUM", sudut, [(45, 0), (90, 0), (60, 90)], (120, 90), [(90, 90), (120, 0), (60, 180), (150, 90)],
  "Besar sudut menjadi dua kali lipat, sedangkan kaki pertamanya tetap di tempat. Sudut 60° menjadi 120° dengan satu kaki tetap mengarah ke kanan.", "Pastikan satu kaki sudut tidak bergerak, lalu bandingkan besar bukaannya."),
 ("080", AN, "HOTS", sempoa, [(3, 1, 0), tambah((3, 1, 0)), (2, 0, 3)], tambah((2, 0, 3)), [(3, 1, 4), (3, 0, 2), (4, 1, 2), (4, 2, 3)],
  "Urutan jumlah manik dibalik dari kanan ke kiri, lalu setiap tiang bertambah satu manik: 3, 1, 0 menjadi 1, 2, 4. Dengan aturan yang sama, 2, 0, 3 dibalik menjadi 3, 0, 2, lalu menjadi 4, 1, 3.", "Tulis tiap gambar sebagai tiga angka."),
 ("066", AN, "MEDIUM", kipas, [(0, True, True), (180, False, True), (90, True, False)], (270, False, False), [(270, True, False), (90, False, False), (270, False, True), (0, False, False)],
  "Setengah lingkaran diputar 180°, dan titik merah pindah dari sisi rata ke sisi lengkung. Warna bangunnya tetap, sehingga jawabannya putih dengan punggung menghadap kiri.", "Periksa tiga hal: arah punggung, letak titik, dan warna."),
 ("072", AN, "MEDIUM", balok, [b1, kanan(kanan(kanan(b1))), b2], kanan(kanan(kanan(b2))), [kanan(b2), kanan(kanan(b2)), cermin(kanan(b2)), kanan(kanan(kanan((b2[0], (1, 1)))))],
  "Susunan petak diputar 90° berlawanan arah jarum jam, dan petak merah ikut berputar. Baris tiga petak yang mendatar menjadi tegak, dengan petak merah di ujung bawah.", "Ikuti petak merah di ujung, lalu lihat ke sisi mana petak tambahannya."),
 ("079", AN, "HOTS", panah3, [(0, 90, 45), balik3((0, 90, 45)), (270, 0, 135)], balik3((270, 0, 135)), [(90, 180, 315), (135, 0, 270), (315, 0, 90), (225, 180, 90)],
  "Urutan panah dibalik dari bawah ke atas, lalu setiap panah berbalik arah 180°. Panah terbawah yang menunjuk kanan bawah menjadi panah teratas yang menunjuk kiri atas.", "Kerjakan urutannya dulu, baru arah tiap panah."),
 ("073", AN, "MEDIUM", tempel, [(S4, 1, 3), (S5, 3, 1), (S5, 2, 4)], (S6, 4, 2), [(S6, 2, 4), (S5, 4, 2), (S6, 4, 3), (S4, 4, 2)],
  "Bangun tengah bertambah satu sisi, sedangkan jumlah bulatan atas dan bawah bertukar. Segi lima dengan 2 bulatan atas dan 4 bawah menjadi segi enam dengan 4 atas dan 2 bawah.", "Hitung sisi bangun tengah, lalu baca bulatan atas dan bawah sebagai sepasang angka."),

 ("047", KT, "MEDIUM", domino, None, (2, 6, 0), [(1, 6, 0), (2, 5, 0), (4, 3, 0), (6, 1, 0)],
  "Pada empat gambar, jumlah titik atas dan bawah selalu 7. Pada satu gambar, 2 titik dan 6 titik berjumlah 8.", "Jumlahkan titik atas dan bawah."),
 ("041", KT, "MEDIUM", kuad, None, ((O, False), (S4, False), (S3_, False), (O, False)), [((O, False), (S4, False), (O, False), (S3_, False)), ((S3_, False), (O, False), (S4, False), (O, False)), ((S4, False), (S3_, False), (S4, False), (O, False)), ((S4, False), (S3_, False), (O, False), (S3_, False))],
  "Pada empat gambar, dua bentuk yang sama terletak berseberangan secara diagonal. Pada satu gambar, dua lingkaran terletak bersebelahan di sisi kiri.", "Cari dua bentuk yang sama, lalu lihat letaknya: diagonal atau bersebelahan."),
 ("050", KT, "HOTS", cincin, None, c(3, 5, 6), [c(0, 1, 3), c(2, 3, 5), c(5, 6, 0), c(7, 0, 2)],
  "Pada empat gambar, dua bulatan hitam yang berdampingan diikuti satu bulatan hitam setelah jeda satu, searah jarum jam. Pada satu gambar urutannya terbalik: satu bulatan, jeda, lalu dua bulatan berdampingan.", "Baca searah jarum jam mulai dari dua bulatan yang berdampingan."),
 ("032", KT, "EASY", sinar, None, (7, False), [(4, False), (6, False), (8, False), (10, False)],
  "Empat gambar memiliki jumlah garis genap: 4, 6, 8, dan 10. Satu gambar memiliki 7 garis, yaitu ganjil.", "Pada jumlah genap, setiap garis punya pasangan tepat di seberangnya."),
 ("042", KT, "MEDIUM", sempoa, None, (3, 2, 2), [(1, 2, 3), (4, 1, 1), (2, 0, 4), (3, 3, 0)],
  "Jumlah seluruh manik pada empat gambar adalah 6. Satu gambar memiliki 3 + 2 + 2 = 7 manik.", "Jumlahkan ketiga tiang, jangan membandingkan tiang satu per satu."),
 ("043", KT, "MEDIUM", kipas, None, (90, False, True), [(0, True, True), (45, True, True), (180, True, True), (270, True, True)],
  "Pada empat gambar, titik merah selalu berada di sisi yang rata, ke arah mana pun bangunnya diputar. Pada satu gambar, titik merah berada di sisi lengkung.", "Abaikan arah putarnya. Lihat titik berada di sisi rata atau sisi lengkung."),
 ("052", KT, "HOTS", balok, None, cermin(kanan(S)), [S, kanan(S), kanan(kanan(S)), kanan(kanan(kanan(S)))],
  "Empat gambar adalah susunan petak yang sama setelah diputar. Satu gambar adalah bayangan cerminnya: susunannya mirip, tetapi petak merah berada di ujung yang tidak dapat dicapai dengan putaran.", "Berjalanlah dari petak merah ke ujung lain dan catat belokan pertamanya: kiri atau kanan."),
 ("038", KT, "MEDIUM", bagi, None, (6, 2), [(2, 1), (4, 2), (6, 3), (8, 4)],
  "Pada empat gambar, tepat setengah lingkaran berwarna hitam: 1 dari 2, 2 dari 4, 3 dari 6, dan 4 dari 8. Pada satu gambar hanya 2 dari 6 bagian, atau sepertiga.", "Bandingkan bagian hitam dengan seluruh bagian, bukan jumlah bagian hitamnya."),
 ("044", KT, "MEDIUM", lapis, None, (S4, O, S4, 1), [(S4, O, S3_, 1), (O, S5, S4, 1), (S5, S3_, O, 1), (S6, S4, O, 1)],
  "Pada empat gambar, ketiga bangunnya berbeda. Pada satu gambar, bangun terluar dan terdalam sama-sama persegi.", "Sebut nama ketiga bangun dari luar ke dalam."),
 ("053", KT, "HOTS", panah3, None, (45, 225, 90), [(0, 180, 0), (90, 270, 90), (135, 315, 135), (270, 90, 270)],
  "Pada empat gambar, panah atas dan bawah searah, sedangkan panah merah berlawanan arah dengan keduanya. Pada satu gambar, panah bawah tidak searah dengan panah atas.", "Bandingkan panah atas dan bawah lebih dahulu, baru panah tengah."),
 ("039", KT, "MEDIUM", tempel, None, (S5, 2, 2), [(S3_, 1, 2), (S4, 1, 3), (S5, 3, 2), (S6, 2, 4)],
  "Pada empat gambar, jumlah bulatan atas dan bawah sama dengan jumlah sisi bangun di tengah. Pada satu gambar, segi lima hanya memiliki 2 + 2 = 4 bulatan.", "Hitung sisi bangun, lalu semua bulatannya."),
 ("045", KT, "MEDIUM", sudut, None, (120, 45), [(90, 0), (90, 45), (90, 135), (90, 270)],
  "Empat gambar menunjukkan sudut siku-siku (90°) yang hanya diputar. Satu gambar menunjukkan sudut tumpul 120°.", "Bandingkan bukaan sudutnya, bukan arahnya."),
 ("054", KT, "HOTS", kuad, None, putar((urut[0], urut[2], urut[1], urut[3])), [urut, putar(urut), putar(urut, 2), putar(urut, 3)],
  "Pada empat gambar, urutan bentuk searah jarum jam selalu lingkaran, persegi, segitiga, segi lima; hanya titik mulainya yang berbeda. Pada satu gambar, setelah lingkaran langsung segitiga, baru persegi.", "Mulai dari lingkaran hitam, lalu baca searah jarum jam."),

 ("002", SR, "EASY", sinar, Z1[:3], Z1[3], [(6, True), (5, False), (7, False), (8, False)],
  "Jumlah garis bertambah satu: 3, 4, 5, lalu 6. Pusatnya bergantian hitam dan putih, sehingga gambar keempat memiliki 6 garis dengan pusat putih.", "Hitung garis lebih dahulu, lalu cek giliran warna pusat."),
 ("012", SR, "MEDIUM", cincin, C1[:3], C1[3], [geser(C1[3], 1), geser(C1[3], 7), geser(C1[3], 4), c(1, 3)],
  "Dua bulatan hitam yang berdampingan maju tiga tempat searah jarum jam di setiap langkah. Setelah dua kali maju, keduanya berada di kiri dan kiri atas, lalu pada gambar keempat berada di kanan atas dan kanan.", "Ikuti bulatan yang paling depan saja."),
 ("003", SR, "EASY", gelas, G1[:3], G1[3], [(4, 2), (3, 0), (4, 1), (2, 0)],
  "Isi wadah bertambah satu tingkat: 1, 2, 3, lalu 4. Bola merah bergeser dari kiri ke tengah ke kanan, lalu kembali ke kiri.", "Tinggi isi bertambah terus, sedangkan letak bola berulang setiap tiga gambar."),
 ("010", SR, "MEDIUM", sudut, U1[:3], U1[3], [(120, 180), (90, 270), (150, 270), (120, 0)],
  "Besar sudut bertambah 30°: 30°, 60°, 90°, lalu 120°. Kaki pertamanya berputar 90° searah jarum jam, sehingga pada gambar keempat bermula dari arah kiri.", "Tentukan besar sudutnya dulu; pilihan yang salah besar langsung gugur."),
 ("028", SR, "HOTS", sempoa, M1[:3], M1[3], [(2, 1, 4), (3, 4, 1), (4, 1, 3), (3, 1, 2)],
  "Jumlah manik bergeser satu tiang ke kanan, jumlah di tiang paling kanan pindah ke tiang kiri, lalu tiang kiri bertambah satu. Dari 2, 0, 3 menjadi 4, 2, 0, lalu 1, 4, 2, sehingga berikutnya 3, 1, 4.", "Tulis tiap gambar sebagai tiga angka, lalu cari ke mana tiap angka pindah."),
 ("011", SR, "MEDIUM", domino, D1[:3], D1[3], [(4, 3, 1), (4, 2, 2), (5, 3, 2), (3, 3, 2)],
  "Titik atas bertambah satu dan titik bawah berkurang satu: (1, 6), (2, 5), (3, 4), lalu (4, 3). Bagian hitam bergantian atas dan bawah, sehingga berikutnya bagian bawah.", "Titik atas dan bawah selalu berjumlah 7."),
 ("016", SR, "MEDIUM", kuad, Q1[:3], Q1[3], [tuple((b, j == 0) for j, (b, _) in enumerate(Q1[3])), Q1[3][2:] + Q1[3][:2], tuple((b, j == 3) for j, (b, _) in enumerate(Q1[2])), tuple((b, j == 3) for j, (b, _) in enumerate(Q1[0]))],
  "Bentuk-bentuknya mundur satu petak berlawanan arah jarum jam, sedangkan petak berwarna hitam maju satu petak searah jarum jam. Pada gambar keempat, petak hitam berada di kiri bawah dan berisi segitiga.", "Jawab dua pertanyaan terpisah: petak mana yang hitam, dan bentuk apa di kiri atas."),
 ("004", SR, "EASY", bagi, B1[:3], B1[3], [(4, 0), (4, 2), (6, 4), (8, 4)],
  "Lingkaran selalu dibagi empat, dan bagian hitamnya bertambah satu: 1, 2, 3, lalu 4. Pada gambar (4), keempat bagiannya hitam, sehingga seluruh lingkaran hitam.", "Perhatikan dua hal: jumlah bagian tetap, bagian hitam bertambah."),
 ("017", SR, "MEDIUM", tempel, W1[:3], W1[3], [(7, 3, 2), (6, 4, 1), (7, 4, 2), (8, 4, 1)],
  "Sisi bangun tengah bertambah satu: 4, 5, 6, lalu 7. Bulatan atas bertambah satu dan bulatan bawah berkurang satu, sehingga gambar keempat berisi 4 bulatan atas dan 1 bulatan bawah.", "Mulai dari bulatan bawah karena jumlahnya paling mudah dihitung."),
]
# ---------- pemeriksaan ----------
assert len(GANTI) == len({g[0] for g in GANTI}) == 37, len(GANTI)
for n, _s, _d, draw, stem, key, wrong, *_ in GANTI:
    assert len(wrong) == 4 and len({draw(x) for x in [key, *wrong]}) == 5, n
    if draw is balok: assert all(x[1] in x[0] for x in [key, *wrong]), n
    if stem: assert len({draw(x) for x in stem}) == 3 and draw(key) not in {draw(x) for x in stem}, n
assert [sum(x[:2]) for x in D1] == [7] * 4 and M1 == [(2, 0, 3), (4, 2, 0), (1, 4, 2), (3, 1, 4)] and Z1[3] == (6, False)
assert C1[3] == c(1, 2) and tambah((3, 1, 0)) == (1, 2, 4) and tambah((2, 0, 3)) == (4, 1, 3)
assert not any(cermin(kanan(S)) == x for x in [S, kanan(S), kanan(kanan(S)), kanan(kanan(kanan(S)))])
