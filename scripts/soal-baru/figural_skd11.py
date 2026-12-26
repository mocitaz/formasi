"""Gambar SKD #11. Tiap gambar dibuat dari keadaan (tuple) dan aturan, jadi kunci dan pengecohnya bisa diperiksa."""
from figural_skd09 import INK, RED, STEM, shape, strip, tile
from figural_skd10 import kotak
AN, KT, SR = "Figural — Analogi", "Figural — Ketidaksamaan", "Figural — Serial"
isi = lambda d: INK if d else "#FFFFFF"

def titik6(s):                      # bulatan hitam pada kisi 3 baris x 2 kolom
    return kotak(26, 10, 68, 100, "#FFFFFF") + "".join(f'<circle cx="{44+c*32}" cy="{30+r*30}" r="10" fill="{isi((r, c) in s)}" stroke="{INK}" stroke-width="2.4"/>' for r in range(3) for c in range(2))

def iris(s):                        # (bentuk kiri, bentuk kanan, daerah hitam: 0 kiri saja, 1 irisan, 2 kanan saja)
    a, b, d = s; id = f"i{a}{b}{d}"
    A = lambda f: shape(a, 28, f, 43, 60); B = lambda f: shape(b, 28, f, 77, 60)
    klip = f'<clipPath id="{id}">{(A if d == 1 else B)("#000")}</clipPath>'
    if d == 1: isian = f'<g clip-path="url(#{id})">{B(INK)}</g>'
    else:
        satu, lain = (A, B) if d == 0 else (B, A)
        klip = f'<clipPath id="{id}">{satu("#000")}</clipPath>'
        isian = satu(INK) + f'<g clip-path="url(#{id})">{lain("#FFFFFF")}</g>'
    return klip + A("#FFFFFF") + B("#FFFFFF") + isian + A("none") + B("none")

def jalan(s):                       # jalur lewat titik (baris, kolom) pada kisi 3x3; mulai bulatan hitam, akhir persegi merah
    q = lambda p: (24 + p[1] * 36, 24 + p[0] * 36)
    o = "".join(f'<circle cx="{x}" cy="{y}" r="3.5" fill="#94A3B8"/>' for r in range(3) for c in range(3) for x, y in [q((r, c))])
    o += f'<polyline points="{" ".join("%d,%d" % q(p) for p in s)}" fill="none" stroke="{INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>'
    (x, y), (u, v) = q(s[0]), q(s[-1])
    return o + f'<circle cx="{x}" cy="{y}" r="9" fill="{INK}"/>' + kotak(u - 8, v - 8, 16, 16, RED)

def pita(s):                        # lima lajur tegak, hitam atau putih
    return "".join(kotak(14 + i * 18.4, 22, 18.4, 76, isi(d)) for i, d in enumerate(s))

f_ = frozenset
kolom = lambda s: f_((r, 1 - c) for r, c in s)
p1, p2 = f_({(0, 0), (1, 0), (1, 1)}), f_({(0, 1), (1, 1), (2, 0), (2, 1)})
tukar = lambda s: (s[1], s[0], (s[2] + 1) % 3)
putar = lambda s: tuple((c, 2 - r) for r, c in s)
balik = lambda s: tuple(reversed(putar(s)))
j1, j2 = ((0, 0), (0, 1), (1, 1), (1, 2)), ((2, 0), (1, 0), (1, 1), (0, 1), (0, 2))
v1, v2 = ("lingkaran", "persegi", 0), (5, "segitiga", 0)
belok = lambda s: sum((b[0] - a[0], b[1] - a[1]) != (c[0] - b[0], c[1] - b[1]) for a, b, c in zip(s, s[1:], s[2:]))
T = [f_({(0, 0), (0, 1)}), f_({(0, 1), (1, 1)}), f_({(1, 1), (2, 1)}), f_({(2, 1), (2, 0)})]    # sepasang bulatan mengelilingi kisi
P_ = [tuple(i <= n for i in range(5)) for n in range(4)]
V_ = [(3 + i, ("lingkaran", "persegi")[i % 2], i % 3) for i in range(4)]
beda = ((0, 0), (0, 1), (1, 1), (1, 2), (2, 2))
lain = [((0, 0), (0, 1), (0, 2), (1, 2), (1, 1)), ((2, 0), (1, 0), (1, 1), (1, 2), (0, 2)), ((0, 1), (0, 0), (1, 0), (2, 0), (2, 1)), ((2, 2), (2, 1), (1, 1), (0, 1), (0, 0))]

