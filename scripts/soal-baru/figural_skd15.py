"""Gambar SKD #15. Tiap gambar dibuat dari keadaan (tuple) dan aturan, jadi kunci dan pengecohnya bisa diperiksa."""
from figural_skd09 import INK, RED, STEM, strip, tile
AN, KT, SR = "Figural — Analogi", "Figural — Ketidaksamaan", "Figural — Serial"
W = "#FFFFFF"

def rumah(s):                       # (banyak jendela, pintu di kanan?, bercerobong?)
    n, k, c = s
    o = (f'<rect x="78" y="16" width="11" height="26" fill="{INK}"/>' if c else "") + f'<polygon points="60,14 108,52 12,52" fill="{W}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/><rect x="20" y="52" width="80" height="54" fill="{W}" stroke="{INK}" stroke-width="3"/>'
    o += f'<rect x="{76 if k else 28}" y="80" width="16" height="26" fill="{INK}"/>'
    return o + "".join(f'<rect x="{27+i*18}" y="58" width="12" height="13" fill="{W}" stroke="{INK}" stroke-width="2.4"/>' for i in range(n))

def bulan(s):                       # (arah cekungan x 90 derajat dari kanan, banyak titik)
    r, n = s
    o = f'<path d="M 66 20 A 40 40 0 1 0 66 100 A 46 46 0 0 1 66 20 Z" fill="{INK}"/>'
    o += "".join(f'<circle cx="78" cy="{60+(i-(n-1)/2)*17:.1f}" r="6" fill="{RED}"/>' for i in range(n))
    return f'<g transform="rotate({r*90} 60 60)">{o}</g>'

def zigzag(s):                      # (banyak puncak, bulatan di ujung kanan?, bulatan hitam?)
    n, k, h = s; w = 88 / (2 * n)
    p = [(16 + i * w, 84 if i % 2 == 0 else 38) for i in range(2 * n + 1)]
    x, y = p[-1] if k else p[0]
    return f'<polyline points="{" ".join("%.1f,%d" % q for q in p)}" fill="none" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="{x:.1f}" cy="{y}" r="9" fill="{INK if h else W}" stroke="{INK}" stroke-width="2.6"/>'

cermin = lambda s: (s[0], not s[1], s[2])
putar = lambda s: ((s[0] + 1) % 4, s[1] + 1)
naik = lambda s: (s[0] + 1, not s[1], not s[2])

FIG = [
 ("analogi-1", AN, "EASY", rumah, [(2, False, False), cermin((2, False, False)), (3, False, True)], cermin((3, False, True)), [(3, False, False), (2, True, True), (3, True, False), (4, True, True)],
  "Hanya pintunya yang pindah dari kiri ke kanan. Banyak jendela dan cerobongnya tetap, sehingga jawabannya rumah berjendela tiga, bercerobong, dengan pintu di kanan.", "Cari bagian yang berubah, lalu pastikan bagian lain tetap."),
 ("analogi-2", AN, "MEDIUM", bulan, [(0, 1), putar((0, 1)), (2, 2)], putar((2, 2)), [(3, 2), (1, 3), (2, 3), (0, 3)],
  "Bulan sabit berputar 90° searah jarum jam dan titiknya bertambah satu. Cekungan yang semula menghadap kiri menjadi menghadap atas, dengan tiga titik.", "Tentukan arah cekungannya dahulu, lalu hitung titiknya."),
 ("analogi-3", AN, "HOTS", zigzag, [(2, False, True), naik((2, False, True)), (4, True, False)], naik((4, True, False)), [(5, True, True), (5, False, False), (4, False, True), (6, False, True)],
  "Puncak bertambah satu, bulatan pindah ke ujung yang lain, dan warnanya berubah. Jawabannya lima puncak dengan bulatan hitam di ujung kiri.", "Periksa tiga perubahan satu per satu."),
 ("beda-1", KT, "MEDIUM", rumah, None, (3, True, True), [(2, False, True), (4, True, True), (1, True, False), (3, False, False)],
  "Rumah dengan jendela genap bercerobong, sedangkan rumah dengan jendela ganjil tidak. Satu rumah berjendela tiga, tetapi bercerobong. Letak pintunya tidak membentuk pola.", "Hubungkan banyak jendela dengan cerobong."),
 ("beda-2", KT, "HOTS", zigzag, None, (4, False, True), [(2, True, True), (3, False, False), (5, False, True), (6, True, False)],
  "Bulatan berada di ujung kanan bila puncaknya genap dan di ujung kiri bila ganjil. Satu gambar memiliki empat puncak, tetapi bulatannya di kiri. Warna bulatan tidak membentuk pola.", "Hitung puncaknya, lalu bandingkan dengan letak bulatannya."),
 ("serial-1", SR, "EASY", bulan, [(0, 2), (1, 2), (2, 2)], (3, 2), [(0, 2), (3, 3), (1, 2), (3, 1)],
  "Bulan sabit berputar 90° searah jarum jam pada setiap langkah, sedangkan titiknya tetap dua. Cekungannya menghadap kanan, bawah, kiri, lalu atas.", "Ikuti arah cekungan bulannya."),
 ("serial-2", SR, "MEDIUM", rumah, [(1, False, False), (2, True, False), (3, False, False)], (4, True, False), [(4, False, False), (3, True, False), (4, True, True), (2, False, False)],
  "Jendela bertambah satu dan pintu bergantian di kiri dan kanan. Berikutnya empat jendela dengan pintu di kanan, tanpa cerobong.", "Hitung jendelanya, lalu lihat letak pintunya."),
 ("serial-3", SR, "HOTS", zigzag, [(1, False, True), (2, True, False), (4, False, True)], (7, True, False), [(6, True, False), (7, False, False), (7, True, True), (8, True, False)],
  "Puncak bertambah 1, 2, lalu 3, sehingga menjadi 7. Bulatan berpindah ujung dan berganti warna pada setiap langkah, jadi berikutnya bulatan putih di kanan.", "Tulis banyak puncaknya sebagai deret bilangan."),
]
for n, _s, _d, draw, stem, key, wrong, *_ in FIG:
    assert len({draw(x) for x in [key, *wrong]}) == 5, n
    if stem: assert len({draw(x) for x in stem}) == 3 and draw(key) not in {draw(x) for x in stem}, n
assert all((a % 2 == 0) == c for a, _, c in FIG[3][6]) and all((a % 2 == 0) == k for a, k, _ in FIG[4][6])
