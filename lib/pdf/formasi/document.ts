import { lokasiLabel } from "@/lib/card";
import { fmtRasio, gajiRange, num, usiaRange } from "@/lib/format";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { extractToeflSummary, type InstansiCompareStat, type RationalVerdict } from "@/lib/pdf/formasi/analysis";
import { extractAngkaSyarat, extractSyaratKritis, formatIpk, formatTinggiDetail } from "@/lib/syarat";
import { drawLetterhead } from "@/lib/tryout/documents/letterhead";
import { COLOR as C, Page, printable, type FontId, type Measure, type Qr } from "@/lib/tryout/documents/page";
import type { Formasi } from "@/lib/types";

/** Satu ukuran untuk dua dokumen, sama dengan rapor tryout: A4 tegak. */
export const FORMASI_PAGE = { w: 794, h: 1123 };
const X = 56;
const W = FORMASI_PAGE.w - X * 2;
const RIGHT = X + W;
const BOTTOM = FORMASI_PAGE.h - 116;
const NEXT_TOP = 128;
const LINE = 1.36;

type Stats = Record<string, InstansiCompareStat>;
type Common = { items: Formasi[]; stats: Stats; pelamarUpdatedLabel: string | null; /** Tanggal unduh. */ date: string };
export type SavedInput = Common & { metaMap?: Record<string, { pinned?: boolean; note?: string }> };
export type CompareInput = Common & { verdict: RationalVerdict | null };

type Line = { text: string; size: number; font: FontId; color: string };

/** Memecah teks jadi beberapa baris; kata yang lebih lebar dari kolom ikut dipecah. */
function wrap(p: Page, raw: string, width: number, size: number, font: FontId = "sans-500", color: string = C.ink): Line[] {
  const lines: string[] = [];
  let line = "";
  const fits = (value: string) => p.width(value, size, font) <= width;
  for (let word of printable(raw).split(" ")) {
    if (line && fits(`${line} ${word}`)) { line += ` ${word}`; continue; }
    if (line) lines.push(line);
    while (word.length > 1 && !fits(word)) {
      let cut = word.length - 1;
      while (cut > 1 && !fits(word.slice(0, cut))) cut--;
      lines.push(word.slice(0, cut));
      word = word.slice(cut);
    }
    line = word;
  }
  if (line) lines.push(line);
  return lines.map((text) => ({ text, size, font, color }));
}

const heightOf = (lines: Line[]) => lines.reduce((sum, l) => sum + l.size * LINE, 0);

function drawLines(p: Page, lines: Line[], x: number, top: number, align: "left" | "right" = "left") {
  let y = top;
  for (const { text, ...style } of lines) {
    p.text(text, x, y + style.size, { ...style, align });
    y += style.size * LINE;
  }
}

/** Mengumpulkan lembar, lalu memberi kop setelah jumlah lembarnya diketahui. */
function sheets(measure: Measure) {
  const pages: Page[] = [];
  const add = () => {
    const page = new Page(FORMASI_PAGE.w, FORMASI_PAGE.h, measure);
    pages.push(page);
    return page;
  };
  const finish = (date: string, qr: Qr | null) => {
    pages.forEach((page, i) => drawLetterhead(page, {
      label: pages.length > 1 ? `Dibuat, lembar ${i + 1} dari ${pages.length}` : "Dibuat",
      value: date,
      foot: ["Catatan pribadi, bukan dokumen resmi BKN", "Pendaftaran resmi hanya di sscasn.bkn.go.id"],
    }, qr));
    return pages;
  };
  return { add, finish };
}

function heading(p: Page, title: string, sub: string) {
  p.text(title, p.w / 2, 148, { size: 25, font: "serif-700", align: "center", tracking: 2 });
  p.text(sub, p.w / 2, 170, { size: 12.5, font: "sans-600", color: C.grey, align: "center" });
}

const updated = (label: string | null) => (label ? `Rasio memakai data pelamar BKN ${label}, dihitung per instansi.` : "Rasio dihitung per instansi dari data pelamar BKN.");
const ratioOf = (f: Formasi, stats: Stats) => stats[f.instansi.slug]?.rasio ?? null;

