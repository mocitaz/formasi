"""Gambar SKD #16. Tiap gambar dibuat dari keadaan (tuple) dan aturan, jadi kunci dan pengecohnya bisa diperiksa."""
import math
from figural_skd09 import INK, RED, STEM, strip, tile
AN, KT, SR = "Figural — Analogi", "Figural — Ketidaksamaan", "Figural — Serial"
W = "#FFFFFF"

def pohon(s):                       # (banyak tingkat, berbintang?, bola merah di kanan?)
    n, b, k = s
    o = f'<rect x="54" y="96" width="12" height="16" fill="{INK}"/>'
    for i in range(n): y = 96 - i * 17; o += f'<polygon points="60,{y-28} {60-34+i*4},{y} {60+34-i*4},{y}" fill="{W}" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>'
    top = 96 - (n - 1) * 17 - 28
    if b: o += '<polygon points="' + " ".join(f"{60+(9 if j%2==0 else 4)*math.sin(j*math.pi/5):.1f},{top-(9 if j%2==0 else 4)*math.cos(j*math.pi/5):.1f}" for j in range(10)) + f'" fill="{INK}"/>'
    return o + f'<circle cx="{100 if k else 20}" cy="104" r="8" fill="{RED}"/>'

def payung(s):                      # (banyak ruas, ruas hitam dari kiri, gagang melengkung ke kanan?)
    n, i, k = s; p = lambda j: (60 - 46 * math.cos(math.pi * j / n), 62 - 46 * math.sin(math.pi * j / n))
    o = "".join(f'<path d="M 60 62 L {p(j)[0]:.1f} {p(j)[1]:.1f} A 46 46 0 0 1 {p(j+1)[0]:.1f} {p(j+1)[1]:.1f} Z" fill="{INK if j == i else W}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>' for j in range(n))
    return o + f'<path d="M 60 62 V 98 A 9 9 0 0 {0 if k else 1} {78 if k else 42} 98" fill="none" stroke="{INK}" stroke-width="4.5" stroke-linecap="round"/>'

def gir(s):                         # (banyak gigi, lubang bulat?)
    n, b = s
    o = "".join(f'<rect x="53" y="14" width="14" height="20" fill="{INK}" transform="rotate({360*j/n:.2f} 60 60)"/>' for j in range(n)) + f'<circle cx="60" cy="60" r="32" fill="{INK}"/>'
    return o + (f'<circle cx="60" cy="60" r="13" fill="{W}"/>' if b else f'<rect x="48" y="48" width="24" height="24" fill="{W}"/>')

tumbuh = lambda s: (s[0] + 1, not s[1], s[2])
geser = lambda s: (s[0], s[1] + 1, not s[2])
susut = lambda s: (s[0] - 2, not s[1])

FIG = [
 ("analogi-1", AN, "MEDIUM", pohon, [(1, False, False), tumbuh((1, False, False)), (3, True, True)], tumbuh((3, True, True)), [(4, True, True), (3, False, True), (4, False, False), (2, False, True)],
  "Tingkat pohon bertambah satu dan bintangnya berubah dari tidak ada menjadi ada, atau sebaliknya. Letak bola merah tetap. Jawabannya pohon empat tingkat tanpa bintang dengan bola di kanan.", "Hitung tingkatnya, lalu cek bintang dan bolanya."),
 ("analogi-2", AN, "HOTS", payung, [(4, 0, True), geser((4, 0, True)), (5, 2, False)], geser((5, 2, False)), [(5, 3, False), (5, 1, True), (4, 3, True), (5, 4, True)],
  "Ruas hitam bergeser satu ke kanan dan gagang berbalik arah, sedangkan banyak ruasnya tetap. Jawabannya payung lima ruas, ruas keempat hitam, dengan gagang ke kanan.", "Pisahkan tiga hal: banyak ruas, ruas hitam, dan arah gagang."),
 ("analogi-3", AN, "HOTS", gir, [(8, True), susut((8, True)), (7, False)], susut((7, False)), [(5, False), (6, True), (4, True), (7, True)],
  "Gigi roda berkurang dua dan bentuk lubangnya berganti. Roda bergigi tujuh dengan lubang persegi menjadi roda bergigi lima dengan lubang bulat.", "Hitung giginya mulai dari satu gigi yang mudah dikenali."),
 ("beda-1", KT, "MEDIUM", payung, None, (5, 1, False), [(3, 1, True), (5, 2, False), (7, 3, True), (3, 1, False)],
  "Pada empat gambar, ruas hitam berada tepat di tengah. Pada satu gambar, ruas hitam adalah ruas kedua dari lima ruas. Arah gagang tidak membentuk pola.", "Bandingkan banyak ruas di kiri dan di kanan ruas hitam."),
 ("beda-2", KT, "HOTS", gir, None, (6, False), [(4, True), (8, True), (5, False), (9, False)],
  "Roda bergigi genap berlubang bulat, sedangkan roda bergigi ganjil berlubang persegi. Satu roda bergigi enam, tetapi berlubang persegi.", "Hubungkan banyak gigi dengan bentuk lubangnya."),
 ("serial-1", SR, "EASY", gir, [(4, True), (5, True), (6, True)], (7, True), [(7, False), (6, False), (8, True), (5, False)],
  "Gigi roda bertambah satu pada setiap langkah: 4, 5, 6, lalu 7. Lubangnya tetap bulat.", "Hitung giginya, lalu pastikan lubangnya sama."),
 ("serial-2", SR, "MEDIUM", pohon, [(1, True, False), (2, True, True), (3, True, False)], (4, True, True), [(4, True, False), (4, False, True), (3, True, True), (2, False, True)],
  "Tingkat pohon bertambah satu dan bola merah bergantian di kiri dan kanan. Bintangnya selalu ada. Berikutnya pohon empat tingkat dengan bola di kanan.", "Hitung tingkatnya dahulu, lalu lihat letak bolanya."),
 ("serial-3", SR, "HOTS", payung, [(3, 0, True), (4, 1, False), (5, 2, True)], (6, 3, False), [(6, 3, True), (6, 4, False), (5, 3, False), (6, 2, False)],
  "Banyak ruas bertambah satu, ruas hitam bergeser satu ke kanan, dan gagang berbalik arah. Berikutnya enam ruas, ruas keempat hitam, dengan gagang ke kiri.", "Kerjakan tiga pola satu per satu dan coret pilihan yang salah."),
]
for n, _s, _d, draw, stem, key, wrong, *_ in FIG:
    assert len({draw(x) for x in [key, *wrong]}) == 5, n
    if stem: assert len({draw(x) for x in stem}) == 3 and draw(key) not in {draw(x) for x in stem}, n
assert all(2 * i == n - 1 for n, i, _ in FIG[3][6]) and all((n % 2 == 0) == b for n, b in FIG[4][6])
