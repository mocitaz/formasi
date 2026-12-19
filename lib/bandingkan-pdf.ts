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

    // 1. Margin lolos SKB (3x kuota) — bobot tinggi
    if (f.jumlah === maxKuota && new Set(items.map((x) => x.jumlah)).size > 1) {
      score += 30;
      reasons.push(`margin lolos SKB paling lega (${num(f.jumlah * 3)} besar dari ${num(f.jumlah)} kuota)`);
    } else if (maxKuota > 0) {
      score += Math.round((f.jumlah / maxKuota) * 20);
    }

    // 2. Rasio pelamar instansi (semakin rendah semakin baik) — bobot tinggi
    if (st?.rasio !== null && st?.rasio !== undefined && minRasio !== null) {
      if (st.rasio === minRasio && new Set(validRasios).size > 1) {
        score += 32;
        reasons.push(`rasio instansi paling longgar (${st.rasio.toFixed(1).replace(".", ",")}× di data BKN)`);
      } else if (st.rasio > 0) {
        score += Math.round((minRasio / st.rasio) * 22);
      }
    }

    // 3. Indeks kuota per jurusan (semakin sedikit prodi pesaing per kursi semakin baik)
    const pIdx = prodiIndices[i];
    if (pIdx === maxProdiIdx && new Set(prodiIndices).size > 1) {
      score += 22;
      reasons.push(`saingan jurusan lebih terfokus (${num(f.prodi.length)} prodi untuk ${num(f.jumlah)} kursi)`);
    } else if (maxProdiIdx > 0) {
      score += Math.round((pIdx / maxProdiIdx) * 14);
    }

    // 4. Penghasilan tertinggi
    const g = f.gaji.max ?? f.gaji.min ?? 0;
    if (g > 0 && g === maxGaji && new Set(items.map((x) => x.gaji.max ?? x.gaji.min ?? 0)).size > 1) {
      score += 10;
      reasons.push("kisaran penghasilan tertinggi");
    }

    // 5. Bonus 100% CAT (lebih objektif tanpa subjektivitas Non-CAT)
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

/**
 * Buka dialog Cetak / Simpan sebagai PDF dengan template editorial bergaya konten Threads Portal CPNS
 * (header gelap bergradasi merah-navy, kartu kesimpulan rasional, tabel perbandingan bersih, dan footer resmi).
 */
