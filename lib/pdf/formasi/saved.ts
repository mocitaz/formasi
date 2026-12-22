import type { Formasi } from "@/lib/types";
import { type InstansiCompareStat, rasioTier } from "@/lib/pdf/formasi/analysis";
import { resolveLogoUrl, esc, SHARED_PDF_CSS, renderHeaderBar, renderEditorialFooter } from "@/lib/pdf/formasi/layout";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { lokasiLabel } from "@/lib/card";
import { num, gajiRange, usiaRange } from "@/lib/format";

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
