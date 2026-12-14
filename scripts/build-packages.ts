import { promises as fs } from "node:fs";
import path from "node:path";
import type { BankQuestion, TryoutPackage } from "../lib/tryout/taxonomy";

const ROOT = process.cwd();
const BANK_DIR = path.join(ROOT, "data", "bank-soal");

async function loadJson<T>(name: string): Promise<T> {
  return JSON.parse(await fs.readFile(path.join(BANK_DIR, name), "utf8")) as T;
}

/** Mengambil soal secara merata lintas subtopik dari pool yang belum terpakai. */
function takeBalanced(
  pool: BankQuestion[],
  used: Set<string>,
  count: number,
  preferDiff?: ("EASY" | "MEDIUM" | "HOTS")[],
): string[] {
  const avail = pool.filter((q) => !used.has(q.id));
  const bySub = new Map<string, BankQuestion[]>();
  for (const q of avail) {
    const arr = bySub.get(q.subTopic) ?? [];
    arr.push(q);
    bySub.set(q.subTopic, arr);
  }

  if (preferDiff && preferDiff.length > 0) {
    const rank = new Map(preferDiff.map((d, i) => [d, i]));
    for (const [k, arr] of bySub.entries()) {
      arr.sort((a, b) => (rank.get(a.difficulty) ?? 99) - (rank.get(b.difficulty) ?? 99));
      bySub.set(k, arr);
    }
  }

  const subKeys = Array.from(bySub.keys());
  const cursors = new Map(subKeys.map((k) => [k, 0]));
  const picked: string[] = [];

  while (picked.length < count) {
    let progressed = false;
    for (const sub of subKeys) {
      if (picked.length >= count) break;
      const arr = bySub.get(sub) ?? [];
      const idx = cursors.get(sub) ?? 0;
      if (idx < arr.length) {
        picked.push(arr[idx].id);
        used.add(arr[idx].id);
        cursors.set(sub, idx + 1);
        progressed = true;
      }
    }
    if (!progressed) break;
  }

  if (picked.length !== count) {
    throw new Error(`Not enough questions in pool: wanted ${count}, got ${picked.length}`);
  }
  return picked;
}

