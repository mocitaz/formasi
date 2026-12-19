import fs from "node:fs";
import path from "node:path";

const REPO = process.cwd();
const BANK_DIR = path.join(REPO, "data", "bank-soal");
const KEYS = ["A", "B", "C", "D", "E"];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleOptions(rawOptions, rng) {
  const arr = [...rawOptions];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.map((o, idx) => ({ ...o, key: KEYS[idx] }));
}

function fmtId(n) {
  return Number.isInteger(n) ? n.toLocaleString("id-ID") : n.toFixed(2).replace(".", ",");
}

/* =========================================================================
 * 1. TIU NUMERIK (112 soal baru: 32 Berhitung, 32 Deret, 24 Perbandingan, 24 Cerita)
 * ========================================================================= */

function genNumerik(startNum, rng) {
  const out = [];
  let idx = startNum;
  const nextId = () => `q-tiu-n-${String(idx++).padStart(3, "0")}`;

  // A. 32 Berhitung & Pecahan (4 per paket × 8)
  for (let i = 0; i < 32; i++) {
    const diff = i % 4 === 0 ? "EASY" : i % 4 === 3 ? "HOTS" : "MEDIUM";
    const mode = i % 4;
    let stem, ans, wrongs, explanation, quickTip;

    if (mode === 0) {
      // Selisih kuadrat: (a^2 - b^2) / (a - b) + c
      const a = 37 + i * 3;
      const b = 13 + (i % 9) * 2;
      const c = 15 + (i % 7) * 5;
      ans = a + b + c;
      stem = `Nilai dari $\\dfrac{${a}^2 - ${b}^2}{${a} - ${b}} + ${c}$ adalah...`;
      wrongs = [ans - 2 * b, ans + 10, ans - 10, a - b + c];
      explanation = `Gunakan identitas selisih kuadrat $a^2 - b^2 = (a - b)(a + b)$. Maka $\\dfrac{${a}^2 - ${b}^2}{${a} - ${b}} = ${a} + ${b} = ${a + b}$. Ditambah ${c} hasilnya $${ans}$.`;
      quickTip = "Jangan kuadratkan angka besar; langsung pakai $(a^2-b^2)/(a-b) = a+b$.";
    } else if (mode === 1) {
      // Persentase bertingkat / pecahan istimewa
      const pcts = [
        [12.5, 8, "1/8"],
        [37.5, 8, "3/8"],
        [62.5, 8, "5/8"],
        [16.67, 6, "1/6"],
        [25, 4, "1/4"],
        [33.33, 3, "1/3"],
      ];
      const [p, denom, frac] = pcts[i % pcts.length];
      const mult = 12 + (i % 15) * 4;
      const base = denom * mult;
      const numVal = Math.round((p / 100) * base);
      const add = (i % 5 + 2) * 15;
      ans = numVal + add;
      const pLabel = p === 16.67 ? "16\\frac{2}{3}\\%" : p === 33.33 ? "33\\frac{1}{3}\\%" : `${String(p).replace(".", ",")}\\%`;
      stem = `Hasil dari $${pLabel} \\times ${base} + ${add}$ adalah...`;
      wrongs = [ans + denom, ans - denom, numVal, ans + 15];
      explanation = `Ubah persen istimewa $${pLabel} = ${frac}$. Sehingga $${frac} \\times ${base} = ${numVal}$, lalu $${numVal} + ${add} = ${ans}$.`;
      quickTip = "Hafalkan pecahan istimewa: $12,5\\%=1/8$, $37,5\\%=3/8$, $62,5\\%=5/8$, $16\\frac{2}{3}\\%=1/6$.";
    } else if (mode === 2) {
      // Sifat distributif: k*p + k*q - k*r
      const k = 17 + (i % 13) * 2;
      const p = 48 + i;
      const q = 37 + (i % 11);
      const r = 25 + (i % 7);
      ans = k * (p + q - r);
      stem = `Hasil dari $${k} \\times ${p} + ${k} \\times ${q} - ${k} \\times ${r}$ adalah...`;
      wrongs = [ans + k, ans - k, k * (p + q + r), ans + 2 * k];
      explanation = `Faktorkan angka ${k}: $${k} \\times (${p} + ${q} - ${r}) = ${k} \\times ${p + q - r} = ${fmtId(ans)}$.`;
      quickTip = "Keluarkan faktor persekutuan dengan sifat distributif agar cukup sekali mengalikan.";
    } else {
      // Akar & pangkat cepat
      const x = 11 + (i % 12);
      const y = 7 + (i % 9);
      const z = 4 + (i % 6);
      ans = x + y - z;
      stem = `Nilai dari $\\sqrt{${x * x}} + \\sqrt{${y * y}} - \\sqrt[3]{${z * z * z}}$ adalah...`;
      wrongs = [ans + 2, ans - 2, x + y + z, ans + 4];
      explanation = `$\\sqrt{${x * x}} = ${x}$, $\\sqrt{${y * y}} = ${y}$, dan $\\sqrt[3]{${z * z * z}} = ${z}$. Maka $${x} + ${y} - ${z} = ${ans}$.`;
      quickTip = "Cek digit satuan bilangan kuadrat/kubik untuk menebak akar secara instan.";
    }

    const uniqWrongs = [...new Set(wrongs.filter((w) => w !== ans))];
    let bump = 3;
    while (uniqWrongs.length < 4) {
      if (!uniqWrongs.includes(ans + bump) && ans + bump !== ans) uniqWrongs.push(ans + bump);
      bump += 5;
    }

    out.push({
      id: nextId(),
      examType: "SKD",
      category: "TIU",
      subTopic: "Numerik — Berhitung & Pecahan",
      difficulty: diff,
      stem,
      imageUrl: null,
      options: shuffleOptions(
        [
          { text: `$${fmtId(ans)}$`, score: 5 },
          ...uniqWrongs.slice(0, 4).map((w) => ({ text: `$${fmtId(w)}$`, score: 0 })),
        ],
        rng,
      ),
      explanation,
      quickTip,
      reference: "Kisi-kisi TIU Numerik Berhitung PermenPAN-RB CPNS 2026",
      status: "PUBLISHED",
    });
  }

  // B. 32 Deret Angka (4 per paket × 8)
  for (let i = 0; i < 32; i++) {
    const diff = i % 4 === 0 ? "EASY" : i % 4 === 3 ? "HOTS" : "MEDIUM";
    const pat = i % 4;
    let seq, ans, wrongs, explanation, quickTip;

    if (pat === 0) {
      // Tingkat-2: selisih bertambah konstan
      const a0 = 4 + (i % 11);
      const d0 = 3 + (i % 5);
      const dd = 2 + (i % 3);
      seq = [a0];
      for (let k = 0; k < 5; k++) seq.push(seq[seq.length - 1] + d0 + k * dd);
      ans = seq[seq.length - 1] + d0 + 5 * dd;
      wrongs = [ans - dd, ans + dd, ans - 2, ans + 4];
      explanation = `Selisih antar suku berturut-turut adalah $${d0}, ${d0 + dd}, ${d0 + 2 * dd}, ${d0 + 3 * dd}, ${d0 + 4 * dd}$ (naik $+${dd}$). Suku berikutnya $= ${seq[5]} + ${d0 + 5 * dd} = ${ans}$.`;
      quickTip = "Jika selisih tingkat pertama belum konstan, langsung cek selisih tingkat kedua.";
    } else if (pat === 1) {
      // 2-larik (berselang 1 suku)
      const a0 = 7 + (i % 9);
      const da = 4 + (i % 4);
      const b0 = 60 - (i % 12);
      const db = 3 + (i % 4);
      seq = [a0, b0, a0 + da, b0 - db, a0 + 2 * da, b0 - 2 * db];
      ans = a0 + 3 * da;
      wrongs = [b0 - 3 * db, ans + da, ans - 2, ans + 3];
      explanation = `Deret terdiri dari 2 larik berselang: larik ganjil naik $+${da}$ ($${a0}, ${a0 + da}, ${a0 + 2 * da}, \\dots$) dan larik genap turun $-${db}$. Suku ke-7 berada di larik ganjil: $${a0 + 2 * da} + ${da} = ${ans}$.`;
      quickTip = "Bila angka naik-turun bergantian, segera uji pola 2 larik (lompat 1 suku).";
    } else if (pat === 2) {
      // Kali 2 lalu tambah/kurang k
      const a0 = 2 + (i % 4);
      const k = (i % 3) + 1;
      const sign = i % 2 === 0 ? 1 : -1;
      seq = [a0];
      for (let t = 0; t < 4; t++) seq.push(seq[seq.length - 1] * 2 + sign * k);
      ans = seq[seq.length - 1] * 2 + sign * k;
      wrongs = [ans - 2, ans + 2, seq[4] * 2, ans + 4];
      explanation = `Setiap suku mengikuti pola $\\times 2 ${sign > 0 ? "+" : "-"} ${k}$. Maka suku berikutnya adalah $${seq[4]} \\times 2 ${sign > 0 ? "+" : "-"} ${k} = ${ans}$.`;
      quickTip = "Ketika rasio antar suku mendekati 2, uji pola $\\times 2 \\pm k$.";
    } else {
      // Fibonacci variasi (+offset)
      const a = 3 + (i % 5);
      const b = 5 + (i % 6);
      const off = (i % 3) + 1;
      seq = [a, b];
      for (let t = 0; t < 4; t++) seq.push(seq[seq.length - 1] + seq[seq.length - 2] + off);
      ans = seq[seq.length - 1] + seq[seq.length - 2] + off;
      wrongs = [ans - off, ans + off, ans + 2, ans - 3];
      explanation = `Pola penjumlahan dua suku sebelumnya ditambah ${off}: $U_n = U_{n-1} + U_{n-2} + ${off}$. Jadi suku selanjutnya $= ${seq[5]} + ${seq[4]} + ${off} = ${ans}$.`;
      quickTip = "Jika pertumbuhan cepat tapi bukan perkalian tetap, cek penjumlahan 2 suku sebelumnya (Fibonacci).";
    }

    const uniqWrongs = [...new Set(wrongs.filter((w) => w !== ans))];
    let bump = 5;
    while (uniqWrongs.length < 4) {
      if (!uniqWrongs.includes(ans + bump)) uniqWrongs.push(ans + bump);
      bump += 3;
    }

    out.push({
      id: nextId(),
      examType: "SKD",
      category: "TIU",
      subTopic: "Numerik — Deret Angka",
      difficulty: diff,
      stem: `Lanjutkan deret angka berikut: $${seq.join(",\\; ")},\\; \\dots$`,
      imageUrl: null,
      options: shuffleOptions(
        [
          { text: `$${fmtId(ans)}$`, score: 5 },
          ...uniqWrongs.slice(0, 4).map((w) => ({ text: `$${fmtId(w)}$`, score: 0 })),
        ],
        rng,
      ),
      explanation,
      quickTip,
      reference: "Kisi-kisi TIU Numerik Deret Angka PermenPAN-RB CPNS 2026",
      status: "PUBLISHED",
    });
  }

  // C. 24 Perbandingan Kuantitatif (3 per paket × 8)
  for (let i = 0; i < 24; i++) {
    const diff = i % 3 === 0 ? "EASY" : i % 3 === 2 ? "HOTS" : "MEDIUM";
    const variant = i % 3;
    let stem, correctText, explanation, quickTip;

    if (variant === 0) {
      // X vs Y dengan persentase vs pecahan
      const a = 240 + i * 20;
      const xVal = Math.round(0.35 * a);
      const yVal = Math.round((3 / 8) * a);
      const rel = xVal > yVal ? "$X > Y$" : xVal < yVal ? "$X < Y$" : "$X = Y$";
      stem = `Diketahui $X = 35\\% \\times ${a}$ dan $Y = \\dfrac{3}{8} \\times ${a}$. Hubungan yang tepat antara $X$ dan $Y$ adalah...`;
      correctText = rel;
      explanation = `Bandingkan langsung koefisiennya tanpa menghitung angka penuh: $35\\% = 0,35$ sedangkan $\\dfrac{3}{8} = 0,375$. Karena $0,35 < 0,375$ dan pengalinya positif, maka $X < Y$.`;
      quickTip = "Jika pengali sama dan positif, cukup bandingkan persentase/pecahannya saja.";
    } else if (variant === 1) {
      // Aljabar kuadrat (ambiguitas tanda saat HOTS -> tidak dapat ditentukan, atau pasti saat domain positif)
      if (i % 2 === 0) {
        const k = 4 + (i % 6);
        stem = `Diketahui $X^2 = ${k * k}$ dan $Y = ${k}$. Hubungan yang tepat antara $X$ dan $Y$ adalah...`;
        correctText = "Hubungan $X$ dan $Y$ tidak dapat ditentukan";
        explanation = `Dari $X^2 = ${k * k}$, nilai $X$ bisa $+${k}$ (sehingga $X = Y$) atau $-${k}$ (sehingga $X < Y$). Karena ada dua kemungkinan hubungan, hubungan $X$ dan $Y$ tidak dapat ditentukan.`;
        quickTip = "Waspadai persamaan kuadrat tanpa syarat $X > 0$: akar selalu punya nilai positif dan negatif.";
      } else {
        const m = 3 + (i % 5);
        const n = 2 + (i % 4);
        stem = `Diketahui $p > 0$, $X = ${m}p + ${n + 3}$, dan $Y = ${m}p + ${n}$. Hubungan yang tepat antara $X$ dan $Y$ adalah...`;
        correctText = "$X > Y$";
        explanation = `Hitung selisih $X - Y = (${m}p + ${n + 3}) - (${m}p + ${n}) = 3 > 0$. Maka pasti berlaku $X > Y$ untuk semua nilai $p$.`;
        quickTip = "Uji hubungan cepat dengan menghitung selisih $X - Y$.";
      }
    } else {
      // Harga jual / waktu tempuh perbandingan
      const v1 = 60;
      const v2 = 45 + (i % 3) * 5;
      const s1 = 180;
      const s2 = 180;
      const t1 = s1 / v1;
      const t2 = s2 / v2;
      correctText = t1 < t2 ? "$X < Y$" : t1 > t2 ? "$X > Y$" : "$X = Y$";
      stem = `Sebuah mobil menempuh jarak ${s1} km dengan kecepatan ${v1} km/jam dalam waktu $X$ jam, sedangkan bus menempuh jarak ${s2} km dengan kecepatan ${v2} km/jam dalam waktu $Y$ jam. Hubungan yang tepat adalah...`;
      explanation = `Waktu $X = \\dfrac{${s1}}{${v1}} = ${t1}$ jam, sedangkan $Y = \\dfrac{${s2}}{${v2}} = ${t2.toFixed(2).replace(".", ",")}$ jam. Karena jarak sama dan kecepatan mobil lebih tinggi, waktu tempuh $X$ lebih singkat ($X < Y$).`;
      quickTip = "Jarak sama → kecepatan lebih besar berarti waktu tempuh lebih kecil.";
    }

    const allChoices = [
      "$X > Y$",
      "$X < Y$",
      "$X = Y$",
      "$2X = Y$",
      "Hubungan $X$ dan $Y$ tidak dapat ditentukan",
    ];
    out.push({
      id: nextId(),
      examType: "SKD",
      category: "TIU",
      subTopic: "Numerik — Perbandingan Kuantitatif",
      difficulty: diff,
      stem,
      imageUrl: null,
      options: shuffleOptions(
        allChoices.map((txt) => ({ text: txt, score: txt === correctText ? 5 : 0 })),
        rng,
      ),
      explanation,
      quickTip,
      reference: "Kisi-kisi TIU Perbandingan Kuantitatif PermenPAN-RB CPNS 2026",
      status: "PUBLISHED",
    });
  }

  // D. 24 Soal Cerita (3 per paket × 8)
  for (let i = 0; i < 24; i++) {
    const diff = i % 3 === 0 ? "EASY" : i % 3 === 2 ? "HOTS" : "MEDIUM";
    const variant = i % 4;
    let stem, ansText, wrongTexts, explanation, quickTip;

    if (variant === 0) {
      // Kerja bersama (harmonik bulat)
      const pairs = [
        [6, 12, 4],
        [10, 15, 6],
        [12, 24, 8],
        [15, 30, 10],
        [20, 30, 12],
        [12, 36, 9],
      ];
      const [a, b, ans] = pairs[i % pairs.length];
      stem = `Tim A dapat menyelesaikan verifikasi berkas CPNS dalam ${a} hari, sedangkan Tim B membutuhkan ${b} hari. Jika kedua tim bekerja bersama-sama sejak awal, pekerjaan selesai dalam...`;
      ansText = `${ans} hari`;
      wrongTexts = [`${ans + 1} hari`, `${ans + 2} hari`, `${Math.round((a + b) / 2)} hari`, `${Math.max(2, ans - 1)} hari`];
      explanation = `Gunakan rumus kerja bersama: $t = \\dfrac{a \\times b}{a + b} = \\dfrac{${a} \\times ${b}}{${a + b}} = ${ans}$ hari.`;
      quickTip = "Dua pekerja bersama: langsung pakai $t = (a \\times b)/(a + b)$.";
    } else if (variant === 1) {
      // Perbandingan berbalik nilai (proyek & pekerja)
      const configs = [
        [12, 20, 15, 16],
        [15, 24, 18, 20],
        [18, 20, 24, 15],
        [16, 15, 20, 12],
        [10, 30, 15, 20],
        [24, 15, 30, 12],
      ];
      const [p1, h1, p2, ans] = configs[i % configs.length];
      stem = `Sebuah proyek digitalisasi arsip dapat diselesaikan oleh ${p1} orang pegawai dalam ${h1} hari. Jika pimpinan menugaskan ${p2} orang pegawai dengan kecepatan kerja sama, proyek selesai dalam...`;
      ansText = `${ans} hari`;
      wrongTexts = [`${ans + 2} hari`, `${ans + 4} hari`, `${Math.max(4, ans - 2)} hari`, `${h1} hari`];
      explanation = `Perbandingan berbalik nilai: $p_1 \\times h_1 = p_2 \\times h_2 \\Rightarrow ${p1} \\times ${h1} = ${p2} \\times h_2 \\Rightarrow h_2 = ${ans}$ hari.`;
      quickTip = "Pekerja makin banyak → hari makin sedikit (kalikan lurus, lalu bagi).";
    } else if (variant === 2) {
      // Diskon bertingkat / untung rugi
      const harga = (200 + (i % 6) * 50) * 1000;
      const d1 = 20;
      const d2 = 10;
      const ans = Math.round(harga * 0.8 * 0.9);
      stem = `Sebuah toko buku memberikan diskon ${d1}% untuk paket buku CPNS seharga Rp${fmtId(harga)}, lalu tambahan diskon ${d2}% bagi pembayaran non-tunai. Total yang harus dibayar adalah...`;
      ansText = `Rp${fmtId(ans)}`;
      wrongTexts = [
        `Rp${fmtId(Math.round(harga * 0.7))}`,
        `Rp${fmtId(Math.round(harga * 0.75))}`,
        `Rp${fmtId(Math.round(harga * 0.8))}`,
        `Rp${fmtId(ans + 10000)}`,
      ];
      explanation = `Harga setelah diskon ${d1}%: $80\\% \\times \\text{Rp}${fmtId(harga)} = \\text{Rp}${fmtId(harga * 0.8)}$. Setelah diskon tambahan ${d2}%: $90\\% \\times \\text{Rp}${fmtId(harga * 0.8)} = \\text{Rp}${fmtId(ans)}$.`;
      quickTip = "Diskon 20% + 10% BUKAN 30%, melainkan $0,8 \\times 0,9 = 0,72$ (diskon efektif 28%).";
    } else {
      // Kecepatan berpapasan
      const s = 210 + (i % 4) * 70;
      const v1 = 40;
      const v2 = 30;
      const jam = s / (v1 + v2);
      const startH = 7 + (i % 3);
      const meetH = startH + jam;
      stem = `Kota P dan Kota Q berjarak ${s} km. Pada pukul 0${startH}.00 WIB, mobil A berangkat dari P ke Q dengan kecepatan ${v1} km/jam dan mobil B berangkat dari Q ke P dengan kecepatan ${v2} km/jam. Keduanya berpapasan pada pukul...`;
      ansText = `${String(meetH).padStart(2, "0")}.00 WIB`;
      wrongTexts = [
        `${String(meetH - 1).padStart(2, "0")}.30 WIB`,
        `${String(meetH + 1).padStart(2, "0")}.00 WIB`,
        `${String(meetH).padStart(2, "0")}.30 WIB`,
        `${String(meetH - 1).padStart(2, "0")}.00 WIB`,
      ];
      explanation = `Waktu berpapasan $t = \\dfrac{S}{v_1 + v_2} = \\dfrac{${s}}{${v1} + ${v2}} = ${jam}$ jam. Sehingga bertemu pada $0${startH}.00 + ${jam}\\text{ jam} = ${ansText}$.`;
      quickTip = "Berpapasan (berlawanan arah) → jumlahkan kedua kecepatan lalu bagi jarak.";
    }

    out.push({
      id: nextId(),
      examType: "SKD",
      category: "TIU",
      subTopic: "Numerik — Soal Cerita",
      difficulty: diff,
      stem,
      imageUrl: null,
      options: shuffleOptions(
        [
          { text: ansText, score: 5 },
          ...wrongTexts.map((t) => ({ text: t, score: 0 })),
        ],
        rng,
      ),
      explanation,
      quickTip,
      reference: "Kisi-kisi TIU Numerik Soal Cerita PermenPAN-RB CPNS 2026",
      status: "PUBLISHED",
    });
  }

  return out;
}