FIG = [
 ("analogi-1", AN, "EASY", titik6, [p1, kolom(p1), p2], kolom(p2), [f_((2 - r, c) for r, c in p2), f_({(0, 0), (1, 0), (2, 0)}), f_({(0, 0), (1, 0), (2, 1), (1, 1)}), f_((2 - r, 1 - c) for r, c in p2)],
  "Isi kolom kiri dan kolom kanan bertukar tempat, sedangkan barisnya tetap. Tiga bulatan hitam di kolom kanan pindah ke kolom kiri, dan satu bulatan di kiri bawah pindah ke kanan bawah.", "Bayangkan cermin tegak di tengah gambar."),
 ("analogi-2", AN, "MEDIUM", iris, [v1, tukar(v1), v2], tukar(v2), [("segitiga", 5, 0), ("segitiga", 5, 2), (5, "segitiga", 1), ("persegi", 5, 1)],
  "Bangun kiri dan kanan bertukar tempat, dan daerah hitam pindah dari bagian kiri saja ke bagian yang berpotongan. Hasilnya segitiga di kiri, segi lima di kanan, dan irisannya hitam.", "Cek urutan bangun dahulu, baru daerah yang hitam."),
 ("analogi-3", AN, "HOTS", jalan, [j1, balik(j1), j2], balik(j2), [putar(j2), tuple(reversed(j2)), tuple(reversed(putar(putar(j2)))), tuple(reversed(putar(putar(putar(j2)))))],
  "Jalur diputar 90° searah jarum jam, lalu titik awal dan titik akhirnya bertukar. Pengecohnya hanya diputar, hanya ditukar ujungnya, atau diputar dengan besar yang berbeda.", "Putar jalurnya dahulu tanpa melihat ujungnya, baru tukar bulatan dan persegi."),
 ("beda-1", KT, "MEDIUM", pita, None, (True, True, False, True, False), [(True, False, True, False, True), (False, True, False, True, False), (True, True, False, True, True), (False, True, True, True, False)],
  "Pada empat gambar, susunan lajur sama bila dibaca dari kiri maupun dari kanan. Pada satu gambar, susunannya hitam-hitam-putih-hitam-putih sehingga tidak simetris.", "Lipat gambar di lajur tengah: kedua sisinya harus sama."),
 ("beda-2", KT, "HOTS", jalan, None, beda, lain,
  "Pada empat gambar, jalur berbelok dua kali. Pada satu gambar, jalur berbelok di setiap titik sehingga beloknya tiga kali. Panjang semua jalur sama.", "Hitung belokannya, bukan panjang atau arah jalurnya."),
 ("serial-1", SR, "EASY", pita, P_[:3], P_[3], [(True,) * 5, (False, True, True, True, True), (True, True, True, False, False), (False, False, False, False, True)],
  "Lajur hitam bertambah satu dari kiri: 1, 2, 3, lalu 4. Pada gambar keempat hanya lajur paling kanan yang masih putih.", "Hitung lajur putih yang tersisa: 4, 3, 2, lalu 1."),
 ("serial-2", SR, "MEDIUM", titik6, T[:3], T[3], [f_({(2, 0), (1, 0)}), f_({(2, 1), (1, 1)}) | {(2, 0)}, f_({(1, 0), (2, 1)}), f_({(0, 0), (1, 0)})],
  "Dua bulatan hitam yang berdampingan bergerak satu tempat searah jarum jam mengelilingi kisi. Setelah berada di kanan tengah dan kanan bawah, keduanya berada di kanan bawah dan kiri bawah.", "Ikuti bulatan yang paling depan: satu langkah setiap gambar."),
 ("serial-3", SR, "HOTS", iris, V_[:3], V_[3], [(6, "persegi", 1), (6, "lingkaran", 0), (5, "persegi", 0), (6, "persegi", 2)],
  "Bangun kiri bertambah satu sisi: 3, 4, 5, lalu 6. Bangun kanan bergantian lingkaran dan persegi. Daerah hitam berpindah dari kiri ke irisan ke kanan, lalu kembali ke kiri.", "Kerjakan tiga pola satu per satu dan coret pilihan setiap kali selesai."),
]
assert belok(beda) == 3 and {len(x) for x in [beda, *lain]} == {5} and all(belok(x) == 2 for x in lain) and balik(j1) != j1
assert all(x == x[::-1] for x in FIG[3][6]) and FIG[3][5] != FIG[3][5][::-1]
for n, _s, _d, draw, stem, key, wrong, *_ in FIG:
    assert len({draw(x) for x in [key, *wrong]}) == 5, n
    if stem: assert len({draw(x) for x in stem}) == 3 and draw(key) not in {draw(x) for x in stem}, n

masuk, selesai = [80, 120, 100, 150, 125], [60, 90, 90, 105, 100]
def grafik():
    x, y = lambda i: 95 + i * 98, lambda v: 270 - v * 1.35
    b = '<rect width="560" height="330" fill="#FFFFFF"/><text x="280" y="26" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Pengaduan warga per bulan</text>'
    for v in range(0, 161, 40): b += f'<line x1="60" y1="{y(v):.0f}" x2="530" y2="{y(v):.0f}" stroke="#E2E8F0" stroke-width="1.5"/><text x="50" y="{y(v)+5:.0f}" text-anchor="end" font-size="13" fill="#475569">{v}</text>'
    for data, c, dy in ((masuk, "#1E3A5F", -11), (selesai, "#A6333C", 21)):
        b += f'<polyline points="{" ".join(f"{x(i)},{y(v):.1f}" for i, v in enumerate(data))}" fill="none" stroke="{c}" stroke-width="3"/>'
        b += "".join(f'<circle cx="{x(i)}" cy="{y(v):.1f}" r="5" fill="{c}"/><text x="{x(i)}" y="{y(v)+dy:.1f}" text-anchor="middle" font-size="14" font-weight="700" fill="{c}">{v}</text>' for i, v in enumerate(data))
    b += "".join(f'<text x="{x(i)}" y="292" text-anchor="middle" font-size="14" fill="#0F172A">{m}</text>' for i, m in enumerate(("Jan", "Feb", "Mar", "Apr", "Mei")))
    b += '<rect x="170" y="307" width="16" height="6" fill="#1E3A5F"/><text x="194" y="315" font-size="14" fill="#0F172A">Masuk</text><rect x="300" y="307" width="16" height="6" fill="#A6333C"/><text x="324" y="315" font-size="14" fill="#0F172A">Selesai</text>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 330" width="840" height="495" font-family="sans-serif">{b}</svg>'
