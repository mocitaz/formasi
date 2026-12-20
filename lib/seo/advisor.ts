import type { GscQueryRow, SeoMonitorSummary } from "./monitor";

export type SeoGrade = "A" | "B+" | "B" | "C" | "D";

export type SeoPillarScore = {
  key: "technical" | "gsc" | "quickwins" | "geo";
  label: string;
  score: number;
  status: "optimal" | "perlu_perhatian" | "kritis";
  detail: string;
};

export type SeoGapSeverity = "kritis" | "penting" | "peluang";

export type SeoGapItem = {
  id: string;
  severity: SeoGapSeverity;
  category: "Teknis" | "CTR & SERP" | "Brand" | "Konten" | "GEO / AI";
  title: string;
  finding: string;
  action: string;
  impact: string;
  targetPath?: string;
  actionKind?: "audit_serp" | "ping_indexnow" | "open_gsc";
};

export type SeoContentIdea = {
  id: string;
  keyword: string;
  impressions: number;
  clicks: number;
  position: number;
  potentialClicks: number;
  suggestedTitle: string;
  suggestedSlug: string;
  format: "Artikel Panduan" | "Optimasi Direktori" | "Halaman Perbandingan";
  reason: string;
};

export type SeoAdvisorReport = {
  overallScore: number;
  grade: SeoGrade;
  verdict: string;
  pillars: SeoPillarScore[];
  gaps: SeoGapItem[];
  contentIdeas: SeoContentIdea[];
  summaryCounts: {
    kritis: number;
    penting: number;
    peluang: number;
  };
};

export type SeoAiStrategy = {
  summary: string;
  priorities: Array<{
    title: string;
    why: string;
    steps: string[];
    expectedImpact: string;
  }>;
  titleRewrites: Array<{
    target: string;
    suggestedTitle: string;
    suggestedDescription: string;
    reason: string;
  }>;
  contentIdeas: Array<{
    title: string;
    keyword: string;
    angle: string;
    outline: string[];
  }>;
  model: string;
  generatedAt: string;
};

const BRAND_PATTERNS = [/portal\s*cpns/i, /portalcpns/i];

function isBrandQuery(q: string): boolean {
  return BRAND_PATTERNS.some((re) => re.test(q));
}

function isNoiseOrDorkQuery(q: string): boolean {
  const s = q.trim();
  if (!s || s.length < 4 || s.length > 90) return true;
  if (/(-?site:|inurl:|intitle:|filetype:|"|\bhttps?:\/\/)/i.test(s)) return true;
  return false;
}

function toTitleCaseId(raw: string): string {
  const UPPER = new Set(["cpns", "casn", "skd", "skb", "bkn", "cat", "pns", "asn", "s1", "d3", "d4", "sma", "smk", "kemenhut", "kementan", "kemendikdasmen", "kemenkes", "kemenkeu", "kemenkumham", "bps", "bpk", "kpk"]);
  const LOWER = new Set(["dan", "di", "ke", "dari", "untuk", "yang", "pada", "atau", "dengan"]);
  return raw
    .trim()
    .split(/\s+/)
    .map((word, idx) => {
      const clean = word.toLowerCase();
      if (UPPER.has(clean)) return clean.toUpperCase();
      if (idx > 0 && LOWER.has(clean)) return clean;
      return clean.charAt(0).toUpperCase() + clean.slice(1);
    })
    .join(" ");
}

function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 68);
}

function scoreToStatus(score: number): "optimal" | "perlu_perhatian" | "kritis" {
  if (score >= 80) return "optimal";
  if (score >= 55) return "perlu_perhatian";
  return "kritis";
}

function scoreToGrade(score: number): SeoGrade {
  if (score >= 88) return "A";
  if (score >= 78) return "B+";
  if (score >= 66) return "B";
  if (score >= 50) return "C";
  return "D";
}