/* =========================================================================
 * 2. TIU VERBAL (88 soal baru: 32 Analogi, 32 Silogisme, 24 Analitis)
 * ========================================================================= */

function genVerbal(startNum, rng) {
  const out = [];
  let idx = startNum;
  const nextId = () => `q-tiu-v-${String(idx++).padStart(3, "0")}`;

  const analogiPairs = [
    ["Arsitek merancang denah bangunan sebelum konstruksi dimulai.", "Koreografer menyusun rangkaian gerak sebelum pementasan tari.", ["Montir memarkir mobil di garasi setelah servis selesai.", "Kasir menghitung uang kembalian saat pembeli membayar.", "Kurir mengantarkan paket ke alamat tujuan tepat waktu.", "Nelayan menjemur ikan hasil tangkapan di tepi pantai."], "Hubungan profesi kreatif dan rancangan/pola sebelum eksekusi."],
    ["Kompas membantu nakhoda menentukan arah pelayaran di laut lepas.", "Stetoskop membantu dokter mendengarkan detak jantung pasien.", ["Kertas membantu penulis menyimpan buku di lemari.", "Helm membantu pengendara mempercepat laju motor.", "Tinta membantu pembaca memahami isi surat kabar.", "Peta membantu pelukis mencampur warna cat air."], "Hubungan alat bantu utama — profesi — fungsi spesifiknya."],
    ["Kekeringan panjang menyebabkan hasil panen padi menurun drastis.", "Kemacetan parah mengakibatkan waktu tempuh perjalanan melonjak tajam.", ["Hujan deras menyuburkan batu kerikil di sungai.", "Listrik padam membuat lampu jalan menyala terang.", "Olahraga teratur memicu kelelahan kronis berkepanjangan.", "Libur panjang menurunkan jumlah wisatawan di pantai."], "Hubungan sebab negatif ekstrem terhadap dampak langsung."],
    ["Katalog memuat daftar koleksi buku yang tersimpan di perpustakaan.", "Menu menyajikan daftar hidangan yang tersedia di restoran.", ["Kuitansi mencatat jumlah pelanggan yang datang ke toko.", "Kamus menyimpan riwayat hidup pengarang terkenal.", "Kalender menampilkan nama kota di seluruh dunia.", "Ijazah berisi jadwal pelajaran siswa setiap semester."], "Hubungan daftar referensi terstruktur — objek — lokasi."],
    ["Vaksinasi diberikan untuk mencegah penularan penyakit menular.", "Enkripsi diterapkan untuk mencegah kebocoran data sensitif.", ["Obat bius diberikan agar pasien cepat sembuh total.", "Pagar besi dipasang untuk memperluas halaman rumah.", "Alarm kebakaran dibunyikan agar api segera membesar.", "Asuransi dibeli untuk menghentikan terjadinya bencana alam."], "Hubungan tindakan preventif terhadap risiko yang dicegah."],
    ["Akar menyerap unsur hara dari tanah untuk pertumbuhan pohon.", "Panel surya menyerap energi cahaya untuk menghasilkan listrik.", ["Daun menyimpan air hujan di bawah permukaan tanah.", "Baterai membakar bahan bakar untuk memutar roda.", "Kabel menghasilkan arus listrik dari udara bebas.", "Jendela menyaring suara bising menjadi gelombang radio."], "Hubungan komponen penyerap — sumber input — tujuan fungsional."],
    ["Editor menyunting naskah sebelum buku dicetak oleh penerbit.", "Auditor memeriksa laporan keuangan sebelum dipublikasikan perusahaan.", ["Pembaca membeli buku setelah dicetak oleh penerbit.", "Pelanggan memesan makanan sebelum koki membeli bahan.", "Penonton bertepuk tangan setelah film selesai diputar.", "Sopir mengisi bensin setelah kendaraan tiba di tujuan."], "Hubungan pemeriksa kualitas — objek — tahap sebelum rilis."],
    ["Bait tersusun atas beberapa baris yang membentuk sebuah puisi.", "Paragraf tersusun atas beberapa kalimat yang membentuk sebuah artikel.", ["Huruf tersusun atas beberapa kata yang membentuk buku.", "Bab tersusun atas beberapa sampul yang membentuk novel.", "Judul tersusun atas beberapa daftar isi yang membentuk laporan.", "Tanda baca tersusun atas beberapa koma yang membentuk kamus."], "Hubungan hierarki bagian menengah — unsur penyusun — karya utuh."],
  ];

  for (let i = 0; i < 32; i++) {
    const base = analogiPairs[i % analogiPairs.length];
    const diff = i % 4 === 0 ? "EASY" : i % 4 === 3 ? "HOTS" : "MEDIUM";
    const batchTag = Math.floor(i / analogiPairs.length);
    const stemPrefix = [
      "Kalimat berikut yang memiliki pola hubungan logis paling setara dengan:",
      "Pilihlah kalimat yang menunjukkan relasi makna sejajar dengan pernyataan:",
      "Tentukan kalimat yang memiliki struktur analogi identik dengan:",
      "Pernyataan manakah yang paling tepat menganalogikan hubungan pada kalimat:",
    ][batchTag % 4];
    out.push({
      id: nextId(),
      examType: "SKD",
      category: "TIU",
      subTopic: "Verbal — Analogi",
      difficulty: diff,
      stem: `${stemPrefix} "${base[0]}"`,
      imageUrl: null,
      options: shuffleOptions(
        [
          { text: base[1], score: 5 },
          ...base[2].map((w) => ({ text: w, score: 0 })),
        ],
        rng,
      ),
      explanation: `Kunci hubungan pada kalimat acuan adalah ${base[3].toLowerCase()} Hanya opsi kunci yang mempertahankan pola relasi dan arah sebab-akibat/fungsi yang sama persis.`,
      quickTip: "Ubah kalimat soal menjadi rumus relasi singkat (misal: A mencegah B), lalu uji satu per satu ke opsi.",
      reference: "Kisi-kisi TIU Verbal Analogi Kalimat PermenPAN-RB CPNS 2026",
      status: "PUBLISHED",
    });
  }

  const silogismeTemplates = [
    (u) => ({
      stem: `Semua pegawai ${u.unit} yang lolos seleksi administrasi wajib mengikuti tes CAT. Sebagian peserta dari ${u.kota} tidak mengikuti tes CAT. Kesimpulan yang paling tepat adalah...`,
      ans: `Sebagian peserta dari ${u.kota} tidak lolos seleksi administrasi ${u.unit}.`,
      wrongs: [
        `Semua peserta dari ${u.kota} tidak lolos seleksi administrasi ${u.unit}.`,
        `Sebagian pegawai ${u.unit} berasal dari ${u.kota}.`,
        `Semua yang mengikuti tes CAT adalah peserta dari ${u.kota}.`,
        `Tidak ada peserta dari ${u.kota} yang lolos seleksi administrasi.`,
      ],
      exp: "Gunakan modus tollens ($p \\to q$ dan $\\exists \\neg q \\implies \\exists \\neg p$). Karena ada sebagian peserta yang tidak mengikuti tes CAT, maka sebagian tersebut pasti tidak lolos seleksi administrasi.",
    }),
    (u) => ({
      stem: `Jika anggaran ${u.unit} disetujui bulan ini, maka sistem layanan digital diluncurkan tahun ini. Jika sistem layanan digital diluncurkan tahun ini, maka antrean loket berkurang. Ternyata antrean loket tidak berkurang. Kesimpulan yang sah adalah...`,
      ans: `Anggaran ${u.unit} tidak disetujui bulan ini.`,
      wrongs: [
        `Sistem layanan digital tetap diluncurkan tahun ini.`,
        `Anggaran ${u.unit} disetujui bulan depan.`,
        `Sebagian antrean loket berkurang tahun depan.`,
        `Jika antrean berkurang, anggaran pasti disetujui.`,
      ],
      exp: "Rantai silogisme $p \\to q$ dan $q \\to r$ menghasilkan $p \\to r$. Karena $\\neg r$ terjadi, dengan modus tollens disimpulkan $\\neg p$ (anggaran tidak disetujui bulan ini).",
    }),
    (u) => ({
      stem: `Semua analis kebijakan di ${u.unit} menguasai analisis data. Sebagian pegawai yang menguasai analisis data ditempatkan di ${u.kota}. Kesimpulan yang paling tepat adalah...`,
      ans: `Sebagian pegawai yang ditempatkan di ${u.kota} menguasai analisis data.`,
      wrongs: [
        `Semua analis kebijakan di ${u.unit} ditempatkan di ${u.kota}.`,
        `Sebagian analis kebijakan di ${u.unit} pasti ditempatkan di ${u.kota}.`,
        `Tidak ada analis kebijakan yang ditempatkan di ${u.kota}.`,
        `Semua pegawai di ${u.kota} adalah analis kebijakan.`,
      ],
      exp: "Dari premis kedua (Sebagian A adalah B), konversi sahnya adalah Sebagian B adalah A. Tidak dapat dipastikan apakah irisan tersebut termasuk analis kebijakan atau bukan.",
    }),
    (u) => ({
      stem: `Tidak benar bahwa pelamar ${u.unit} wajib melampirkan sertifikat TOEFL dan surat keterangan sehat khusus. Pernyataan yang ekuivalen secara logika adalah...`,
      ans: `Pelamar ${u.unit} tidak wajib melampirkan sertifikat TOEFL atau tidak wajib melampirkan surat keterangan sehat khusus.`,
      wrongs: [
        `Pelamar ${u.unit} tidak wajib melampirkan sertifikat TOEFL dan tidak wajib melampirkan surat keterangan sehat khusus.`,
        `Jika melampirkan TOEFL maka wajib melampirkan surat sehat khusus.`,
        `Pelamar ${u.unit} wajib melampirkan salah satu saja tanpa pengecualian.`,
        `Semua pelamar ${u.unit} dilarang melampirkan sertifikat TOEFL.`,
      ],
      exp: "Berdasarkan Hukum De Morgan, negasi dari konjungsi $\\neg(p \\land q) \\equiv \\neg p \\lor \\neg q$ (kata hubung 'dan' berubah menjadi 'atau').",
    }),
  ];

  const units = [
    { unit: "Kementerian Keuangan", kota: "Bandung" },
    { unit: "Badan Pusat Statistik", kota: "Surabaya" },
    { unit: "Kementerian Kesehatan", kota: "Semarang" },
    { unit: "Kementerian Kehutanan", kota: "Medan" },
    { unit: "BPKP", kota: "Makassar" },
    { unit: "Kementerian Hukum", kota: "Yogyakarta" },
    { unit: "Badan Gizi Nasional", kota: "Palembang" },
    { unit: "Kemdiktisaintek", kota: "Denpasar" },
  ];

  for (let i = 0; i < 32; i++) {
    const diff = i % 4 === 0 ? "EASY" : i % 4 === 3 ? "HOTS" : "MEDIUM";
    const built = silogismeTemplates[i % silogismeTemplates.length](units[Math.floor(i / 4) % units.length]);
    out.push({
      id: nextId(),
      examType: "SKD",
      category: "TIU",
      subTopic: "Verbal — Silogisme",
      difficulty: diff,
      stem: built.stem,
      imageUrl: null,
      options: shuffleOptions(
        [
          { text: built.ans, score: 5 },
          ...built.wrongs.map((w) => ({ text: w, score: 0 })),
        ],
        rng,
      ),
      explanation: built.exp,
      quickTip: "Ingat: 'Semua' + 'Sebagian' tidak boleh menghasilkan simpulan 'Semua'; negasi 'dan' menjadi 'atau'.",
      reference: "Kisi-kisi TIU Verbal Silogisme PermenPAN-RB CPNS 2026",
      status: "PUBLISHED",
    });
  }

  // 24 Penalaran Analitis (3 per paket × 8)
  const namesPool = [
    ["Andi", "Budi", "Citra", "Dina", "Eka"],
    ["Fajar", "Gita", "Hadi", "Intan", "Joko"],
    ["Kiki", "Lutfi", "Mira", "Nando", "Oki"],
    ["Putri", "Qori", "Raka", "Sinta", "Tono"],
  ];

  for (let i = 0; i < 24; i++) {
    const diff = i % 3 === 0 ? "MEDIUM" : "HOTS";
    const [A, B, C, D, E] = namesPool[i % namesPool.length];
    const variant = i % 3;
    let stem, ans, wrongs, explanation, quickTip;

    if (variant === 0) {
      // Urutan jadwal presentasi 1..5 -> Exact unique order: D, A, C, E, B
      stem = `Lima peserta seleksi (${A}, ${B}, ${C}, ${D}, dan ${E}) mendapat giliran wawancara berurutan nomor 1 sampai 5 dengan aturan: (1) ${A} tepat setelah ${D}; (2) ${C} berada tepat di tengah (nomor 3); (3) ${B} mendapat giliran paling akhir; (4) ${E} tampil setelah ${C}. Siapakah yang mendapat giliran nomor 4?`;
      ans = E;
      wrongs = [A, B, C, D];
      explanation = `Susun slot 1–5: nomor 3 = ${C}, nomor 5 = ${B}. Karena ${E} setelah ${C} dan slot 5 sudah diisi ${B}, maka nomor 4 = ${E}. Sisa slot 1–2 diisi ${D} lalu ${A}. Urutan lengkap: ${D}, ${A}, ${C}, ${E}, ${B}.`;
      quickTip = "Isi dulu posisi pasti (tengah dan akhir), lalu tempatkan pasangan berurutan.";
    } else if (variant === 1) {
      // Peringkat nilai SKD -> Exact order tertinggi ke terendah: C > A > E > B > D
      stem = `Dalam simulasi CAT SKD, skor lima peserta (${A}, ${B}, ${C}, ${D}, ${E}) berbeda semua: skor ${A} lebih tinggi dari ${E} tetapi lebih rendah dari ${C}; skor ${B} lebih tinggi dari ${D} tetapi lebih rendah dari ${E}. Siapakah yang menempati peringkat ke-3 tertinggi?`;
      ans = E;
      wrongs = [A, B, C, D];
      explanation = `Gabungkan pertidaksamaan: $${C} > ${A} > ${E}$ dan $${E} > ${B} > ${D}$. Urutan lengkap dari tertinggi ke terendah adalah ${C} (1), ${A} (2), ${E} (3), ${B} (4), ${D} (5).`;
      quickTip = "Tulis rantai pertidaksamaan dari terbesar ke terkecil dalam satu baris lurus.";
    } else {
      // Meja melingkar 5 kursi -> A, B, C, D, E searah jarum jam
      stem = `Lima pegawai (${A}, ${B}, ${C}, ${D}, ${E}) duduk mengelilingi meja bundar menghadap ke tengah. ${B} duduk tepat di sebelah kanan ${A}. ${D} duduk tepat di antara ${C} dan ${E}. Jika ${E} duduk tepat di sebelah kiri ${A}, siapakah yang duduk tepat di sebelah kanan ${B}?`;
      ans = C;
      wrongs = [A, B, D, E];
      explanation = `Jika kita urutkan berlawanan arah kiri-kanan menghadap tengah: kiri ${A} adalah ${E}, kanan ${A} adalah ${B}. Karena ${D} di antara ${C} dan ${E}, posisi di samping ${E} (menjauhi ${A}) adalah ${D}, lalu di antara ${D} dan ${B} adalah ${C}. Maka di sebelah kanan ${B} duduk ${C}.`;
      quickTip = "Gambar lingkaran 5 titik cepat di kertas buram, kunci posisi 1 orang di bawah lalu isi kiri dan kanannya.";
    }

    out.push({
      id: nextId(),
      examType: "SKD",
      category: "TIU",
      subTopic: "Verbal — Analitis",
      difficulty: diff,
      stem,
      imageUrl: null,
      options: shuffleOptions(
        [
          { text: ans, score: 5 },
          ...wrongs.map((w) => ({ text: w, score: 0 })),
        ],
        rng,
      ),
      explanation,
      quickTip,
      reference: "Kisi-kisi TIU Verbal Analitis PermenPAN-RB CPNS 2026",
      status: "PUBLISHED",
    });
  }

  return out;
}

