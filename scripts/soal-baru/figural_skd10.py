"""Gambar SKD #10. Tiap gambar dibuat dari keadaan (tuple) dan aturan, jadi kunci dan pengecohnya bisa diperiksa."""
import math
from figural_skd09 import INK, RED, STEM, shape, strip, tile
P = lambda d, r, c=60: (c + r * math.cos(math.radians(d - 90)), c + r * math.sin(math.radians(d - 90)))
kotak = lambda x, y, w, h, f: f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}" stroke="{INK}" stroke-width="2.4"/>'

def jalur(s):                       # (letak lingkaran 0-7 di tepi petak 3x3, letak kotak merah)
    a, b = s; ring = [(0, 0), (0, 1), (0, 2), (1, 2), (2, 2), (2, 1), (2, 0), (1, 0)]
    o = "".join(kotak(18 + c * 28, 18 + r * 28, 28, 28, "#FFFFFF") for r in range(3) for c in range(3))
    r, c = ring[a % 8]; o += f'<circle cx="{32+c*28}" cy="{32+r*28}" r="8.5" fill="{INK}"/>'
    r, c = ring[b % 8]; return o + kotak(25 + c * 28, 25 + r * 28, 14, 14, RED)

def tangga(s):                      # (jumlah anak tangga, arah naik ke kanan?)
    n, kanan = s; w = 84 / 5
    return "".join(kotak(round(18 + (i if kanan else 4 - i) * w, 1), 102 - (i + 1) * 15, w, (i + 1) * 15, INK if i == n - 1 else "#FFFFFF") for i in range(n))

def juring(s):                      # (juring pertama yang hitam, banyak juring hitam, titik tengah?)
    a, n, dot = s; o = ""
    for i in range(8):
        (x, y), (u, v) = P(i * 45, 46), P(i * 45 + 45, 46)
        o += f'<path d="M60 60 L{x:.1f} {y:.1f} A46 46 0 0 1 {u:.1f} {v:.1f} Z" fill="{INK if (i - a) % 8 < n else "#FFFFFF"}" stroke="{INK}" stroke-width="2.2"/>'
    return o + (f'<circle cx="60" cy="60" r="11" fill="{RED}" stroke="{INK}" stroke-width="2.2"/>' if dot else "")

def tumpuk(s):                      # tiga bentuk dari atas ke bawah + bentuk yang hitam
    *k, hitam = s
    return "".join(shape(b, 13, INK if i == hitam else "#FFFFFF", 60, 26 + i * 34) for i, b in enumerate(k))

def batang(s):                      # tinggi empat batang (1-4), warna batang hitam bergantian mulai dari
    *h, awal = s
    return "".join(kotak(16 + i * 23, 104 - v * 21, 19, v * 21, INK if (i + awal) % 2 == 0 else "#FFFFFF") for i, v in enumerate(h))

def belah(s):                       # (bentuk, sisi yang hitam: 0 atas 1 kanan 2 bawah 3 kiri, jumlah garis di bawah)
    b, sisi, n = s
    x, y, w, h = [(0, 0, 120, 52), (60, 0, 60, 120), (0, 52, 120, 68), (0, 0, 60, 120)][sisi]
    id = f"k{sisi}"
    clip = f'<clipPath id="{id}"><rect x="{x}" y="{y}" width="{w}" height="{h}"/></clipPath>'
    return (clip + shape(b, 30, "#FFFFFF", 60, 52) + f'<g clip-path="url(#{id})">{shape(b, 30, INK, 60, 52)}</g>'
            + "".join(f'<line x1="{60-(n-1)*8+i*16}" y1="97" x2="{60-(n-1)*8+i*16}" y2="109" stroke="{RED}" stroke-width="5" stroke-linecap="round"/>' for i in range(n)))

def dalam(s):                       # (sisi luar, sisi dalam)
    return shape(s[0], 44, "#FFFFFF") + shape(s[1], 20, INK)

def dua(s):                         # (arah panah hitam, arah panah merah) dalam derajat
    def panah(d, col, r):
        (x, y), (u, v), (m, n) = P(d, r), P(d - 14, r - 15), P(d + 14, r - 15)
        return f'<line x1="60" y1="60" x2="{x:.1f}" y2="{y:.1f}" stroke="{col}" stroke-width="4.5" stroke-linecap="round"/><polyline points="{u:.1f},{v:.1f} {x:.1f},{y:.1f} {m:.1f},{n:.1f}" fill="none" stroke="{col}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>'
    return panah(s[0], INK, 46) + panah(s[1], RED, 46) + f'<circle cx="60" cy="60" r="6" fill="#FFFFFF" stroke="{INK}" stroke-width="2.4"/>'

T1 = [(2 + i, i % 2 == 0) for i in range(4)]
J = [((3 * i) % 8, 1 + i, i % 2 == 0) for i in range(4)]
G = [((2 * i) % 8, (5 - i) % 8) for i in range(4)]
putar3 = lambda s: (s[2], s[0], s[1], (s[3] + 1) % 3)            # paling bawah naik ke atas; warna ikut bentuknya
balik = lambda s: (*[5 - v for v in s[:4]], 1 - s[4])            # tinggi dibalik, warna ditukar
t1, t2 = ("lingkaran", "persegi", "segitiga", 0), ("persegi", "segitiga", "lingkaran", 1)
b1, b2 = (1, 3, 4, 2, 0), (4, 1, 3, 3, 1)