function buildContentIdeas(queries: GscQueryRow[], quickWins: GscQueryRow[]): SeoContentIdea[] {
  // Gabungkan & dedup berdasarkan keyword
  const byQuery = new Map<string, GscQueryRow>();
  for (const row of [...quickWins, ...queries]) {
    const key = row.query.trim().toLowerCase();
    if (!key || isBrandQuery(key) || isNoiseOrDorkQuery(key)) continue;
    const prev = byQuery.get(key);
    if (!prev || row.impressions > prev.impressions) {
      byQuery.set(key, row);
    }
  }

  const ranked = [...byQuery.values()]
    .filter((q) => q.impressions >= 10)
    .sort((a, b) => {
      // Prioritaskan impresi tinggi dengan CTR rendah & posisi terjangkau (#4–#25)
      const scoreA = a.impressions * (a.ctr < 4 ? 1.6 : 1) * (a.position <= 15 ? 1.4 : 0.9);
      const scoreB = b.impressions * (b.ctr < 4 ? 1.6 : 1) * (b.position <= 15 ? 1.4 : 0.9);
      return scoreB - scoreA;
    });

  // Dedup query yang sangat mirip (misal 3 kata awal identik) agar ide bervariasi
  const picked: GscQueryRow[] = [];
  const seenPrefix = new Set<string>();
  for (const q of ranked) {
    const prefix = q.query
      .toLowerCase()
      .split(/\s+/)
      .slice(0, 3)
      .join(" ");
    if (seenPrefix.has(prefix) && picked.length >= 3) continue;
    seenPrefix.add(prefix);
    picked.push(q);
    if (picked.length >= 6) break;
  }

  return picked.map((q, idx) => {
    const pretty = toTitleCaseId(q.query);
    const lower = q.query.toLowerCase();
    const isJabatan = /(ahli pertama|terampil|analis|arsiparis|auditor|pranata|penata|penyuluh|pengawas|dokter|perawat|bidan|guru)/i.test(lower);
    const isInstansi = /(kementerian|kemen|pemprov|pemkab|pemkot|pertanian|kehutanan|pendidikan|kesehatan|keuangan|badan|bkn|bps)/i.test(lower);

    let suggestedTitle: string;
    let format: SeoContentIdea["format"];
    if (isJabatan && isInstansi) {
      suggestedTitle = `Formasi ${pretty} 2026: Syarat, Gaji & Kisi-Kisi`;
      format = "Artikel Panduan";
    } else if (isInstansi) {
      suggestedTitle = `Formasi ${pretty} 2026: Kuota, Jurusan & Rasio Pelamar`;
      format = "Halaman Perbandingan";
    } else if (isJabatan) {
      suggestedTitle = `Syarat & Formasi ${pretty} CPNS 2026 + Tryout SKB`;
      format = "Optimasi Direktori";
    } else {
      suggestedTitle = `Panduan Lengkap ${pretty} CPNS 2026 (Data Resmi BKN)`;
      format = "Artikel Panduan";
    }

    if (suggestedTitle.length > 64) {
      suggestedTitle = `${pretty} CPNS 2026: Syarat & Formasi`.slice(0, 64);
    }

    const targetCtr = q.position <= 10 ? 0.08 : 0.05;
    const potentialClicks = Math.max(2, Math.round(q.impressions * targetCtr - q.clicks));

    const reason =
      q.clicks === 0
        ? `Sudah muncul ${q.impressions}× di Google (posisi #${q.position}), tapi 0 klik — butuh halaman/judul yang persis menjawab pencarian ini.`
        : `Impresi tinggi (${q.impressions}×) di posisi #${q.position} dengan CTR ${q.ctr.toFixed(1)}% — berpotensi naik ke top 3 dengan konten khusus + tabel syarat & kuota.`;

    return {
      id: `idea-${idx + 1}`,
      keyword: q.query,
      impressions: q.impressions,
      clicks: q.clicks,
      position: q.position,
      potentialClicks,
      suggestedTitle,
      suggestedSlug: `/panduan/${toSlug(q.query)}-2026`,
      format,
      reason,
    };
  });
}