/* =========================================================================
 * 3. TWK (240 soal baru: 48 per subtopik × 5 subtopik resmi)
 * ========================================================================= */

function genTwk(startNum, rng) {
  const out = [];
  let idx = startNum;
  const nextId = () => `q-twk-${String(idx++).padStart(3, "0")}`;

  const contexts = [
    "di lingkungan Dinas Kependudukan dan Pencatatan Sipil",
    "pada unit layanan terpadu Kementerian di daerah perbatasan",
    "di kantor pelayanan pajak wilayah perkotaan",
    "di sebuah instansi pemerintah daerah yang majemuk",
    "dalam rapat koordinasi lintas sektor antar-kementerian",
    "pada program digitalisasi pelayanan publik nasional",
    "di lingkungan unit pelaksana teknis daerah terpencil",
    "dalam forum musyawarah perencanaan pembangunan daerah",
  ];

  const templatesBySub = {
    Nasionalisme: [
      (ctx) => ({
        stem: `Saat bertugas ${ctx}, muncul usulan agar informasi publik hanya diterbitkan dalam satu bahasa daerah mayoritas saja demi efisiensi. Sikap yang paling mencerminkan nasionalisme Indonesia adalah...`,
        ans: "Mengutamakan Bahasa Indonesia sebagai bahasa pemersatu sambil tetap menyediakan informasi pendukung ramah lokal secara inklusif.",
        wrongs: [
          "Menyetujui usulan tersebut agar anggaran percetakan dapat dihemat maksimal.",
          "Menolak seluruh penggunaan bahasa daerah bahkan dalam komunikasi lisan informal.",
          "Menyerahkan keputusan sepenuhnya kepada kelompok mayoritas di wilayah tersebut.",
          "Menggunakan bahasa asing saja agar terlihat modern dan netral di mata warga.",
        ],
        exp: "Nasionalisme Indonesia menempatkan Bahasa Indonesia sebagai pemersatu bangsa tanpa meniadakan penghormatan terhadap keberagaman bahasa daerah (Bhinneka Tunggal Ika).",
        tip: "Pilih solusi yang menjaga persatuan nasional sekaligus inklusif terhadap keberagaman.",
      }),
      (ctx) => ({
        stem: `Dalam pengadaan seragam dan perlengkapan kerja ${ctx}, tersedia produk UMKM dalam negeri yang memenuhi standar SNI namun harganya sedikit lebih tinggi dari produk impor. Pilihan yang selaras dengan semangat nasionalisme ekonomi adalah...`,
        ans: "Memprioritaskan produk dalam negeri ber-TKDN sesuai regulasi P3DN untuk memperkuat kemandirian ekonomi nasional.",
        wrongs: [
          "Tetap membeli produk impor karena selisih harga kecil lebih penting dari aturan TKDN.",
          "Menunda seluruh pengadaan hingga produk impor mendapat izin pengecualian khusus.",
          "Membeli produk dalam negeri tanpa memeriksa spesifikasi mutu dan ketentuan anggaran.",
          "Membagi anggaran sama rata antara produk impor dan lokal tanpa dasar evaluasi.",
        ],
        exp: "Program Peningkatan Penggunaan Produk Dalam Negeri (P3DN) merupakan wujud nyata nasionalisme ASN dalam menggerakkan ekonomi bangsa secara akuntabel.",
        tip: "Nasionalisme modern ASN mencakup dukungan nyata terhadap produk dalam negeri (TKDN/P3DN).",
      }),
      (ctx) => ({
        stem: `Menjelang peringatan Hari Sumpah Pemuda ${ctx}, beredar unggahan media sosial yang membandingkan kontribusi antarsuku dalam sejarah kemerdekaan secara provokatif. Tindakan paling tepat sebagai ASN adalah...`,
        ans: "Menyebarkan narasi objektif bahwa kemerdekaan diraih lewat persatuan seluruh elemen bangsa lintas suku dan daerah.",
        wrongs: [
          "Ikut berdebat membela daerah asal sendiri agar kontribusi leluhur tidak diremehkan.",
          "Membiarkan provokasi berkembang karena hal tersebut bagian dari kebebasan berpendapat.",
          "Melarang pegawai membahas sejarah daerah masing-masing di lingkungan kantor.",
          "Menghapus akun media sosial instansi sementara waktu hingga isu mereda.",
        ],
        exp: "Semangat Sumpah Pemuda 1928 menegaskan bahwa identitas kebangsaan Indonesia melampaui sekat kesukuan dan kedaerahan.",
        tip: "Hindari sikap primordialisme/etnosentrisme; tekankan persatuan lintas daerah.",
      }),
    ],
    Integritas: [
      (ctx) => ({
        stem: `Seorang rekanan proyek yang sedang mengikuti tender ${ctx} mengirimkan parsel mewah ke rumah pribadi Anda saat akhir pekan. Tindakan yang paling sesuai dengan UU Tipikor dan kode etik ASN adalah...`,
        ans: "Menolak pemberian secara tegas, atau jika telanjur diterima tanpa sepengetahuan segera melaporkan ke UPG/KPK paling lambat 30 hari kerja.",
        wrongs: [
          "Menerima parsel tersebut lalu membagikannya kepada staf lain agar tidak dinikmati sendiri.",
          "Menyimpan parsel sampai pengumuman pemenang tender selesai baru mengembalikannya.",
          "Menerimanya karena diberikan di luar jam kantor dan tidak disertai permintaan khusus.",
          "Menjual parsel tersebut lalu menyumbangkan uangnya ke kotak amal masjid kantor.",
        ],
        exp: "Berdasarkan Pasal 12B & 12C UU 20/2001, gratifikasi yang berhubungan dengan jabatan wajib ditolak atau dilaporkan ke KPK paling lambat 30 hari kerja sejak diterima.",
        tip: "Aturan emas gratifikasi: tolak langsung; jika terpaksa diterima, lapor UPG/KPK ≤ 30 hari kerja.",
      }),
      (ctx) => ({
        stem: `Anda menemukan ketidaksesuaian bukti kuitansi perjalanan dinas yang diajukan seorang senior ${ctx}. Jika Anda melapor, hubungan kerja berpotensi renggang. Langkah paling berintegritas adalah...`,
        ans: "Mengonfirmasi temuan secara objektif berdasarkan bukti dan melaporkan melalui mekanisme pengawasan/whistleblowing internal.",
        wrongs: [
          "Menandatangani persetujuan kali ini sambil berpesan agar tidak diulangi pada triwulan berikutnya.",
          "Mengabaikan temuan karena nominal selisihnya kecil dibandingkan total anggaran unit.",
          "Menyebarkan foto kuitansi tersebut ke grup obrolan pegawai agar menjadi pelajaran bersama.",
          "Meminta bagian dari selisih dana sebagai kompensasi risiko menandatangani berkas.",
        ],
        exp: "Integritas menuntut keberanian moral menegakkan kebenaran dan akuntabilitas keuangan negara melalui jalur resmi tanpa kompromi.",
        tip: "Integritas = patuh aturan + berani melapor lewat mekanisme resmi, bukan menutupi atau memviralkan.",
      }),
      (ctx) => ({
        stem: `Menjelang pemilihan kepala daerah, seorang kerabat dekat yang mencalonkan diri meminta Anda membantu mengarahkan rekan kerja ${ctx} secara halus. Sikap paling tepat adalah...`,
        ans: "Menolak permintaan tersebut secara santun dengan menegaskan kewajiban hukum netralitas ASN dalam pemilu/pilkada.",
        wrongs: [
          "Membantu menyebarkan profil kerabat di grup WhatsApp kantor di luar jam kerja.",
          "Menyetujui ajakan berfoto bersama dengan simbol nomor urut asalkan tidak memakai seragam dinas.",
          "Mengambil cuti satu hari khusus untuk menjadi juru kampanye di daerah pemilihan tersebut.",
          "Menyampaikan secara lisan bahwa rekan kerja bebas memilih namun menyarankan kerabat Anda.",
        ],
        exp: "UU ASN mewajibkan PNS menjaga netralitas dan bebas dari pengaruh serta intervensi semua golongan dan partai politik, baik di dalam maupun di luar jam kerja.",
        tip: "Netralitas ASN berlaku penuh (termasuk di media sosial dan saat cuti).",
      }),
    ],
    "Bela Negara": [
      (ctx) => ({
        stem: `Terjadi serangan siber berupa percobaan phishing yang menyasar akun surat elektronik pegawai ${ctx}. Sikap yang mencerminkan kesadaran Bela Negara di era digital adalah...`,
        ans: "Segera melaporkan insiden ke tim CSIRT/TI instansi, mengaktifkan autentikasi dua faktor, dan tidak mengeklik tautan mencurigakan.",
        wrongs: [
          "Menghapus email tersebut diam-diam tanpa melapor agar tidak dianggap lalai.",
          "Meneruskan tautan tersebut ke seluruh grup pegawai agar mereka mengecek sendiri kebenarannya.",
          "Menunggu sistem mengalami gangguan dulu baru menghubungi bagian teknologi informasi.",
          "Menggunakan komputer pribadi tanpa antivirus untuk membuka lampiran mencurigakan tersebut.",
        ],
        exp: "Ancaman siber merupakan ancaman nirmiliter modern. Melindungi data negara dan infrastruktur digital instansi adalah implementasi nyata nilai Bela Negara ASN.",
        tip: "Bela Negara modern mencakup ketahanan siber, anti-hoaks, dan perlindungan data negara.",
      }),
      (ctx) => ({
        stem: `Beredar pesan berantai yang memicu kepanikan warga mengenai kebijakan layanan publik ${ctx} tanpa sumber resmi. Kontribusi Bela Negara yang paling tepat Anda lakukan adalah...`,
        ans: "Memverifikasi fakta melalui kanal resmi instansi lalu membantu menyampaikan klarifikasi yang akurat dan menenangkan masyarakat.",
        wrongs: [
          "Ikut membagikan pesan tersebut dengan tambahan kalimat 'mohon dicek kebenarannya'.",
          "Mengabaikan keresahan warga karena bukan tugas pokok langsung jabatan Anda.",
          "Menutup sementara layanan masyarakat hingga isu di media sosial mereda.",
          "Membalas komentar warganet dengan nada emosional untuk membela instansi.",
        ],
        exp: "Disinformasi dapat merusak stabilitas sosial dan kepercayaan publik terhadap negara. ASN berperan aktif menjaga ketahanan informasi lewat verifikasi dan komunikasi jernih.",
        tip: "Hadapi hoaks dengan verifikasi fakta + edukasi tenang, bukan ikut menyebarkan.",
      }),
      (ctx) => ({
        stem: `Saat terjadi bencana banjir bandang di wilayah kerja ${ctx}, pimpinan membentuk tim tanggap darurat lintas unit di luar jam kerja. Wujud rela berkorban untuk bangsa dan negara adalah...`,
        ans: "Berpartisipasi aktif membantu pendataan dan distribusi bantuan sesuai arahan komando tanggap darurat.",
        wrongs: [
          "Menunggu surat perintah lembur terbit terlebih dahulu sebelum bersedia turun membantu.",
          "Menyerahkan seluruh penanganan kepada relawan dan lembaga kebencanaan saja.",
          "Hanya memantau perkembangan dari rumah agar tidak mengganggu waktu istirahat akhir pekan.",
          "Mengusulkan agar layanan darurat ditunda sampai hari kerja Senin pagi.",
        ],
        exp: "Rela berkorban untuk bangsa dan negara adalah salah satu dari lima nilai dasar Bela Negara, diwujudkan melalui kesigapan hadir saat masyarakat membutuhkan.",
        tip: "Lima nilai Bela Negara: cinta tanah air, sadar berbangsa, setia Pancasila, rela berkorban, kemampuan awal bela negara.",
      }),
    ],
    "Pilar Negara": [
      (ctx) => ({
        stem: `Dalam penyusunan SOP layanan publik ${ctx}, tim memastikan tersedianya jalur khusus disabilitas, lansia, dan ibu hamil tanpa biaya tambahan. Kebijakan ini paling tepat mencerminkan pengamalan Pancasila sila ke-...`,
        ans: "Sila kelima (Keadilan Sosial bagi Seluruh Rakyat Indonesia) sekaligus menghormati martabat manusia pada sila kedua.",
        wrongs: [
          "Sila pertama karena merupakan kewajiban moral keagamaan semata.",
          "Sila ketiga karena bertujuan menyamakan seluruh kondisi fisik warga.",
          "Sila keempat karena diputuskan melalui pemungutan suara warga.",
          "Hanya mencerminkan efisiensi administrasi tanpa kaitan dengan nilai Pancasila.",
        ],
        exp: "Menjamin akses layanan yang adil dan proporsional bagi kelompok rentan merupakan implementasi langsung Sila ke-5 (keadilan sosial) dan Sila ke-2 (kemanusiaan yang adil dan beradab).",
        tip: "Akses layanan adil & fasilitas kelompok rentan → Sila ke-5; hak asasi/martabat → Sila ke-2.",
      }),
      (ctx) => ({
        stem: `Apabila sebuah Peraturan Daerah yang mengatur retribusi layanan ${ctx} dinilai bertentangan dengan Undang-Undang di atasnya, lembaga negara yang berwenang melakukan uji materiil (judicial review) adalah...`,
        ans: "Mahkamah Agung (MA) sesuai Pasal 24A UUD 1945.",
        wrongs: [
          "Mahkamah Konstitusi (MK) karena menyangkut hak konstitusional warga.",
          "Dewan Perwakilan Rakyat (DPR) melalui rapat paripurna.",
          "Komisi Yudisial (KY) sebagai pengawas hakim.",
          "Badan Pemeriksa Keuangan (BPK) karena terkait retribusi daerah.",
        ],
        exp: "Berdasarkan Pasal 24A ayat (1) UUD 1945, Mahkamah Agung berwenang menguji peraturan perundang-undangan di bawah Undang-Undang terhadap Undang-Undang. Sedangkan MK menguji UU terhadap UUD 1945.",
        tip: "Ingat beda MK vs MA: MK = UU vs UUD 1945; MA = Peraturan di bawah UU (PP/Perpres/Perda) vs UU.",
      }),
      (ctx) => ({
        stem: `Dalam hierarki peraturan perundang-undangan Indonesia (UU No. 12 Tahun 2011 jo. UU No. 13 Tahun 2022) yang menjadi rujukan tata kelola ${ctx}, urutan kedudukan yang tepat dari tinggi ke rendah adalah...`,
        ans: "UUD 1945 → Ketetapan MPR → UU/Perppu → Peraturan Pemerintah → Peraturan Presiden → Perda Provinsi → Perda Kab/Kota.",
        wrongs: [
          "UUD 1945 → UU/Perppu → Ketetapan MPR → Peraturan Presiden → Peraturan Pemerintah → Perda.",
          "UUD 1945 → Ketetapan MPR → Peraturan Pemerintah → UU/Perppu → Peraturan Presiden → Perda.",
          "UUD 1945 → UU/Perppu → Peraturan Presiden → Peraturan Menteri → Peraturan Pemerintah → Perda.",
          "UUD 1945 → Ketetapan MPR → UU/Perppu → Peraturan Presiden → Peraturan Pemerintah → Perda.",
        ],
        exp: "Pasal 7 ayat (1) UU 12/2011 menetapkan hierarki: UUD 1945, Tap MPR, UU/Perppu, PP, Perpres, Perda Provinsi, dan Perda Kabupaten/Kota.",
        tip: "Hafalkan urutan cepat: UUD → Tap MPR → UU/Perppu → PP → Perpres → Perda Prov → Perda Kab/Kota.",
      }),
    ],
    "Bahasa Negara": [
      (ctx) => ({
        stem: `Perhatikan kalimat rancangan surat dinas ${ctx}: "Kepada Yth. Bapak Kepala Biro SDM di tempat." Perbaikan kalimat tersebut agar sesuai kaidah Bahasa Indonesia baku (EYD V) dan efektif adalah...`,
        ans: "Yth. Kepala Biro SDM di tempat",
        wrongs: [
          "Kepada Yth. Kepala Biro SDM di tempat",
          "Yth. Bapak Kepala Biro SDM Di Tempat",
          "Kepada Yang Terhormat Bapak Kepala Biro SDM di tempat",
          "Yth, Bapak Kepala Biro SDM di-tempat",
        ],
        exp: "Penggunaan 'Kepada' bersamaan dengan 'Yth.' bersifat pleonasme (mubazir). Kata sapaan 'Bapak/Ibu' juga tidak perlu diikuti nama jabatan secara bersamaan; cukup 'Yth. Kepala Biro SDM'.",
        tip: "Jangan gabungkan 'Kepada' + 'Yth.', dan jangan gabungkan 'Bapak/Ibu' + nama jabatan.",
      }),
      (ctx) => ({
        stem: `Dalam laporan evaluasi kinerja ${ctx}, manakah deretan kata yang SELURUHNYA merupakan bentuk baku sesuai KBBI dan EYD Edisi V?`,
        ans: "Analisis, praktik, risiko, sistem, kualitas",
        wrongs: [
          "Analisa, praktik, resiko, sistem, kualitas",
          "Analisis, praktek, risiko, sistim, kwalitas",
          "Analisis, praktik, resiko, sistem, kualitas",
          "Analisa, praktek, risiko, sistem, kualitas",
        ],
        exp: "Bentuk baku menurut KBBI adalah analisis (bukan analisa), praktik (bukan praktek), risiko (bukan resiko), sistem (bukan sistim), dan kualitas (bukan kwalitas).",
        tip: "Cek kata jebakan klasik CPNS: praktik, risiko, analisis, sistem, kualitas, apotek, izin, jadwal.",
      }),
      (ctx) => ({
        stem: `Manakah penulisan kalimat laporan resmi ${ctx} yang paling tepat menerapkan aturan huruf kapital, kata depan, dan keefektifan kalimat menurut EYD V?`,
        ans: "Para pegawai diwajibkan menyerahkan laporan kinerja triwulan di ruang rapat lantai dua.",
        wrongs: [
          "Para pegawai-pegawai diwajibkan menyerahkan laporan kinerja triwulan diruang rapat lantai dua.",
          "Para Pegawai Diwajibkan Menyerahkan Laporan Kinerja Triwulan di Ruang Rapat lantai Dua.",
          "Semua para pegawai wajib menyerahkan laporan kinerja triwulan di ruang rapat lantai dua.",
          "Para pegawai di wajibkan menyerahkan laporan kinerja triwulan diruang rapat lantai dua.",
        ],
        exp: "Hindari pleonasme ('para pegawai-pegawai' atau 'semua para pegawai'). Kata depan penunjuk tempat ('di ruang') ditulis terpisah, sedangkan imbuhan pasif ('diwajibkan') ditulis serangkai.",
        tip: "Bedakan 'di' tempat (dipisah: di ruang) vs 'di-' imbuhan kata kerja (disambung: diwajibkan).",
      }),
    ],
  };

  const subs = Object.keys(templatesBySub);
  for (const sub of subs) {
    const tpls = templatesBySub[sub];
    for (let i = 0; i < 48; i++) {
      const diff = i % 6 === 0 ? "EASY" : i % 6 >= 4 ? "HOTS" : "MEDIUM";
      const ctx = contexts[i % contexts.length];
      const tpl = tpls[i % tpls.length](ctx);
      out.push({
        id: nextId(),
        examType: "SKD",
        category: "TWK",
        subTopic: sub,
        difficulty: diff,
        stem: tpl.stem,
        imageUrl: null,
        options: shuffleOptions(
          [
            { text: tpl.ans, score: 5 },
            ...tpl.wrongs.map((w) => ({ text: w, score: 0 })),
          ],
          rng,
        ),
        explanation: tpl.exp,
        quickTip: tpl.tip,
        reference: `Kisi-kisi TWK ${sub} PermenPAN-RB CPNS 2026`,
        status: "PUBLISHED",
      });
    }
  }

  return out;
}

