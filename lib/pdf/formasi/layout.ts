export function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function resolveLogoUrl(logo: string | null | undefined, origin: string): string {
  if (!logo) return "";
  if (logo.startsWith("http") || logo.startsWith("data:")) return logo;
  return `${origin}${logo}`;
}

/** Logo 3×3 titik khas Portal CPNS (sama persis dengan template IG/Threads). */
const PORTAL_DOT_LOGO_SVG = `
<svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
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

/** Shared CSS bergaya editorial IG/Threads Portal CPNS (putih bersih, header brand 3×3, tabel solid dark-slate, footer diagonal merah). */
export const SHARED_PDF_CSS = `
  @page { size: A4 landscape; margin: 7.5mm 9.5mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  html, body {
    margin: 0;
    padding: 0;
    height: 100%;
    font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
    color: #0F172A;
    background: #FFFFFF;
    font-size: 10.5px;
    line-height: 1.35;
  }
  .page-wrap {
    display: flex;
    flex-direction: column;
    min-height: 193mm;
    background: #FFFFFF;
  }
  .doc-header { flex-shrink: 0; }
  .doc-main { flex: 1 0 auto; }
  .doc-footer {
    flex-shrink: 0;
    margin-top: auto;
    padding-top: 12px;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .data-table thead { display: table-header-group; }
  .data-table tr { break-inside: avoid; page-break-inside: avoid; }

  /* 1. Top Brand Bar (persis header IG/Threads Portal CPNS) */
  .brand-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 7px;
    border-bottom: 1px solid #E2E8F0;
  }
  .brand-left { display: flex; align-items: center; gap: 10px; }
  .brand-name { font-size: 15px; font-weight: 800; letter-spacing: -0.025em; color: #0F172A; line-height: 1.1; }
  .brand-sub { font-size: 10px; color: #64748B; font-weight: 500; margin-top: 2px; }
  .brand-right {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 10px;
    font-weight: 600;
    color: #334155;
    background: #F8FAFC;
    border: 1px solid #E2E8F0;
    border-radius: 999px;
    padding: 5px 12px;
  }
  .brand-right .dot { width: 6px; height: 6px; border-radius: 999px; background: #DC2626; display: inline-block; }

  /* 2. Editorial Title + Right Hero Callout */
  .hero-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 16px;
    margin: 8px 0 8px;
  }
  .hero-title { font-size: 20px; font-weight: 800; letter-spacing: -0.03em; color: #0F172A; line-height: 1.12; margin: 0; }
  .hero-sub { font-size: 11px; color: #64748B; margin: 4px 0 0; }
  .hero-callout {
    display: flex;
    align-items: center;
    gap: 10px;
    text-align: right;
    flex-shrink: 0;
  }
  .callout-kicker { font-size: 9px; font-weight: 800; letter-spacing: 0.1em; color: #64748B; text-transform: uppercase; }
  .callout-val { font-size: 18px; font-weight: 800; letter-spacing: -0.03em; color: #DC2626; line-height: 1.1; margin-top: 1px; }
  .callout-sub { font-size: 10px; font-weight: 600; color: #334155; margin-top: 1px; max-width: 240px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .callout-logo {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    border: 1px solid #E2E8F0;
    background: #FFFFFF;
    padding: 4px;
    object-fit: contain;
    flex-shrink: 0;
  }

  /* 3. Clean Swiss Data Table (solid dark slate header seperti IG/Threads) */
  .data-table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    border: 1px solid #E2E8F0;
    border-radius: 12px;
    overflow: hidden;
  }
  .data-table thead th {
    background: #18181B;
    color: #FFFFFF;
    padding: 7px 10px;
    text-align: left;
    vertical-align: top;
    font-size: 9.5px;
    font-weight: 700;
    letter-spacing: 0.06em;
  }
  .data-table thead th + th { border-left: 1px solid rgba(255,255,255,0.1); }
  .data-table thead th.col-winner { background: #271316; }

  .opt-bar { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 5px; }
  .opt-code { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 9px; font-weight: 700; color: #A1A1AA; letter-spacing: 0.1em; }
  .win-chip { background: #DC2626; color: #FFFFFF; font-size: 8.5px; font-weight: 800; padding: 2px 7px; border-radius: 999px; letter-spacing: 0.03em; }

  .inst-head { display: flex; align-items: flex-start; gap: 8px; }
  .inst-logo-sm { width: 28px; height: 28px; object-fit: contain; border-radius: 7px; background: #FFFFFF; padding: 2px; flex-shrink: 0; }
  .inst-mono-sm { width: 28px; height: 28px; border-radius: 7px; background: #FFFFFF; color: #0F172A; font-size: 9px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .jab-head { font-size: 12px; font-weight: 700; color: #FFFFFF; line-height: 1.25; letter-spacing: -0.01em; }
  .ins-head { font-size: 9.5px; color: #CBD5E1; font-weight: 500; margin-top: 2px; }

  .data-table tbody tr.grp-row td {
    background: #F8FAFC;
    color: #64748B;
    font-size: 8.5px;
    font-weight: 800;
    letter-spacing: 0.11em;
    text-transform: uppercase;
    padding: 4px 10px;
    border-top: 1px solid #E2E8F0;
  }
  .data-table tbody th.row-lbl {
    width: 140px;
    background: #FFFFFF;
    padding: 5.5px 10px;
    text-align: left;
    vertical-align: top;
    font-size: 9.5px;
    font-weight: 700;
    color: #475569;
    border-top: 1px solid #F1F5F9;
  }
  .data-table tbody td {
    padding: 5.5px 10px;
    vertical-align: top;
    border-top: 1px solid #F1F5F9;
    border-left: 1px solid #F1F5F9;
    background: #FFFFFF;
  }
  .data-table tbody td.td-winner { background: #FFFDFD; }

  .num-big { font-size: 14px; font-weight: 800; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
  .sub-txt { font-size: 9.5px; color: #64748B; margin-top: 2px; font-variant-numeric: tabular-nums; }
  .muted { color: #94A3B8; }
  .hl-red { color: #DC2626; }
  .hl-green { color: #047857; }
  .pill { display: inline-block; font-size: 9px; font-weight: 700; padding: 1px 6px; border-radius: 999px; margin-left: 4px; vertical-align: middle; }
  .rank-sq {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border-radius: 6px;
    font-size: 10.5px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
  .rank-top { background: #DC2626; color: #FFFFFF; }
  .rank-std { background: #F1F5F9; color: #475569; }
  .pin-tag { display: inline-block; background: #FEF3C7; color: #92400E; font-size: 8.5px; font-weight: 800; padding: 1px 6px; border-radius: 999px; margin-left: 4px; }

  /* 4. Signature Diagonal Crimson Footer (persis footer IG/Threads Portal CPNS) */
  .summary-strip {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 9.5px;
    color: #64748B;
    margin-top: 9px;
    padding: 0 2px;
  }
  .editorial-footer {
    margin-top: 8px;
    position: relative;
    display: flex;
    justify-content: space-between;
    align-items: stretch;
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid #E2E8F0;
    background: #FFFFFF;
    min-height: 54px;
  }
  .footer-left {
    padding: 10px 16px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    background: #FFFFFF;
    z-index: 2;
  }
  .footer-hashtag { font-size: 14px; font-weight: 800; letter-spacing: -0.02em; color: #0F172A; }
  .footer-links { font-size: 10px; font-weight: 600; color: #475569; margin-top: 2px; }
  .footer-links span { color: #DC2626; font-weight: 700; }

  .footer-right {
    position: relative;
    flex: 1;
    max-width: 62%;
    background: linear-gradient(105deg, #991B1B 0%, #DC2626 60%, #B91C1C 100%);
    color: #FFFFFF;
    padding: 10px 18px 10px 38px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-end;
    text-align: right;
    clip-path: polygon(28px 0, 100% 0, 100% 100%, 0 100%);
  }
  .footer-cta { font-size: 12.5px; font-weight: 800; letter-spacing: -0.015em; color: #FFFFFF; }
  .footer-url { font-size: 10px; color: #FEE2E2; margin-top: 1px; font-weight: 600; }
  .footer-disc { font-size: 8.5px; color: rgba(255,255,255,0.78); margin-top: 2px; }
`;

export function renderHeaderBar(updatedLabel: string | null): string {
  return `
    <div class="brand-bar">
      <div class="brand-left">
        ${PORTAL_DOT_LOGO_SVG}
        <div>
          <div class="brand-name">Portal CPNS</div>
          <div class="brand-sub">Formasi &amp; Simulasi CAT 2026</div>
        </div>
      </div>
      <div class="brand-right">
        <span class="dot"></span>
        <span>Data Resmi BKN · ${esc(updatedLabel ?? "CPNS 2026")}</span>
      </div>
    </div>
  `;
}

export function renderEditorialFooter(ctaTitle: string, pathUrl: string, leftSummary: string, rightSummary: string): string {
  return `
    <div class="doc-footer">
      <div class="summary-strip" style="margin-top:0;">
        <div>${leftSummary}</div>
        <div>${rightSummary}</div>
      </div>
      <footer class="editorial-footer">
        <div class="footer-left">
          <div class="footer-hashtag">#WaktunyaCPNS</div>
          <div class="footer-links"><span>portalcpns.com</span> · @dariportalcpns</div>
        </div>
        <div class="footer-right">
          <div class="footer-cta">${esc(ctaTitle)}</div>
          <div class="footer-url">Buka lengkap di ${esc(pathUrl)}</div>
          <div class="footer-disc">Platform independen persiapan seleksi CPNS 2026 · Pendaftaran resmi hanya di sscasn.bkn.go.id</div>
        </div>
      </footer>
    </div>
  `;
}
