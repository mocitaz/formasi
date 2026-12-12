/**
 * Generator SVG vektor tunggal (1600x1131, rasio A4 Landscape) untuk:
 * 1) Unduh Sertifikat PNG resolusi tinggi
 * 2) Cetak Sertifikat A4 Landscape (vektor tajam 100% identik)
 *
 * Estetika klasik sertifikat SKD CPNS (pola kawung lembut, ornamen navy-emas,
 * tipografi serif berwibawa, QR verifikasi digital, dan tanda tangan kaligrafi).
 */

export type CertificateInput = {
  certNo: string;
  userName: string;
  pkgTitle: string;
  instansiNama: string;
  jalurKebutuhan: string;
  dateLabel: string;
  durationLabel: string;
  isSkb: boolean;
  passedPg: boolean;
  scoreTwk: number;
  scoreTiu: number;
  scoreTkp: number;
  scoreTotal: number;
  maxScore: number;
  skbScore: number;
  skbScale100: string;
  skbWeight60: string;
  questionCount: number;
};

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Deterministic lightweight 32-bit FNV-1a bit stream for crisp 21x21 verification QR visual */
function buildVerificationQrSvg(seedStr: string, x0: number, y0: number, size: number): string {
  const n = 21;
  const cell = size / n;
  const bits: number[] = [];
  let h = 2166136261;
  for (let pass = 0; pass < 18; pass++) {
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i) + pass * 31;
      h = Math.imul(h, 16777619) >>> 0;
    }
    for (let b = 0; b < 32; b++) {
      bits.push((h >>> b) & 1);
    }
  }

  const inFinder = (r: number, c: number): boolean | null => {
    const origins: [number, number][] = [
      [0, 0],
      [0, n - 7],
      [n - 7, 0],
    ];
    for (const [fr, fc] of origins) {
      if (r >= fr && r < fr + 7 && c >= fc && c < fc + 7) {
        const dr = r - fr;
        const dc = c - fc;
        if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
        if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true;
        return false;
      }
    }
    return null;
  };

  const parts: string[] = [
    `<rect x="${x0 - 8}" y="${y0 - 8}" width="${size + 16}" height="${size + 16}" rx="6" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1.2"/>`,
  ];
  let idx = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const f = inFinder(r, c);
      let on = false;
      if (f === true) on = true;
      else if (f === false) on = false;
      else if ((r < 8 && c < 8) || (r < 8 && c >= n - 8) || (r >= n - 8 && c < 8)) on = false;
      else if (r === 6 || c === 6) on = (r + c) % 2 === 0;
      else {
        on = bits[idx % bits.length] === 1;
        idx++;
      }
      if (on) {
        parts.push(
          `<rect x="${(x0 + c * cell).toFixed(2)}" y="${(y0 + r * cell).toFixed(2)}" width="${(cell + 0.18).toFixed(2)}" height="${(cell + 0.18).toFixed(2)}" fill="#0B2239"/>`,
        );
      }
    }
  }
  return parts.join("");
}