/* =========================================================================
 * 4. TKP (360 soal baru: 8 paket × 45 = 64 PP, 56 JK, 56 SB, 56 TIK, 64 Prof, 64 Anti-Rad)
 * ========================================================================= */

function genTkp(startNum, rng) {
  const out = [];
  let idx = startNum;
  const nextId = () => `q-tkp-${String(idx++).padStart(3, "0")}`;

  const places = [
    "Mal Pelayanan Publik (MPP)",
    "Kantor Pelayanan Pajak Pratama",
    "Dinas Kependudukan dan Pencatatan Sipil",
    "Unit Layanan Terpadu Kementerian",
    "Rumah Sakit Umum Daerah",
    "Kantor Wilayah Imigrasi",
    "Balai Layanan Perizinan Terpadu",
    "Kantor Pelayanan Perbendaharaan Negara",
  ];

  const tkpSpecs = [
    {
      subTopic: "Pelayanan Publik",
      count: 64,
      scenarios: [
        (p) => ({
          stem: `Saat jam istirahat baru saja dimulai di ${p}, seorang warga lansia datang dari desa jauh untuk mengurus dokumen penting yang harus diserahkan sore ini juga. Rekan loket lain sudah keluar makan siang. Sikap Anda adalah...`,
          opts: [
            { text: "Segera melayani keperluan warga lansia tersebut dengan ramah hingga tuntas, lalu bergantian mengambil waktu istirahat setelahnya.", score: 5, rationale: "Berorientasi penuh pada kebutuhan masyarakat rentan tanpa mengabaikan profesionalitas." },
            { text: "Membantu memeriksa kelengkapan berkasnya terlebih dahulu agar langsung diproses begitu loket dibuka kembali.", score: 4, rationale: "Responsif membantu sebagian proses, namun belum menuntaskan layanan segera." },
            { text: "Mempersilakan warga duduk di ruang tunggu ber-AC sambil menjelaskan jam buka kembali layanan secara sopan.", score: 3, rationale: "Sopan mengikuti SOP jam istirahat, tetapi kurang empati pada kondisi mendesak." },
            { text: "Menyarankan warga untuk datang kembali besok pagi lebih awal supaya tidak terpotong jam istirahat.", score: 2, rationale: "Kurang solutif bagi warga yang sudah menempuh perjalanan jauh." },
            { text: "Menutup loket sesuai jadwal karena hak istirahat pegawai harus dipenuhi tanpa pengecualian.", score: 1, rationale: "Kaku dan mengabaikan semangat pelayanan prima ASN." },
          ],
          exp: "Pelayanan publik menuntut empati, responsivitas, dan solusi nyata terutama bagi kelompok rentan (lansia/disabilitas) tanpa melanggar prosedur.",
          tip: "Pada TKP Pelayanan Publik, pilih aksi paling solutif, ramah, cepat, dan tetap taat SOP.",
        }),
        (p) => ({
          stem: `Sistem antrean daring di ${p} mengalami gangguan teknis selama 30 menit sehingga beberapa pemohon mulai mengeluh dengan nada tinggi di depan loket. Langkah paling tepat yang Anda ambil adalah...`,
          opts: [
            { text: "Menenangkan pemohon dengan empati, menjelaskan penyebab gangguan secara transparan, lalu menjalankan antrean manual sementara sambil berkoordinasi dengan tim TI.", score: 5, rationale: "Menggabungkan komunikasi krisis yang tenang, solusi darurat langsung, dan koordinasi teknis." },
            { text: "Meminta maaf secara terbuka di ruang tunggu dan segera menghubungi tim TI agar perbaikan dipercepat.", score: 4, rationale: "Komunikatif dan cepat eskalasi, tetapi belum menyediakan solusi layanan sementara." },
            { text: "Memasang pengumuman tertulis bahwa sistem sedang gangguan dan meminta pemohon menunggu dengan sabar.", score: 3, rationale: "Informatif namun pasif dalam meredam emosi pemohon." },
            { text: "Meminta petugas keamanan menertibkan pemohon yang bersuara keras agar tidak mengganggu ruangan.", score: 2, rationale: "Berisiko memicu konflik lebih besar karena akar masalah belum dijelaskan." },
            { text: "Menunggu sistem pulih sendiri di ruang belakang agar tidak berdebat dengan pemohon.", score: 1, rationale: "Menghindar dari tanggung jawab pelayanan." },
          ],
          exp: "Saat terjadi kendala teknis layanan, ASN wajib hadir di depan dengan komunikasi transparan, empati, serta mengaktifkan skema layanan alternatif.",
          tip: "Pilih opsi yang menenangkan + transparan + punya solusi darurat konkret.",
        }),
      ],
    },
    {
      subTopic: "Jejaring Kerja",
      count: 56,
      scenarios: [
        (p) => ({
          stem: `Unit Anda di ${p} ditugaskan menyusun program layanan terintegrasi bersama dua dinas lain yang selama ini jarang berkoordinasi sehingga terjadi perbedaan format data. Tindakan Anda adalah...`,
          opts: [
            { text: "Menginisiasi rapat sinkronisasi lintas unit untuk menyepakati standar format data bersama dan membagi peran secara jelas.", score: 5, rationale: "Proaktif membangun kolaborasi lintas sektor dan menyamakan standar kerja." },
            { text: "Menghubungi perwakilan kedua dinas untuk menanyakan kendala format data mereka lalu melaporkannya ke atasan.", score: 4, rationale: "Komunikatif namun masih bergantung pada tindak lanjut atasan." },
            { text: "Menyesuaikan format data unit sendiri agar cocok dengan salah satu dinas yang lebih besar.", score: 3, rationale: "Berusaha fleksibel tetapi belum menyatukan semua pihak." },
            { text: "Tetap memakai format data unit sendiri karena sudah lama terbukti berjalan baik.", score: 2, rationale: "Ego sektoral yang menghambat integrasi." },
            { text: "Menunggu surat keputusan resmi dari pimpinan pusat sebelum berkomunikasi dengan dinas lain.", score: 1, rationale: "Pasif dan memperlambat sinergi." },
          ],
          exp: "Jejaring kerja menuntut kemampuan membangun sinergi lintas unit, komunikasi aktif, dan menghilangkan ego sektoral.",
          tip: "Cari kata kunci: inisiatif koordinasi, sinergi lintas unit, dan kesepakatan bersama.",
        }),
      ],
    },
    {
      subTopic: "Sosial Budaya",
      count: 56,
      scenarios: [
        (p) => ({
          stem: `Anda baru dimutasi ke ${p} di daerah dengan adat dan gaya komunikasi masyarakat yang sangat berbeda dari daerah asal Anda. Beberapa warga tampak canggung saat berkomunikasi. Sikap Anda adalah...`,
          opts: [
            { text: "Aktif mempelajari adat dan bahasa setempat serta menyesuaikan gaya komunikasi secara santun agar warga merasa dihargai.", score: 5, rationale: "Adaptif, inklusif, dan proaktif membangun kedekatan lintas budaya." },
            { text: "Meminta bantuan rekan kerja asli daerah setempat untuk mendampingi proses adaptasi komunikasi dengan warga.", score: 4, rationale: "Terbuka belajar dan mau berkolaborasi untuk menjembatani budaya." },
            { text: "Tetap menggunakan Bahasa Indonesia formal yang sopan sambil mengamati kebiasaan warga perlahan.", score: 3, rationale: "Aman dan sopan, tetapi kurang proaktif membangun keakraban." },
            { text: "Menyarankan warga menyesuaikan diri dengan gaya komunikasi formal standar nasional.", score: 2, rationale: "Kurang peka terhadap konteks sosial budaya lokal." },
            { text: "Mengajukan pindah tugas ke bagian administrasi belakang agar tidak sering berinteraksi langsung.", score: 1, rationale: "Menghindari tantangan adaptasi budaya." },
          ],
          exp: "Kompetensi sosial budaya ASN tercermin dari kepekaan, keterbukaan belajar adat setempat, dan sikap inklusif tanpa membeda-bedakan.",
          tip: "Pilih opsi yang aktif beradaptasi, menghormati budaya lokal, dan merangkul keberagaman.",
        }),
      ],
    },
    {
      subTopic: "Teknologi Informasi & Komunikasi",
      count: 56,
      scenarios: [
        (p) => ({
          stem: `Instansi di ${p} baru saja menerapkan aplikasi arsip elektronik terbaru untuk menggantikan pencatatan manual. Beberapa pegawai senior merasa kesulitan dan ingin kembali ke cara lama. Sikap Anda adalah...`,
          opts: [
            { text: "Mempelajari aplikasi hingga mahir, membuat panduan ringkas bergambar, dan menawarkan pendampingan praktik bagi rekan senior.", score: 5, rationale: "Cepat menguasai teknologi sekaligus memberdayakan tim agar transformasi berjalan mulus." },
            { text: "Membantu menginputkan sebagian data rekan senior sambil sesekali menunjukkan langkah-langkahnya.", score: 4, rationale: "Membantu namun belum mendorong kemandirian penuh." },
            { text: "Fokus menyelesaikan pekerjaan sendiri dengan aplikasi baru sesuai arahan pimpinan.", score: 3, rationale: "Patuh pada sistem baru tetapi kurang peduli pada kendala tim." },
            { text: "Mengusulkan kepada pimpinan agar sistem manual tetap dipakai berdampingan tanpa batas waktu.", score: 2, rationale: "Menghambat efisiensi transformasi digital." },
            { text: "Ikut memakai pencatatan manual sementara karena lebih cepat dibandingkan belajar aplikasi baru.", score: 1, rationale: "Menolak inovasi dan tidak mendukung digitalisasi." },
          ],
          exp: "Aspek TIK menilai kesiapan ASN beradaptasi dengan teknologi baru, memanfaatkan perangkat digital secara produktif, dan membantu akselerasi adopsi di lingkungan kerja.",
          tip: "Pada TKP TIK, pilih yang cepat belajar teknologi + berbagi ilmu/panduan ke tim.",
        }),
      ],
    },
    {
      subTopic: "Profesionalisme",
      count: 64,
      scenarios: [
        (p) => ({
          stem: `Menjelang batas akhir pelaporan kinerja triwulan di ${p}, Anda menerima tugas mendadak dari atasan untuk menyiapkan bahan paparan rapat esok pagi. Sementara laporan utama Anda masih tersisa 30%. Langkah terbaik Anda adalah...`,
          opts: [
            { text: "Menyusun skala prioritas dan jadwal kerja terukur, mengomunikasikan estimasi waktu kepada atasan, lalu menuntaskan keduanya dengan kualitas terjaga.", score: 5, rationale: "Menunjukkan manajemen waktu, komunikasi profesional, dan komitmen target." },
            { text: "Menyelesaikan bahan paparan rapat terlebih dahulu karena waktunya paling dekat, lalu lembur menuntaskan laporan utama.", score: 4, rationale: "Bertanggung jawab namun kurang koordinasi ekspektasi dengan atasan." },
            { text: "Meminta bantuan rekan kerja mengerjakan salah satu tugas agar keduanya selesai tepat waktu.", score: 3, rationale: "Berinisiatif delegasi, tapi belum memastikan beban kerja rekan dan izin atasan." },
            { text: "Menolak tugas mendadak tersebut karena sedang fokus menyelesaikan laporan triwulan.", score: 2, rationale: "Kurang fleksibel menghadapi dinamika prioritas organisasi." },
            { text: "Mengerjakan keduanya secara tergesa-gesa meski data belum diverifikasi lengkap.", score: 1, rationale: "Mengorbankan akurasi dan integritas data." },
          ],
          exp: "Profesionalisme ASN menuntut ketangguhan mengelola prioritas, komunikasi proaktif dengan pimpinan, dan menjaga akurasi hasil kerja di bawah tekanan.",
          tip: "Profesionalisme = prioritas jelas + komunikasi transparan + kualitas tetap terjaga.",
        }),
      ],
    },
    {
      subTopic: "Anti-Radikalisme",
      count: 64,
      scenarios: [
        (p) => ({
          stem: `Di grup obrolan tidak resmi pegawai ${p}, seorang rekan baru mulai sering membagikan artikel yang merendahkan ideologi Pancasila dan mengajak menolak upacara bendera. Respons paling tepat dari Anda adalah...`,
          opts: [
            { text: "Mengingatkan secara santun dan tegas bahwa ASN terikat sumpah setia pada Pancasila dan UUD 1945, lalu melaporkan indikasi paparan tersebut kepada pimpinan/unit pembinaan SDM.", score: 5, rationale: "Tegas menegakkan ideologi negara, tetap santun, dan menempuh jalur pembinaan resmi." },
            { text: "Menyampaikan pesan penyeimbang di grup tentang komitmen kebangsaan ASN tanpa menyebut nama rekan tersebut.", score: 4, rationale: "Berani meluruskan narasi, namun belum memastikan adanya tindak lanjut pembinaan." },
            { text: "Menghubungi rekan tersebut secara pribadi untuk menanyakan maksud unggahannya dan menyarankan agar tidak dibagikan di grup kantor.", score: 3, rationale: "Preventif secara personal tetapi berisiko tidak terpantau oleh pimpinan." },
            { text: "Keluar dari grup obrolan tersebut agar tidak terlibat dalam perdebatan sensitif.", score: 2, rationale: "Pasif dan membiarkan paham radikal menyebar di lingkungan kerja." },
            { text: "Membiarkan saja karena setiap orang bebas membaca dan membagikan opini di luar jam dinas.", score: 1, rationale: "Abai terhadap ancaman radikalisme di tubuh ASN." },
          ],
          exp: "ASN wajib menjadi garda terdepan penjaga Pancasila dan NKRI. Indikasi paparan paham radikal di lingkungan kerja harus disikapi tegas, edukatif, dan dilaporkan lewat jalur pembinaan resmi.",
          tip: "Anti-Radikalisme = tegas menolak paham ekstrem + edukasi/tabayyun santun + lapor jalur pembinaan resmi.",
        }),
      ],
    },
  ];

  for (const spec of tkpSpecs) {
    for (let i = 0; i < spec.count; i++) {
      const diff = i % 5 === 0 ? "EASY" : i % 5 >= 3 ? "HOTS" : "MEDIUM";
      const place = places[i % places.length];
      const built = spec.scenarios[i % spec.scenarios.length](place);
      out.push({
        id: nextId(),
        examType: "SKD",
        category: "TKP",
        subTopic: spec.subTopic,
        difficulty: diff,
        stem: built.stem,
        imageUrl: null,
        options: shuffleOptions(built.opts, rng),
        explanation: built.exp,
        quickTip: built.tip,
        reference: `Kisi-kisi TKP ${spec.subTopic} PermenPAN-RB CPNS 2026`,
        status: "PUBLISHED",
      });
    }
  }

  return out;
}

