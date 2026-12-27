"""Rakit satu paket SKD baru: python3 scripts/soal-baru/buat.py 10
Hasil: data/bank-soal/skd-10.json dan gambar di public/images/soal/v3/. Modul baru didaftarkan di lib/tryout/bank-modules.ts,
lalu dipasang ke paketnya di scripts/package-plan.json. Tanpa pendaftaran itu soalnya tidak tayang.
Setelah merakit ulang #10-#16, jalankan ganti_kepmen.py supaya soal induktif dan matriksnya terpasang lagi."""
import collections as C, glob, importlib, json, os, random, re, sys
sys.path.insert(0, os.path.dirname(__file__))
NO = sys.argv[1].zfill(2)
bahan = lambda n: importlib.import_module(n)
g = bahan(f"figural_skd{NO}")
TWK, TIU, TKP = bahan(f"skd{NO}_twk").TWK, bahan(f"skd{NO}_tiu").TIU, bahan(f"skd{NO}_tkp").TKP

ROOT = os.path.join(os.path.dirname(__file__), "..", ".."); IMG = os.path.join(ROOT, "public/images/soal/v3"); OUT = os.path.join(ROOT, "data/bank-soal")
os.makedirs(IMG, exist_ok=True); os.makedirs(OUT, exist_ok=True)
rnd = random.Random(900 + int(NO))
def posisi(n):
    """Letak kunci merata di A-E, tidak pernah tiga kali berturut-turut."""
    while True:
        p = [i % 5 for i in range(n)]; rnd.shuffle(p)
        if all(len(set(p[i:i+3])) > 1 for i in range(n - 2)): return p
def susun(best, rest, at):
    rest = list(rest); rnd.shuffle(rest); rest.insert(at, best); return rest
def tulis(name, svg):
    with open(os.path.join(IMG, name), "w") as f: f.write(svg)
    return f"/images/soal/v3/{name}"

out = []
def soal(i, cat, sub, d, stem, options, expl, trick, ref, image=None):
    out.append({"id": f"q-skd{NO}-{cat.lower()}-{i:02d}", "examType": "SKD", "category": cat, "subTopic": sub, "difficulty": d, "stem": stem, "imageUrl": image,
                "options": [{"key": k, **o} for k, o in zip("ABCDE", options)], "explanation": expl, "quickTip": trick, "reference": ref, "status": "PUBLISHED"})

for i, (at, (sub, d, stem, opts, e, t, ref)) in enumerate(zip(posisi(30), TWK), 1):
    soal(i, "TWK", sub, d, stem, susun({"text": opts[0], "score": 5}, [{"text": x, "score": 0} for x in opts[1:]], at), e, t, ref)
pos = posisi(35)
for i, (sub, d, stem, opts, e, t) in enumerate(TIU, 1):
    img = tulis(f"q-skd{NO}-tiu-{i:02d}-stem.svg", g.grafik()) if re.match("Perhatikan (grafik|diagram)", stem) else None
    soal(i, "TIU", sub, d, stem, susun({"text": opts[0], "score": 5}, [{"text": x, "score": 0} for x in opts[1:]], pos[i-1]), e, t, "Kisi-kisi TIU SKD", img)
for i, (_, sub, d, draw, stem, key, wrong, e, t) in enumerate(g.FIG, len(TIU) + 1):
    matriks, ubin = "Matriks" in sub, [draw(x) for x in stem or []]
    id = f"q-skd{NO}-tiu-{i:02d}" + ("-matriks" if matriks else "")  # nama berkas sendiri: gambar lama masih tampil di riwayat peserta
    img = tulis(f"{id}-stem.svg", bahan("figural_skd09").matriks(ubin) if matriks else g.strip(ubin, "Analogi" in sub)) if stem else None
    opts = susun((key, 5), [(x, 0) for x in wrong], pos[i-1])
    soal(i, "TIU", sub, d, g.STEM[sub], [{"text": "", "imageUrl": tulis(f"{id}-opt-{k}.svg", g.tile(draw(x))), "score": s} for k, (x, s) in zip("ABCDE", opts)], e, t, "Kisi-kisi TIU SKD", img)
