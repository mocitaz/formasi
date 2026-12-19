import { lokasiLabel } from "./card";
import { gajiRange, num, usiaRange } from "./format";
import { prettyJabatan, titleCase } from "./normalize";
import { extractAngkaSyarat, extractSyaratKritis, formatIpk, formatTinggiDetail } from "./syarat";
import type { Formasi } from "./types";

export type InstansiCompareStat = {
  pelamar: number | null;
  submit: number | null;
  submitPct: number | null;
  totalKuota: number;
  rasio: number | null;
  padananStatus: "resmi" | "info" | "tidak_tersedia";
  padananLabel: string | null;
  skbMode: "CAT_ONLY" | "CAT_PLUS_NON_CAT" | "STANDARD";
  skbLabel: string;
};

export type RationalVerdict = {
  winner: Formasi;
  reasons: string[];
  scoreById: Map<string, number>;
};

export function rasioTier(rasio: number | null): { label: string; badgeBg: string; badgeText: string } {
  if (rasio === null) return { label: "Belum rilis", badgeBg: "#F1F5F9", badgeText: "#64748B" };
  if (rasio <= 15) return { label: "Longgar", badgeBg: "#ECFDF5", badgeText: "#047857" };
  if (rasio <= 35) return { label: "Sedang", badgeBg: "#EFF6FF", badgeText: "#1D4ED8" };
  if (rasio <= 65) return { label: "Ketat", badgeBg: "#FFFBEB", badgeText: "#B45309" };
  return { label: "Sangat Ketat", badgeBg: "#FEF2F2", badgeText: "#DC2626" };
}

export function extractToeflSummary(f: Formasi): string {
  const joined = f.persyaratan.map((p) => p.nama).join(" ");
  const m550 = joined.match(/toefl[^.]{0,30}?(550|525|500|475|450|425|400)/i);
  if (m550) return `Wajib (min. ${m550[1]})`;
  if (/\b(toefl|ielts|toeic|sertifikat bahasa)\b/i.test(joined)) return "Wajib sertifikat bahasa";
  return "Tidak disyaratkan";
}