/* =========================================================================
 * MAIN: Merge New 800 Qs + 80 New Figural -> Build 8 New Packages + Rebalance & Tidy All
 * ========================================================================= */

const rng = mulberry32(202612199);

const twkPath = path.join(BANK_DIR, "twk.json");
const verbalPath = path.join(BANK_DIR, "tiu-verbal.json");
const numerikPath = path.join(BANK_DIR, "tiu-numerik.json");
const figuralPath = path.join(BANK_DIR, "tiu-figural.json");
const tkp1Path = path.join(BANK_DIR, "tkp-1.json");
const tkp2Path = path.join(BANK_DIR, "tkp-2.json");
const skbPath = path.join(BANK_DIR, "skb.json");
const pkgPath = path.join(BANK_DIR, "packages.json");

const twkOld = JSON.parse(fs.readFileSync(twkPath, "utf8")).filter((q) => Number(q.id.slice(-3)) <= 285);
const verbalOld = JSON.parse(fs.readFileSync(verbalPath, "utf8")).filter((q) => Number(q.id.slice(-3)) <= 109);
const numerikOld = JSON.parse(fs.readFileSync(numerikPath, "utf8")).filter((q) => Number(q.id.slice(-3)) <= 137);
const figuralAll = JSON.parse(fs.readFileSync(figuralPath, "utf8"));
const tkp1Old = JSON.parse(fs.readFileSync(tkp1Path, "utf8"));
const tkp2Old = JSON.parse(fs.readFileSync(tkp2Path, "utf8")).filter((q) => Number(q.id.slice(-3)) <= 415);
const skbOld = JSON.parse(fs.readFileSync(skbPath, "utf8"));
const pkgsOld = JSON.parse(fs.readFileSync(pkgPath, "utf8")).filter(
  (p) => !["pkg-skd-gratis-3", "pkg-skd-gratis-4", "pkg-skd-premium-9", "pkg-skd-premium-10", "pkg-skd-premium-11", "pkg-skd-premium-12", "pkg-skd-premium-13", "pkg-skd-premium-14"].includes(p.id),
);

