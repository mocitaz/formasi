import { num } from "@/lib/format";
import type { SafeZonePrediction } from "@/lib/tryout/predictor";
import type { AttemptRecord } from "@/lib/tryout/runtime";

export type SubTopicRow = {
  category: string;
  subTopic: string;
  total: number;
  earnedScore: number;
  maxScore: number;
  accuracyPct: number;
};

export type TryoutPdfParams = {
  attempt: AttemptRecord;
  pkgTitle: string;
  certNo: string;
  formattedDate: string;
  durationFormatted: string;
  isSkb: boolean;
  questionCount: number;
  skbScore: number;
  maxPossibleScore: number;
  skbScale100: string;
  skbWeight60: string;
  prediction: SafeZonePrediction;
  subTopicRadar: SubTopicRow[];
};

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const PORTAL_DOT_LOGO_SVG = `
<svg width="30" height="30" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="5" cy="5" r="3" fill="#475569"/>
  <circle cx="14" cy="5" r="3" fill="#475569"/>
  <circle cx="23" cy="5" r="3" fill="#475569"/>
  <circle cx="5" cy="14" r="3" fill="#475569"/>
  <circle cx="14" cy="14" r="3" fill="#475569"/>
  <circle cx="23" cy="14" r="3" fill="#475569"/>
  <circle cx="5" cy="23" r="3" fill="#DC2626"/>
  <circle cx="14" cy="23" r="3" fill="#DC2626"/>
  <circle cx="23" cy="23" r="3" fill="#475569"/>
</svg>`;

const CEREMONIAL_BG_PATTERN_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36"><path d="M18 0 L36 18 L18 36 L0 18 Z" fill="none" stroke="#94A3B8" stroke-width="0.6" opacity="0.16"/><circle cx="18" cy="18" r="5" fill="none" stroke="#C59B43" stroke-width="0.5" opacity="0.14"/></svg>`,
);

