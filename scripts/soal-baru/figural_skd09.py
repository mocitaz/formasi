"""Gambar SKD #09. Tiap gambar dibuat dari keadaan (tuple) dan aturan, jadi kunci dan pengecohnya bisa diperiksa."""
import math, os
INK, RED = "#0F172A", "#DC2626"

def shape(kind, r, fill, cx=60, cy=60):
    st = f'fill="{fill}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"'
    if kind == "lingkaran": return f'<circle cx="{cx}" cy="{cy}" r="{r}" {st}/>'
    n = {"segitiga": 3, "persegi": 4}.get(kind, kind)
    off = -90 if n != 4 else -45
    R = r * (1.25 if n in (3, 4) else 1.05); dy = r * .2 if n == 3 else 0
    pts = " ".join(f"{cx+R*math.cos(math.radians(off+360/n*i)):.1f},{cy+dy+R*math.sin(math.radians(off+360/n*i)):.1f}" for i in range(n))
    return f'<polygon points="{pts}" {st}/>'

def garis(s):                       # (jumlah garis, arah segitiga)
    n, up = s
    tri = "60,14 47,34 73,34" if up else "60,34 47,14 73,14"
    return f'<polygon points="{tri}" fill="{RED}" stroke="{INK}" stroke-width="2"/>' + "".join(
        f'<line x1="28" y1="{48+i*13}" x2="92" y2="{48+i*13}" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>' for i in range(n))

def segi(s):                        # (sisi, isi tengah hitam?, sudut titik)
    n, dark, c = s
    x, y = [(16, 16), (104, 16), (104, 104), (16, 104)][c]
    return shape(n, 32, "#FFFFFF") + shape("lingkaran", 11, INK if dark else "#FFFFFF") + f'<circle cx="{x}" cy="{y}" r="6.5" fill="{RED}"/>'

def jarum(s):                       # (arah jarum panjang, arah jarum pendek, kelipatan 45 derajat, poros hitam?)
    a, b, dark = s
    def tip(d, r): t = math.radians(d * 45 - 90); return 60 + r * math.cos(t), 60 + r * math.sin(t)
    (x, y), (u, v) = tip(a, 40), tip(b, 25)
    ticks = "".join('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="#94A3B8" stroke-width="2"/>' % (*tip(i, 44), *tip(i, 49)) for i in range(8))
    return (f'<circle cx="60" cy="60" r="49" fill="#FFFFFF" stroke="{INK}" stroke-width="2.4"/>{ticks}'
            f'<line x1="60" y1="60" x2="{x:.1f}" y2="{y:.1f}" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'
            f'<line x1="60" y1="60" x2="{u:.1f}" y2="{v:.1f}" stroke="{RED}" stroke-width="4" stroke-linecap="round"/><circle cx="{u:.1f}" cy="{v:.1f}" r="6" fill="{RED}"/>'
            f'<circle cx="60" cy="60" r="7" fill="{INK if dark else "#FFFFFF"}" stroke="{INK}" stroke-width="2.4"/>')

GLYPH = {
    "F": ('M0 32 V-32 H24 M0 -6 H16', (0, 32), (24, -32)),
    "Z": ('M-22 -28 H8 V10 H26', (-22, -28), (26, 10)),
    "Y": ('M-20 30 V0 H16 V-30 H28', (-20, 30), (28, -30)),
}
def glif(s):                        # (huruf, putaran, dicermin?, bulatan hitam?)
    g, rot, mir, dark = s
    d, (x, y), (u, v) = GLYPH[g]
    f = INK if dark else "#FFFFFF"
    return (f'<g transform="translate(60,60) rotate({rot}) scale({-1 if mir else 1},1)"><path d="{d}" fill="none" stroke="{INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<circle cx="{x}" cy="{y}" r="8" fill="{f}" stroke="{INK}" stroke-width="2.6"/><rect x="{u-7}" y="{v-7}" width="14" height="14" fill="{RED}" stroke="{INK}" stroke-width="2.2"/></g>')