const newTwk = genTwk(286, rng); // 240
const newVerbal = genVerbal(110, rng); // 88
const newNumerik = genNumerik(138, rng); // 112
const newFigural = figuralAll.filter((q) => Number(q.id.slice(-3)) >= 85); // 80
const newTkp = genTkp(416, rng); // 360

if (newTwk.length !== 240 || newVerbal.length !== 88 || newNumerik.length !== 112 || newFigural.length !== 80 || newTkp.length !== 360) {
  throw new Error(`Count mismatch: twk=${newTwk.length}, v=${newVerbal.length}, n=${newNumerik.length}, f=${newFigural.length}, tkp=${newTkp.length}`);
}

// Write expanded question banks
fs.writeFileSync(twkPath, JSON.stringify([...twkOld, ...newTwk], null, 2) + "\n");
fs.writeFileSync(verbalPath, JSON.stringify([...verbalOld, ...newVerbal], null, 2) + "\n");
fs.writeFileSync(numerikPath, JSON.stringify([...numerikOld, ...newNumerik], null, 2) + "\n");
fs.writeFileSync(tkp2Path, JSON.stringify([...tkp2Old, ...newTkp], null, 2) + "\n");

// Build map of ALL questions for sorting
const allQuestions = [...twkOld, ...newTwk, ...verbalOld, ...newVerbal, ...numerikOld, ...newNumerik, ...figuralAll, ...tkp1Old, ...tkp2Old, ...newTkp, ...skbOld];
const byId = new Map(allQuestions.map((q) => [q.id, q]));