export function exportBandingkanPdf(params: {
  items: Formasi[];
  stats: Record<string, InstansiCompareStat>;
  verdict: RationalVerdict | null;
  pelamarUpdatedLabel: string | null;
}) {
  const { items, stats, verdict, pelamarUpdatedLabel } = params;
  if (!items.length || typeof window === "undefined") return;

  const origin = window.location.origin;
  const nowLabel = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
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
      const logoUrl = f.instansi.logo ? (f.instansi.logo.startsWith("http") ? f.instansi.logo : `${origin}${f.instansi.logo}`) : "";
      return `
        <th class="col-head ${isWinner ? "col-winner" : ""}">
          <div class="col-top">
            <span class="opt-num">OPSI ${idx + 1}</span>
            ${isWinner ? `<span class="win-pill">★ Paling Rasional</span>` : ""}
          </div>
          <div class="inst-row">
            ${logoUrl ? `<img src="${esc(logoUrl)}" alt="" class="inst-logo" />` : `<span class="inst-mono">${esc(f.instansi.singkatan || "RI")}</span>`}
            <div class="inst-meta">
              <div class="jab-title">${esc(prettyJabatan(f.jabatan.nama))}</div>
              <div class="inst-name">${esc(f.instansi.nama)}</div>
            </div>
          </div>
        </th>
      `;
    })
    .join("");

  const buildRow = (label: string, cells: string[]) => `
    <tr>
      <th class="row-label">${esc(label)}</th>
      ${cells.map((c) => `<td>${c}</td>`).join("")}
    </tr>
  `;

  const rowsHtml = [
    buildRow(
      "Kuota & Lolos SKB (3×)",
      items.map((f) => {
        const best = items.length > 1 && new Set(items.map((x) => x.jumlah)).size > 1 && f.jumlah === maxKuota;
        return `<strong class="${best ? "hl-red" : ""}" style="font-size:15px">${num(f.jumlah)} kursi</strong><div class="sub">Lolos SKB: <b>${num(f.jumlah * 3)} besar</b>${best ? ` · <span class="hl-red">Terbanyak</span>` : ""}</div>`;
      }),
    ),
    buildRow(
      "Rasio Instansi (BKN)",
      items.map((f) => {
        const st = stats[f.instansi.slug];
        if (!st || st.rasio === null || st.pelamar === null) return `<span class="muted">Belum rilis</span>`;
        const tier = rasioTier(st.rasio);
        const best = minRasio !== null && st.rasio === minRasio;
        return `
          <strong class="${best ? "hl-green" : ""}">${st.rasio.toFixed(1).replace(".", ",")}×</strong>
          <span class="badge" style="background:${tier.badgeBg};color:${tier.badgeText}">${esc(tier.label)}</span>
          <div class="sub">${num(st.pelamar)} pelamar · ${st.submitPct?.toFixed(1).replace(".", ",") ?? "0"}% submit</div>
        `;
      }),
    ),
    buildRow(
      "Persaingan Jurusan",
      items.map((f) => {
        const ratio = f.prodi.length > 0 ? f.jumlah / f.prodi.length : f.jumlah;
        return `<strong>${num(f.prodi.length)} prodi</strong><div class="sub">${ratio >= 1 ? `${ratio.toFixed(1).replace(".", ",")} kursi / prodi` : `1 kursi dibagi ${Math.ceil(f.prodi.length / Math.max(1, f.jumlah))} prodi`}</div>`;
      }),
    ),
    buildRow(
      "Penghasilan / Bulan",
      items.map((f) => {
        const g = f.gaji.max ?? f.gaji.min ?? 0;
        const best = items.length > 1 && g > 0 && g === maxGaji && new Set(items.map((x) => x.gaji.max ?? x.gaji.min ?? 0)).size > 1;
        return `<strong class="${best ? "hl-green" : ""}">${esc(gajiRange(f.gaji.min, f.gaji.max) ?? "–")}</strong>${best ? `<div class="sub hl-green">Tertinggi</div>` : ""}`;
      }),
    ),
    buildRow(
      "Penempatan & Jenis",
      items.map(
        (f) =>
          `<strong>${esc(lokasiLabel(f.lokasi.nama, f.instansi.nama))}</strong><div class="sub">${esc(titleCase(f.jenisFormasi))} · Usia ${esc(usiaRange(f.usia.min, f.usia.max) ?? "–")}</div>`,
      ),
    ),
    buildRow(
      "Syarat IPK, TOEFL & Tinggi",
      items.map((f) => {
        const angka = extractAngkaSyarat(f.persyaratan, f.jenisFormasi);
        const ipk = angka.ipkMin ? `IPK ≥ ${formatIpk(angka.ipkMin)}` : "IPK: cek SE";
        const tinggi = formatTinggiDetail(angka) ?? "Tinggi: –";
        const toefl = extractToeflSummary(f);
        return `<div><b>${esc(ipk)}</b></div><div class="sub">Bahasa: ${esc(toefl)}</div><div class="sub">${esc(tinggi)}</div>`;
      }),
    ),
    buildRow(
      "Padanan & Komposisi SKB",
      items.map((f) => {
        const st = stats[f.instansi.slug];
        const padText =
          st?.padananStatus === "resmi"
            ? "Ada SK Padanan Resmi"
            : st?.padananStatus === "info"
              ? "Info Padanan IG Resmi"
              : "Wajib sesuai ijazah";
        return `<div><b>${esc(padText)}</b></div><div class="sub">SKB: ${esc(st?.skbLabel ?? "CAT BKN")}</div>`;
      }),
    ),
    buildRow(
      "Dokumen & Syarat Kritis",
      items.map((f) => {
        const wajib = f.persyaratan.filter((p) => p.wajib).length;
        const tags = extractSyaratKritis(f.persyaratan).slice(0, 4);
        return `<div><b>${wajib} dokumen wajib</b>${f.butuhStr ? ` · <span class="hl-red">Wajib STR</span>` : ""}</div><div class="sub">${tags.length ? esc(tags.map((t) => t.label).join(", ")) : "Standar SSCASN"}</div>`;
      }),
    ),
  ].join("");

  const verdictHtml = verdict
    ? `
      <div class="verdict-card">
        <div class="verdict-kicker">KESIMPULAN RASIONAL BERBASIS DATA</div>
        <div class="verdict-title">Paling realistis: ${esc(prettyJabatan(verdict.winner.jabatan.nama))} — ${esc(verdict.winner.instansi.nama)}</div>
        <div class="verdict-body">
          ${verdict.reasons.length ? `Unggul karena ${esc(verdict.reasons.join(", "))}.` : "Memiliki kombinasi kuota, sebaran prodi, dan rasio instansi paling seimbang."}
          Tetap sesuaikan dengan domisili/homebase, kesiapan syarat khusus, dan preferensi SKB Non-CAT.
        </div>
      </div>
    `
    : "";

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Perbandingan Formasi CPNS 2026 — Portal CPNS</title>
  <style>
    @page { size: A4 landscape; margin: 10mm 11mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif; color: #0F172A; background: #FFFFFF; font-size: 11.5px; line-height: 1.42; }
    .pdf-header {
      background: linear-gradient(135deg, #0B1221 0%, #1E293B 55%, #7F1D1D 100%);
      color: #FFFFFF;
      border-radius: 16px;
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }
    .brand-eyebrow { font-size: 9.5px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #FCA5A5; }
    .brand-title { font-size: 20px; font-weight: 800; letter-spacing: -0.025em; margin-top: 2px; }
    .brand-sub { font-size: 11px; color: #CBD5E1; margin-top: 2px; }
    .header-meta { text-align: right; font-size: 10.5px; color: #E2E8F0; }
    .header-pill { display: inline-block; background: rgba(255,255,255,0.14); border: 1px solid rgba(255,255,255,0.22); border-radius: 999px; padding: 3px 10px; font-weight: 700; font-size: 10px; color: #FFFFFF; margin-bottom: 4px; }

    .verdict-card {
      background: linear-gradient(135deg, #FEF2F2 0%, #FFFFFF 65%, #F8FAFC 100%);
      border: 1px solid #FECACA;
      border-left: 4px solid #DC2626;
      border-radius: 12px;
      padding: 11px 14px;
      margin-bottom: 12px;
    }
    .verdict-kicker { font-size: 9px; font-weight: 800; letter-spacing: 0.12em; color: #DC2626; }
    .verdict-title { font-size: 13.5px; font-weight: 800; color: #0F172A; margin-top: 2px; }
    .verdict-body { font-size: 11px; color: #475569; margin-top: 2px; }

    table { width: 100%; border-collapse: separate; border-spacing: 0; border: 1px solid #E2E8F0; border-radius: 14px; overflow: hidden; }
    thead th { background: #F8FAFC; border-bottom: 1px solid #E2E8F0; padding: 10px 12px; text-align: left; vertical-align: top; }
    thead th + th, tbody td { border-left: 1px solid #E2E8F0; }
    .col-winner { background: #FFF7F7 !important; }
    .col-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 6px; }
    .opt-num { font-size: 9px; font-weight: 800; letter-spacing: 0.1em; color: #64748B; }
    .win-pill { font-size: 9px; font-weight: 700; background: #DC2626; color: #FFFFFF; padding: 2px 7px; border-radius: 999px; }
    .inst-row { display: flex; align-items: flex-start; gap: 8px; }
    .inst-logo { width: 28px; height: 28px; object-fit: contain; border-radius: 6px; background: #FFFFFF; border: 1px solid #E2E8F0; padding: 2px; flex-shrink: 0; }
    .inst-mono { width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; border-radius: 6px; background: #0F172A; color: #FFF; font-size: 9px; font-weight: 800; flex-shrink: 0; }
    .jab-title { font-size: 12.5px; font-weight: 800; color: #0F172A; line-height: 1.25; }
    .inst-name { font-size: 10px; color: #64748B; margin-top: 2px; }

    tbody th.row-label { width: 145px; background: #FAFAFB; padding: 8px 12px; text-align: left; vertical-align: top; font-size: 10.5px; font-weight: 700; color: #475569; border-top: 1px solid #E2E8F0; }
    tbody td { padding: 8px 12px; vertical-align: top; border-top: 1px solid #E2E8F0; background: #FFFFFF; }
    .sub { font-size: 10px; color: #64748B; margin-top: 2px; }
    .muted { color: #94A3B8; }
    .hl-red { color: #DC2626; }
    .hl-green { color: #047857; }
    .badge { display: inline-block; font-size: 9.5px; font-weight: 700; padding: 1px 6px; border-radius: 999px; margin-left: 4px; vertical-align: middle; }

    .pdf-footer {
      margin-top: 12px;
      padding-top: 8px;
      border-top: 1px solid #E2E8F0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 9.5px;
      color: #64748B;
    }
    .footer-brand { font-weight: 700; color: #0F172A; }
    .footer-brand span { color: #DC2626; }
  </style>
</head>
<body>
  <header class="pdf-header">
    <div>
      <div class="brand-eyebrow">PORTAL CPNS · ANALISIS KOMPARASI FORMASI 2026</div>
      <div class="brand-title">Perbandingan ${items.length} Formasi Target CPNS 2026</div>
      <div class="brand-sub">Data formasi SSCASN BKN &amp; statistik pelamar resmi untuk membantu keputusan pendaftaran paling rasional.</div>
    </div>
    <div class="header-meta">
      <div class="header-pill">portalcpns.com/bandingkan</div>
      <div>Update BKN: ${esc(pelamarUpdatedLabel ?? "Terbaru")}</div>
      <div>Dicetak: ${esc(nowLabel)} WIB</div>
    </div>
  </header>

  ${verdictHtml}

  <table>
    <thead>
      <tr>
        <th style="width:145px;vertical-align:bottom;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#64748B;">Aspek Perbandingan</th>
        ${colHeaders}
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <footer class="pdf-footer">
    <div class="footer-brand">Portal<span>CPNS</span> · portalcpns.com · @dariportalcpns</div>
    <div>Sumber: SSCASN &amp; Statistik Resmi BKN (${esc(pelamarUpdatedLabel ?? "2026")}). Situs independen — pendaftaran resmi hanya di sscasn.bkn.go.id.</div>
  </footer>
</body>
</html>`;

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

  // Tunggu logo instansi selesai dimuat sebelum buka dialog Print/PDF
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
