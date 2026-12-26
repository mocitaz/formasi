"""Gambar SKD #12. Tiap gambar dibuat dari keadaan (tuple) dan aturan, jadi kunci dan pengecohnya bisa diperiksa."""
from figural_skd09 import INK, RED, STEM, strip, tile
from figural_skd10 import kotak
AN, KT, SR = "Figural — Analogi", "Figural — Ketidaksamaan", "Figural — Serial"
W = "#FFFFFF"

def simpul(s):                      # warna tiga bulatan pada segitiga: atas, kanan, kiri (0 putih, 1 hitam, 2 merah)
    q = [(60, 28), (96, 90), (24, 90)]
    return f'<polygon points="{" ".join("%d,%d" % p for p in q)}" fill="none" stroke="{INK}" stroke-width="3"/>' + "".join(f'<circle cx="{x}" cy="{y}" r="14" fill="{[W, INK, RED][c]}" stroke="{INK}" stroke-width="2.4"/>' for (x, y), c in zip(q, s))

def silang(s):                      # (daerah hitam pada persegi bersilang: 0 atas 1 kanan 2 bawah 3 kiri, bulatan tengah?)
    sel, dot = s; q = [(18, 18), (102, 18), (102, 102), (18, 102)]
    o = "".join(f'<polygon points="60,60 {q[i][0]},{q[i][1]} {q[(i+1)%4][0]},{q[(i+1)%4][1]}" fill="{INK if i in sel else W}" stroke="{INK if i not in sel else "#94A3B8"}" stroke-width="2.2" stroke-linejoin="round"/>' for i in sorted(range(4), key=lambda i: i in sel))
    return o + (f'<circle cx="60" cy="60" r="11" fill="{RED}" stroke="{INK}" stroke-width="2.2"/>' if dot else "")

def menara(s):                      # banyak balok di menara kiri dan kanan
    return f'<line x1="14" y1="106" x2="106" y2="106" stroke="{INK}" stroke-width="4"/>' + "".join(kotak(x, 104 - (i + 1) * 16, 32, 16, c) for n, x, c in ((s[0], 22, INK), (s[1], 66, W)) for i in range(n)).replace(f'fill="{INK}" stroke="{INK}"', f'fill="{INK}" stroke="#94A3B8"')

def bendera(s):                     # (arah ujung tiang x 90 derajat, bendera di sebelah kiri tiang?, banyak garis melintang)
    r, m, n = s
    o = f'<line x1="60" y1="106" x2="60" y2="14" stroke="{INK}" stroke-width="4" stroke-linecap="round"/><polygon points="60,16 98,33 60,50" fill="{INK}"/><circle cx="60" cy="106" r="6" fill="{RED}"/>'
    o += "".join(f'<line x1="49" y1="{60+i*10}" x2="71" y2="{60+i*10}" stroke="{INK}" stroke-width="3"/>' for i in range(n))
    return f'<g transform="rotate({r*90} 60 60){" translate(120 0) scale(-1 1)" if m else ""}">{o}</g>'

f_ = frozenset
geser = lambda s: (s[2], s[0], s[1])
lawan = lambda s: (f_(range(4)) - s[0], s[1])
maju = lambda s: ((s[0] + 1) % 4, s[1], s[2] + 1)
e = lambda *x: (f_(x), False)