FIG = [
 ("analogi-1", "Figural — Analogi", "EASY", belah, [("persegi", 0, 1), ("persegi", 2, 2), ("lingkaran", 0, 1)],
  ("lingkaran", 2, 2), [("lingkaran", 2, 1), ("lingkaran", 0, 2), ("persegi", 2, 2), ("lingkaran", 1, 2)],
  "Bagian yang hitam berpindah dari atas ke bawah dan jumlah garis merah bertambah dari satu menjadi dua. Bentuk luarnya tetap, yaitu lingkaran.", "Catat tiga hal: bentuk, letak warna, jumlah garis."),
 ("analogi-2", "Figural — Analogi", "MEDIUM", tumpuk, [t1, putar3(t1), t2],
  putar3(t2), [(*putar3(t2)[:3], 0), (*t2[1:3], t2[0], 0), (*t2[:3][::-1], 1), (t2[0], t2[2], t2[1], 2)],
  "Bentuk paling bawah pindah ke atas, sedangkan dua lainnya turun satu tempat. Warna tetap melekat pada bentuknya, sehingga segitiga hitam kini berada paling bawah.", "Ikuti bentuk yang hitam: ke mana ia pindah, warnanya ikut."),
 ("analogi-3", "Figural — Analogi", "HOTS", batang, [b1, balik(b1), b2],
  balik(b2), [(*balik(b2)[:4], b2[4]), (*b2[:4][::-1], 1 - b2[4]), (*b2[:4], 1 - b2[4]), (*balik(b2)[:4][::-1], 1 - b2[4])],
  "Tinggi setiap batang dibalik: tinggi 1 menjadi 4, 2 menjadi 3, dan seterusnya. Warna hitam dan putih juga bertukar. Batang 4, 1, 3, 3 menjadi 1, 4, 2, 2.", "Jumlah tinggi batang lama dan baru di tempat yang sama selalu 5."),
 ("beda-1", "Figural — Ketidaksamaan", "MEDIUM", dalam, None, (6, 4), [(4, 3), (5, 4), (6, 5), (7, 6)],
  "Pada empat gambar, bangun dalam memiliki sisi satu lebih sedikit daripada bangun luar. Pada satu gambar, segi enam berisi segi empat sehingga selisihnya dua.", "Hitung sisi luar dikurangi sisi dalam."),
 ("beda-2", "Figural — Ketidaksamaan", "HOTS", dua, None, (225, 135), [(0, 90), (45, 135), (135, 225), (270, 0)],
  "Pada empat gambar, panah merah berada 90° searah jarum jam dari panah hitam. Pada satu gambar, panah merah berada 90° berlawanan arah jarum jam.", "Dari panah hitam, putar ke panah merah lewat jalan terpendek dan lihat arahnya."),
 ("serial-1", "Figural — Serial", "EASY", tangga, T1[:3], T1[3], [(5, True), (4, False), (3, False), (4, True)],
  "Jumlah anak tangga bertambah satu: 2, 3, 4, lalu 5. Arah naiknya bergantian ke kanan dan ke kiri, sehingga gambar keempat naik ke kiri dengan 5 anak tangga.", "Pisahkan jumlah anak tangga dari arah naiknya."),
 ("serial-2", "Figural — Serial", "MEDIUM", jalur, G[:3], G[3], [(5, 2), (6, 3), (7, 2), (4, 2)],
  "Lingkaran hitam bergerak dua petak searah jarum jam di tepi, sedangkan kotak merah bergerak satu petak berlawanan arah jarum jam. Berikutnya lingkaran di sudut kiri bawah dan kotak merah di sudut kanan atas.", "Ikuti satu benda sampai selesai, baru benda kedua."),
 ("serial-3", "Figural — Serial", "HOTS", juring, J[:3], J[3], [(1, 4, True), (1, 3, False), (0, 4, False), (4, 4, False)],
  "Jumlah juring hitam bertambah satu, juring pertamanya maju tiga juring searah jarum jam, dan lingkaran merah muncul pada gambar ganjil. Gambar keempat memiliki 4 juring hitam mulai dari juring kedua, tanpa lingkaran merah.", "Hitung juring hitam dahulu; dua pilihan langsung gugur."),
]
assert balik(b1)[:4] != b1[:4][::-1]  # contoh tidak boleh terbaca sebagai pencerminan
for n, _s, _d, draw, stem, key, wrong, *_ in FIG:
    assert len({draw(x) for x in [key, *wrong]}) == 5, n
    if stem: assert len({draw(x) for x in stem}) == 3 and draw(key) not in {draw(x) for x in stem}, n

def grafik():
    data = [("Pelatihan", 25, "#A6333C"), ("Sarana", 40, "#1E3A5F"), ("Operasional", 20, "#D9A441"), ("Lainnya", 15, "#94A3B8")]
    b, a = '<rect width="560" height="330" fill="#FFFFFF"/><text x="280" y="28" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Pembagian anggaran dinas</text>', 0
    pt = lambda d, r: (170 + r * math.cos(math.radians(d - 90)), 185 + r * math.sin(math.radians(d - 90)))
    for i, (n, v, c) in enumerate(data):
        e = a + v * 3.6; (x, y), (u, w), (m, k) = pt(a, 122), pt(e, 122), pt((a + e) / 2, 76)
        b += f'<path d="M170 185 L{x:.1f} {y:.1f} A122 122 0 {int(v > 50)} 1 {u:.1f} {w:.1f} Z" fill="{c}" stroke="#FFFFFF" stroke-width="3"/><text x="{m:.1f}" y="{k+6:.1f}" text-anchor="middle" font-size="17" font-weight="700" fill="{"#0F172A" if i > 1 else "#FFFFFF"}">{v}%</text>'
        b += f'<rect x="350" y="{112+i*42}" width="18" height="18" rx="4" fill="{c}"/><text x="380" y="{127+i*42}" font-size="16" fill="#0F172A">{n}</text>'; a = e
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 330" width="840" height="495" font-family="sans-serif">{b}</svg>'
