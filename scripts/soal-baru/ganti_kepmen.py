"""Mengganti analogi kata dan ketidaksamaan gambar di paket SKD dan latihan gratis dengan penalaran induktif dan matriks (KepmenPANRB 674/2026):
python3 scripts/soal-baru/ganti_kepmen.py
ID soal dan letak kunci tetap. Versi lama ditambahkan ke data/soal-diganti.json. Aman dijalankan ulang; jalankan lagi setelah buat.py 10-16.
Soal #09 tidak di sini, tetapi langsung di skd09_tiu.py dan figural_skd09.py."""
import glob, json, os, random, sys
sys.path.insert(0, os.path.dirname(__file__))
from figural_skd09 import matriks, tile
from induktif import INDUKTIF
from matriks import MATRIKS, susun
ROOT = os.path.join(os.path.dirname(__file__), "..", ".."); IMG = os.path.join(ROOT, "public/images/soal/v3"); ARSIP = os.path.join(ROOT, "data/soal-diganti.json")
INDUK, MATRIK = "Verbal — Penalaran Induktif", "Figural — Penalaran Matriks"
teks = {f: open(f).read() for pola in ("t*.json", "skd-*.json") for f in glob.glob(os.path.join(ROOT, "data/bank-soal", pola))}
berkas = {f: json.loads(t) for f, t in teks.items()}
soal = {q["id"]: q for qs in berkas.values() for q in qs}
arsip = json.load(open(ARSIP)); punya = {q["id"] for q in arsip}
def tulis(nama, svg):
    with open(os.path.join(IMG, nama), "w") as f: f.write(svg)
    return f"/images/soal/v3/{nama}"
def opsi(id, kunci, lain):                                      # letak kunci sama dengan soal lama
    letak = next(i for i, o in enumerate(soal[id]["options"]) if o["score"] == 5)
    lain = list(lain); random.Random(id).shuffle(lain); lain.insert(letak, kunci)
    return [{"key": k, "text": x, "score": 5 if i == letak else 0} for i, (k, x) in enumerate(zip("ABCDE", lain))]
def pasang(id, lama, sub, d, **baru):
    q = soal[id]; assert q["subTopic"] in (lama, sub) and q["difficulty"] == d, id
    if q["subTopic"] == lama and id not in punya: arsip.append(json.loads(json.dumps(q))); punya.add(id)
    q.update(subTopic=sub, reference="Kisi-kisi TIU SKD", **baru)

for id, (d, stem, o, e, t) in INDUKTIF.items():
    pasang(id, "Verbal — Analogi", INDUK, d, stem=stem, imageUrl=None, options=opsi(id, o[0], o[1:]), explanation=e, quickTip=t)
for id in MATRIKS:
    d, ubin, kunci, lain, stem, e, t = susun(id)
    o = [{"key": x["key"], "text": "", "imageUrl": tulis(f"{id}-matriks-opt-{x['key']}.svg", tile(x["text"])), "score": x["score"]} for x in opsi(id, kunci, lain)]
    pasang(id, "Figural — Ketidaksamaan", MATRIK, d, stem=stem, imageUrl=tulis(f"{id}-matriks-stem.svg", matriks(ubin)), options=o, explanation=e, quickTip=t)

for f, qs in berkas.items():
    baru = json.dumps(qs, ensure_ascii=False, indent=2) + ("\n" if teks[f].endswith("\n") else "")
    if baru != teks[f]: open(f, "w").write(baru)
with open(ARSIP, "w") as h: h.write(json.dumps(arsip, ensure_ascii=False, indent=2) + "\n")
print(len(INDUKTIF), "induktif,", len(MATRIKS), "matriks; arsip", len(arsip))