export function savedDocument({ items, stats, metaMap = {}, pelamarUpdatedLabel, date }: SavedInput, measure: Measure, qr: Qr | null): Page[] {
  const doc = sheets(measure);
  const edges = { name: X + 34, quota: X + 446, ratio: X + 548, pay: RIGHT - 10 };
  const nameWidth = edges.quota - 74 - edges.name;
  let p = doc.add();
  const total = items.reduce((sum, f) => sum + f.jumlah, 0);
  heading(p, "FORMASI TERSIMPAN", `${num(items.length)} formasi di ${num(new Set(items.map((f) => f.instansi.slug)).size)} instansi, total ${num(total)} kuota`);

  const head = (top: number) => {
    p.rect(X, top, W, 28, C.tint);
    p.rect(X, top, W, 1.4, C.ink);
    const style = { size: 11, font: "sans-700", color: C.text } as const;
    p.text("Formasi", edges.name, top + 18.5, style);
    p.text("Kuota", edges.quota, top + 18.5, { ...style, align: "right" });
    p.text("Rasio", edges.ratio, top + 18.5, { ...style, align: "right" });
    p.text("Gaji", edges.pay, top + 18.5, { ...style, align: "right" });
    return top + 28;
  };

  let y = head(198);
  items.forEach((f, i) => {
    const meta = metaMap[f.id];
    const place = [f.instansi.nama, lokasiLabel(f.lokasi.nama, f.instansi.nama), f.jenisFormasi !== "UMUM" && titleCase(f.jenisFormasi)].filter(Boolean).join(", ");
    const lines = [
      ...(meta?.pinned ? wrap(p, "Prioritas", nameWidth, 10.5, "sans-700", C.brand) : []),
      ...wrap(p, prettyJabatan(f.jabatan.nama), nameWidth, 13, "sans-700"),
      ...wrap(p, place, nameWidth, 11, "sans-500", C.grey),
      ...(meta?.note?.trim() ? wrap(p, `Catatan: ${meta.note}`, nameWidth, 11, "sans-600", C.text) : []),
    ];
    const height = heightOf(lines) + 20;
    if (y + height > BOTTOM - 30) {
      p.rect(X, y, W, 1.4, C.ink);
      p = doc.add();
      y = head(NEXT_TOP);
    } else if (i) p.rect(X, y, W, 0.7, C.line);
    const ratio = ratioOf(f, stats);
    const base = y + 10 + 13;
    p.text(String(i + 1), X + 10, base, { size: 12, font: "sans-600", color: C.grey });
    drawLines(p, lines, edges.name, y + 10);
    p.text(num(f.jumlah), edges.quota, base, { size: 13, font: "sans-700", align: "right" });
    p.text(ratio === null ? "–" : fmtRasio(ratio), edges.ratio, base, { size: 13, font: "sans-600", align: "right" });
    p.text(gajiRange(f.gaji.min, f.gaji.max) ?? "–", edges.pay, base, { size: 12, font: "sans-600", align: "right" });
    y += height;
  });
  p.rect(X, y, W, 1.4, C.ink);
  p.text(updated(pelamarUpdatedLabel), X, y + 22, { size: 10.5, color: C.grey });
  return doc.finish(date, qr);
}

type Fact = { value: string; sub?: string; best?: string };
type Row = { label: string; cell: (f: Formasi) => Fact };

/** Ditandai hanya bila nilainya memang berbeda antarformasi. */
function bestOf(items: Formasi[], value: (f: Formasi) => number | null, pick: (...v: number[]) => number) {
  const values = items.map(value).filter((v): v is number => v !== null && v > 0);
  const best = new Set(values).size > 1 ? pick(...values) : null;
  return (f: Formasi) => best !== null && value(f) === best;
}