FIG = [
 ("analogi-1", AN, "EASY", simpul, [(1, 0, 2), geser((1, 0, 2)), (0, 0, 1)], geser((0, 0, 1)), [(0, 1, 0), (0, 0, 1), (1, 1, 0), (0, 1, 1)],
  "Setiap warna pindah ke bulatan berikutnya searah jarum jam. Bulatan hitam di kiri bawah pindah ke atas, dan dua bulatan lainnya putih.", "Ikuti satu warna saja, lalu cek sisanya."),
 ("analogi-2", AN, "MEDIUM", silang, [e(0), lawan(e(0)), e(0, 1)], lawan(e(0, 1)), [e(1, 2), e(0, 3), e(0, 2), e(1, 2, 3)],
  "Daerah hitam menjadi putih dan daerah putih menjadi hitam. Pada gambar (3), daerah atas dan kanan hitam, sehingga pada gambar (4) daerah bawah dan kiri yang hitam.", "Hitung daerah hitamnya: 1 menjadi 3, maka 2 tetap 2 tetapi bertukar tempat."),
 ("analogi-3", AN, "HOTS", bendera, [(0, False, 1), maju((0, False, 1)), (2, True, 2)], maju((2, True, 2)), [(3, False, 3), (3, True, 2), (1, True, 3), (2, True, 3)],
  "Tiang diputar 90° searah jarum jam dan garis melintangnya bertambah satu. Letak bendera terhadap tiang tidak berubah. Ujung tiang yang semula di bawah menjadi di kiri, dengan tiga garis.", "Cek tiga hal: arah ujung tiang, sisi bendera, dan banyak garis."),
 ("beda-1", KT, "MEDIUM", menara, None, (4, 3), [(1, 5), (5, 1), (2, 4), (4, 2)],
  "Pada empat gambar, jumlah balok kedua menara adalah enam. Pada satu gambar jumlahnya tujuh, yaitu empat dan tiga.", "Jumlahkan kedua menara, jangan hanya membandingkan tingginya."),
 ("beda-2", KT, "HOTS", bendera, None, (1, True, 2), [(0, False, 2), (1, False, 2), (2, False, 2), (3, False, 2)],
  "Empat gambar adalah bentuk yang sama setelah diputar: dilihat dari pangkal ke ujung tiang, benderanya selalu di sebelah kanan. Pada satu gambar benderanya di sebelah kiri, jadi bentuk itu dicerminkan.", "Bayangkan berjalan dari titik merah ke ujung tiang, lalu lihat letak benderanya."),
 ("serial-1", SR, "EASY", menara, [(1, 5), (2, 4), (3, 3)], (4, 2), [(3, 2), (4, 3), (5, 1), (4, 1)],
  "Menara hitam bertambah satu balok dan menara putih berkurang satu balok. Setelah 3 dan 3, berikutnya 4 dan 2.", "Hitung tiap menara secara terpisah."),
 ("serial-2", SR, "MEDIUM", silang, [(f_({0}), True), (f_({1}), False), (f_({2}), True)], (f_({3}), False), [(f_({3}), True), (f_({0}), False), (f_({1}), True), (f_({2}), False)],
  "Daerah hitam berpindah satu daerah searah jarum jam: atas, kanan, bawah, lalu kiri. Bulatan merah muncul bergantian: ada, tidak, ada, lalu tidak.", "Tentukan letak daerah hitam dahulu, lalu ada tidaknya bulatan."),
 ("serial-3", SR, "HOTS", bendera, [(0, False, 1), (1, True, 2), (2, False, 3)], (3, True, 4), [(3, False, 4), (3, True, 3), (1, True, 4), (2, True, 4)],
  "Ujung tiang berputar 90° searah jarum jam: atas, kanan, bawah, lalu kiri. Garis bertambah satu menjadi empat. Dilihat dari pangkal tiang, bendera bergantian di sebelah kanan dan kiri, sehingga berikutnya di kiri.", "Kerjakan tiga pola satu per satu dan coret pilihan setiap kali selesai."),
]
assert {sum(x) for x in FIG[3][6]} == {6} and sum(FIG[3][5]) == 7
for n, _s, _d, draw, stem, key, wrong, *_ in FIG:
    assert len({draw(x) for x in [key, *wrong]}) == 5, n
    if stem: assert len({draw(x) for x in stem}) == 3 and draw(key) not in {draw(x) for x in stem}, n

pohon = [120, 200, 150, 90, 240]
def grafik():
    y = lambda v: 285 - v * .95
    b = '<rect width="560" height="330" fill="#FFFFFF"/><text x="280" y="26" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Pohon yang ditanam di lima desa</text>'
    for v in range(0, 251, 50): b += f'<line x1="60" y1="{y(v):.1f}" x2="530" y2="{y(v):.1f}" stroke="#E2E8F0" stroke-width="1.5"/><text x="50" y="{y(v)+5:.1f}" text-anchor="end" font-size="13" fill="#475569">{v}</text>'
    for i, (d, v) in enumerate(zip(("Asri", "Bening", "Cempaka", "Damai", "Embun"), pohon)):
        x = 80 + i * 92
        b += f'<rect x="{x}" y="{y(v):.1f}" width="54" height="{v*.95:.1f}" fill="#1E3A5F"/><text x="{x+27}" y="{y(v)-7:.1f}" text-anchor="middle" font-size="14" font-weight="700" fill="#0F172A">{v}</text><text x="{x+27}" y="306" text-anchor="middle" font-size="14" fill="#0F172A">{d}</text>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 330" width="840" height="495" font-family="sans-serif">{b}</svg>'