/**
 * Mesin rekomendasi SEO otomatis berbasis data live (Audit + Sitemap + Organik + GSC).
 * Gratis, instan, dan deterministik.
 */
export function buildSeoAdvisor(summary: Omit<SeoMonitorSummary, "advisor">): SeoAdvisorReport {
  const gaps: SeoGapItem[] = [];

  // ── 1. PILAR TEKNIS & METADATA ──
  const techScore = summary.healthScore;
  const unhealthyPages = summary.audits.filter((a) => a.issues.length > 0);
  const failedPages = summary.audits.filter((a) => a.status !== 200);

  if (!summary.robotsOk || !summary.sitemapOk) {
    gaps.push({
      id: "gap-infra-robots-sitemap",
      severity: "kritis",
      category: "Teknis",
      title: "Cek ketersediaan robots.txt / sitemap.xml",
      finding: `Status pengecekan internal: robots.txt ${summary.robotsOk ? "OK" : "Error"}, sitemap.xml ${summary.sitemapOk ? "OK" : "Error"}.`,
      action: "Pastikan endpoint /robots.txt dan /sitemap.xml merespons HTTP 200 tanpa redirect loop, lalu klik Audit Ulang.",
      impact: "Googlebot wajib membaca sitemap & robots untuk mengindeks 450+ halaman publik.",
      targetPath: "/sitemap.xml",
      actionKind: "audit_serp",
    });
  }

  if (failedPages.length > 0) {
    gaps.push({
      id: "gap-http-error",
      severity: "kritis",
      category: "Teknis",
      title: `${failedPages.length} halaman utama gagal diaudit (HTTP ≠ 200)`,
      finding: `Halaman terdampak: ${failedPages.slice(0, 4).map((p) => p.path).join(", ")}${failedPages.length > 4 ? ` (+${failedPages.length - 4} lainnya)` : ""}.`,
      action: "Periksa status server atau error rendering pada rute tersebut melalui tab Audit & SERP.",
      impact: "Halaman yang error tidak bisa dinilai metadatanya dan berisiko turun peringkat di Google.",
      targetPath: failedPages[0]?.path,
      actionKind: "audit_serp",
    });
  } else if (unhealthyPages.length > 0) {
    const worst = [...unhealthyPages].sort((a, b) => a.score - b.score)[0];
    gaps.push({
      id: "gap-metadata-issues",
      severity: "penting",
      category: "Teknis",
      title: `${unhealthyPages.length}/${summary.audits.length} halaman utama masih punya catatan metadata`,
      finding: `Skor terendah di ${worst.path} (${worst.score}/100): ${worst.issues.join("; ")}.`,
      action: `Rapikan panjang <title> (30–65 kar), meta description (80–155 kar), rel=canonical, dan og:image pada ${worst.path}.`,
      impact: "Meningkatkan skor kesehatan teknis mendekati 100/100 & membuat snippet Google lebih rapi.",
      targetPath: worst.path,
      actionKind: "audit_serp",
    });
  }

  // ── 2. PILAR PERFORMA GOOGLE (GSC) & QUICK WINS ──
  const gscOk = summary.gsc.configured && !summary.gsc.error;
  let gscScore = 40;
  let gscDetail = "Google Search Console belum terhubung.";
  let quickWinScore = 50;
  let quickWinDetail = "Hubungkan GSC untuk melihat peluang Quick Wins rank #4–#15.";

  let contentIdeas: SeoContentIdea[] = [];

  if (gscOk && summary.gsc.configured) {
    const { clicks, impressions, ctr, position, topQueries, quickWins } = summary.gsc;
    const ctrPct = ctr;

    // Hitung skor GSC dari CTR (benchmark sehat 5%+), posisi (<=10 bagus), dan volume klik
    const ctrPts = Math.min(40, Math.round((ctrPct / 8) * 40));
    const posPts = position > 0 ? Math.max(5, Math.min(35, Math.round(((25 - position) / 20) * 35))) : 10;
    const volPts = Math.min(25, Math.round(Math.log10(Math.max(1, clicks + 1)) * 12));
    gscScore = Math.max(15, Math.min(100, ctrPts + posPts + volPts));
    gscDetail = `${clicks} klik · ${impressions} impresi · CTR ${ctrPct.toFixed(1)}% · rata-rata #${position}`;

    // Quick wins analysis
    const page1LowCtr = [...quickWins, ...topQueries]
      .filter((q) => !isBrandQuery(q.query) && !isNoiseOrDorkQuery(q.query) && q.position <= 10.5 && q.impressions >= 15 && q.ctr < 3)
      .sort((a, b) => b.impressions - a.impressions);

    const uniquePage1LowCtr = page1LowCtr.filter(
      (q, i, arr) => arr.findIndex((x) => x.query.toLowerCase() === q.query.toLowerCase()) === i,
    );

    const nearPage1 = topQueries
      .filter((q) => !isBrandQuery(q.query) && !isNoiseOrDorkQuery(q.query) && q.position > 10.5 && q.position <= 20 && q.impressions >= 15)
      .sort((a, b) => b.impressions - a.impressions);

    if (uniquePage1LowCtr.length > 0) {
      const topMiss = uniquePage1LowCtr[0];
      const totalMissedImpr = uniquePage1LowCtr.reduce((s, q) => s + q.impressions, 0);
      const estGain = Math.max(5, Math.round(totalMissedImpr * 0.07));
      quickWinScore = Math.max(35, 85 - uniquePage1LowCtr.length * 10);
      quickWinDetail = `${uniquePage1LowCtr.length} kata kunci halaman 1 punya CTR < 3% (${totalMissedImpr} impresi terbuang).`;

      gaps.push({
        id: "gap-ctr-page1",
        severity: "penting",
        category: "CTR & SERP",
        title: `Celah CTR Halaman 1: "${topMiss.query}" (${topMiss.impressions} impresi, ${topMiss.ctr.toFixed(1)}% CTR)`,
        finding: `Ada ${uniquePage1LowCtr.length} kata kunci non-brand yang sudah tampil di halaman 1 Google (posisi #${topMiss.position}), tetapi kliknya masih di bawah 3%.`,
        action: `Pertajam <title> & meta description halaman terkait agar memuat frasa exact-match "${topMiss.query}", angka kuota 2026, dan kata pemicu klik seperti "Syarat, Gaji & Rasio Pelamar".`,
        impact: `Jika CTR naik ke 7–8%, potensi tambahan +${estGain} klik organik per ${summary.days} hari tanpa harus naik peringkat.`,
        actionKind: "open_gsc",
      });
    } else if (quickWins.length > 0) {
      quickWinScore = 72;
      quickWinDetail = `${quickWins.length} kata kunci berada di zona dorong #4–#15.`;
    } else {
      quickWinScore = 88;
      quickWinDetail = "Tidak ada celah CTR mencolok di halaman 1 pada rentang waktu ini.";
    }

    if (nearPage1.length > 0) {
      const best = nearPage1[0];
      gaps.push({
        id: "gap-near-page1",
        severity: "peluang",
        category: "Konten",
        title: `Dorong ${nearPage1.length} kata kunci dari halaman 2 ke halaman 1`,
        finding: `Contoh terdekat: "${best.query}" di posisi #${best.position} (${best.impressions} impresi).`,
        action: `Tambahkan tautan internal (internal link) dari halaman /panduan dan /cari menuju halaman target, serta lengkapi bagian FAQ singkat.`,
        impact: "Masuk halaman 1 Google (posisi ≤ 10) biasanya menaikkan impresi dan klik 3–5× lipat.",
        actionKind: "open_gsc",
      });
    }

    // Celah Brand Search
    const brandLowCtr = topQueries.find((q) => isBrandQuery(q.query) && q.impressions >= 20 && q.ctr < 15);
    if (brandLowCtr) {
      gaps.push({
        id: "gap-brand-ctr",
        severity: "penting",
        category: "Brand",
        title: `CTR pencarian brand "${brandLowCtr.query}" masih ${brandLowCtr.ctr.toFixed(1)}% (posisi #${brandLowCtr.position})`,
        finding: `Pencarian brand "${brandLowCtr.query}" dapat ${brandLowCtr.impressions} impresi tapi baru ${brandLowCtr.clicks} klik — menandakan masih bersaing dengan situs lain di posisi #1–#3.`,
        action: "Pertahankan konsistensi nama 'Portal CPNS' di <title> homepage, JSON-LD Organization/WebSite, dan bangun backlink profil resmi (Threads, Instagram, YouTube) dengan anchor 'Portal CPNS'.",
        impact: "Pencarian brand di posisi #1 umumnya punya CTR 35–55% dan menghasilkan trafik berulang gratis.",
        targetPath: "/",
        actionKind: "audit_serp",
      });
    }

    contentIdeas = buildContentIdeas(topQueries, quickWins);
  }

  // ── 3. PILAR AI SEARCH (GEO) & KANAL ORGANIK ──
  const { totalSearchUnique, totalAiUnique, topLandingPages } = summary.organic;
  const aiRatio = totalSearchUnique > 0 ? totalAiUnique / (totalSearchUnique + totalAiUnique) : 0;
  const geoScore =
    totalAiUnique === 0
      ? totalSearchUnique > 0
        ? 45
        : 30
      : Math.min(100, 60 + Math.round(aiRatio * 200) + Math.min(25, totalAiUnique * 2));
  const geoDetail =
    totalAiUnique === 0
      ? "Belum ada rujukan dari ChatGPT Search / Perplexity."
      : `${totalAiUnique} kunjungan AI Search (${(aiRatio * 100).toFixed(1)}% dari total organik).`;

  if (totalAiUnique === 0) {
    gaps.push({
      id: "gap-geo-zero",
      severity: "peluang",
      category: "GEO / AI",
      title: "Trafik AI Search (ChatGPT & Perplexity) masih 0",
      finding: `Dalam ${summary.days} hari terakhir, 100% trafik organik masih berasal dari search engine klasik (${totalSearchUnique} unik).`,
      action: "Klik 'Ping IndexNow' di tab Sitemap setiap kali update halaman (ChatGPT Search memakai indeks Bing!) dan tambahkan ringkasan fakta angka + FAQ singkat di halaman /panduan & /statistik.",
      impact: "Membuka kanal trafik baru berniat tinggi dari pengguna yang bertanya formasi CPNS lewat ChatGPT/Perplexity.",
      actionKind: "ping_indexnow",
    });
  }

  // Deteksi halaman auth (/dashboard, /masuk) yang mendominasi landing page organik
  const authLandings = topLandingPages.filter((p) => p.path === "/dashboard" || p.path === "/masuk");
  const authViews = authLandings.reduce((s, p) => s + p.uniqueVisitors, 0);
  if (authViews >= 20) {
    gaps.push({
      id: "gap-auth-landing",
      severity: "peluang",
      category: "Teknis",
      title: `${authViews} pengunjung organik mendarat di halaman login/dashboard`,
      finding: `Halaman ${authLandings.map((p) => `${p.path} (${p.uniqueVisitors} unik)`).join(" & ")} masuk top landing page dari Google.`,
      action: "Pastikan /dashboard dan /masuk tetap memasang robots noindex agar crawl budget Google fokus ke halaman publik (/cari, /panduan, /jabatan, /statistik) yang bisa menarik pengguna baru.",
      impact: "Menjaga hasil pencarian Google menampilkan halaman kaya informasi, bukan form login kosong.",
      targetPath: "/cari",
      actionKind: "audit_serp",
    });
  }

  // Urutkan gap: kritis -> penting -> peluang
  const sevOrder: Record<SeoGapSeverity, number> = { kritis: 0, penting: 1, peluang: 2 };
  gaps.sort((a, b) => sevOrder[a.severity] - sevOrder[b.severity]);

  const pillars: SeoPillarScore[] = [
    {
      key: "technical",
      label: "Teknis & Metadata",
      score: techScore,
      status: scoreToStatus(techScore),
      detail: `${summary.audits.length - unhealthyPages.length}/${summary.audits.length} halaman utama optimal`,
    },
    {
      key: "gsc",
      label: "Visibilitas Google (GSC)",
      score: gscScore,
      status: scoreToStatus(gscScore),
      detail: gscDetail,
    },
    {
      key: "quickwins",
      label: "Efisiensi CTR & Quick Wins",
      score: quickWinScore,
      status: scoreToStatus(quickWinScore),
      detail: quickWinDetail,
    },
    {
      key: "geo",
      label: "AI Search (GEO)",
      score: geoScore,
      status: scoreToStatus(geoScore),
      detail: geoDetail,
    },
  ];

  // Bobot gabungan: Teknis 35%, GSC 30%, Quick Wins 20%, GEO 15%
  const overallScore = Math.round(techScore * 0.35 + gscScore * 0.3 + quickWinScore * 0.2 + geoScore * 0.15);
  const grade = scoreToGrade(overallScore);

  const summaryCounts = {
    kritis: gaps.filter((g) => g.severity === "kritis").length,
    penting: gaps.filter((g) => g.severity === "penting").length,
    peluang: gaps.filter((g) => g.severity === "peluang").length,
  };

  let verdict: string;
  if (summaryCounts.kritis > 0) {
    verdict = `Ada ${summaryCounts.kritis} masalah teknis kritis yang perlu dibereskan lebih dulu sebelum mengejar konten baru.`;
  } else if (overallScore >= 80) {
    verdict = `Fondasi SEO sudah kuat (${overallScore}/100). Fokus utama sekarang: konversi Quick Wins CTR halaman 1 dan ekspansi konten panduan.`;
  } else if (overallScore >= 65) {
    verdict = `Performa SEO cukup sehat, tapi ada peluang cepat di peningkatan CTR halaman 1 dan aktivasi AI Search (GEO).`;
  } else {
    verdict = `Masih banyak ruang pertumbuhan. Mulai dari membereskan metadata halaman utama lalu garap kata kunci Quick Wins dari GSC.`;
  }

  return {
    overallScore,
    grade,
    verdict,
    pillars,
    gaps,
    contentIdeas,
    summaryCounts,
  };
}