def sarang(s):                      # (bentuk luar, bentuk dalam, luar hitam?)
    o, i, dark = s
    return shape(o, 38, INK if dark else "#FFFFFF") + shape(i, 14, "#FFFFFF" if dark else INK)

def petak(cells):                   # himpunan (baris, kolom) yang hitam
    return "".join(f'<rect x="{18+c*28}" y="{18+r*28}" width="28" height="28" fill="{INK if (r,c) in cells else "#FFFFFF"}" stroke="{INK}" stroke-width="2.2"/>' for r in range(3) for c in range(3))
cw = lambda s: frozenset((c, 2 - r) for r, c in s)
mirror = lambda s: frozenset((r, 2 - c) for r, c in s)
tengah = lambda s: frozenset(s ^ {(1, 1)})

def warna(s):                       # (bentuk, warna) untuk matriks
    return shape(s[0], 34, {"putih": "#FFFFFF", "abu": "#94A3B8", "hitam": INK}[s[1]])
RUAS = {"atas": (22, 22, 98, 22), "kiri": (22, 22, 22, 98), "kanan": (98, 22, 98, 98), "tegak": (60, 22, 60, 98), "datar": (22, 60, 98, 60), "miring": (22, 22, 98, 98)}
def ruas(s):                        # himpunan garis
    return "".join('<line x1="%d" y1="%d" x2="%d" y2="%d" ' % RUAS[k] + f'stroke="{INK}" stroke-width="6" stroke-linecap="round"/>' for k in sorted(s))

R3 = lambda *f: f
S1 = [(1, True), (2, False), (3, True), (4, False)]
S2 = [(3 + i, i % 2 == 0, i) for i in range(4)]
S3 = [((2 * i) % 8, (3 - i) % 8, i % 2 == 0) for i in range(4)]
g1, g2 = frozenset({(0, 0), (0, 1), (1, 2)}), frozenset({(0, 1), (0, 2), (1, 1), (2, 2)})
putar = lambda s: tengah(cw(s))

# matriks: petak dibaca per baris. Aturan diperiksa mendatar dan menurun.
JALUR = [(0, 1, 2), (3, 4, 5), (6, 7, 8), (0, 3, 6), (1, 4, 7), (2, 5, 8)]
# matriks-1: tiap bentuk dan tiap warna muncul sekali di setiap baris dan kolom
BENTUK, WARNA = ("lingkaran", "persegi", "segitiga"), ("putih", "abu", "hitam")
M1 = [(BENTUK[(r + c) % 3], WARNA[(r + 2 * c) % 3]) for r in range(3) for c in range(3)]
assert len(set(M1)) == 9 and all(len({M1[i][k] for i in j}) == 3 for k in (0, 1) for j in JALUR)
# matriks-2: gambar ketiga berisi garis yang hanya ada di salah satu dari dua gambar sebelumnya
G = lambda *k: frozenset(k)
ma, mb, mc, md = G("atas", "kiri", "tegak"), G("kiri", "miring"), G("atas", "kanan"), G("miring", "kanan", "datar")
M2 = [ma, mb, ma ^ mb, mc, md, mc ^ md, ma ^ mc, mb ^ md, ma ^ mb ^ mc ^ md]
assert all(M2) and len(set(M2)) == 9 and all(M2[z] == M2[x] ^ M2[y] != M2[x] | M2[y] for x, y, z in JALUR)