function compareRows(items: Formasi[], stats: Stats): [string, Row[]][] {
  const pay = (f: Formasi) => f.gaji.max ?? f.gaji.min ?? null;
  const topQuota = bestOf(items, (f) => f.jumlah, Math.max);
  const topPay = bestOf(items, pay, Math.max);
  const lowRatio = bestOf(items, (f) => ratioOf(f, stats), Math.min);
  const angka = (f: Formasi) => extractAngkaSyarat(f.persyaratan, f.jenisFormasi);
  return [
    ["Peluang", [
      { label: "Kuota", cell: (f) => ({ value: num(f.jumlah), sub: `SKB ${num(f.jumlah * 3)} besar`, best: topQuota(f) ? "Terbanyak" : undefined }) },
      { label: "Rasio instansi", cell: (f) => {
        const st = stats[f.instansi.slug];
        if (!st || st.rasio === null) return { value: "Belum rilis" };
        return { value: fmtRasio(st.rasio), sub: st.pelamar === null ? undefined : `${num(st.pelamar)} pelamar`, best: lowRatio(f) ? "Paling longgar" : undefined };
      } },
      { label: "Prodi diterima", cell: (f) => ({ value: num(f.prodi.length) }) },
    ]],
    ["Penempatan", [
      { label: "Gaji per bulan", cell: (f) => ({ value: gajiRange(f.gaji.min, f.gaji.max) ?? "–", best: topPay(f) ? "Tertinggi" : undefined }) },
      { label: "Lokasi", cell: (f) => ({ value: lokasiLabel(f.lokasi.nama, f.instansi.nama) }) },
      { label: "Jenis dan usia", cell: (f) => ({ value: [titleCase(f.jenisFormasi), usiaRange(f.usia.min, f.usia.max)].filter(Boolean).join(", ") }) },
    ]],
    ["Syarat", [
      { label: "IPK minimal", cell: (f) => { const ipk = angka(f).ipkMin; return { value: ipk ? formatIpk(ipk) : "Cek surat edaran" }; } },
      { label: "Sertifikat bahasa", cell: (f) => ({ value: extractToeflSummary(f) }) },
      // Huruf dokumen tidak punya tanda "lebih dari atau sama dengan"
      { label: "Tinggi badan", cell: (f) => ({ value: formatTinggiDetail(angka(f))?.replace(/≥/g, "min.").replace(" · ", ", ") ?? "Tidak tercantum" }) },
      // Hanya berlaku untuk tenaga kesehatan
      ...(items.some((f) => f.butuhStr) ? [{ label: "STR", cell: (f: Formasi) => ({ value: f.butuhStr ? "Wajib" : "Tidak tercantum" }) }] : []),
      { label: "Jurusan serumpun", cell: (f) => {
        const status = stats[f.instansi.slug]?.padananStatus;
        return { value: status === "resmi" ? "Ada SK resmi" : status === "info" ? "Ada info resmi instansi" : "Belum ada info resmi" };
      } },
      { label: "Komponen SKB", cell: (f) => ({ value: stats[f.instansi.slug]?.skbLabel ?? "Cek surat edaran" }) },
      { label: "Dokumen wajib", cell: (f) => ({ value: `${f.persyaratan.filter((s) => s.wajib).length} dokumen`, sub: extractSyaratKritis(f.persyaratan).slice(0, 3).map((t) => t.label).join(", ") || undefined }) },
    ]],
  ];
}

export function compareDocument({ items, stats, verdict, pelamarUpdatedLabel, date }: CompareInput, measure: Measure, qr: Qr | null): Page[] {
  const doc = sheets(measure);
  const label = 112;
  const column = (W - label) / items.length;
  const inner = column - 20;
  const at = (i: number) => X + label + i * column + 10;
  const winner = items.findIndex((f) => f.id === verdict?.winner.id);
  let p = doc.add();
  heading(p, "PERBANDINGAN FORMASI", `${num(items.length)} formasi CPNS 2026`);

  const band = (top: number, height: number) => { if (winner >= 0) p.rect(at(winner) - 10, top, column, height, C.tint); };
  const heads = items.map((f, i) => [
    ...wrap(p, i === winner ? "Unggul menurut data" : `Pilihan ${"ABCD"[i]}`, inner, 10.5, "sans-700", i === winner ? C.brand : C.grey),
    ...wrap(p, prettyJabatan(f.jabatan.nama), inner, 13, "sans-700"),
    ...wrap(p, f.instansi.nama, inner, 11, "sans-500", C.grey),
  ]);
  const head = (top: number) => {
    const height = Math.max(...heads.map(heightOf)) + 24;
    band(top, height);
    p.rect(X, top, W, 1.4, C.ink);
    heads.forEach((lines, i) => drawLines(p, lines, at(i), top + 12));
    return top + height;
  };

  let y = head(198);
  const turn = () => {
    p.rect(X, y, W, 1.4, C.ink);
    p = doc.add();
    y = head(NEXT_TOP);
  };
  for (const [group, rows] of compareRows(items, stats)) {
    rows.forEach((row, r) => {
      const cells = items.map((f) => {
        const { value, sub, best } = row.cell(f);
        return [
          ...wrap(p, value, inner, 12, "sans-600"),
          ...(sub ? wrap(p, sub, inner, 10.5, "sans-500", C.grey) : []),
          ...(best ? wrap(p, best, inner, 10.5, "sans-700", C.brand) : []),
        ];
      });
      const lead = r ? 0 : 30;
      const height = Math.max(...cells.map(heightOf), 12 * LINE) + 12;
      if (y + lead + height > BOTTOM - 30) turn();
      band(y, lead + height);
      p.rect(X, y, W, lead ? 1 : 0.7, lead ? C.ink : C.line);
      if (lead) p.text(group, X, y + 22, { size: 14, font: "serif-700", color: C.brand });
      drawLines(p, wrap(p, row.label, label - 12, 11.5, "sans-500", C.grey), X, y + lead + 6);
      cells.forEach((lines, i) => drawLines(p, lines, at(i), y + lead + 6));
      y += lead + height;
    });
  }
  p.rect(X, y, W, 1.4, C.ink);
  p.text(updated(pelamarUpdatedLabel), X, y + 22, { size: 10.5, color: C.grey });
  return doc.finish(date, qr);
}
