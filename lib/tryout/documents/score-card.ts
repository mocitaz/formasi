import type { Result } from "./result";
import { FAIL, GREY, INK, LINE, PASS, type Sheet } from "./sheet";

/** Kartu skor 1080×1350 (rasio 4:5, pas untuk postingan Instagram). */
export const CARD = { w: 1080, h: 1350 };

export function drawScoreCard(s: Sheet, r: Result, qr: HTMLImageElement | null) {
  const right = CARD.w - 56;
  s.paper();
  s.header(r.isSkb ? "Tryout SKB" : "Tryout SKD", r.date);

  // Kartu ini untuk dibagikan, jadi hanya nama depan yang tampil
  const firstName = r.name.split(/\s+/)[0].slice(0, 18);
  s.text(`Hasil tryout ${firstName}`, 56, 196, { size: 28, weight: 600, color: GREY });
  const lines = s.wrap(r.title, right - 56, 44, 800);
  lines.forEach((line, i) => s.text(line, 56, 252 + i * 54, { size: 44, weight: 800 }));

  const base = 252 + (lines.length - 1) * 54 + 262;
  const width = s.text(String(r.score), 46, base, { size: 252, weight: 800 });
  s.text(`/ ${r.max}`, 70 + width, base, { size: 46, weight: 600, color: GREY });
  s.text(r.status, 56, base + 74, { size: 38, weight: 800, color: r.statusColor });
  if (r.totalNote) s.text(r.totalNote, right, base + 74, { size: 22, weight: 600, color: GREY, align: "right" });

  // Rincian bergaris tipis, tanpa kotak
  const top = base + 122;
  const step = 118;
  s.box(56, top, right - 56, 3, 0, INK);
  r.rows.forEach((row, i) => {
    const y = top + 56 + i * step;
    if (i) s.box(56, top + i * step, right - 56, 1.5, 0, LINE);
    const label = s.text(row.label, 56, y, { size: 30, weight: 800 });
    s.text(row.name, 72 + label, y, { size: 21, color: GREY });
    const of = row.of ? s.text(` / ${row.of}`, right, y, { size: 22, weight: 600, color: GREY, align: "right" }) : 0;
    s.text(row.value, right - of, y, { size: 34, weight: 800, align: "right" });
    s.bar(56, y + 25, right - 56 - (row.note ? 170 : 0), 10, row.ratio, row.ok ? PASS : FAIL, row.mark);
    if (row.note) s.text(row.note, right, y + 37, { size: 21, weight: 700, color: row.ok ? PASS : FAIL, align: "right" });
  });
  const end = top + r.rows.length * step + 4;
  s.box(56, end, right - 56, 3, 0, INK);

  const foot = end + 46;
  if (r.count) s.text(`${r.correct} dari ${r.count} soal tepat  ·  ${r.duration}`, 56, foot, { size: 21, weight: 600, color: GREY });
  if (r.rank) s.text(`Peringkat ${r.rank.position.toLocaleString("id-ID")} dari ${r.rank.total.toLocaleString("id-ID")}`, right, foot, { size: 21, weight: 700, align: "right" });

  s.footer(["Coba Simulasi CAT Gratis", "Scan QR untuk buka portalcpns.com", "Platform independen untuk persiapan seleksi CPNS 2026"], qr);
}
