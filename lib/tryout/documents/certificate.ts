import { COLOR as C, type Page, type Point, type Qr } from "./page";
import type { Result } from "./result";

/** Sertifikat A4 mendatar, selalu satu lembar. */
export const CERTIFICATE = { w: 1123, h: 794 };

/** Sudut merah dengan garis tinta, di kiri atas dan (diputar) di kanan bawah. */
function corners(p: Page) {
  for (const turn of [false, true]) {
    const at = (x: number, y: number): Point => (turn ? [p.w - x, p.h - y] : [x, y]);
    p.polygon([at(0, 0), at(236, 0), at(0, 176)], { from: at(0, 0), to: at(150, 110), colors: [C.deep, C.red] });
    p.polygon([at(246, 0), at(256, 0), at(0, 191), at(0, 183.5)], C.ink);
  }
}

/** Medali logo dengan pita. */
function medal(p: Page, x: number, y: number) {
  p.polygon([[x - 24, y + 18], [x - 2, y + 28], [x - 12, y + 66], [x - 20, y + 56], [x - 34, y + 58]], C.deep);
  p.polygon([[x + 24, y + 18], [x + 2, y + 28], [x + 12, y + 66], [x + 20, y + 56], [x + 34, y + 58]], C.deep);
  for (let i = 0; i < 28; i++) p.circle(x + Math.cos((i / 14) * Math.PI) * 36, y + Math.sin((i / 14) * Math.PI) * 36, 4.6, C.brand);
  p.circle(x, y, 36.5, C.brand);
  p.circle(x, y, 30, "#F3C9C9", 0.9);
  p.logo(x - 11.5, y - 11.5, 11.5, C.white, "#FBBF24");
}

export function drawCertificate(p: Page, r: Result, qr: Qr | null) {
  const mid = p.w / 2;
  corners(p);
  p.frame(26, 1.5, C.brand);
  p.frame(33, 0.7, "#CDBFAC");

  const brand = p.width("Portal CPNS", 18, "sans-700");
  const left = mid - (brand + 34) / 2;
  p.logo(left + 3, 66, 9.5, C.grey, C.red);
  p.text("Portal CPNS", left + 34, 82, { size: 18, font: "sans-700" });

  p.text("SERTIFIKAT", mid, 160, { size: 60, font: "serif-700", align: "center", tracking: 9 });
  p.text(`SIMULASI CAT ${r.kind.toUpperCase()}`, mid, 189, { size: 12.5, font: "sans-600", color: C.text, align: "center", tracking: 2.4 });
  p.text(`Nomor ${r.number}`, mid, 211, { size: 12, color: C.grey, align: "center" });

  p.text("Diberikan kepada", mid, 262, { size: 19, font: "serif-italic", color: C.text, align: "center" });
  p.fitted(r.name, mid, 317, 860, { size: 48, min: 20, font: "serif-700", color: C.brand, align: "center" });
  p.rect(mid - 230, 337, 460, 0.9, "#CDBFAC");
  p.polygon([[mid, 332.5], [mid + 5, 337.5], [mid, 342.5], [mid - 5, 337.5]], C.red);
  p.fitted(`telah menyelesaikan ${r.title}`, mid, 375, 800, { size: 18.5, min: 13, font: "serif-400", align: "center" });
  p.text(`pada ${r.date} dengan hasil sebagai berikut`, mid, 400, { size: 18.5, font: "serif-400", align: "center" });

  const cells = [
    ...r.rows.map((row) => ({ label: r.isSkb ? row.label : row.name, value: row.value, of: r.isSkb ? row.of : String(row.full), note: row.note ? `${row.note}, ambang ${row.of}` : r.isSkb ? row.name : row.label, color: row.ok === undefined ? C.grey : row.ok ? C.pass : C.brand })),
    { label: "Skor total", value: String(r.score), of: String(r.max), note: r.totalNote ?? `${r.correct} dari ${r.count} soal tepat`, color: C.grey },
  ];
  const [x, y, w] = [172, 430, p.w - 344];
  p.rect(x, y, w, 1.4, C.ink);
  p.rect(x, y + 111, w, 1.4, C.ink);
  const cell = w / cells.length;
  cells.forEach((c, i) => {
    const cx = x + cell * (i + 0.5);
    if (i) p.rect(x + cell * i, y + 18, 0.8, 78, C.line);
    p.text(c.label, cx, y + 31, { size: 12.5, font: "sans-600", color: C.text, align: "center" });
    const vw = p.width(c.value, 38, "serif-700");
    const of = c.of ? ` / ${c.of}` : "";
    const start = cx - (vw + p.width(of, 14)) / 2;
    p.text(c.value, start, y + 71, { size: 38, font: "serif-700" });
    // Spasi di depan garis miring hilang saat teks dirapikan, jadi ditambahkan sebagai jarak
    if (of) p.text(of, start + vw + p.width(" ", 14), y + 71, { size: 14, color: C.grey });
    p.text(c.note, cx, y + 95, { size: 12.5, font: "sans-600", color: c.color, align: "center" });
  });
  if (r.passed !== null) {
    p.text(r.passed ? "Memenuhi nilai ambang batas" : "Belum memenuhi nilai ambang batas", mid, 580, { size: 19, font: "serif-italic", color: r.passed ? C.pass : C.brand, align: "center" });
  }

  medal(p, mid, 646);
  p.text("Diterbitkan oleh", 282, 640, { size: 12, color: C.grey, align: "center" });
  p.text("Portal CPNS", 282, 666, { size: 21, font: "serif-700", align: "center" });
  p.rect(202, 679, 160, 0.9, C.ink);
  p.text(r.date, 282, 698, { size: 12, color: C.text, align: "center" });
  if (qr) p.qr(qr, 809, 618, 66);
  p.text("portalcpns.com", 842, 700, { size: 12, color: C.text, align: "center" });
  p.text("Hasil simulasi mandiri, bukan dokumen resmi BKN. Acuan PermenPANRB 18/2026 dan KepmenPANRB 674/2026.", mid, 744, { size: 10.5, color: C.grey, align: "center" });
}