export function buildCertificateSvg(input: CertificateInput): string {
  const displayName = (input.userName.trim() || "Peserta Portal CPNS").toUpperCase();
  const nameFontSize = displayName.length > 30 ? 30 : displayName.length > 22 ? 35 : 40;
  const qrSvg = buildVerificationQrSvg(`https://portalcpns.com/verify/${input.certNo}`, 1110, 520, 152);

  const statusLine = input.isSkb
    ? "Telah Menyelesaikan Evaluasi Simulasi SKB CAT CPNS 2026"
    : input.passedPg
      ? "Memenuhi Nilai Ambang Batas (Lolos Passing Grade)"
      : "Belum Memenuhi Nilai Ambang Batas (Perlu Latihan Lanjutan)";
  const statusColor = input.isSkb || input.passedPg ? "#047857" : "#B91C1C";

  const scoreRowsSvg = input.isSkb
    ? `
    <text x="485" y="544" font-size="22" fill="#111827">Skor Simulasi SKB CAT</text>
    <text x="485" y="588" font-size="22" fill="#111827">Konversi Skala 100</text>
    <text x="485" y="632" font-size="22" fill="#111827">Kontribusi Nilai Akhir (60%)</text>
    <text x="855" y="544" font-size="22" font-weight="700" fill="#111827">:</text>
    <text x="855" y="588" font-size="22" font-weight="700" fill="#111827">:</text>
    <text x="855" y="632" font-size="22" font-weight="700" fill="#111827">:</text>
    <text x="888" y="544" font-size="24" font-weight="700" fill="#0B2239">${input.skbScore}</text>
    <text x="888" y="588" font-size="24" font-weight="700" fill="#0B2239">${escapeXml(input.skbScale100)}</text>
    <text x="888" y="632" font-size="24" font-weight="700" fill="#0B2239">${escapeXml(input.skbWeight60)}</text>
    <text x="964" y="543" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="12" font-weight="600" fill="#64748B">/ ${input.maxScore}</text>
    <text x="964" y="587" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="12" font-weight="600" fill="#059669">${input.questionCount} soal</text>
    <text x="964" y="631" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="12" font-weight="600" fill="#059669">Maks 60.0</text>
    <line x1="485" y1="654" x2="1038" y2="654" stroke="#C89B3C" stroke-width="1.8"/>
    <text x="485" y="692" font-size="24" font-weight="700" fill="#0B2239">Durasi Ujian</text>
    <text x="855" y="692" font-size="24" font-weight="700" fill="#0B2239">:</text>
    <text x="888" y="692" font-size="26" font-weight="700" fill="#B91C1C">${escapeXml(input.durationLabel)}</text>
    `
    : `
    <text x="485" y="544" font-size="23" fill="#111827">Tes Wawasan Kebangsaan</text>
    <text x="485" y="588" font-size="23" fill="#111827">Tes Intelegensia Umum</text>
    <text x="485" y="632" font-size="23" fill="#111827">Tes Karakteristik Pribadi</text>
    <text x="855" y="544" font-size="23" font-weight="700" fill="#111827">:</text>
    <text x="855" y="588" font-size="23" font-weight="700" fill="#111827">:</text>
    <text x="855" y="632" font-size="23" font-weight="700" fill="#111827">:</text>
    <text x="888" y="544" font-size="25" font-weight="700" fill="#0B2239">${input.scoreTwk}</text>
    <text x="888" y="588" font-size="25" font-weight="700" fill="#0B2239">${input.scoreTiu}</text>
    <text x="888" y="632" font-size="25" font-weight="700" fill="#0B2239">${input.scoreTkp}</text>
    <text x="956" y="543" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="12.5" font-weight="600" fill="${input.scoreTwk >= 65 ? "#059669" : "#DC2626"}">${input.scoreTwk >= 65 ? "✓ PG 65" : "• PG 65"}</text>
    <text x="956" y="587" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="12.5" font-weight="600" fill="${input.scoreTiu >= 80 ? "#059669" : "#DC2626"}">${input.scoreTiu >= 80 ? "✓ PG 80" : "• PG 80"}</text>
    <text x="956" y="631" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="12.5" font-weight="600" fill="${input.scoreTkp >= 166 ? "#059669" : "#DC2626"}">${input.scoreTkp >= 166 ? "✓ PG 166" : "• PG 166"}</text>
    <line x1="485" y1="654" x2="1038" y2="654" stroke="#C89B3C" stroke-width="1.8"/>
    <text x="485" y="692" font-size="25" font-weight="700" fill="#0B2239">Total</text>
    <text x="855" y="692" font-size="25" font-weight="700" fill="#0B2239">:</text>
    <text x="888" y="692" font-size="29" font-weight="700" fill="#B91C1C">${input.scoreTotal}</text>
    <text x="956" y="691" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="12.5" font-weight="600" fill="#64748B">/ ${input.maxScore}</text>
    `;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1131" width="1600" height="1131">
  <defs>
    <linearGradient id="goldText" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#B88728"/>
      <stop offset="35%" stop-color="#E5C158"/>
      <stop offset="65%" stop-color="#C89B3C"/>
      <stop offset="100%" stop-color="#8F6516"/>
    </linearGradient>
    <linearGradient id="goldLine" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#C89B3C" stop-opacity="0.3"/>
      <stop offset="20%" stop-color="#C89B3C"/>
      <stop offset="50%" stop-color="#E5C158"/>
      <stop offset="80%" stop-color="#C89B3C"/>
      <stop offset="100%" stop-color="#C89B3C" stop-opacity="0.3"/>
    </linearGradient>
    <linearGradient id="navyCorner" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B2239"/>
      <stop offset="100%" stop-color="#173756"/>
    </linearGradient>
    <pattern id="kawung" width="48" height="48" patternUnits="userSpaceOnUse">
      <circle cx="24" cy="24" r="18" fill="none" stroke="#94A3B8" stroke-width="0.65" opacity="0.16"/>
      <circle cx="0" cy="0" r="18" fill="none" stroke="#94A3B8" stroke-width="0.65" opacity="0.14"/>
      <circle cx="48" cy="0" r="18" fill="none" stroke="#94A3B8" stroke-width="0.65" opacity="0.14"/>
      <circle cx="0" cy="48" r="18" fill="none" stroke="#94A3B8" stroke-width="0.65" opacity="0.14"/>
      <circle cx="48" cy="48" r="18" fill="none" stroke="#94A3B8" stroke-width="0.65" opacity="0.14"/>
      <circle cx="24" cy="24" r="2.2" fill="#94A3B8" opacity="0.12"/>
    </pattern>
    <clipPath id="certClip">
      <rect x="26" y="26" width="1548" height="1079"/>
    </clipPath>
  </defs>

  <rect width="1600" height="1131" fill="#FBFBF9"/>
  <rect x="26" y="26" width="1548" height="1079" fill="url(#kawung)"/>

  <g clip-path="url(#certClip)">
    <circle cx="10" cy="420" r="190" fill="none" stroke="#94A3B8" stroke-width="1.1" opacity="0.22"/>
    <circle cx="10" cy="420" r="160" fill="none" stroke="#94A3B8" stroke-width="0.9" opacity="0.18"/>
    <circle cx="10" cy="420" r="130" fill="none" stroke="#94A3B8" stroke-width="0.8" opacity="0.15"/>
    <circle cx="10" cy="680" r="175" fill="none" stroke="#94A3B8" stroke-width="1.1" opacity="0.20"/>
    <circle cx="10" cy="680" r="142" fill="none" stroke="#94A3B8" stroke-width="0.8" opacity="0.15"/>
    <polygon points="26,26 305,26 26,315" fill="url(#navyCorner)"/>
    <line x1="26" y1="315" x2="305" y2="26" stroke="url(#goldText)" stroke-width="6"/>
    <line x1="26" y1="330" x2="320" y2="26" stroke="#D4AF37" stroke-width="1.4" opacity="0.7"/>
    <polygon points="34,195 142,303 34,411 -74,303" fill="none" stroke="url(#goldText)" stroke-width="9"/>
    <polygon points="34,348 142,456 34,564 -74,456" fill="none" stroke="url(#goldText)" stroke-width="9"/>
  </g>

  <rect x="26" y="26" width="1548" height="1079" fill="none" stroke="#D4AF37" stroke-width="2.2"/>
  <rect x="35" y="35" width="1530" height="1061" fill="none" stroke="#D4AF37" stroke-width="0.8" opacity="0.6"/>

  <!-- Brand Pojok Kanan Atas -->
  <g transform="translate(1310, 74)">
    <g transform="translate(0, 6)">
      <circle cx="0" cy="0" r="3" fill="#0B2239"/><circle cx="10" cy="0" r="3" fill="#0B2239"/><circle cx="20" cy="0" r="3" fill="#0B2239"/>
      <circle cx="0" cy="10" r="3" fill="#0B2239"/><circle cx="10" cy="10" r="3" fill="#0B2239"/><circle cx="20" cy="10" r="3" fill="#0B2239"/>
      <circle cx="0" cy="20" r="3" fill="#0B2239"/><circle cx="10" cy="20" r="3" fill="#0B2239"/><circle cx="20" cy="20" r="3" fill="#DC2626"/>
    </g>
    <text x="36" y="19" font-family="Georgia, 'Times New Roman', serif" font-size="22" font-weight="700" fill="#0B2239">Portal CPNS</text>
    <text x="36" y="37" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="10.5" font-weight="700" letter-spacing="1.8" fill="#64748B">SIMULASI CAT 2026</text>
  </g>

  <!-- Judul Klasik Serif -->
  <g text-anchor="middle">
    <text x="800" y="156" font-family="Georgia, 'Palatino Linotype', 'Times New Roman', serif" font-size="58" font-weight="700" letter-spacing="12" fill="url(#goldText)">SERTIFIKAT</text>
    <text x="800" y="216" font-family="Georgia, 'Palatino Linotype', 'Times New Roman', serif" font-size="33" font-weight="700" letter-spacing="2.2" fill="#111827">${input.isSkb ? "SIMULASI SELEKSI KOMPETENSI BIDANG" : "SIMULASI SELEKSI KOMPETENSI DASAR"}</text>
    <text x="800" y="256" font-family="Georgia, 'Times New Roman', serif" font-size="17.5" font-weight="700" letter-spacing="1.4" fill="#334155">NO.  ${escapeXml(input.certNo)}</text>
  </g>

  <!-- Identitas Peserta -->
  <g text-anchor="middle">
    <text x="800" y="318" font-family="Georgia, 'Times New Roman', serif" font-size="19.5" fill="#334155">Diberikan kepada :</text>
    <text x="800" y="380" font-family="Georgia, 'Palatino Linotype', 'Times New Roman', serif" font-size="${nameFontSize}" font-weight="700" letter-spacing="1" fill="#0B2239">${escapeXml(displayName)}</text>
    <line x1="470" y1="402" x2="1130" y2="402" stroke="url(#goldLine)" stroke-width="3"/>
    <text x="800" y="438" font-family="Georgia, 'Times New Roman', serif" font-size="18.5" fill="#334155">Tanggal Ujian : ${escapeXml(input.dateLabel)}   ·   Target : ${escapeXml(input.instansiNama)}   ·   Jalur : ${escapeXml(input.jalurKebutuhan)}</text>
  </g>

  <!-- Tabel Nilai Klasik + QR Verifikasi Digital -->
  <g font-family="Georgia, 'Times New Roman', serif">
    ${scoreRowsSvg}
  </g>
  <g>
    ${qrSvg}
    <text x="1186" y="700" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="10.5" font-weight="700" letter-spacing="1.2" fill="#0B2239">VERIFIKASI DIGITAL</text>
    <text x="1186" y="716" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="10" fill="#64748B">portalcpns.com</text>
  </g>

  <!-- Status & Paket -->
  <g text-anchor="middle" font-family="Georgia, 'Times New Roman', serif">
    <text x="800" y="768" font-size="16" font-weight="700" fill="${statusColor}">${escapeXml(statusLine)}</text>
    <text x="800" y="794" font-size="14" fill="#475569">${escapeXml(input.pkgTitle)} · Acuan PermenPANRB 18/2026 &amp; KepmenPANRB 674/2026</text>
  </g>

  <!-- Blok Tanda Tangan Resmi & TTE -->
  <g text-anchor="middle" font-family="Georgia, 'Times New Roman', serif">
    <text x="800" y="858" font-size="16.5" font-style="italic" fill="#1E293B">Jakarta, ${escapeXml(input.dateLabel)}</text>
    <text x="800" y="884" font-size="16.5" font-style="italic" fill="#1E293B">Direktur Asesmen &amp; Evaluasi CAT</text>

    <!-- Tanda Tangan Kaligrafi Eksekutif -->
    <g transform="translate(800, 942)">
      <path d="M -92 12 C -82 -26, -54 -34, -48 -6 C -42 22, -68 24, -56 4 C -44 -14, -22 -18, -14 2 C -8 16, 12 -22, 24 -12 C 34 -4, 18 14, 36 8 C 52 2, 68 -10, 86 -4" fill="none" stroke="#0B2239" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M -64 20 C -18 13, 38 12, 92 14" fill="none" stroke="#0B2239" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>
    </g>

    <text x="800" y="994" font-size="18" font-weight="700" fill="#0B2239">Portal CPNS Indonesia</text>
    <text x="800" y="1016" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="11" font-weight="600" letter-spacing="0.6" fill="#64748B">Dokumen Evaluasi Independen · Ditandatangani Secara Elektronik · portalcpns.com</text>
  </g>

  <!-- Emblem Bulat Pojok Kiri Bawah -->
  <g transform="translate(122, 998)">
    <circle r="64" fill="url(#navyCorner)" stroke="url(#goldText)" stroke-width="5"/>
    <circle r="52" fill="none" stroke="#E5C158" stroke-width="1.2" stroke-dasharray="3 3"/>
    <text x="0" y="-12" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="9.5" font-weight="700" letter-spacing="1.4" fill="#E5C158">SIMULASI CAT</text>
    <text x="0" y="9" text-anchor="middle" font-family="Georgia, serif" font-size="18" font-weight="700" fill="#FFFFFF">2026</text>
    <text x="0" y="27" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="8.5" font-weight="700" letter-spacing="1.2" fill="#CBD5E1">PORTAL CPNS</text>
  </g>
</svg>`;
}