async function main() {
  const twk = await loadJson<BankQuestion[]>("twk.json");
  const tiuV = await loadJson<BankQuestion[]>("tiu-verbal.json");
  const tiuN = await loadJson<BankQuestion[]>("tiu-numerik.json");
  const tiuF = await loadJson<BankQuestion[]>("tiu-figural.json");
  const tiu = [...tiuV, ...tiuN, ...tiuF];
  const tkp1 = await loadJson<BankQuestion[]>("tkp-1.json");
  const tkp2 = await loadJson<BankQuestion[]>("tkp-2.json");
  const tkp = [...tkp1, ...tkp2];
  const skb = await loadJson<BankQuestion[]>("skb.json");

  const now = "2026-12-13T00:00:00.000Z";
  const usedSkd = new Set<string>();

  const buildFullSkd = (preferDiff?: ("EASY" | "MEDIUM" | "HOTS")[]) => [
    ...takeBalanced(twk, usedSkd, 30, preferDiff),
    ...takeBalanced(tiu, usedSkd, 35, preferDiff),
    ...takeBalanced(tkp, usedSkd, 45, preferDiff),
  ];

  // 1. Diagnostik Gratis (30 soal: 9 TWK + 10 TIU + 11 TKP, EASY–MEDIUM)
  const diagIds = [
    ...takeBalanced(twk, usedSkd, 9, ["EASY", "MEDIUM", "HOTS"]),
    ...takeBalanced(tiu, usedSkd, 10, ["EASY", "MEDIUM", "HOTS"]),
    ...takeBalanced(tkp, usedSkd, 11, ["EASY", "MEDIUM", "HOTS"]),
  ];

  // 2. Enam Paket Full SKD 110 soal / 100 menit berbayar (alokasi dipertahankan identik agar riwayat lama aman)
  const akbar1 = buildFullSkd(["MEDIUM", "EASY", "HOTS"]);
  const simulasi2 = buildFullSkd(["MEDIUM", "HOTS", "EASY"]);
  const hots3 = buildFullSkd(["HOTS", "MEDIUM", "EASY"]);
  const akbar4 = buildFullSkd(["MEDIUM", "HOTS", "EASY"]);
  const pemantapan5 = buildFullSkd(["EASY", "MEDIUM", "HOTS"]);
  const final6 = buildFullSkd(["HOTS", "MEDIUM", "EASY"]);

  // 3. Dua Paket Full SKD Gratis 110 soal / 100 menit (100% unik dari sisa 220 soal termasuk 30 soal HOTS baru!)
  const gratisFull1 = buildFullSkd(["MEDIUM", "EASY", "HOTS"]);
  const gratisHots2 = buildFullSkd(["HOTS", "MEDIUM", "EASY"]);

  const packages: TryoutPackage[] = [
    {
      id: "pkg-skd-diagnostik-1",
      slug: "skd-2026-diagnostik-1",
      title: "SKD Diagnostik",
      description: "Pemetaan cepat kemampuan awal SKD (30 soal: 9 TWK, 10 TIU, 11 TKP) lengkap dengan diagnosis subtopik & pembahasan.",
      examType: "SKD",
      durationMinutes: 30,
      isFree: true,
      isScheduled: false,
      status: "PUBLISHED",
      questionIds: diagIds,
      createdAt: now,
    },
    {
      id: "pkg-skd-gratis-full-1",
      slug: "skd-2026-gratis-full-1",
      title: "Tryout SKD #01 — Standar BKN",
      description: "Simulasi ujian penuh 110 soal (30 TWK, 35 TIU, 45 TKP) dalam 100 menit dengan campuran Mudah, Sedang, dan HOTS seimbang — langsung membuka peringkat Kursi Saya.",
      examType: "SKD",
      durationMinutes: 100,
      isFree: true,
      isScheduled: false,
      status: "PUBLISHED",
      questionIds: gratisFull1,
      createdAt: now,
    },
    {
      id: "pkg-skd-gratis-hots-2",
      slug: "skd-2026-gratis-hots-2",
      title: "Tryout SKD #02 — HOTS Campuran",
      description: "110 soal penuh (100 menit) 100% berbeda dari paket lain dengan komposisi soal HOTS penalaran dominan selayaknya ujian CAT BKN asli.",
      examType: "SKD",
      durationMinutes: 100,
      isFree: true,
      isScheduled: false,
      status: "PUBLISHED",
      questionIds: gratisHots2,
      createdAt: now,
    },
    {
      id: "pkg-skd-akbar-1",
      slug: "skd-2026-akbar-nasional-1",
      title: "Tryout Nasional SKD #03",
      description: "Simulasi Full CAT standar BKN: 110 soal (30 TWK, 35 TIU termasuk Figural SVG, 45 TKP) dalam 100 menit + peringkat nasional & instansi target.",
      examType: "SKD",
      durationMinutes: 100,
      isFree: false,
      isScheduled: true,
      status: "PUBLISHED",
      questionIds: akbar1,
      createdAt: now,
    },
    {
      id: "pkg-skd-simulasi-2",
      slug: "skd-2026-simulasi-cat-2",
      title: "Tryout SKD #04 — Full CAT",
      description: "Set 110 soal baru 100% unik dengan komposisi resmi 30 TWK, 35 TIU, dan 45 TKP dalam 100 menit.",
      examType: "SKD",
      durationMinutes: 100,
      isFree: false,
      isScheduled: false,
      status: "PUBLISHED",
      questionIds: simulasi2,
      createdAt: now,
    },
    {
      id: "pkg-skd-hots-1",
      slug: "skd-2026-hots-penalaran-1",
      title: "Tryout SKD #05 — Penalaran HOTS",
      description: "Paket Full 110 soal berfokus pada studi kasus penalaran HOTS TWK, analitis/numerik TIU, dan dilema TKP tingkat lanjut (100 menit).",
      examType: "SKD",
      durationMinutes: 100,
      isFree: false,
      isScheduled: false,
      status: "PUBLISHED",
      questionIds: hots3,
      createdAt: now,
    },
    {
      id: "pkg-skd-akbar-4",
      slug: "skd-2026-prediksi-akbar-4",
      title: "Tryout Nasional SKD #06",
      description: "Paket Full 110 soal prediksi terbaru mengacu tren kisi-kisi CAT BKN dengan 100% soal unik.",
      examType: "SKD",
      durationMinutes: 100,
      isFree: false,
      isScheduled: true,
      status: "PUBLISHED",
      questionIds: akbar4,
      createdAt: now,
    },
    {
      id: "pkg-skd-pemantapan-5",
      slug: "skd-2026-pemantapan-5",
      title: "Tryout SKD #07 — Pemantapan PG",
      description: "Latihan Full 110 soal (100 menit) untuk mengamankan skor di atas Passing Grade TWK 65, TIU 80, dan TKP 166 secara konsisten.",
      examType: "SKD",
      durationMinutes: 100,
      isFree: false,
      isScheduled: false,
      status: "PUBLISHED",
      questionIds: pemantapan5,
      createdAt: now,
    },
    {
      id: "pkg-skd-final-6",
      slug: "skd-2026-final-master-6",
      title: "Tryout Nasional SKD #08 — Final",
      description: "Ujian gladi resik Full 110 soal berstandar kesulitan tinggi sebelum hari-H SKD CAT dengan analisis waktu per butir.",
      examType: "SKD",
      durationMinutes: 100,
      isFree: false,
      isScheduled: true,
      status: "PUBLISHED",
      questionIds: final6,
      createdAt: now,
    },
  ];

  // SKB Diagnostik Lintas Rumpun (Gratis: 40 soal = 5 soal x 8 rumpun)
  const usedSkbDiag = new Set<string>();
  const skbDiagIds = takeBalanced(skb, usedSkbDiag, 40, ["EASY", "MEDIUM", "HOTS"]);
  packages.push({
    id: "pkg-skb-rumpun-populer",
    slug: "skb-2026-rumpun-populer",
    title: "SKB Diagnostik Lintas Rumpun",
    description: "40 soal SKB pilihan lintas 8 rumpun jabatan paling diminati (Hukum, Keuangan, Statistika, IT, Kehutanan, Imigrasi, Kesehatan, Pendidikan).",
    examType: "SKB",
    durationMinutes: 40,
    isFree: true,
    isScheduled: false,
    status: "PUBLISHED",
    questionIds: skbDiagIds,
    createdAt: now,
  });

  // 8 Paket SKB Spesialis (30 soal / 35 menit per rumpun)
  const skbRumpunMeta: { subTopic: string; slug: string; id: string; title: string; desc: string }[] = [
    {
      subTopic: "Hukum & Peraturan Perundang-undangan",
      slug: "skb-2026-hukum",
      id: "pkg-skb-hukum",
      title: "SKB #01 — Hukum & PUU",
      desc: "30 soal mendalam seputar tata urutan PUU, hukum administrasi negara, acara pidana/perdata, serta kode etik peradilan (MA, Kejaksaan, Kemenkum).",
    },
    {
      subTopic: "Keuangan Negara & APBN",
      slug: "skb-2026-keuangan",
      id: "pkg-skb-keuangan",
      title: "SKB #02 — Keuangan & APBN",
      desc: "30 soal teknis UU Keuangan Negara, siklus APBN, perbendaharaan, akuntansi pemerintahan berbasis akrual, dan audit BPK/BPKP.",
    },
    {
      subTopic: "Statistika & Analisis Data",
      slug: "skb-2026-statistika",
      id: "pkg-skb-statistika",
      title: "SKB #03 — Statistika & Data",
      desc: "30 soal statistika deskriptif, probabilitas, uji hipotesis, regresi, sampling BPS, dan interpretasi indikator makroekonomi.",
    },
    {
      subTopic: "Teknologi Informasi & Keamanan Siber",
      slug: "skb-2026-ti-siber",
      id: "pkg-skb-ti-siber",
      title: "SKB #04 — TI & Keamanan Siber",
      desc: "30 soal Pranata Komputer, SPBE, basis data, jaringan, keamanan informasi (OWASP/ISO 27001), dan UU PDP untuk BSSN/Komdigi.",
    },
    {
      subTopic: "Kehutanan & Lingkungan",
      slug: "skb-2026-kehutanan",
      id: "pkg-skb-kehutanan",
      title: "SKB #05 — Kehutanan & Lingkungan",
      desc: "30 soal konservasi KSDAE, pengelolaan hutan lestari, AMDAL, pengendalian karhutla, dan perubahan iklim untuk Kemenhut & KLH.",
    },
    {
      subTopic: "Keimigrasian & Pemasyarakatan",
      slug: "skb-2026-imigrasi",
      id: "pkg-skb-imigrasi",
      title: "SKB #06 — Imigrasi & Pemasyarakatan",
      desc: "30 soal UU Keimigrasian, izin tinggal/paspor, pengawasan orang asing, serta sistem pemasyarakatan untuk Kemenimipas.",
    },
    {
      subTopic: "Kesehatan Masyarakat",
      slug: "skb-2026-kesehatan",
      id: "pkg-skb-kesehatan",
      title: "SKB #07 — Kesehatan Masyarakat",
      desc: "30 soal UU Kesehatan 17/2023, epidemiologi, promosi kesehatan, imunisasi, gizi masyarakat, dan manajemen faskes (Kemenkes).",
    },
    {
      subTopic: "Pendidikan & Pedagogik",
      slug: "skb-2026-pendidikan",
      id: "pkg-skb-pendidikan",
      title: "SKB #08 — Pendidikan & Pedagogik",
      desc: "30 soal Kurikulum Merdeka, asesmen diagnostik/formatif, teori belajar, literasi-numerasi, dan UU Sisdiknas untuk guru/dosen.",
    },
  ];

  for (const m of skbRumpunMeta) {
    const ids = skb.filter((q) => q.subTopic === m.subTopic).map((q) => q.id);
    if (ids.length === 0) throw new Error(`No SKB questions for ${m.subTopic}`);
    packages.push({
      id: m.id,
      slug: m.slug,
      title: m.title,
      description: m.desc,
      examType: "SKB",
      durationMinutes: 35,
      isFree: false,
      isScheduled: false,
      status: "PUBLISHED",
      questionIds: ids,
      createdAt: now,
    });
  }

  await fs.writeFile(path.join(BANK_DIR, "packages.json"), JSON.stringify(packages, null, 2) + "\n", "utf8");
  console.log(`Built ${packages.length} packages! Unused SKD reserve pool for anti-repeat retake: ${twk.length + tiu.length + tkp.length - usedSkd.size} questions.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
