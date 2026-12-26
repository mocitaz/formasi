"""Gambar SKD #13. Tiap gambar dibuat dari keadaan (tuple) dan aturan, jadi kunci dan pengecohnya bisa diperiksa."""
import math
from figural_skd09 import INK, RED, STEM, strip, tile
AN, KT, SR = "Figural — Analogi", "Figural — Ketidaksamaan", "Figural — Serial"
W = "#FFFFFF"

def tangkai(s):                     # (daun kiri, daun kanan, ujung hitam?)
    a, b, h = s
    o = f'<line x1="60" y1="110" x2="60" y2="24" stroke="{INK}" stroke-width="3.5"/>'
    for n, d in ((a, -1), (b, 1)):
        o += "".join(f'<ellipse cx="{60+d*17}" cy="{100-i*12}" rx="14" ry="4.6" transform="rotate({-d*20} {60+d*17} {100-i*12})" fill="{INK}"/>' for i in range(n))
    return o + f'<circle cx="60" cy="18" r="9" fill="{INK if h else W}" stroke="{INK}" stroke-width="2.6"/>'

def kunci(s):                       # (arah batang x 90 derajat, banyak gigi, kepala bulat?)
    r, g, c = s
    o = f'<circle cx="60" cy="92" r="15" fill="none" stroke="{INK}" stroke-width="5"/>' if c else f'<rect x="46" y="78" width="28" height="28" fill="none" stroke="{INK}" stroke-width="5"/>'
    o += f'<line x1="60" y1="77" x2="60" y2="12" stroke="{INK}" stroke-width="5"/>' + "".join(f'<line x1="60" y1="{15+i*12}" x2="76" y2="{15+i*12}" stroke="{INK}" stroke-width="5"/>' for i in range(g))
    return f'<g transform="rotate({r*90} 60 60)">{o}</g>'

def tepi(s):                        # (banyak sisi, sisi yang tebal dihitung searah jarum jam dari puncak, banyak titik)
    n, i, d = s
    q = [(60 + 46 * math.sin(2 * math.pi * j / n), 62 - 46 * math.cos(2 * math.pi * j / n)) for j in range(n)]
    o = f'<polygon points="{" ".join("%.1f,%.1f" % p for p in q)}" fill="none" stroke="{INK}" stroke-width="2.2"/>'
    a, b = q[i % n], q[(i + 1) % n]
    o += f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{RED}" stroke-width="8" stroke-linecap="round"/>'
    t = [(60, 64)] if d == 1 else [(60 + 13 * math.sin(2 * math.pi * j / d), 65 - 13 * math.cos(2 * math.pi * j / d)) for j in range(d)]
    return o + "".join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4.6" fill="{INK}"/>' for x, y in t)

tukar = lambda s: (s[1], s[0], not s[2])
balik = lambda s: ((s[0] + 2) % 4, s[1] - 1, s[2])
geser = lambda s: (s[0], (s[1] + 2) % s[0], s[2] + 1)