# nama, subtopik, tingkat, gambar, tile soal, kunci, pengecoh, teks, pembahasan, trik
FIG = [
 ("analogi-1", "Figural — Analogi", "EASY", sarang, [("lingkaran", "persegi", False), ("persegi", "lingkaran", True), ("segitiga", "lingkaran", False)],
  ("lingkaran", "segitiga", True), [("lingkaran", "segitiga", False), ("segitiga", "lingkaran", True), ("lingkaran", "persegi", True), ("persegi", "segitiga", True)],
  "Bentuk dalam menjadi bentuk luar dan sebaliknya, sementara warnanya tetap mengikuti bentuk asalnya. Segitiga putih berisi lingkaran hitam menjadi lingkaran hitam berisi segitiga putih.", "Lihat dulu bentuk mana yang pindah ke luar, lalu cocokkan warnanya."),
 ("analogi-2", "Figural — Analogi", "MEDIUM", glif, [("F", 0, False, True), ("F", 0, True, False), ("Y", 0, False, True)],
  ("Y", 0, True, False), [("Y", 0, True, True), ("Y", 180, False, False), ("Y", 180, True, False), ("Y", 90, True, False)],
  "Gambar dicerminkan ke arah kiri-kanan dan isi bulatannya berubah dari hitam menjadi putih. Ujung persegi tetap berada di atas; pada gambar yang diputar, persegi berpindah ke bawah atau ke samping.", "Cermin kiri-kanan tidak mengubah posisi atas-bawah."),
 ("analogi-3", "Figural — Analogi", "HOTS", petak, [g1, putar(g1), g2],
  putar(g2), [cw(g2), tengah(cw(cw(cw(g2)))), tengah(cw(cw(g2))), tengah(mirror(g2))],
  "Pola petak diputar 90° searah jarum jam, lalu warna petak tengah dibalik. Pengecohnya masing-masing diputar ke arah lain, dicerminkan, atau tidak membalik petak tengah.", "Ikuti satu petak sudut untuk arah putaran, baru periksa petak tengah."),
 ("matriks-1", "Figural — Penalaran Matriks", "MEDIUM", warna, M1[:8], M1[8], [("persegi", "hitam"), ("persegi", "abu"), ("segitiga", "putih"), ("lingkaran", "hitam")],
  "Di setiap baris dan kolom, lingkaran, persegi, dan segitiga masing-masing muncul sekali. Warna putih, abu-abu, dan hitam juga muncul sekali. Baris ketiga sudah berisi segitiga hitam dan lingkaran abu-abu, sehingga yang kurang adalah persegi putih.", "Periksa bentuk dan warna secara terpisah, lalu cari yang belum muncul di baris terakhir."),
 ("matriks-2", "Figural — Penalaran Matriks", "HOTS", ruas, M2[:8], M2[8], [M2[6] | M2[7], M2[6] & M2[7], M2[8] | {"kiri"}, M2[8] | {"miring"}],
  "Gambar pertama dan kedua digabung, lalu garis yang ada di keduanya dihapus. Pada baris ketiga, garis tepi kiri dan kanan ada di kedua gambar sehingga hilang. Yang tersisa adalah garis tegak dan garis datar di tengah. Aturan yang sama berlaku dari atas ke bawah.", "Tandai garis yang muncul dua kali, lalu buang. Sisanya adalah jawabannya."),
 ("serial-1", "Figural — Serial", "EASY", garis, S1[:3], S1[3], [(4, True), (3, False), (5, False), (3, True)],
  "Jumlah garis bertambah satu di setiap langkah, sedangkan segitiga bergantian menghadap atas dan bawah. Langkah keempat berisi 4 garis dengan segitiga menghadap bawah.", "Pisahkan dua pola: jumlah garis dan arah segitiga."),
 ("serial-2", "Figural — Serial", "MEDIUM", segi, S2[:3], S2[3], [(6, True, 3), (6, False, 0), (5, False, 3), (7, False, 3)],
  "Jumlah sisi bertambah satu: 3, 4, 5, lalu 6. Lingkaran tengah bergantian hitam dan putih, sehingga berikutnya putih. Titik merah berpindah sudut searah jarum jam, sehingga berikutnya di kiri bawah.", "Coret opsi mulai dari pola yang paling mudah: jumlah sisi."),
 ("serial-3", "Figural — Serial", "HOTS", jarum, S3[:3], S3[3], [(6, 0, True), (6, 1, False), (6, 4, False), (0, 0, False)],
  "Jarum hitam berputar 90° searah jarum jam, jarum merah berputar 45° berlawanan arah jarum jam, dan poros bergantian hitam-putih. Berikutnya jarum hitam ke kiri, jarum merah ke atas, dan poros putih.", "Tentukan arah jarum panjang dulu, lalu jarum merah, terakhir poros."),
]
STEM = {"Figural — Analogi": "Hubungan gambar (1) dengan (2) setara dengan hubungan gambar (3) dengan (4). Gambar yang tepat untuk (4) adalah...",
        "Figural — Serial": "Perhatikan urutan gambar (1), (2), dan (3). Gambar yang tepat untuk melengkapi (4) adalah...",
        "Figural — Penalaran Matriks": "Perhatikan pola pada setiap baris dan kolom. Gambar yang tepat untuk mengisi kotak bertanda tanya adalah...",
        "Figural — Ketidaksamaan": "Empat dari lima gambar berikut memiliki pola yang sama. Gambar yang berbeda adalah..."}
