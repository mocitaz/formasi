"""Mengganti soal lama di tempatnya (ID tetap): python3 scripts/soal-baru/ganti.py
Versi lama ditambahkan ke data/soal-diganti.json untuk sesi yang dimulai sebelum versi soal dibekukan. Aman dijalankan ulang."""
import collections as C, glob, json, os, random, sys
sys.path.insert(0, os.path.dirname(__file__))
from figural_skd09 import STEM, strip, tile
from figural_ganti import GANTI
from ganti_teks import RINGKAS, TEKS, TKP
ROOT = os.path.join(os.path.dirname(__file__), "..", ".."); BANK = os.path.join(ROOT, "data/bank-soal"); IMG = os.path.join(ROOT, "public/images/soal/v3"); ARSIP = os.path.join(ROOT, "data/soal-diganti.json")
rnd = random.Random(1225)
berkas = {f: json.load(open(f)) for f in glob.glob(os.path.join(BANK, "t*.json"))}
soal = {q["id"]: q for qs in berkas.values() for q in qs}
arsip = json.load(open(ARSIP)); punya = {q["id"] for q in arsip}
def tulis(name, svg):
    with open(os.path.join(IMG, name), "w") as f: f.write(svg)
    return f"/images/soal/v3/{name}"
def letak(n):
    while True:
        p = [i % 5 for i in range(n)]; rnd.shuffle(p)
        if all(len(set(p[i:i+3])) > 1 for i in range(n - 2)): return p
def pasang(id, **baru):
    q = soal[id]
    if id not in punya: arsip.append(json.loads(json.dumps(q))); punya.add(id)
    q.update(baru)
def susun(best, rest, at):
    rest = list(rest); rnd.shuffle(rest); rest.insert(at, best); return [{"key": k, **o} for k, o in zip("ABCDE", rest)]

for (n, sub, d, draw, stem, key, wrong, e, t), at in zip(GANTI, letak(len(GANTI))):
    id = f"q-tiu-f-{n}"; assert soal[id]["subTopic"] == sub, id
    o = susun({"text": "", "x": key, "score": 5}, [{"text": "", "x": x, "score": 0} for x in wrong], at)
    for p in o: p["imageUrl"] = tulis(f"{id}-opt-{p['key']}.svg", tile(draw(p.pop("x"))))
    pasang(id, difficulty=d, stem=STEM[sub], imageUrl=tulis(f"{id}-stem.svg", strip([draw(x) for x in stem], "Analogi" in sub)) if stem else None, options=o, explanation=e, quickTip=t, reference="Kisi-kisi TIU SKD")
for (id, (d, stem, opts, e, t, ref)), at in zip(TEKS.items(), letak(len(TEKS))):
    pasang(id, difficulty=d, stem=stem, options=susun({"text": opts[0], "score": 5}, [{"text": x, "score": 0} for x in opts[1:]], at), explanation=e, quickTip=t, reference=ref)
for (id, (d, stem, opts, e, t)), at in zip(TKP.items(), letak(len(TKP))):
    o = [{"text": x, "score": 5 - i, "rationale": why} for i, (x, why) in enumerate(opts)]
    pasang(id, difficulty=d, stem=stem, options=susun(o[0], o[1:], at), explanation=e, quickTip=t, reference="Kisi-kisi TKP SKD")
for id, stem in RINGKAS.items():
    assert soal[id]["stem"] == stem or len(stem) < len(soal[id]["stem"]), id
    soal[id]["stem"] = stem

for f, qs in berkas.items():
    with open(f, "w") as h: h.write(json.dumps(qs, ensure_ascii=False, indent=2) + "\n")
with open(ARSIP, "w") as h: h.write(json.dumps(arsip, ensure_ascii=False, indent=2) + "\n")
print(len(GANTI), "figural,", len(TEKS), "TWK/TIU,", len(TKP), "TKP diganti;", len(RINGKAS), "stimulus diringkas; arsip", len(arsip))
for nama, d in (("TWK/TIU", {i: v[2] for i, v in TEKS.items() if len(v[2][0]) > 25}), ("TKP", {i: [x for x, _ in v[2]] for i, v in TKP.items()})):
    print(nama, "| peringkat panjang kunci (1 = terpanjang)", dict(sorted(C.Counter(1 + sum(len(x) > len(o[0]) for x in o[1:]) for o in d.values()).items())))
