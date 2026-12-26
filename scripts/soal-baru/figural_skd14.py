"""Gambar SKD #14: hampir semua memakai dua aturan sekaligus. Kunci dan pengecoh dibuat dari keadaan (tuple)."""
from figural_skd09 import INK, RED, STEM, strip, tile
AN, KT, SR = "Figural — Analogi", "Figural — Ketidaksamaan", "Figural — Serial"
W = "#FFFFFF"

def ikan(s):                        # (menghadap kiri?, banyak belang, mata hitam?)
    k, n, m = s
    o = f'<polygon points="34,60 10,40 10,80" fill="{INK}"/><ellipse cx="66" cy="60" rx="42" ry="26" fill="{W}" stroke="{INK}" stroke-width="3"/>'
    o += "".join(f'<line x1="{42+i*11}" y1="{46}" x2="{42+i*11}" y2="{74}" stroke="{INK}" stroke-width="4"/>' for i in range(n))
    o += f'<circle cx="94" cy="55" r="6" fill="{INK if m else W}" stroke="{INK}" stroke-width="2.2"/>'
    return f'<g{" transform=\'translate(120 0) scale(-1 1)\'" if k else ""}>{o}</g>'

T8 = [(22, 22), (60, 22), (98, 22), (98, 60), (98, 98), (60, 98), (22, 98), (22, 60)]
def lintas(s):                      # (letak kotak hitam, letak bulatan merah) pada delapan perhentian searah jarum jam
    a, b = (x % 8 for x in s); assert a != b
    o = f'<rect x="22" y="22" width="76" height="76" fill="none" stroke="{INK}" stroke-width="2.4"/>' + "".join(f'<circle cx="{x}" cy="{y}" r="4" fill="{W}" stroke="{INK}" stroke-width="1.8"/>' for x, y in T8)
    return o + f'<rect x="{T8[a][0]-10}" y="{T8[a][1]-10}" width="20" height="20" fill="{INK}"/><circle cx="{T8[b][0]}" cy="{T8[b][1]}" r="11" fill="{RED}" stroke="{INK}" stroke-width="2"/>'

def kisi(s):                        # (garis tegak, garis datar, sudut titik merah searah jarum jam dari kiri atas atau None)
    n, m, d = s; at = lambda k, i: 60 + (i - (k - 1) / 2) * 13
    o = "".join(f'<line x1="{at(n,i)}" y1="20" x2="{at(n,i)}" y2="100" stroke="{INK}" stroke-width="3.4"/>' for i in range(n)) + "".join(f'<line x1="20" y1="{at(m,i)}" x2="100" y2="{at(m,i)}" stroke="{INK}" stroke-width="3.4"/>' for i in range(m))
    if d is not None: x, y = [(13, 13), (107, 13), (107, 107), (13, 107)][d % 4]; o += f'<circle cx="{x}" cy="{y}" r="8" fill="{RED}"/>'
    return o

balik = lambda s: (not s[0], s[1] + 1, s[2])
tukar = lambda s: (s[1], s[0], None)
maju = lambda s: ((s[0] + 2) % 8, (s[1] - 1) % 8)
tambah = lambda s: (s[0] + 1, s[1] - 1, (s[2] + 1) % 4)
K = lambda n, m: (n, m, None)

