import type { SubTopicStat } from "@/lib/tryout/analytics";
import type { SafeZonePrediction } from "@/lib/tryout/predictor";
import { COLOR as C, type Page, type Qr } from "./page";
import type { Result } from "./result";

/** Rapor A4 tegak. Satu lembar; topik yang tidak muat pindah utuh ke lembar berikutnya. */
export const REPORT = { w: 794, h: 1123 };

const X = 56;
const W = REPORT.w - X * 2;
const GAP = 34;
/** Jarak antarbaris topik: paling rapat, dan paling lega bila tempatnya ada. */
const ROW = 27;
const ROW_MAX = 38;
const TOPICS_TOP = 530;
const NEXT_TOP = 152;
/** Batas bawah isi: di atas kartu QR. */
const BOTTOM = REPORT.h - 116;
const TARGET = 112;
const HEAD = 62;

type Column = { heading: string | null; items: SubTopicStat[] };
type Cell = { value: string; color?: string; bold?: boolean };

/** Kolom topik: satu kolom per subtes, atau dibagi rata bila subtesnya satu. */
function columnsOf(topics: SubTopicStat[]): Column[] {
  const categories = ["TWK", "TIU", "TKP", "SKB"].filter((c) => topics.some((t) => t.category === c));
  if (categories.length > 1) return categories.map((c) => ({ heading: c, items: topics.filter((t) => t.category === c) }));
  const half = Math.ceil(topics.length / 2);
  return topics.length > 1 ? [{ heading: null, items: topics.slice(0, half) }, { heading: null, items: topics.slice(half) }] : [{ heading: null, items: topics }];
}

const rowsThatFit = (top: number, target: boolean) => Math.floor((BOTTOM - (target ? TARGET : 0) - top - HEAD) / ROW);

/** Topik ikut di lembar pertama bila muat; kalau tidak, pindah utuh ke lembar berikutnya. */
export function planTopics(topics: SubTopicStat[], withTarget: boolean): { first: Column[] | null; rest: Column[][] } {
  if (!topics.length) return { first: null, rest: [] };
  const columns = columnsOf(topics);
  const longest = Math.max(...columns.map((c) => c.items.length));
  if (longest <= rowsThatFit(TOPICS_TOP, withTarget)) return { first: columns, rest: [] };
  const per = rowsThatFit(NEXT_TOP, false);
  const rest: Column[][] = [];
  for (let at = 0; at < longest; at += per) rest.push(columns.map((c) => ({ ...c, items: c.items.slice(at, at + per) })));
  return { first: null, rest };
}

function section(p: Page, letter: string, title: string, y: number, note = "") {
  const width = p.text(`${letter}.`, X, y, { size: 17, font: "serif-700", color: C.brand });
  p.text(title, X + width + 8, y, { size: 17, font: "serif-700" });
  if (note) p.text(note, X + W, y, { size: 11, color: C.grey, align: "right" });
}

/** Tabel bergaris tipis. Kolom pertama rata kiri, sisanya rata kanan di `edges` (dari tepi kiri tabel). */
function table(p: Page, y: number, head: string[], rows: Cell[][], edges: number[], total = false) {
  const h = 28;
  const row = (cells: Cell[], top: number, isHead: boolean) => cells.forEach((cell, i) => {
    const style = { size: isHead ? 11 : 12.5, min: 9, font: isHead || cell.bold ? "sans-700" : "sans-500", color: cell.color ?? (isHead ? C.text : C.ink) } as const;
    if (i) p.text(cell.value, X + edges[i], top + 18.5, { ...style, align: "right" });
    else p.fitted(cell.value, X + 12, top + 18.5, edges[0] - 12, style);
  });
  p.rect(X, y, W, h, C.tint);
  p.rect(X, y, W, 1.4, C.ink);
  row(head.map((value) => ({ value })), y, true);
  rows.forEach((cells, i) => {
    const top = y + h * (i + 1);
    const closing = total && i === rows.length - 1;
    p.rect(X, top, W, closing ? 1 : 0.7, closing ? C.ink : C.line);
    row(cells, top, false);
  });
  p.rect(X, y + h * (rows.length + 1), W, 1.4, C.ink);
}