/**
 * Strategi SEO mendalam on-demand menggunakan Gemini (GEMINI_API_KEY) / OpenAI.
 * Hanya dipanggil saat admin mengklik tombol "Minta Strategi AI".
 */
export async function generateAiSeoStrategy(summary: SeoMonitorSummary): Promise<SeoAiStrategy> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const useGemini = Boolean(geminiKey);
  const apiKey = geminiKey || openaiKey;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY belum terpasang di server.");
  }

  const endpoint = useGemini
    ? "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
    : "https://api.openai.com/v1/chat/completions";
  const primaryModel = useGemini
    ? process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash"
    : process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
  const fallbackModel = useGemini ? "gemini-2.0-flash" : "gpt-4o-mini";

  const snapshot = {
    siteUrl: summary.siteUrl,
    days: summary.days,
    healthScore: summary.healthScore,
    robotsOk: summary.robotsOk,
    sitemapOk: summary.sitemapOk,
    totalIndexableUrls: summary.totalIndexableUrls,
    pageAudits: summary.audits.map((a) => ({
      path: a.path,
      status: a.status,
      title: a.title,
      titleLen: a.titleLen,
      descLen: a.descLen,
      score: a.score,
      issues: a.issues,
    })),
    organic: {
      searchUnique: summary.organic.totalSearchUnique,
      aiUnique: summary.organic.totalAiUnique,
      sources: summary.organic.sources,
      topLandingPages: summary.organic.topLandingPages.slice(0, 8),
    },
    gsc: summary.gsc.configured && !summary.gsc.error
      ? {
          clicks: summary.gsc.clicks,
          impressions: summary.gsc.impressions,
          ctrPct: summary.gsc.ctr,
          position: summary.gsc.position,
          topQueries: summary.gsc.topQueries.slice(0, 15),
          quickWins: summary.gsc.quickWins.slice(0, 10),
        }
      : { configured: false },
  };

  const systemPrompt = `Kamu adalah Konsultan Senior SEO & GEO (Generative Engine Optimization) khusus portal CPNS Indonesia (portalcpns.com).
Analisis data SEO real berikut dan kembalikan HANYA JSON valid (tanpa markdown fence) dengan struktur persis:
{
  "summary": "Ringkasan tajam kondisi SEO saat ini dalam 2-3 kalimat bahasa Indonesia lugas, sebutkan angka nyata.",
  "priorities": [
    {
      "title": "Judul aksi prioritas 7 hari (singkat & konkret)",
      "why": "Alasan berbasis angka dari data",
      "steps": ["Langkah 1 konkret", "Langkah 2 konkret"],
      "expectedImpact": "Estimasi dampak realistis"
    }
  ],
  "titleRewrites": [
    {
      "target": "Path halaman atau target keyword",
      "suggestedTitle": "Judul SEO baru 48-62 karakter yang tinggi CTR",
      "suggestedDescription": "Meta description baru 120-155 karakter",
      "reason": "Kenapa ini akan menaikkan CTR"
    }
  ],
  "contentIdeas": [
    {
      "title": "Judul artikel/halaman baru siap terbit",
      "keyword": "Target keyword utama dari data GSC",
      "angle": "Sudut pandang pembeda berbasis data BKN Portal CPNS",
      "outline": ["Subjudul H2 pertama", "Subjudul H2 kedua", "Subjudul H2 ketiga"]
    }
  ]
}
Berikan 3-4 priorities, 2-3 titleRewrites, dan 3 contentIdeas. Fokus pada hal yang paling berdampak cepat menaikkan klik organik.`;

  const callModel = async (model: string) =>
    fetch(endpoint, {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: JSON.stringify(snapshot) },
        ],
      }),
      signal: AbortSignal.timeout(25_000),
    });

  let usedModel = primaryModel;
  let res = await callModel(primaryModel);
  if (!res.ok && primaryModel !== fallbackModel && (res.status === 404 || res.status === 400 || res.status === 429)) {
    usedModel = fallbackModel;
    res = await callModel(fallbackModel);
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`AI gagal merespons (HTTP ${res.status})${errText ? `: ${errText.slice(0, 140)}` : ""}`);
  }

  const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const raw = json.choices?.[0]?.message?.content?.trim() ?? "";
  const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const parsed = JSON.parse(cleaned) as Omit<SeoAiStrategy, "model" | "generatedAt">;

  if (!parsed.summary || !Array.isArray(parsed.priorities)) {
    throw new Error("Format respons AI tidak lengkap.");
  }

  return {
    summary: parsed.summary,
    priorities: parsed.priorities.slice(0, 5),
    titleRewrites: Array.isArray(parsed.titleRewrites) ? parsed.titleRewrites.slice(0, 4) : [],
    contentIdeas: Array.isArray(parsed.contentIdeas) ? parsed.contentIdeas.slice(0, 4) : [],
    model: usedModel,
    generatedAt: new Date().toISOString(),
  };
}