for n, *_ , draw, stem, key, wrong, _e, _t in FIG:
    if draw is not glif: assert len({draw(x) for x in [key, *wrong]}) == 5, n
# kunci harus mengikuti aturan yang sama dengan contoh
assert FIG[2][5] not in FIG[2][6] and len({FIG[2][5], *FIG[2][6]}) == 5

def tile(inner): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="240" height="240"><rect x="1" y="1" width="118" height="118" rx="12" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/><g transform="translate(6,6) scale(.9)">{inner}</g></svg>'
def strip(tiles, analogi):
    xs = [10, 160, 340, 490] if analogi else [10, 160, 310, 460]; w = xs[3] + 130; b = f'<rect width="{w}" height="166" fill="#FFFFFF"/>'
    for i, x in enumerate(xs):
        q = i == 3
        b += f'<rect x="{x}" y="10" width="120" height="120" rx="12" fill="#FFFFFF" stroke="{RED if q else "#CBD5E1"}" stroke-width="2"{" stroke-dasharray=\'6 5\'" if q else ""}/>'
        b += f'<text x="{x+60}" y="84" text-anchor="middle" font-family="sans-serif" font-size="38" font-weight="700" fill="{RED}">?</text>' if q else f'<g transform="translate({x+6},16) scale(.9)">{tiles[i]}</g>'
        b += f'<text x="{x+60}" y="153" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="700" fill="#475569">({i+1})</text>'
    if analogi: b += f'<text x="310" y="80" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="700" fill="#475569">=</text>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} 166" width="{w}" height="166">{b}</svg>'

def matriks(tiles):                 # kisi 3x3, petak terakhir ditanyakan
    b = '<rect width="372" height="372" fill="#FFFFFF"/>'
    for i in range(9):
        x, y, q = 6 + i % 3 * 122, 6 + i // 3 * 122, i == 8
        b += f'<rect x="{x}" y="{y}" width="116" height="116" rx="10" fill="#FFFFFF" stroke="{RED if q else "#CBD5E1"}" stroke-width="2"{" stroke-dasharray=\'6 5\'" if q else ""}/>'
        b += f'<text x="{x+58}" y="{y+72}" text-anchor="middle" font-family="sans-serif" font-size="38" font-weight="700" fill="{RED}">?</text>' if q else f'<g transform="translate({x+7},{y+7}) scale(.85)">{tiles[i]}</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 372 372" width="372" height="372">{b}</svg>'

bar = [("Jan", 400), ("Feb", 500), ("Mar", 450), ("Apr", 600), ("Mei", 750)]
def grafik():
    b = '<rect width="560" height="330" fill="#FFFFFF"/><text x="280" y="26" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Jumlah pengunjung per bulan (orang)</text>'
    y = lambda v: 285 - v * .28
    for v in range(0, 801, 200): b += f'<line x1="60" y1="{y(v)}" x2="535" y2="{y(v)}" stroke="#E2E8F0" stroke-width="1.5"/><text x="50" y="{y(v)+5}" text-anchor="end" font-size="13" fill="#475569">{v}</text>'
    for i, (m, v) in enumerate(bar): b += f'<rect x="{85+i*92}" y="{y(v)}" width="54" height="{v*.28:.1f}" rx="4" fill="#A6333C"/><text x="{112+i*92}" y="{y(v)-7}" text-anchor="middle" font-size="14" font-weight="700" fill="#0F172A">{v}</text><text x="{112+i*92}" y="308" text-anchor="middle" font-size="14" fill="#0F172A">{m}</text>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 330" width="840" height="495" font-family="sans-serif">{b}</svg>'