function letterhead(p: Page, r: Result, page: number, total: number, qr: Qr | null) {
  p.logo(X + 5, 46, 13, C.grey, C.red);
  p.text("Portal CPNS", X + 47, 61, { size: 21, font: "sans-800" });
  p.text("Formasi & Simulasi CAT 2026", X + 47, 78, { size: 11, color: C.grey });
  p.text(total > 1 ? `Nomor rapor, lembar ${page} dari ${total}` : "Nomor rapor", X + W, 60, { size: 11, color: C.grey, align: "right" });
  p.text(r.number, X + W, 78, { size: 13, font: "sans-700", align: "right" });
  p.rect(X, 95, W, 2.6, C.ink);
  p.rect(X, 100, W, 0.8, C.ink);

  const top = p.h - 82;
  p.polygon([[0, top], [p.w, top], [p.w, p.h], [0, p.h]], { from: [300, top], to: [p.w, p.h], colors: [C.deep, C.red] });
  p.polygon([[0, top], [292, top], [356, p.h], [0, p.h]], C.white);
  const hash = p.text("#", X, top + 36, { size: 15, font: "sans-800", color: C.red });
  p.text("WaktunyaCPNS", X + hash, top + 36, { size: 15, font: "sans-800" });
  p.text("portalcpns.com  ·  @dariportalcpns", X, top + 56, { size: 10.5, font: "sans-600", color: C.text });
  const right = X + W - (qr ? 88 : 0);
  p.text("Rapor latihan, bukan dokumen resmi BKN", right, top + 36, { size: 12.5, font: "sans-700", color: C.white, align: "right" });
  p.text("Acuan PermenPANRB 18/2026 dan KepmenPANRB 674/2026", right, top + 56, { size: 10, color: "#FEE2E2", align: "right" });
  if (qr) {
    p.rect(X + W - 73, top - 14, 74, 82, "#E7DFD3");
    p.rect(X + W - 72, top - 13, 72, 80, C.white);
    p.qr(qr, X + W - 65, top - 6, 58);
    p.text("portalcpns.com", X + W - 36, top + 61.5, { size: 7.5, font: "sans-600", color: C.grey, align: "center" });
  }
}

function drawSummary(p: Page, r: Result) {
  const mid = p.w / 2;
  p.text("RAPOR HASIL TRYOUT", mid, 148, { size: 27, font: "serif-700", align: "center", tracking: 2.6 });
  p.text(r.kind, mid, 170, { size: 12.5, font: "sans-600", color: C.grey, align: "center" });

  const facts = [["Nama", r.name, "Tanggal", r.date], ["Tryout", r.title, "Pengerjaan", r.duration], ["Instansi", r.instansi, "Jalur", r.track]];
  facts.forEach(([a, b, c, d], i) => {
    const y = 210 + i * 24;
    p.text(a, X, y, { size: 12, color: C.grey });
    p.fitted(b, X + 62, y, 340, { size: 12.5, min: 9.5, font: "sans-700" });
    p.text(c, X + 438, y, { size: 12, color: C.grey });
    p.fitted(d, X + 516, y, W - 516, { size: 12.5, min: 9, font: "sans-600" });
  });

  section(p, "A", "Nilai", 304);
  const note = (ok?: boolean, value = "") => ({ value, bold: true, color: ok === undefined ? C.ink : ok ? C.pass : C.brand });
  if (r.isSkb) {
    table(p, 318, ["Komponen", "Nilai", "Maksimal"], [
      ...r.rows.map((row) => [{ value: `${row.label}, ${row.name.toLowerCase()}` }, { value: row.value, bold: true }, { value: row.of ?? "" }]),
      [{ value: "Skor SKB", bold: true }, { value: String(r.score), bold: true }, { value: String(r.max) }],
    ], [380, 520, W - 12], true);
  } else {
    table(p, 318, ["Subtes", "Nilai", "Ambang batas", "Maksimal", "Keterangan"], [
      ...r.rows.map((row) => [{ value: `${row.name} (${row.label})` }, { value: row.value, bold: true }, { value: row.of ?? "–" }, { value: String(row.full) }, note(row.ok, row.note ?? "–")]),
      [{ value: "Skor total", bold: true }, { value: String(r.score), bold: true }, { value: r.totalNote?.replace(/\D/g, "") || "–" }, { value: String(r.max) }, note(r.passed ?? undefined, r.passed === null ? "Selesai" : r.passed ? "Lolos" : "Belum lolos")],
    ], [272, 332, 442, 534, W - 12], true);
  }
  const counts = [`${r.correct} tepat`, `${r.wrong} belum tepat`, `${r.blank} kosong`].join(", ");
  p.text(`Dari ${r.count} soal: ${counts}.`, X, 484, { size: 12, color: C.text });
  if (r.rank) p.text(`Peringkat ${r.rank.position.toLocaleString("id-ID")} dari ${r.rank.total.toLocaleString("id-ID")} peserta`, X + W, 484, { size: 12, font: "sans-700", align: "right" });
}