function buildVerificationSealSvg(size = 78): string {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="50" cy="50" r="46" stroke="#C59B43" stroke-width="2" stroke-dasharray="3 2.5"/>
      <circle cx="50" cy="50" r="40" fill="#FFFDF7" stroke="#C59B43" stroke-width="1.5"/>
      <circle cx="50" cy="50" r="32" stroke="#DC2626" stroke-width="0.9" opacity="0.45"/>
      <text x="50" y="38" text-anchor="middle" font-family="sans-serif" font-size="8.5" font-weight="800" fill="#9A6B16" letter-spacing="1.4">PORTAL CPNS</text>
      <text x="50" y="53" text-anchor="middle" font-family="Georgia,serif" font-size="13" font-weight="700" fill="#DC2626">CAT 2026</text>
      <line x1="28" y1="59" x2="72" y2="59" stroke="#C59B43" stroke-width="1"/>
      <text x="50" y="70" text-anchor="middle" font-family="monospace" font-size="7.2" font-weight="700" fill="#475569" letter-spacing="0.8">VERIFIED</text>
    </svg>`;
}

/**
 * TEMPLATE 1: SERTIFIKAT HASIL SIMULASI CAT — A4 LANDSCAPE (STRICT 1 PAGE)
 * Bergaya sertifikat seremonial resmi (tipografi serif terpusat, ornamen sudut navy-merah-emas,
 * pola kertas halus, tabel skor klasik bergaris emas, & segel verifikasi Portal CPNS — 100% independen).
 */
export function buildSertifikatPdfHtml(p: TryoutPdfParams): string {
  const passed = p.isSkb || p.attempt.passedPg;
  const subTitle = p.isSkb ? "SIMULASI SELEKSI KOMPETENSI BIDANG" : "SIMULASI SELEKSI KOMPETENSI DASAR";
  const statusLabel = p.isSkb
    ? "SELESAI SIMULASI SKB"
    : p.attempt.passedPg
      ? "LOLOS PASSING GRADE"
      : "BELUM PASSING GRADE";

  const scoreRowsHtml = p.isSkb
    ? `
      <tr>
        <td class="lbl">Skor SKB CAT (${p.questionCount} Soal)</td>
        <td class="sep">:</td>
        <td class="val">${num(p.skbScore)}</td>
        <td class="note">Maks ${num(p.maxPossibleScore)}</td>
      </tr>
      <tr>
        <td class="lbl">Konversi Skala 100</td>
        <td class="sep">:</td>
        <td class="val">${esc(p.skbScale100)}</td>
        <td class="note">Acuan BKN</td>
      </tr>
      <tr>
        <td class="lbl">Kontribusi Bobot 60%</td>
        <td class="sep">:</td>
        <td class="val">${esc(p.skbWeight60)}</td>
        <td class="note">Integrasi 40/60</td>
      </tr>
      <tr class="total-row">
        <td class="lbl">Durasi Pengerjaan</td>
        <td class="sep">:</td>
        <td class="val total-val">${esc(p.durationFormatted)}</td>
        <td class="note"><span class="st-pill st-ok">${esc(statusLabel)}</span></td>
      </tr>
    `
    : `
      <tr>
        <td class="lbl">Tes Wawasan Kebangsaan</td>
        <td class="sep">:</td>
        <td class="val">${p.attempt.scoreTwk}</td>
        <td class="note ${p.attempt.scoreTwk >= 65 ? "ok" : "warn"}">PG 65 · ${p.attempt.scoreTwk >= 65 ? "Memenuhi" : `Kurang ${65 - p.attempt.scoreTwk}`}</td>
      </tr>
      <tr>
        <td class="lbl">Tes Intelegensia Umum</td>
        <td class="sep">:</td>
        <td class="val">${p.attempt.scoreTiu}</td>
        <td class="note ${p.attempt.scoreTiu >= 80 ? "ok" : "warn"}">PG 80 · ${p.attempt.scoreTiu >= 80 ? "Memenuhi" : `Kurang ${80 - p.attempt.scoreTiu}`}</td>
      </tr>
      <tr>
        <td class="lbl">Tes Karakteristik Pribadi</td>
        <td class="sep">:</td>
        <td class="val">${p.attempt.scoreTkp}</td>
        <td class="note ${p.attempt.scoreTkp >= 166 ? "ok" : "warn"}">PG 166 · ${p.attempt.scoreTkp >= 166 ? "Memenuhi" : `Kurang ${166 - p.attempt.scoreTkp}`}</td>
      </tr>
      <tr class="total-row">
        <td class="lbl">Total Skor</td>
        <td class="sep">:</td>
        <td class="val total-val">${p.attempt.scoreTotal}</td>
        <td class="note"><span class="st-pill ${passed ? "st-ok" : "st-warn"}">${esc(statusLabel)}</span></td>
      </tr>
    `;

  const bgPatternSvg = CEREMONIAL_BG_PATTERN_SVG;
  const sealSvg = buildVerificationSealSvg(78);

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Sertifikat Tryout CAT — ${esc(p.attempt.userName)} — Portal CPNS</title>
  <style>
    @page { size: A4 landscape; margin: 7.5mm 9mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0F172A;
      background: #FFFFFF;
    }
    .cert-frame {
      position: relative;
      height: 188mm;
      width: 100%;
      background-color: #FCFBF8;
      background-image: url("data:image/svg+xml,${bgPatternSvg}");
      border: 2px solid #C59B43;
      padding: 18px 34px 16px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
    }
    /* Inner ceremonial hairline */
    .cert-frame::before {
      content: "";
      position: absolute;
      inset: 7px;
      border: 1px solid rgba(197, 155, 67, 0.45);
      pointer-events: none;
      z-index: 1;
    }

    /* Modern Geometric Corner Ornaments (kiri atas & kanan bawah — warna Navy, Merah Portal CPNS & Emas) */
    .corner-tl {
      position: absolute;
      top: 0;
      left: 0;
      width: 175px;
      height: 175px;
      pointer-events: none;
      z-index: 2;
    }
    .corner-br {
      position: absolute;
      bottom: 0;
      right: 0;
      width: 92px;
      height: 92px;
      pointer-events: none;
      z-index: 2;
    }

    /* Top Brand Lockup (kanan atas, rapi seperti sertifikat resmi) */
    .top-brand {
      position: relative;
      z-index: 3;
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 9px;
    }
    .tb-text { text-align: right; }
    .tb-name { font-size: 13.5px; font-weight: 800; letter-spacing: -0.02em; color: #0F172A; line-height: 1.05; }
    .tb-sub { font-size: 9px; font-weight: 600; color: #64748B; margin-top: 1px; }

    /* Centerpiece Ceremonial Content */
    .center-wrap {
      position: relative;
      z-index: 3;
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 0 36px;
      margin-top: -12px;
    }
    .cert-title {
      font-family: Georgia, "Times New Roman", Times, serif;
      font-size: 38px;
      font-weight: 700;
      letter-spacing: 0.22em;
      color: #A87C22;
      line-height: 1;
      margin: 0;
      padding-left: 0.22em;
    }
    .cert-subtitle {
      font-family: Georgia, "Times New Roman", Times, serif;
      font-size: 18px;
      font-weight: 700;
      letter-spacing: 0.09em;
      color: #0F172A;
      margin: 7px 0 0;
    }
    .cert-no {
      margin-top: 6px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.06em;
      color: #475569;
    }

    .given-lbl {
      margin-top: 18px;
      font-family: Georgia, "Times New Roman", Times, serif;
      font-size: 13px;
      color: #475569;
    }
    .recipient-name {
      margin-top: 6px;
      font-family: Georgia, "Times New Roman", Times, serif;
      font-size: 30px;
      font-weight: 700;
      letter-spacing: 0.02em;
      color: #0F172A;
      line-height: 1.12;
    }
    .gold-rule {
      width: 390px;
      height: 2.5px;
      margin: 8px auto 0;
      background: linear-gradient(90deg, rgba(197,155,67,0) 0%, #C59B43 22%, #A87C22 50%, #C59B43 78%, rgba(197,155,67,0) 100%);
      border-radius: 99px;
    }
    .exam-meta {
      margin-top: 8px;
      font-size: 11.5px;
      color: #334155;
      line-height: 1.45;
    }
    .exam-meta strong { color: #0F172A; font-weight: 700; }

    /* Classic Ceremonial Score Table */
    .score-table {
      margin: 18px auto 0;
      border-collapse: collapse;
      min-width: 470px;
      text-align: left;
    }
    .score-table td {
      padding: 4.5px 6px;
      font-size: 13px;
      vertical-align: middle;
    }
    .score-table .lbl {
      font-family: Georgia, "Times New Roman", Times, serif;
      color: #1E293B;
      padding-right: 20px;
      font-weight: 500;
    }
    .score-table .sep {
      width: 14px;
      text-align: center;
      color: #64748B;
      font-weight: 700;
    }
    .score-table .val {
      width: 64px;
      text-align: right;
      font-size: 15px;
      font-weight: 800;
      color: #0F172A;
      font-variant-numeric: tabular-nums;
      padding-right: 16px;
    }
    .score-table .note {
      font-size: 10.5px;
      font-weight: 600;
      color: #64748B;
      white-space: nowrap;
    }
    .score-table .note.ok { color: #475569; }
    .score-table .note.warn { color: #DC2626; }

    .score-table tr.total-row td {
      border-top: 1.5px solid #C59B43;
      padding-top: 8px;
      padding-bottom: 2px;
    }
    .score-table tr.total-row .lbl {
      font-weight: 700;
      color: #0F172A;
      font-size: 14px;
    }
    .score-table tr.total-row .total-val {
      font-size: 20px;
      color: #DC2626;
    }
    .st-pill {
      display: inline-block;
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.06em;
      padding: 3px 10px;
      border-radius: 999px;
    }
    .st-ok { background: #FDF8EC; color: #9A6B16; border: 1px solid #D6B25E; }
    .st-warn { background: #FEF2F2; color: #DC2626; border: 1px solid #FECACA; }

    /* Bottom Ceremonial Footer & Seal */
    .cert-bottom {
      position: relative;
      z-index: 3;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      padding: 8px 10px 4px;
      gap: 20px;
    }
    .seal-col {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .seal-meta {
      font-size: 9.5px;
      color: #64748B;
      line-height: 1.4;
      text-align: left;
    }
    .seal-meta b { color: #0F172A; display: block; font-size: 10.5px; }

    .center-disc {
      text-align: center;
      font-size: 9.5px;
      color: #64748B;
      line-height: 1.45;
      max-width: 380px;
    }
    .center-disc b { color: #334155; }

    .sign-col {
      text-align: right;
      min-width: 210px;
      padding-right: 48px;
    }
    .sign-date {
      font-family: Georgia, "Times New Roman", Times, serif;
      font-style: italic;
      font-size: 11px;
      color: #475569;
    }
    .sign-role {
      font-family: Georgia, "Times New Roman", Times, serif;
      font-size: 11.5px;
      font-weight: 700;
      color: #0F172A;
      margin-top: 2px;
    }
    .sign-line {
      width: 155px;
      height: 1px;
      background: #CBD5E1;
      margin: 18px 0 5px auto;
    }
    .sign-brand {
      font-size: 11.5px;
      font-weight: 800;
      color: #0F172A;
    }
    .sign-brand span { color: #DC2626; }
  </style>
</head>
<body>
  <div class="cert-frame">
    <!-- Ornamen Sudut Kiri Atas (Navy + Crimson + Diamond Emas) -->
    <svg class="corner-tl" viewBox="0 0 180 180" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <polygon points="0,0 135,0 0,135" fill="#0F172A"/>
      <polygon points="0,0 92,0 0,92" fill="#1E293B"/>
      <polygon points="135,0 144,0 0,144 0,135" fill="#C59B43"/>
      <polygon points="0,108 16,124 0,140" fill="#DC2626"/>
      <rect x="26" y="76" width="34" height="34" transform="rotate(45 26 76)" stroke="#C59B43" stroke-width="2.5" fill="none"/>
      <rect x="18" y="106" width="24" height="24" transform="rotate(45 18 106)" stroke="#DC2626" stroke-width="1.8" fill="none" opacity="0.8"/>
    </svg>

    <!-- Ornamen Sudut Kanan Bawah -->
    <svg class="corner-br" viewBox="0 0 150 150" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <polygon points="150,150 45,150 150,45" fill="#0F172A"/>
      <polygon points="150,150 82,150 150,82" fill="#991B1B"/>
      <polygon points="45,150 37,150 150,37 150,45" fill="#C59B43"/>
    </svg>

    <!-- Header Kanan Atas: Brand Portal CPNS -->
    <div class="top-brand">
      <div class="tb-text">
        <div class="tb-name">Portal CPNS</div>
        <div class="tb-sub">portalcpns.com · #WaktunyaCPNS</div>
      </div>
      ${PORTAL_DOT_LOGO_SVG}
    </div>

    <!-- Konten Utama Terpusat -->
    <main class="center-wrap">
      <h1 class="cert-title">SERTIFIKAT</h1>
      <div class="cert-subtitle">${esc(subTitle)}</div>
      <div class="cert-no">NO. ${esc(p.certNo)}</div>

      <div class="given-lbl">Diberikan kepada :</div>
      <div class="recipient-name">${esc(p.attempt.userName)}</div>
      <div class="gold-rule"></div>

      <div class="exam-meta">
        Tanggal Ujian: <strong>${esc(p.formattedDate)}</strong> · Jalur: <strong>${esc(p.attempt.jalurKebutuhan)}</strong> · Target: <strong>${esc(p.attempt.instansiNama ?? "Nasional")}</strong><br/>
        Paket: <strong>${esc(p.pkgTitle)}</strong> · Durasi: <strong>${esc(p.durationFormatted)}</strong>
      </div>

      <table class="score-table">
        <tbody>
          ${scoreRowsHtml}
        </tbody>
      </table>
    </main>

    <!-- Footer Seremonial + Segel Verifikasi -->
    <footer class="cert-bottom">
      <div class="seal-col">
        ${sealSvg}
        <div class="seal-meta">
          <b>Simulasi CAT Standar BKN</b>
          PermenPANRB No. 18/2026<br/>
          KepmenPANRB No. 674/2026
        </div>
      </div>

      <div class="center-disc">
        <b>Catatan Independen:</b> Sertifikat ini adalah bukti capaian latihan simulasi CAT di Portal CPNS (portalcpns.com) dan bukan sertifikat resmi yang diterbitkan oleh BKN.
      </div>

      <div class="sign-col">
        <div class="sign-date">Diterbitkan digital, ${esc(p.formattedDate)}</div>
        <div class="sign-role">Sistem Evaluasi CAT Independen</div>
        <div class="sign-line"></div>
        <div class="sign-brand">Portal<span>CPNS</span> · portalcpns.com</div>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

/**
 * TEMPLATE 2: RAPOR EVALUASI TRYOUT — A4 PORTRAIT (CEREMONIAL CERTIFICATE STANDARD)
 * Selaras 1-set dengan Sertifikat: bingkai emas ganda, pola kertas halus, ornamen sudut navy-merah-emas,
 * tipografi judul serif emas, tabel navy aksen emas, & segel verifikasi Portal CPNS.
 */
export function buildRaporTryoutPdfHtml(p: TryoutPdfParams): string {
  const passed = p.isSkb || p.attempt.passedPg;
  const subTitle = p.isSkb
    ? "HASIL SIMULASI SELEKSI KOMPETENSI BIDANG"
    : "HASIL SIMULASI SELEKSI KOMPETENSI DASAR";
  const statusLabel = p.isSkb
    ? "SELESAI SIMULASI SKB"
    : p.attempt.passedPg
      ? "LOLOS PASSING GRADE"
      : "BELUM PASSING GRADE";

  const subtesRowsHtml = p.isSkb
    ? `
      <tr>
        <td class="serif-td"><b>SKB CAT (${p.questionCount} Soal)</b></td>
        <td class="num-col"><b>${num(p.skbScore)}</b></td>
        <td class="num-col">Maks ${num(p.maxPossibleScore)}</td>
        <td class="num-col ok">Skala 100: ${esc(p.skbScale100)}</td>
      </tr>
      <tr>
        <td class="serif-td"><b>Kontribusi Nilai Akhir (Bobot 60%)</b></td>
        <td class="num-col"><b>${esc(p.skbWeight60)}</b></td>
        <td class="num-col">Maks 60.0</td>
        <td class="num-col muted">Integrasi 40% SKD + 60% SKB</td>
      </tr>
    `
    : [
        { name: "Tes Wawasan Kebangsaan (TWK)", val: p.attempt.scoreTwk, pg: 65, max: 150 },
        { name: "Tes Intelegensia Umum (TIU)", val: p.attempt.scoreTiu, pg: 80, max: 175 },
        { name: "Tes Karakteristik Pribadi (TKP)", val: p.attempt.scoreTkp, pg: 166, max: 225 },
      ]
        .map(
          (r) => `
      <tr>
        <td class="serif-td"><b>${esc(r.name)}</b></td>
        <td class="num-col"><b>${r.val}</b> <span class="muted">/ ${r.max}</span></td>
        <td class="num-col">PG ${r.pg}</td>
        <td class="num-col ${r.val >= r.pg ? "ok" : "bad"}">${r.val >= r.pg ? "Memenuhi PG" : `Kurang ${r.pg - r.val} poin`}</td>
      </tr>`,
        )
        .join("");

  const subTopicRowsHtml = p.subTopicRadar
    .slice(0, 12)
    .map(
      (item, idx) => `
      <tr>
        <td style="width:28px;text-align:center;"><span class="rk ${idx < 3 ? "rk-warn" : ""}">${idx + 1}</span></td>
        <td style="width:54px;"><b>${esc(item.category)}</b></td>
        <td>${esc(item.subTopic)}</td>
        <td class="num-col">${item.total}</td>
        <td class="num-col">${item.earnedScore}/${item.maxScore}</td>
        <td class="num-col ${item.accuracyPct >= 75 ? "ok" : item.accuracyPct >= 50 ? "amber" : "bad"}"><b>${item.accuracyPct}%</b></td>
      </tr>`,
    )
    .join("");

  const sealSvg = buildVerificationSealSvg(62);

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Rapor Evaluasi Tryout — ${esc(p.attempt.userName)} — Portal CPNS</title>
  <style>
    @page { size: A4 portrait; margin: 7.5mm 8.5mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      color: #0F172A;
      background: #FFFFFF;
      font-size: 10px;
      line-height: 1.38;
    }

    .rapor-frame {
      position: relative;
      min-height: 277mm;
      width: 100%;
      background-color: #FCFBF8;
      background-image: url("data:image/svg+xml,${CEREMONIAL_BG_PATTERN_SVG}");
      border: 2px solid #C59B43;
      padding: 18px 26px 14px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .rapor-frame::before {
      content: "";
      position: absolute;
      inset: 6px;
      border: 1px solid #DFC484;
      pointer-events: none;
      z-index: 1;
    }

    /* Ornamen Sudut Navy + Crimson + Emas (selaras Sertifikat) */
    .corner-tl {
      position: absolute;
      top: 0;
      left: 0;
      width: 112px;
      height: 112px;
      z-index: 2;
      pointer-events: none;
    }
    .corner-br {
      position: absolute;
      bottom: 0;
      right: 0;
      width: 74px;
      height: 74px;
      z-index: 2;
      pointer-events: none;
    }

    /* Header Brand Kanan Atas */
    .top-brand {
      position: relative;
      z-index: 3;
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 9px;
    }
    .tb-text { text-align: right; }
    .tb-name { font-size: 13px; font-weight: 800; letter-spacing: -0.02em; color: #0F172A; line-height: 1.1; }
    .tb-sub { font-size: 8.5px; font-weight: 600; color: #64748B; margin-top: 1px; }

    /* Judul Seremonial Terpusat */
    .title-block {
      position: relative;
      z-index: 3;
      text-align: center;
      margin-top: 8px;
      margin-bottom: 12px;
    }
    .doc-title {
      margin: 0;
      font-family: Georgia, "Times New Roman", Times, serif;
      font-size: 27px;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: #A87C22;
      line-height: 1.05;
    }
    .doc-subtitle {
      margin-top: 4px;
      font-family: Georgia, "Times New Roman", Times, serif;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.1em;
      color: #0F172A;
    }
    .doc-no {
      margin-top: 3px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #475569;
    }
    .gold-rule {
      width: 300px;
      height: 2px;
      margin: 8px auto 0;
      background: linear-gradient(90deg, rgba(197,155,67,0) 0%, #C59B43 22%, #A87C22 50%, #C59B43 78%, rgba(197,155,67,0) 100%);
      border-radius: 99px;
    }

    /* Kartu Peserta + Skor Kumulatif */
    .content-body {
      position: relative;
      z-index: 3;
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .hero-card {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
      background: rgba(255, 255, 255, 0.9);
      border: 1px solid #E5D5AE;
      border-radius: 10px;
      padding: 12px 16px;
      margin-bottom: 10px;
    }
    .given-lbl {
      font-family: Georgia, "Times New Roman", Times, serif;
      font-size: 10px;
      color: #64748B;
    }
    .recipient-name {
      font-family: Georgia, "Times New Roman", Times, serif;
      font-size: 20px;
      font-weight: 700;
      color: #0F172A;
      line-height: 1.15;
      margin-top: 2px;
    }
    .pkg-line {
      font-size: 10px;
      color: #475569;
      margin-top: 4px;
    }
    .pkg-line strong { color: #0F172A; }

    .score-callout { text-align: right; flex-shrink: 0; }
    .sc-lbl { font-size: 8.5px; font-weight: 800; letter-spacing: 0.1em; color: #8F6516; text-transform: uppercase; }
    .sc-big { font-size: 30px; font-weight: 800; letter-spacing: -0.03em; color: #DC2626; line-height: 1.05; margin-top: 2px; font-variant-numeric: tabular-nums; }
    .sc-stat { margin-top: 4px; }
    .sc-pill {
      display: inline-block;
      font-size: 8.5px;
      font-weight: 800;
      letter-spacing: 0.06em;
      padding: 2.5px 9px;
      border-radius: 999px;
    }
    .sc-pill-ok { background: #FDF8EC; color: #9A6B16; border: 1px solid #D6B25E; }
    .sc-pill-bad { background: #FEF2F2; color: #DC2626; border: 1px solid #FECACA; }

    .meta-strip {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      background: rgba(255, 255, 255, 0.85);
      border: 1px solid #E5D5AE;
      border-radius: 8px;
      padding: 8px 12px;
      margin-bottom: 10px;
      font-size: 9px;
      color: #64748B;
    }
    .meta-strip b { display: block; color: #0F172A; font-size: 10px; margin-top: 1.5px; }

    .sec-title {
      font-family: Georgia, "Times New Roman", Times, serif;
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #8F6516;
      margin: 10px 0 5px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .sec-title::after {
      content: "";
      flex: 1;
      height: 1px;
      background: linear-gradient(90deg, #DFC484 0%, rgba(223,196,132,0) 100%);
    }

    table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      border: 1px solid #DFC484;
      border-radius: 8px;
      overflow: hidden;
      background: rgba(255, 255, 255, 0.92);
    }
    thead { display: table-header-group; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    thead th {
      background: #0F172A;
      color: #FFFFFF;
      padding: 6.5px 10px;
      text-align: left;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.06em;
      border-bottom: 2px solid #C59B43;
    }
    tbody td {
      padding: 6px 10px;
      border-top: 1px solid #F1ECE1;
      vertical-align: middle;
    }
    .serif-td {
      font-family: Georgia, "Times New Roman", Times, serif;
      font-size: 10.5px;
    }
    .num-col { text-align: right; font-variant-numeric: tabular-nums; }
    .ok { color: #0F172A; font-weight: 700; }
    .bad { color: #DC2626; font-weight: 700; }
    .amber { color: #9A6B16; font-weight: 700; }
    .muted { color: #64748B; }

    .rk {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 18px;
      height: 18px;
      border-radius: 4px;
      background: #F5F1E6;
      color: #475569;
      font-size: 9px;
      font-weight: 800;
    }
    .rk-warn { background: #FEF2F2; color: #DC2626; border: 1px solid #FECACA; }

    .pred-box {
      border: 1px solid #E5D5AE;
      border-radius: 8px;
      padding: 9px 13px;
      background: rgba(255, 255, 255, 0.9);
      font-size: 10px;
      color: #334155;
      line-height: 1.45;
    }
    .pred-box b { color: #0F172A; }

    /* Footer Seremonial + Segel (selaras Sertifikat) */
    .rapor-bottom {
      position: relative;
      z-index: 3;
      margin-top: auto;
      padding-top: 12px;
      border-top: 1px solid #E5D5AE;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 14px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .seal-col {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .seal-meta {
      font-size: 8.5px;
      color: #64748B;
      line-height: 1.38;
      text-align: left;
    }
    .seal-meta b { color: #0F172A; display: block; font-size: 9.5px; white-space: nowrap; }

    .center-disc {
      text-align: center;
      font-size: 8.5px;
      color: #64748B;
      line-height: 1.4;
      max-width: 245px;
    }
    .center-disc b { color: #334155; }

    .sign-col {
      text-align: right;
      min-width: 175px;
      padding-right: 40px;
    }
    .sign-date {
      font-family: Georgia, "Times New Roman", Times, serif;
      font-style: italic;
      font-size: 9.5px;
      color: #475569;
    }
    .sign-role {
      font-family: Georgia, "Times New Roman", Times, serif;
      font-size: 10px;
      font-weight: 700;
      color: #0F172A;
      margin-top: 2px;
      white-space: nowrap;
    }
    .sign-line {
      width: 135px;
      height: 1px;
      background: #CBD5E1;
      margin: 14px 0 4px auto;
    }
    .sign-brand {
      font-size: 10.5px;
      font-weight: 800;
      color: #0F172A;
    }
    .sign-brand span { color: #DC2626; }
  </style>
</head>
<body>
  <div class="rapor-frame">
    <!-- Ornamen Sudut Kiri Atas -->
    <svg class="corner-tl" viewBox="0 0 180 180" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <polygon points="0,0 135,0 0,135" fill="#0F172A"/>
      <polygon points="0,0 92,0 0,92" fill="#1E293B"/>
      <polygon points="135,0 144,0 0,144 0,135" fill="#C59B43"/>
      <polygon points="0,108 16,124 0,140" fill="#DC2626"/>
      <rect x="26" y="76" width="34" height="34" transform="rotate(45 26 76)" stroke="#C59B43" stroke-width="2.5" fill="none"/>
      <rect x="18" y="106" width="24" height="24" transform="rotate(45 18 106)" stroke="#DC2626" stroke-width="1.8" fill="none" opacity="0.8"/>
    </svg>

    <!-- Ornamen Sudut Kanan Bawah -->
    <svg class="corner-br" viewBox="0 0 150 150" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <polygon points="150,150 45,150 150,45" fill="#0F172A"/>
      <polygon points="150,150 82,150 150,82" fill="#991B1B"/>
      <polygon points="45,150 37,150 150,37 150,45" fill="#C59B43"/>
    </svg>

    <!-- Brand Kanan Atas -->
    <header class="top-brand">
      <div class="tb-text">
        <div class="tb-name">Portal CPNS</div>
        <div class="tb-sub">portalcpns.com · #WaktunyaCPNS</div>
      </div>
      ${PORTAL_DOT_LOGO_SVG}
    </header>

    <!-- Judul Seremonial -->
    <div class="title-block">
      <h1 class="doc-title">RAPOR EVALUASI</h1>
      <div class="doc-subtitle">${esc(subTitle)}</div>
      <div class="doc-no">NO. ${esc(p.certNo)}</div>
      <div class="gold-rule"></div>
    </div>

    <main class="content-body">
      <!-- Identitas Peserta & Skor Utama -->
      <div class="hero-card">
        <div>
          <div class="given-lbl">Peserta Simulasi CAT :</div>
          <div class="recipient-name">${esc(p.attempt.userName)}</div>
          <div class="pkg-line"><strong>${esc(p.pkgTitle)}</strong> · ${esc(p.attempt.userEmail)}</div>
        </div>
        <div class="score-callout">
          <div class="sc-lbl">Skor Kumulatif</div>
          <div class="sc-big">${p.attempt.scoreTotal}</div>
          <div class="sc-stat"><span class="sc-pill ${passed ? "sc-pill-ok" : "sc-pill-bad"}">${esc(statusLabel)}</span></div>
        </div>
      </div>

      <div class="meta-strip">
        <div>Instansi Target<b>${esc(p.attempt.instansiNama ?? "Nasional")}</b></div>
        <div>Jalur Kebutuhan<b>${esc(p.attempt.jalurKebutuhan)}</b></div>
        <div>Durasi Ujian<b>${esc(p.durationFormatted)}</b></div>
        <div>Jumlah Butir<b>${p.questionCount} soal</b></div>
      </div>

      <div class="sec-title">1. Ringkasan Skor per Subtes</div>
      <table>
        <thead>
          <tr>
            <th>SUBTES</th>
            <th class="num-col">SKOR</th>
            <th class="num-col">AMBANG BATAS</th>
            <th class="num-col">STATUS</th>
          </tr>
        </thead>
        <tbody>${subtesRowsHtml}</tbody>
      </table>

      ${
        !p.isSkb
          ? `
      <div class="sec-title">2. Prediksi Daya Saing Top 3× Kuota (${esc(p.prediction.instansiNama)})</div>
      <div class="pred-box">
        <div>${esc(p.prediction.summary)}</div>
        <div style="margin-top:4px;">Proyeksi Skala 550: <b>${p.prediction.projectedSkd550}</b> · Target Aman Top 3×: <b>${p.prediction.safeScoreMin}–${p.prediction.safeScoreMax}</b></div>
      </div>`
          : ""
      }

      ${
        p.subTopicRadar.length > 0
          ? `
      <div class="sec-title">${p.isSkb ? "2." : "3."} Prioritas Evaluasi Subtopik (Terlemah ke Terkuat)</div>
      <table>
        <thead>
          <tr>
            <th style="width:28px;text-align:center;">#</th>
            <th style="width:54px;">KATEGORI</th>
            <th>SUBTOPIK</th>
            <th class="num-col">SOAL</th>
            <th class="num-col">SKOR</th>
            <th class="num-col">AKURASI</th>
          </tr>
        </thead>
        <tbody>${subTopicRowsHtml}</tbody>
      </table>`
          : ""
      }
    </main>

    <!-- Footer Seremonial + Segel Verifikasi -->
    <footer class="rapor-bottom">
      <div class="seal-col">
        ${sealSvg}
        <div class="seal-meta">
          <b>Simulasi CAT Standar BKN</b>
          PermenPANRB No. 18/2026<br/>
          KepmenPANRB No. 674/2026
        </div>
      </div>

      <div class="center-disc">
        <b>Catatan Independen:</b> Rapor ini adalah hasil evaluasi latihan simulasi CAT di Portal CPNS (portalcpns.com) dan bukan dokumen resmi yang diterbitkan BKN.
      </div>

      <div class="sign-col">
        <div class="sign-date">Diterbitkan digital, ${esc(p.formattedDate)}</div>
        <div class="sign-role">Sistem Evaluasi CAT Independen</div>
        <div class="sign-line"></div>
        <div class="sign-brand">Portal<span>CPNS</span> · portalcpns.com</div>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

function printHtmlViaIframe(html: string) {
  if (typeof window === "undefined") return;
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();

  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1500);
    }
  }, 120);
}

export function exportSertifikatPdf(p: TryoutPdfParams) {
  printHtmlViaIframe(buildSertifikatPdfHtml(p));
}

export function exportRaporTryoutPdf(p: TryoutPdfParams) {
  printHtmlViaIframe(buildRaporTryoutPdfHtml(p));
}