export function computeRationalVerdict(
  items: Formasi[],
  stats: Record<string, InstansiCompareStat>,
): RationalVerdict | null {
  if (items.length < 2) return null;

  const scoreById = new Map<string, number>();
  const reasonsById = new Map<string, string[]>();

  const maxKuota = Math.max(...items.map((f) => f.jumlah));
  const maxGaji = Math.max(...items.map((f) => f.gaji.max ?? f.gaji.min ?? 0));
  const prodiIndices = items.map((f) => (f.prodi.length > 0 ? f.jumlah / f.prodi.length : f.jumlah));
  const maxProdiIdx = Math.max(...prodiIndices);
  const rasios = items.map((f) => stats[f.instansi.slug]?.rasio ?? null);
  const validRasios = rasios.filter((r): r is number => r !== null);
  const minRasio = validRasios.length ? Math.min(...validRasios) : null;

  for (let i = 0; i < items.length; i++) {
    const f = items[i];
    const st = stats[f.instansi.slug];
    let score = 0;
    const reasons: string[] = [];

    if (f.jumlah === maxKuota && new Set(items.map((x) => x.jumlah)).size > 1) {
      score += 30;
      reasons.push(`margin lolos SKB paling lega (${num(f.jumlah * 3)} besar dari ${num(f.jumlah)} kuota)`);
    } else if (maxKuota > 0) {
      score += Math.round((f.jumlah / maxKuota) * 20);
    }

    if (st?.rasio !== null && st?.rasio !== undefined && minRasio !== null) {
      if (st.rasio === minRasio && new Set(validRasios).size > 1) {
        score += 32;
        reasons.push(`rasio instansi paling longgar (${st.rasio.toFixed(1).replace(".", ",")}× di data BKN)`);
      } else if (st.rasio > 0) {
        score += Math.round((minRasio / st.rasio) * 22);
      }
    }

    const pIdx = prodiIndices[i];
    if (pIdx === maxProdiIdx && new Set(prodiIndices).size > 1) {
      score += 22;
      reasons.push(`saingan jurusan lebih terfokus (${num(f.prodi.length)} prodi untuk ${num(f.jumlah)} kursi)`);
    } else if (maxProdiIdx > 0) {
      score += Math.round((pIdx / maxProdiIdx) * 14);
    }

    const g = f.gaji.max ?? f.gaji.min ?? 0;
    if (g > 0 && g === maxGaji && new Set(items.map((x) => x.gaji.max ?? x.gaji.min ?? 0)).size > 1) {
      score += 10;
      reasons.push("kisaran penghasilan tertinggi");
    }

    if (st?.skbMode === "CAT_ONLY") {
      score += 6;
      reasons.push("SKB 100% CAT BKN");
    }

    scoreById.set(f.id, score);
    reasonsById.set(f.id, reasons);
  }

  const sorted = [...items].sort((a, b) => (scoreById.get(b.id) ?? 0) - (scoreById.get(a.id) ?? 0));
  const winner = sorted[0];
  const reasons = reasonsById.get(winner.id) ?? [];

  return { winner, reasons, scoreById };
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function resolveLogoUrl(logo: string | null | undefined, origin: string): string {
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
const SHARED_PDF_CSS = `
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

function renderHeaderBar(updatedLabel: string | null): string {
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

function renderEditorialFooter(ctaTitle: string, pathUrl: string, leftSummary: string, rightSummary: string): string {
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

export function buildBandingkanPdfHtml(params: {
  items: Formasi[];
  stats: Record<string, InstansiCompareStat>;
  verdict: RationalVerdict | null;
  pelamarUpdatedLabel: string | null;
  origin: string;
}): string {
  const { items, stats, verdict, pelamarUpdatedLabel, origin } = params;
  const nowLabel = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  const maxKuota = Math.max(...items.map((f) => f.jumlah));
  const maxGaji = Math.max(...items.map((f) => f.gaji.max ?? f.gaji.min ?? 0));
  const validRasios = items
    .map((f) => stats[f.instansi.slug]?.rasio ?? null)
    .filter((r): r is number => r !== null);
  const minRasio = validRasios.length > 1 && new Set(validRasios).size > 1 ? Math.min(...validRasios) : null;

  const colHeaders = items
    .map((f, idx) => {
      const isWinner = verdict?.winner.id === f.id;
      const logoUrl = resolveLogoUrl(f.instansi.logo, origin);
      return `
        <th class="${isWinner ? "col-winner" : ""}">
          <div class="opt-bar">
            <span class="opt-code">OPSI 0${idx + 1}</span>
            ${isWinner ? `<span class="win-chip">★ PALING RASIONAL</span>` : ""}
          </div>
          <div class="inst-head">
            ${logoUrl ? `<img src="${esc(logoUrl)}" alt="" class="inst-logo-sm" />` : `<span class="inst-mono-sm">${esc(f.instansi.singkatan || "RI")}</span>`}
            <div>
              <div class="jab-head">${esc(prettyJabatan(f.jabatan.nama))}</div>
              <div class="ins-head">${esc(f.instansi.nama)}</div>
            </div>
          </div>
        </th>
      `;
    })
    .join("");

  const groupRow = (title: string) =>
    `<tr class="grp-row"><td colspan="${1 + items.length}">${esc(title)}</td></tr>`;

  const dataRow = (label: string, cells: string[]) => `
    <tr>
      <th class="row-lbl">${esc(label)}</th>
      ${cells
        .map((c, idx) => {
          const isWinner = verdict?.winner.id === items[idx].id;
          return `<td class="${isWinner ? "td-winner" : ""}">${c}</td>`;
        })
        .join("")}
    </tr>
  `;

  const tbodyHtml = [
    groupRow("Peluang & Persaingan"),
    dataRow(
      "Kuota & Lolos SKB",
      items.map((f) => {
        const best = items.length > 1 && new Set(items.map((x) => x.jumlah)).size > 1 && f.jumlah === maxKuota;
        return `<span class="num-big ${best ? "hl-red" : ""}">${num(f.jumlah)} kursi</span><div class="sub-txt">SKB (3×): <b>${num(f.jumlah * 3)} besar</b>${best ? ` · <span class="hl-red">Terbanyak</span>` : ""}</div>`;
      }),
    ),
    dataRow(
      "Rasio Instansi (BKN)",
      items.map((f) => {
        const st = stats[f.instansi.slug];
        if (!st || st.rasio === null || st.pelamar === null) return `<span class="muted">Belum rilis</span>`;
        const tier = rasioTier(st.rasio);
        const best = minRasio !== null && st.rasio === minRasio;
        return `
          <span class="num-big ${best ? "hl-green" : ""}">${st.rasio.toFixed(1).replace(".", ",")}×</span>
          <span class="pill" style="background:${tier.badgeBg};color:${tier.badgeText}">${esc(tier.label)}</span>
          <div class="sub-txt">${num(st.pelamar)} pelamar · ${st.submitPct?.toFixed(1).replace(".", ",") ?? "0"}% submit</div>
        `;
      }),
    ),
    dataRow(
      "Persaingan Jurusan",
      items.map((f) => {
        const ratio = f.prodi.length > 0 ? f.jumlah / f.prodi.length : f.jumlah;
        return `<b>${num(f.prodi.length)} prodi diterima</b><div class="sub-txt">${ratio >= 1 ? `${ratio.toFixed(1).replace(".", ",")} kursi / prodi` : `1 kursi dibagi ~${Math.ceil(f.prodi.length / Math.max(1, f.jumlah))} prodi`}</div>`;
      }),
    ),

    groupRow("Benefit & Penempatan"),
    dataRow(
      "Penghasilan / Bulan",
      items.map((f) => {
        const g = f.gaji.max ?? f.gaji.min ?? 0;
        const best = items.length > 1 && g > 0 && g === maxGaji && new Set(items.map((x) => x.gaji.max ?? x.gaji.min ?? 0)).size > 1;
        return `<b class="${best ? "hl-green" : ""}">${esc(gajiRange(f.gaji.min, f.gaji.max) ?? "–")}</b>${best ? `<div class="sub-txt hl-green">Gaji tertinggi</div>` : ""}`;
      }),
    ),
    dataRow(
      "Lokasi & Jenis",
      items.map(
        (f) =>
          `<b>${esc(lokasiLabel(f.lokasi.nama, f.instansi.nama))}</b><div class="sub-txt">${esc(titleCase(f.jenisFormasi))} · Usia ${esc(usiaRange(f.usia.min, f.usia.max) ?? "–")}</div>`,
      ),
    ),

    groupRow("Syarat & Kualifikasi"),
    dataRow(
      "IPK, TOEFL & Tinggi",
      items.map((f) => {
        const angka = extractAngkaSyarat(f.persyaratan, f.jenisFormasi);
        const ipk = angka.ipkMin ? `IPK ≥ ${formatIpk(angka.ipkMin)}` : "IPK: cek SE";
        const tinggi = formatTinggiDetail(angka) ?? "Tinggi: –";
        const toefl = extractToeflSummary(f);
        return `<div><b>${esc(ipk)}</b> · Bahasa: ${esc(toefl)}</div><div class="sub-txt">${esc(tinggi)}</div>`;
      }),
    ),
    dataRow(
      "Padanan & SKB",
      items.map((f) => {
        const st = stats[f.instansi.slug];
        const padText =
          st?.padananStatus === "resmi"
            ? "Ada SK Padanan Resmi"
            : st?.padananStatus === "info"
              ? "Info Padanan IG Resmi"
              : "Wajib sesuai ijazah";
        return `<div><b>${esc(padText)}</b></div><div class="sub-txt">SKB: ${esc(st?.skbLabel ?? "CAT BKN")}</div>`;
      }),
    ),
    dataRow(
      "Dokumen & Kritis",
      items.map((f) => {
        const wajib = f.persyaratan.filter((p) => p.wajib).length;
        const tags = extractSyaratKritis(f.persyaratan).slice(0, 3);
        return `<div><b>${wajib} dokumen wajib</b>${f.butuhStr ? ` · <span class="hl-red">Wajib STR</span>` : ""}</div><div class="sub-txt">${tags.length ? esc(tags.map((t) => t.label).join(", ")) : "Standar SSCASN"}</div>`;
      }),
    ),
  ].join("");

  const win = verdict?.winner ?? items[0];
  const winLogo = resolveLogoUrl(win.instansi.logo, origin);
  const heroCallout = verdict
    ? `
      <div class="hero-callout">
        <div>
          <div class="callout-kicker">Rekomendasi Rasional #1</div>
          <div class="callout-val">${num(win.jumlah)} Kuota · SKB ${num(win.jumlah * 3)}</div>
          <div class="callout-sub">${esc(prettyJabatan(win.jabatan.nama))} · ${esc(win.instansi.singkatan || win.instansi.nama)}</div>
        </div>
        ${winLogo ? `<img src="${esc(winLogo)}" alt="" class="callout-logo" />` : ""}
      </div>
    `
    : "";

  const leftSummary = verdict
    ? `<strong>Kesimpulan:</strong> ${esc(prettyJabatan(win.jabatan.nama))} (${esc(win.instansi.nama)}) paling seimbang secara data.`
    : `Total <strong>${items.length}</strong> formasi dibandingkan.`;

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Perbandingan Formasi CPNS 2026 — Portal CPNS</title>
  <style>${SHARED_PDF_CSS}</style>
</head>
<body>
  <div class="page-wrap">
    <div class="doc-header">
      ${renderHeaderBar(pelamarUpdatedLabel)}
      <div class="hero-row">
        <div>
          <h1 class="hero-title">Perbandingan ${items.length} Formasi CPNS 2026</h1>
          <p class="hero-sub">Komparasi kuota, margin lolos SKB 3×, rasio pelamar BKN, gaji, dan syarat administrasi secara berdampingan.</p>
        </div>
        ${heroCallout}
      </div>
    </div>

    <main class="doc-main">
      <table class="data-table">
        <thead>
          <tr>
            <th style="width:145px;vertical-align:bottom;">ASPEK</th>
            ${colHeaders}
          </tr>
        </thead>
        <tbody>
          ${tbodyHtml}
        </tbody>
      </table>
    </main>

    ${renderEditorialFooter(
      "Bandingkan Formasi & Simulasi CAT",
      "portalcpns.com/bandingkan",
      leftSummary,
      `Dicetak ${esc(nowLabel)} WIB`,
    )}
  </div>
</body>
</html>`;
}

export function buildTersimpanPdfHtml(params: {
  items: Formasi[];
  stats: Record<string, InstansiCompareStat>;
  metaMap?: Record<string, { pinned?: boolean; note?: string }>;
  pelamarUpdatedLabel: string | null;
  origin: string;
}): string {
  const { items, stats, metaMap = {}, pelamarUpdatedLabel, origin } = params;
  const nowLabel = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  const totalKuota = items.reduce((a, f) => a + f.jumlah, 0);
  const instansiCount = new Set(items.map((f) => f.instansi.slug)).size;

  const rowsHtml = items
    .map((f, idx) => {
      const st = stats[f.instansi.slug];
      const tier = rasioTier(st?.rasio ?? null);
      const logoUrl = resolveLogoUrl(f.instansi.logo, origin);
      const meta = metaMap[f.id];
      const isTop = idx < 3 || Boolean(meta?.pinned);
      return `
        <tr>
          <td style="width:36px;text-align:center;border-left:none;">
            <span class="rank-sq ${isTop ? "rank-top" : "rank-std"}">${idx + 1}</span>
          </td>
          <td>
            <div style="display:flex;align-items:flex-start;gap:8px;">
              ${logoUrl ? `<img src="${esc(logoUrl)}" alt="" class="inst-logo-sm" style="border:1px solid #E2E8F0;" />` : `<span class="inst-mono-sm" style="border:1px solid #E2E8F0;">${esc(f.instansi.singkatan || "RI")}</span>`}
              <div>
                <div style="font-size:11.5px;font-weight:700;color:#0F172A;line-height:1.25;">
                  ${esc(prettyJabatan(f.jabatan.nama))}
                  ${meta?.pinned ? `<span class="pin-tag">★ PRIORITAS</span>` : ""}
                </div>
                <div class="sub-txt">${esc(f.instansi.nama)} · ${esc(titleCase(f.jenisFormasi))}</div>
                ${meta?.note ? `<div class="sub-txt" style="color:#B45309;font-weight:600;">Catatan: ${esc(meta.note)}</div>` : ""}
              </div>
            </div>
          </td>
          <td style="width:165px;">
            <div style="font-weight:600;color:#0F172A;">${esc(lokasiLabel(f.lokasi.nama, f.instansi.nama))}</div>
            <div class="sub-txt">${num(f.prodi.length)} prodi diterima</div>
          </td>
          <td style="width:110px;text-align:right;">
            <div class="num-big" style="font-size:13px;">${num(f.jumlah)}</div>
            <div class="sub-txt">SKB ${num(f.jumlah * 3)} besar</div>
          </td>
          <td style="width:130px;text-align:right;">
            ${
              st && st.rasio !== null && st.pelamar !== null
                ? `<div class="num-big" style="font-size:13px;color:${tier.badgeText};">${st.rasio.toFixed(1).replace(".", ",")}×</div>
                   <div><span class="pill" style="background:${tier.badgeBg};color:${tier.badgeText};margin-left:0;">${esc(tier.label)}</span></div>`
                : `<span class="muted">Belum rilis</span>`
            }
          </td>
          <td style="width:130px;text-align:right;">
            <div style="font-weight:700;color:#0F172A;font-variant-numeric:tabular-nums;">${esc(gajiRange(f.gaji.min, f.gaji.max) ?? "–")}</div>
            <div class="sub-txt">Usia ${esc(usiaRange(f.usia.min, f.usia.max) ?? "–")}</div>
          </td>
        </tr>
      `;
    })
    .join("");

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Formasi Tersimpan CPNS 2026 — Portal CPNS</title>
  <style>${SHARED_PDF_CSS}</style>
</head>
<body>
  <div class="page-wrap">
    <div class="doc-header">
      ${renderHeaderBar(pelamarUpdatedLabel)}
      <div class="hero-row">
        <div>
          <h1 class="hero-title">Shortlist Formasi Tersimpan</h1>
          <p class="hero-sub">Rekap ${num(items.length)} kandidat formasi pilihan lintas ${num(instansiCount)} instansi lengkap dengan rasio pelamar BKN &amp; estimasi lolos SKB 3×.</p>
        </div>
        <div class="hero-callout">
          <div>
            <div class="callout-kicker">Total Kuota Kandidat</div>
            <div class="callout-val">${num(totalKuota)} Kursi</div>
            <div class="callout-sub">${num(items.length)} Formasi · SKB ~${num(totalKuota * 3)} Besar</div>
          </div>
        </div>
      </div>
    </div>

    <main class="doc-main">
      <table class="data-table">
        <thead>
          <tr>
            <th style="width:36px;text-align:center;">#</th>
            <th>FORMASI &amp; INSTANSI</th>
            <th style="width:165px;">PENEMPATAN</th>
            <th style="width:110px;text-align:right;">KUOTA</th>
            <th style="width:130px;text-align:right;">RASIO BKN</th>
            <th style="width:130px;text-align:right;">PENGHASILAN</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </main>

    ${renderEditorialFooter(
      "Cari Formasi & Tryout CAT Gratis",
      "portalcpns.com/tersimpan",
      `Total: <strong>${num(items.length)}</strong> formasi tersimpan · <strong>${num(totalKuota)}</strong> kuota · <strong>${num(instansiCount)}</strong> instansi`,
      `Dicetak ${esc(nowLabel)} WIB`,
    )}
  </div>
</body>
</html>`;
}

function openPrintIframe(html: string) {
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

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1500);
    }
  };

  const imgs = Array.from(doc.images);
  if (imgs.length === 0) {
    window.setTimeout(triggerPrint, 120);
  } else {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.setTimeout(triggerPrint, 120);
    };
    let remaining = imgs.length;
    for (const img of imgs) {
      if (img.complete) {
        remaining -= 1;
      } else {
        img.addEventListener("load", () => {
          remaining -= 1;
          if (remaining <= 0) finish();
        });
        img.addEventListener("error", () => {
          remaining -= 1;
          if (remaining <= 0) finish();
        });
      }
    }
    if (remaining <= 0) finish();
    else window.setTimeout(finish, 1200);
  }
}

export function exportBandingkanPdf(params: {
  items: Formasi[];
  stats: Record<string, InstansiCompareStat>;
  verdict: RationalVerdict | null;
  pelamarUpdatedLabel: string | null;
}) {
  if (!params.items.length || typeof window === "undefined") return;
  const html = buildBandingkanPdfHtml({ ...params, origin: window.location.origin });
  openPrintIframe(html);
}

export function exportTersimpanPdf(params: {
  items: Formasi[];
  stats: Record<string, InstansiCompareStat>;
  metaMap?: Record<string, { pinned?: boolean; note?: string }>;
  pelamarUpdatedLabel: string | null;
}) {
  if (!params.items.length || typeof window === "undefined") return;
  const html = buildTersimpanPdfHtml({ ...params, origin: window.location.origin });
  openPrintIframe(html);
}