function drawTopics(p: Page, columns: Column[], top: number, bottom: number, letter = "B") {
  section(p, letter, "Ketepatan per topik", top, "Diurutkan dari yang paling perlu dilatih");
  const longest = Math.max(...columns.map((c) => c.items.length));
  const step = Math.min(ROW_MAX, Math.max(ROW, (bottom - top - HEAD) / longest));
  const width = (W - GAP * (columns.length - 1)) / columns.length;
  columns.forEach((column, i) => {
    const x = X + i * (width + GAP);
    if (column.heading) p.text(column.heading, x, top + 30, { size: 12, font: "sans-800", color: C.brand });
    column.items.forEach((t, j) => {
      const y = top + (column.heading ? 53 : 36) + j * step;
      const color = t.accuracyPct < 60 ? C.brand : t.accuracyPct < 80 ? C.amber : C.pass;
      p.text(`${t.accuracyPct}%`, x + width, y, { size: 11.5, font: "sans-700", align: "right" });
      p.fitted(t.subTopic.replace(/ — /g, ": "), x, y, width - 36, { size: 11.5, min: 9.5, color: C.text });
      p.rect(x, y + 7, width, 2.4, "#EAE4DA");
      p.rect(x, y + 7, (width * Math.min(100, t.accuracyPct)) / 100, 2.4, color);
    });
  });
}

function drawTarget(p: Page, r: Result, target: SafeZonePrediction, letter: string, y: number) {
  section(p, letter, "Target instansi", y, "Estimasi peringkat 3× kuota");
  const position = { ZONA_AMAN: "Zona aman", PERBATASAN: "Perbatasan", RAWAN: "Di bawah target" }[target.status];
  const color = { ZONA_AMAN: C.pass, PERBATASAN: C.amber, RAWAN: C.brand }[target.status];
  table(p, y + 14, ["Instansi", target.isProjected ? "Proyeksi SKD" : "Skor SKD", "Target aman", "Posisi"], [[
    { value: r.instansi === "Nasional" ? target.instansiNama : r.instansi }, { value: String(target.projectedSkd550), bold: true },
    { value: `${target.safeScoreMin}–${target.safeScoreMax}` }, { value: position, bold: true, color },
  ]], [320, 420, 534, W - 12]);
}

/** Daftar fungsi gambar, satu per lembar. */
export function reportPages(r: Result, topics: SubTopicStat[], prediction: SafeZonePrediction | null): ((p: Page, qr: Qr | null) => void)[] {
  const target = r.isSkb ? null : prediction;
  const { first, rest } = planTopics(topics, Boolean(target));
  const total = 1 + rest.length;
  const summary = (p: Page, qr: Qr | null) => {
    letterhead(p, r, 1, total, qr);
    drawSummary(p, r);
    if (first) drawTopics(p, first, TOPICS_TOP, BOTTOM - (target ? TARGET : 0));
    if (target) drawTarget(p, r, target, first ? "C" : "B", first ? BOTTOM - TARGET + 26 : TOPICS_TOP);
  };
  return [summary, ...rest.map((columns, i) => (p: Page, qr: Qr | null) => {
    letterhead(p, r, i + 2, total, qr);
    drawTopics(p, columns, NEXT_TOP, BOTTOM, target ? "C" : "B");
  })];
}