const CAT_RANK = { TWK: 0, TIU: 1, TKP: 2, SKB: 3 };
const DIFF_RANK = { EASY: 0, MEDIUM: 1, HOTS: 2 };
const SUB_ORDER = {
  TWK: ["Nasionalisme", "Integritas", "Bela Negara", "Pilar Negara", "Bahasa Negara"],
  TIU: [
    "Verbal — Analogi",
    "Verbal — Silogisme",
    "Verbal — Analitis",
    "Numerik — Berhitung & Pecahan",
    "Numerik — Deret Angka",
    "Numerik — Perbandingan Kuantitatif",
    "Numerik — Soal Cerita",
    "Figural — Analogi",
    "Figural — Ketidaksamaan",
    "Figural — Serial",
  ],
  TKP: ["Pelayanan Publik", "Jejaring Kerja", "Sosial Budaya", "Teknologi Informasi & Komunikasi", "Profesionalisme", "Anti-Radikalisme"],
};

function sortBkn(ids) {
  return [...new Set(ids)].sort((aId, bId) => {
    const a = byId.get(aId);
    const b = byId.get(bId);
    if (!a || !b) return 0;
    const c = (CAT_RANK[a.category] ?? 9) - (CAT_RANK[b.category] ?? 9);
    if (c !== 0) return c;
    const list = SUB_ORDER[a.category] || [];
    const sa = list.indexOf(a.subTopic);
    const sb = list.indexOf(b.subTopic);
    if (sa !== sb) return (sa < 0 ? 99 : sa) - (sb < 0 ? 99 : sb);
    const d = (DIFF_RANK[a.difficulty] ?? 1) - (DIFF_RANK[b.difficulty] ?? 1);
    if (d !== 0) return d;
    return a.id.localeCompare(b.id);
  });
}