for i, (at, (sub, d, stem, opts, e, t)) in enumerate(zip(posisi(45), TKP), 1):
    o = [{"text": x, "score": 5 - n, "rationale": why} for n, (x, why) in enumerate(opts)]
    soal(i, "TKP", sub, d, stem, susun(o[0], o[1:], at), e, t, "Kisi-kisi TKP SKD")

# ---------- pemeriksaan ----------
assert len(out) == 110 and len({q["id"] for q in out}) == 110
json.dump(out, open(os.path.join(OUT, f"skd-{NO}.json"), "w"), ensure_ascii=False, indent=2)
print("Tingkat", dict(C.Counter(q["difficulty"] for q in out)))
for cat in ("TWK", "TIU", "TKP"):
    qs = [q for q in out if q["category"] == cat]; txt = [q for q in qs if q["options"][0]["text"]]
    best = lambda q: next(o for o in q["options"] if o["score"] == 5)
    n = sum(len(best(q)["text"]) > max(len(o["text"]) for o in q["options"] if o["score"] != 5) for q in txt)
    p = sum(len(best(q)["text"]) < min(len(o["text"]) for o in q["options"] if o["score"] != 5) for q in txt)
    print(cat, len(qs), "| kunci", dict(sorted(C.Counter(best(q)["key"] for q in qs).items())), "| kunci terpanjang", f"{n}/{len(txt)}", "terpendek", f"{p}/{len(txt)}", "|", dict(C.Counter(q["subTopic"] for q in qs)))
    assert all(len({o["text"] + o.get("imageUrl", "") for o in q["options"]}) == 5 for q in qs)

# kemiripan dengan bank lama: potongan tiga kata pada teks soal + kunci
norm = lambda s: re.findall(r"\w+", s.lower())
def sidik(q):
    w = norm(q["stem"] + " " + " ".join(o["text"] for o in q["options"])); return {tuple(w[i:i+3]) for i in range(len(w) - 2)}
sendiri = f"skd-{NO}.json"
lain = [f for f in glob.glob(os.path.join(OUT, "skd-*.json")) if not f.endswith(sendiri)]
old = [(q["id"], sidik(q)) for f in glob.glob(os.path.join(OUT, "*.json")) if "packages" not in f and not f.endswith(sendiri) for q in (lambda d: d if isinstance(d, list) else d["questions"])(json.load(open(f))) if q["category"] != "SKB"]
top = []
for q in out:
    if not q["options"][0]["text"]: continue
    a = sidik(q); s, id = max((len(a & b) / max(1, min(len(a), len(b))), id) for id, b in old); top.append((round(s, 2), q["id"], id))
print("Paling mirip dengan bank lama:", sorted(top, reverse=True)[:14])

# angka di soal numerik: penulisan LaTeX berbeda tidak menyembunyikan soal yang sama
angka = lambda s: re.findall(r"\d+", re.sub(r"\{,\}", ",", s))
def berurutan(a, b): return any(b[i:i+len(a)] == a for i in range(len(b) - len(a) + 1))
lama = [(q["id"], angka(q["stem"])) for f in glob.glob(os.path.join(ROOT, "data/bank-soal/tiu-numerik*.json")) + lain for q in (lambda d: d if isinstance(d, list) else d["questions"])(json.load(open(f)))]
sama = [(q["id"], id) for q in out if q["subTopic"].startswith("Numerik") for id, b in lama if len(angka(q["stem"])) >= 3 and berurutan(angka(q["stem"])[:4], b)]
print("Angka sama dengan bank lama:", sama)
pasangan = lambda s: re.match(r"([A-Z ]+ : [A-Z ]+) =", s)
print("Analogi sama:", [q["id"] for q in out if (m := pasangan(q["stem"])) and any(m[1] in json.dumps(json.load(open(f)), ensure_ascii=False) for f in glob.glob(os.path.join(ROOT, "data/bank-soal/tiu-verbal*.json")) + lain)])
