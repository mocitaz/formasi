import { type TryoutPdfParams, esc, CEREMONIAL_BG_PATTERN_SVG, buildVerificationSealSvg, PORTAL_DOT_LOGO_SVG } from "@/lib/pdf/tryout/shared";
import { num } from "@/lib/format";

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