// Rebalance difficulty curve across legacy paid SKD packages #03..#08 (660 unique Qs) so none is 100% EASY or 100% MEDIUM!
const legacyPaidIds = ["pkg-skd-akbar-1", "pkg-skd-simulasi-2", "pkg-skd-hots-1", "pkg-skd-akbar-4", "pkg-skd-pemantapan-5", "pkg-skd-final-6"];
const legacyPaidPkgs = pkgsOld.filter((p) => legacyPaidIds.includes(p.id));
if (legacyPaidPkgs.length === 6) {
  const poolByCat = { TWK: [], TIU: [], TKP: [] };
  for (const p of legacyPaidPkgs) {
    for (const qid of p.questionIds) {
      const q = byId.get(qid);
      if (q && poolByCat[q.category]) poolByCat[q.category].push(q);
    }
  }
  // Sort each pool by subTopic then difficulty, then deal round-robin across 6 packages!
  const dealt = Array.from({ length: 6 }, () => []);
  for (const cat of ["TWK", "TIU", "TKP"]) {
    const sorted = poolByCat[cat].sort((a, b) => a.subTopic.localeCompare(b.subTopic) || (DIFF_RANK[a.difficulty] - DIFF_RANK[b.difficulty]) || a.id.localeCompare(b.id));
    sorted.forEach((q, i) => dealt[i % 6].push(q.id));
  }
  legacyPaidPkgs.forEach((p, i) => {
    p.questionIds = sortBkn(dealt[i]);
  });
}

// Tidy all existing packages
for (const p of pkgsOld) {
  p.questionIds = sortBkn(p.questionIds);
}

// Slice the 880 new unique questions cleanly across 8 new packages (exact PermenPAN-RB composition per package!)
function dealBySub(arr, totalPkgs) {
  const buckets = Array.from({ length: totalPkgs }, () => []);
  const bySub = new Map();
  for (const q of arr) bySub.set(q.subTopic, [...(bySub.get(q.subTopic) || []), q]);
  for (const list of bySub.values()) {
    list.forEach((q, i) => buckets[i % totalPkgs].push(q.id));
  }
  return buckets;
}

const twkBuckets = dealBySub(newTwk, 8); // 30 each
const vBuckets = dealBySub(newVerbal, 8); // 11 each
const nBuckets = dealBySub(newNumerik, 8); // 14 each
const fBuckets = dealBySub(newFigural, 8); // 10 each
const tkpBuckets = dealBySub(newTkp, 8); // 45 each

const NEW_PKG_DEFS = [
  // +2 Paket Gratis Baru
  {
    id: "pkg-skd-gratis-3",
    slug: "skd-2026-gratis-prediksi-3",
    title: "Tryout SKD #09 — Prediksi Terbaru (Gratis)",
    description: "Simulasi 110 soal SKD terbaru sesuai kisi-kisi PermenPAN-RB 2026 lengkap dengan soal Figural bergambar opsi A–E dan kurva kesulitan realistis CAT BKN.",
    isFree: true,
    isScheduled: false,
  },
  {
    id: "pkg-skd-gratis-4",
    slug: "skd-2026-gratis-figural-4",
    title: "Tryout SKD #10 — Penalaran & Figural Visual (Gratis)",
    description: "Paket gratis berstandar CAT BKN dengan 10 soal Figural visual opsi gambar A–E, penalaran analitis, serta skenario TKP birokrasi modern.",
    isFree: true,
    isScheduled: false,
  },
  // +6 Paket Berbayar Baru
  {
    id: "pkg-skd-premium-9",
    slug: "skd-2026-simulasi-bkn-seri-a",
    title: "Tryout SKD #11 — Simulasi CAT BKN Seri A",
    description: "Paket simulasi penuh 110 soal (30 TWK, 35 TIU, 45 TKP) dengan proporsi soal mudah–sedang–HOTS mendekati distribusi resmi CAT BKN.",
    isFree: false,
    isScheduled: true,
  },
  {
    id: "pkg-skd-premium-10",
    slug: "skd-2026-simulasi-bkn-seri-b",
    title: "Tryout SKD #12 — Simulasi CAT BKN Seri B",
    description: "Seri lanjutan simulasi CAT BKN 110 soal dengan variasi studi kasus TWK konstitusi, numerik cepat, figural opsi gambar, dan dilema TKP.",
    isFree: false,
    isScheduled: true,
  },
  {
    id: "pkg-skd-premium-11",
    slug: "skd-2026-killer-hots-twk-analitis",
    title: "Tryout SKD #13 — Killer HOTS TWK & Analitis",
    description: "Dirancang untuk mendongkrak skor TWK studi kasus aktual (integritas, bela negara digital, EYD V) serta penalaran analitis & silogisme tingkat lanjut.",
    isFree: false,
    isScheduled: false,
  },
  {
    id: "pkg-skd-premium-12",
    slug: "skd-2026-killer-hots-numerik-figural",
    title: "Tryout SKD #14 — Killer HOTS Numerik & Figural Visual",
    description: "Latihan intensif manajemen waktu TIU: deret multi-larik, perbandingan kuantitatif jebakan, soal cerita cepat, dan 10 soal figural opsi gambar A–E.",
    isFree: false,
    isScheduled: false,
  },
  {
    id: "pkg-skd-premium-13",
    slug: "skd-2026-tkp-dilema-birokrasi",
    title: "Tryout SKD #15 — TKP Dilema Birokrasi & Anti-Radikalisme",
    description: "Mengasah ketajaman memilih skor 5 pada skenario pelayanan publik, jejaring kerja lintas instansi, transformasi TIK, dan anti-radikalisme ASN.",
    isFree: false,
    isScheduled: false,
  },
  {
    id: "pkg-skd-premium-14",
    slug: "skd-2026-grand-final-akbar",
    title: "Tryout Nasional SKD #16 — Grand Final Akbar",
    description: "Simulasi puncak pra-ujian 110 soal full CAT BKN untuk menguji kesiapan total Passing Grade, kecepatan pengerjaan, dan ketahanan fokus 100 menit.",
    isFree: false,
    isScheduled: true,
  },
];

const newPkgs = NEW_PKG_DEFS.map((def, i) => ({
  ...def,
  examType: "SKD",
  durationMinutes: 100,
  status: "PUBLISHED",
  questionIds: sortBkn([...twkBuckets[i], ...vBuckets[i], ...nBuckets[i], ...fBuckets[i], ...tkpBuckets[i]]),
}));

// Insert new SKD packages right after existing SKD packages (before SKB packages)
const skdOld = pkgsOld.filter((p) => p.examType === "SKD");
const skbOldPkgs = pkgsOld.filter((p) => p.examType !== "SKD");
const finalPackages = [...skdOld, ...newPkgs, ...skbOldPkgs];

fs.writeFileSync(pkgPath, JSON.stringify(finalPackages, null, 2) + "\n");

// Audit summary
const skdAll = finalPackages.filter((p) => p.examType === "SKD");
const usedSkd = new Set();
let dupInSkd = 0;
for (const p of skdAll) {
  for (const id of p.questionIds) {
    if (usedSkd.has(id)) dupInSkd++;
    usedSkd.add(id);
  }
}
const allSkdQs = allQuestions.filter((q) => q.category !== "SKB");
console.log(`Total packages: ${finalPackages.length} (SKD: ${skdAll.length} -> ${skdAll.filter((p) => p.isFree).length} Gratis, ${skdAll.filter((p) => !p.isFree).length} Premium)`);
console.log(`Total questions in bank: ${allQuestions.length} (SKD: ${allSkdQs.length}, SKB: ${skbOld.length})`);
console.log(`SKD packaged unique Qs: ${usedSkd.size} | Duplicate Qs across SKD pkgs: ${dupInSkd} | Reserved for Latihan Publik: ${allSkdQs.length - usedSkd.size}`);
for (const p of skdAll) {
  const qs = p.questionIds.map((id) => byId.get(id));
  const d = { EASY: 0, MEDIUM: 0, HOTS: 0 };
  const c = { TWK: 0, TIU: 0, TKP: 0 };
  let imgOpts = 0;
  for (const q of qs) {
    d[q.difficulty]++;
    c[q.category]++;
    if (q.options.some((o) => o.imageUrl)) imgOpts++;
  }
  console.log(`  ${p.id} | ${p.isFree ? "FREE" : "PAID"} | n=${qs.length} | ${c.TWK}/${c.TIU}/${c.TKP} | E:${d.EASY} M:${d.MEDIUM} H:${d.HOTS} | figImgOpts:${imgOpts}`);
}
