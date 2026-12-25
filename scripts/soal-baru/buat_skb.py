"""Rakit satu paket SKB baru: python3 scripts/soal-baru/buat_skb.py kehutanan
Bahan: skb_<nama>.py berisi KODE, BIDANG (nama di taxonomy.ts, atau {topik: nama} bila paketnya lintas bidang), TAG, dan SOAL = {topik rinci: [(tingkat, soal, [kunci, 4 pengecoh], pembahasan, trik, rujukan)]}.
Hasil: data/bank-soal/skb-<nama>.json."""
import collections as C, glob, importlib, json, os, random, re, sys
sys.path.insert(0, os.path.dirname(__file__))
nama = sys.argv[1]; m = importlib.import_module("skb_" + nama.replace("-", "_"))
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "data/bank-soal")
rnd = random.Random("skb-" + nama)
TINGKAT = {"E": "EASY", "M": "MEDIUM", "H": "HOTS"}
butir = [(sub, *q) for sub, qs in m.SOAL.items() for q in qs]
while True:
    pos = list(getattr(m, "POSISI", [i % 5 for i in range(len(butir))])); rnd.shuffle(pos)  # POSISI: letak kunci bila perlu menyeimbangkan soal lama
    if hasattr(m, "POSISI") or all(len(set(pos[i:i+3])) > 1 for i in range(len(pos) - 2)): break
out = []
for i, (at, (sub, d, stem, o, e, t, ref)) in enumerate(zip(pos, butir), 1):
    assert len(o) == 5 and len(set(o)) == 5, stem
    rest = o[1:]; rnd.shuffle(rest); rest.insert(at, o[0])
    out.append({"id": f"q-{m.KODE}-{i:03d}", "examType": "SKB", "category": "SKB", "subTopic": m.BIDANG if isinstance(m.BIDANG, str) else m.BIDANG[sub], "difficulty": TINGKAT[d], "stem": stem, "imageUrl": None,
                "options": [{"key": k, "text": x, "score": 5 if x == o[0] else 0} for k, x in zip("ABCDE", rest)], "explanation": e, "quickTip": t, "reference": ref, "skbTags": [sub, *m.TAG], "status": "PUBLISHED"})
json.dump(out, open(os.path.join(OUT, f"skb-{nama}.json"), "w"), ensure_ascii=False, indent=2); open(os.path.join(OUT, f"skb-{nama}.json"), "a").write("\n")
L = lambda q: (len(next(o["text"] for o in q["options"] if o["score"])), [len(o["text"]) for o in q["options"] if not o["score"]])
P = [q["id"][-3:] for q in out if L(q)[0] > max(L(q)[1])]; p = [q["id"][-3:] for q in out if L(q)[0] < min(L(q)[1])]
print(len(out), "soal", len(m.SOAL), "topik", dict(C.Counter(q["difficulty"] for q in out)), "| kunci", dict(sorted(C.Counter(next(o["key"] for o in q["options"] if o["score"]) for q in out).items())))
print("kunci terpanjang", len(P), " ".join(P)); print("kunci terpendek", len(p), " ".join(p))
W = lambda s: re.findall(r"\w+", s.lower())
def sidik(q):
    w = W(q["stem"] + " " + next(o["text"] for o in q["options"] if o["score"])); return {tuple(w[i:i+3]) for i in range(len(w) - 2)}
lama = [(q["id"], sidik(q)) for f in glob.glob(os.path.join(OUT, "*.json")) if "packages" not in f and not f.endswith(f"/skb-{nama}.json") for q in (lambda d: d if isinstance(d, list) else d["questions"])(json.load(open(f))) if q["category"] == "SKB"]
top = []
for q in out:
    a = sidik(q); s, i = max((len(a & b) / max(1, min(len(a), len(b))), i) for i, b in lama); top.append((round(s, 2), q["id"], i))
print("Paling mirip:", sorted(top, reverse=True)[:12])