FIG = [
 ("analogi-1", AN, "MEDIUM", tangkai, [(1, 3, False), tukar((1, 3, False)), (2, 5, True)], tukar((2, 5, True)), [(5, 2, True), (2, 5, False), (4, 2, False), (5, 3, False)],
  "Banyak daun kiri dan kanan bertukar, lalu warna bulatan di ujung berubah. Gambar (3) memiliki 2 daun kiri, 5 daun kanan, dan bulatan hitam, sehingga gambar (4) memiliki 5 daun kiri, 2 daun kanan, dan bulatan putih.", "Hitung daun tiap sisi, lalu periksa warna bulatannya."),
 ("analogi-2", AN, "HOTS", kunci, [(0, 3, True), balik((0, 3, True)), (1, 4, False)], balik((1, 4, False)), [(3, 4, False), (1, 3, False), (3, 3, True), (3, 2, False)],
  "Kunci diputar 180° dan giginya berkurang satu, sedangkan bentuk kepalanya tetap. Kunci pada gambar (3) mengarah ke kanan dengan 4 gigi, jadi jawabannya mengarah ke kiri dengan 3 gigi dan kepala persegi.", "Cek arah, banyak gigi, dan bentuk kepala satu per satu."),
 ("analogi-3", AN, "HOTS", tepi, [(5, 0, 1), geser((5, 0, 1)), (6, 1, 3)], geser((6, 1, 3)), [(6, 2, 4), (6, 3, 3), (5, 3, 4), (6, 5, 4)],
  "Sisi merah berpindah dua sisi searah jarum jam dan titik di dalamnya bertambah satu. Banyak sisi bangunnya tetap, sehingga jawabannya segi enam dengan empat titik.", "Hitung perpindahan sisi merah pada pasangan pertama sebelum melihat pilihan."),
 ("beda-1", KT, "MEDIUM", tangkai, None, (4, 2, True), [(2, 1, True), (3, 2, False), (4, 3, False), (5, 4, True)],
  "Pada empat gambar, daun kiri tepat satu lebih banyak daripada daun kanan. Pada satu gambar selisihnya dua, yaitu 4 dan 2.", "Hitung selisih daun kiri dan kanan, abaikan warna bulatannya."),
 ("beda-2", KT, "HOTS", tepi, None, (6, 1, 4), [(3, 1, 2), (4, 3, 3), (5, 2, 4), (6, 4, 5)],
  "Pada empat gambar, banyak titik selalu satu lebih sedikit daripada banyak sisi. Pada satu gambar, segi enam hanya berisi empat titik. Letak sisi merah tidak membentuk pola.", "Cari hubungan antara banyak sisi dan banyak titik."),
 ("serial-1", SR, "MEDIUM", tangkai, [(1, 0, False), (2, 2, True), (3, 4, False)], (4, 6, True), [(4, 6, False), (4, 5, True), (5, 6, True), (3, 6, True)],
  "Daun kiri bertambah satu, daun kanan bertambah dua, dan warna bulatan berganti-ganti. Berikutnya 4 daun kiri, 6 daun kanan, dan bulatan hitam.", "Kerjakan daun kiri, daun kanan, lalu bulatan."),
 ("serial-2", SR, "HOTS", kunci, [(0, 4, True), (1, 3, False), (2, 2, True)], (3, 1, False), [(3, 1, True), (3, 2, False), (1, 1, False), (0, 1, False)],
  "Kunci berputar 90° searah jarum jam, giginya berkurang satu, dan kepalanya bergantian bulat dan persegi. Berikutnya kunci mengarah ke kiri dengan satu gigi dan kepala persegi.", "Pisahkan tiga pola: arah, gigi, dan kepala."),
 ("serial-3", SR, "HOTS", tepi, [(3, 0, 6), (4, 1, 5), (5, 2, 4)], (6, 3, 3), [(6, 3, 4), (6, 2, 3), (5, 3, 3), (7, 3, 3)],
  "Banyak sisi bertambah satu, titik berkurang satu, dan sisi merah berpindah satu urutan searah jarum jam dihitung dari puncak. Berikutnya segi enam dengan tiga titik dan sisi keempat berwarna merah.", "Coret pilihan yang salah jumlah sisinya, lalu titiknya, lalu letak sisi merahnya."),
]
for n, _s, _d, draw, stem, key, wrong, *_ in FIG:
    assert len({draw(x) for x in [key, *wrong]}) == 5, n
    if stem: assert len({draw(x) for x in stem}) == 3 and draw(key) not in {draw(x) for x in stem}, n
assert {a - b for a, b, _ in FIG[3][6]} == {1} and {n - d for n, _, d in FIG[4][6]} == {1}

peserta = [80, 120, 100, 140]; RATA = 116
def grafik():
    y = lambda v: 285 - v * 1.45
    b = '<rect width="560" height="330" fill="#FFFFFF"/><text x="280" y="26" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Peserta pelatihan pada lima angkatan</text>'
    for v in range(0, 161, 40): b += f'<line x1="60" y1="{y(v):.1f}" x2="530" y2="{y(v):.1f}" stroke="#E2E8F0" stroke-width="1.5"/><text x="50" y="{y(v)+5:.1f}" text-anchor="end" font-size="13" fill="#475569">{v}</text>'
    for i, v in enumerate(peserta + [None]):
        x = 80 + i * 92; t = v or 160
        b += f'<rect x="{x}" y="{y(t):.1f}" width="54" height="{t*1.45:.1f}" ' + ('fill="#1E3A5F"/>' if v else 'fill="#FFFFFF" stroke="#64748B" stroke-width="2" stroke-dasharray="6 5"/>')
        b += f'<text x="{x+27}" y="{y(t)-7:.1f}" text-anchor="middle" font-size="14" font-weight="700" fill="#0F172A">{v or "?"}</text><text x="{x+27}" y="306" text-anchor="middle" font-size="14" fill="#0F172A">Angk. {i+1}</text>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 330" width="840" height="495" font-family="sans-serif">{b}</svg>'