FIG = [
 ("analogi-1", AN, "EASY", kisi, [K(2, 4), tukar(K(2, 4)), K(1, 3)], tukar(K(1, 3)), [K(1, 3), K(3, 2), K(2, 3), K(3, 3)],
  "Banyak garis tegak dan garis datar bertukar. Gambar (3) memiliki 1 garis tegak dan 3 garis datar, sehingga gambar (4) memiliki 3 garis tegak dan 1 garis datar.", "Hitung garis tegak dan garis datar secara terpisah."),
 ("analogi-2", AN, "MEDIUM", ikan, [(False, 1, True), balik((False, 1, True)), (True, 2, False)], balik((True, 2, False)), [(True, 3, False), (False, 2, False), (False, 3, True), (False, 4, False)],
  "Ikan berbalik arah dan belangnya bertambah satu, sedangkan warna matanya tetap. Jawabannya ikan menghadap kanan dengan tiga belang dan mata putih.", "Cek arah, belang, lalu mata."),
 ("analogi-3", AN, "HOTS", lintas, [(0, 4), maju((0, 4)), (5, 7)], maju((5, 7)), [(7, 0), (6, 5), (3, 6), (7, 5)],
  "Kotak hitam maju dua perhentian searah jarum jam, sedangkan bulatan merah mundur satu perhentian. Pada gambar (4), kotak hitam berada di tengah sisi kiri dan bulatan merah di sudut kiri bawah.", "Ikuti satu benda sampai selesai, baru benda yang lain."),
 ("analogi-4", AN, "HOTS", kisi, [(2, 4, 0), tambah((2, 4, 0)), (3, 5, 2)], tambah((3, 5, 2)), [(4, 4, 1), (4, 5, 3), (3, 4, 3), (5, 3, 3)],
  "Garis tegak bertambah satu, garis datar berkurang satu, dan titik merah pindah ke sudut berikutnya searah jarum jam. Jawabannya 4 garis tegak, 4 garis datar, dan titik di kiri bawah.", "Ada tiga perubahan, jadi coret pilihan setiap kali satu perubahan diperiksa."),
 ("beda-1", KT, "MEDIUM", lintas, None, (0, 3), [(1, 5), (6, 2), (3, 7), (4, 0)],
  "Pada empat gambar, kotak hitam dan bulatan merah tepat berseberangan, yaitu berjarak empat perhentian. Pada satu gambar jaraknya hanya tiga.", "Hitung jarak kedua benda di sepanjang garis."),
 ("beda-2", KT, "HOTS", kisi, None, K(2, 4), [K(1, 6), K(6, 1), K(2, 3), K(3, 2)],
  "Banyak titik potong pada empat gambar adalah 6, yaitu 1 × 6, 6 × 1, 2 × 3, dan 3 × 2. Pada satu gambar banyaknya 2 × 4 = 8.", "Kalikan banyak garis tegak dengan banyak garis datar."),
 ("beda-3", KT, "HOTS", ikan, None, (False, 3, False), [(False, 1, True), (True, 3, True), (False, 2, False), (True, 4, False)],
  "Ikan dengan belang ganjil bermata hitam, sedangkan ikan dengan belang genap bermata putih. Satu ikan berbelang tiga, tetapi bermata putih. Arah hadapnya tidak membentuk pola.", "Hubungkan banyak belang dengan warna mata."),
 ("serial-1", SR, "MEDIUM", ikan, [(False, 4, True), (True, 3, True), (False, 2, True)], (True, 1, True), [(False, 1, True), (True, 2, True), (True, 1, False), (True, 3, False)],
  "Ikan berbalik arah pada setiap langkah dan belangnya berkurang satu. Berikutnya ikan menghadap kiri dengan satu belang, dan matanya tetap hitam.", "Hitung belangnya dahulu, lalu cek arahnya."),
 ("serial-2", SR, "MEDIUM", kisi, [(1, 5, 0), (2, 4, 2), (3, 3, 0)], (4, 2, 2), [(4, 2, 0), (4, 3, 2), (3, 2, 2), (5, 1, 2)],
  "Garis tegak bertambah satu, garis datar berkurang satu, dan titik merah berpindah-pindah antara kiri atas dan kanan bawah. Berikutnya 4 garis tegak, 2 garis datar, dan titik di kanan bawah.", "Kerjakan garis dahulu, lalu letak titiknya."),
 ("serial-3", SR, "HOTS", lintas, [(0, 3), (1, 5), (2, 7)], (3, 1), [(3, 0), (4, 1), (3, 5), (2, 1)],
  "Kotak hitam maju satu perhentian dan bulatan merah maju dua perhentian searah jarum jam. Berikutnya kotak hitam di tengah sisi kanan dan bulatan merah di tengah sisi atas.", "Kecepatan kedua benda berbeda, jadi hitung satu per satu."),
]
for n, _s, _d, draw, stem, key, wrong, *_ in FIG:
    assert len({draw(x) for x in [key, *wrong]}) == 5, n
    if stem: assert len({draw(x) for x in stem}) == 3 and draw(key) not in {draw(x) for x in stem}, n
assert {(a - b) % 8 for a, b in FIG[4][6]} == {4} and {n * m for n, m, _ in FIG[5][6]} == {6} and all((n % 2 == 1) == m for _, n, m in FIG[6][6])

masuk, keluar = [60, 80, 50, 90], [40, 70, 55, 65]
def grafik():
    y = lambda v: 285 - v * 2.3
    b = '<rect width="560" height="330" fill="#FFFFFF"/><text x="280" y="22" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Berkas masuk dan berkas selesai</text><rect x="180" y="33" width="13" height="13" fill="#1E3A5F"/><text x="199" y="44" font-size="13" fill="#0F172A">Masuk</text><rect x="290" y="33" width="13" height="13" fill="#D97706"/><text x="309" y="44" font-size="13" fill="#0F172A">Selesai</text>'
    for v in range(0, 81, 20): b += f'<line x1="60" y1="{y(v):.1f}" x2="530" y2="{y(v):.1f}" stroke="#E2E8F0" stroke-width="1.5"/><text x="50" y="{y(v)+5:.1f}" text-anchor="end" font-size="13" fill="#475569">{v}</text>'
    for i, m in enumerate(("Januari", "Februari", "Maret", "April")):
        for j, (v, c) in enumerate(((masuk[i], "#1E3A5F"), (keluar[i], "#D97706"))):
            x = 78 + i * 115 + j * 42
            b += f'<rect x="{x}" y="{y(v):.1f}" width="38" height="{v*2.3:.1f}" fill="{c}"/><text x="{x+19}" y="{y(v)-6:.1f}" text-anchor="middle" font-size="13" font-weight="700" fill="#0F172A">{v}</text>'
        b += f'<text x="{118+i*115}" y="306" text-anchor="middle" font-size="14" fill="#0F172A">{m}</text>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 330" width="840" height="495" font-family="sans-serif">{b}</svg>'
