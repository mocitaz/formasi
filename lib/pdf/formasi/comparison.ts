import type { Formasi } from "@/lib/types";
import { type InstansiCompareStat, type RationalVerdict, rasioTier, extractToeflSummary } from "@/lib/pdf/formasi/analysis";
import { resolveLogoUrl, esc, SHARED_PDF_CSS, renderHeaderBar, renderEditorialFooter } from "@/lib/pdf/formasi/layout";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { num, gajiRange, usiaRange } from "@/lib/format";
import { lokasiLabel } from "@/lib/card";
import { extractAngkaSyarat, formatIpk, formatTinggiDetail, extractSyaratKritis } from "@/lib/syarat";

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
