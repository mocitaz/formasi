import { expect, it } from "vitest";
import { drawCertificate, CERTIFICATE } from "@/lib/tryout/documents/certificate";
import { buildPdf } from "@/lib/tryout/documents/pdf";
import { Page, printable, type Measure, type Qr } from "@/lib/tryout/documents/page";
import { planTopics, reportPages, REPORT } from "@/lib/tryout/documents/report";
import { describeResult, fileName } from "@/lib/tryout/documents/result";
import { drawScoreCard, CARD } from "@/lib/tryout/documents/score-card";
import { Sheet } from "@/lib/tryout/documents/sheet";
import type { SubTopicStat } from "@/lib/tryout/analytics";
import { predictBknSafeZone } from "@/lib/tryout/predictor";
import type { AttemptRecord } from "@/lib/tryout/runtime";

// Footer menggambar ikon dengan Path2D yang tidak ada di Node
globalThis.Path2D ??= class {} as unknown as typeof Path2D;

type Word = { text: string; x: number; y: number; width: number };

/** Kanvas tiruan: lebar huruf dikira-kira, posisi teks dicatat. */
function cardWords(draw: (s: Sheet) => void) {
  const words: Word[] = [];
  const stack = [[1, 0, 0]];
  const now = () => stack[stack.length - 1];
  const ctx = {
    font: "", textAlign: "left",
    measureText: (value: string) => ({ width: value.length * parseFloat(ctx.font.split(" ")[1]) * 0.55 }),
    fillText: (text: string, x: number, y: number) => {
      const [k, dx, dy] = now();
      const width = ctx.measureText(text).width;
      const left = ctx.textAlign === "right" ? x - width : ctx.textAlign === "center" ? x - width / 2 : x;
      words.push({ text, x: left * k + dx, y: y * k + dy, width: width * k });
    },
    save: () => { stack.push([...now()]); }, restore: () => { stack.pop(); },
    translate: (x: number, y: number) => { const t = now(); t[1] += x * t[0]; t[2] += y * t[0]; },
    scale: (k: number) => { now()[0] *= k; },
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
    ...Object.fromEntries(["fillRect", "beginPath", "roundRect", "fill", "arc", "stroke", "moveTo", "lineTo", "closePath"].map((name) => [name, () => {}])),
  };
  draw(new Sheet(ctx as unknown as CanvasRenderingContext2D, CARD.w, CARD.h, "sans-serif"));
  return words;
}

const measure: Measure = (value) => value.length * 550;
function pageWords({ w, h }: { w: number; h: number }, draw: (p: Page, qr: Qr | null) => void): Word[] {
  const page = new Page(w, h, measure);
  draw(page, null);
  return page.ops.flatMap((op) => (op.type === "text" ? [{ text: op.value, x: op.x, y: op.y, width: op.offsets[op.value.length] }] : []));
}

const attempt = (over: Partial<AttemptRecord> = {}): AttemptRecord => ({
  id: "att-9f40b98f81f0d72f", packageId: "1", packageSlug: "skd-2026-gratis-hots-2", packageTitle: "Tes", examType: "SKD",
  userName: "Peserta Demo", userEmail: "a@example.invalid", instansiSlug: null, instansiNama: null, jalurKebutuhan: "UMUM",
  mode: "EXAM", isFirstAttempt: true, scoreTwk: 100, scoreTiu: 70, scoreTkp: 170, scoreTotal: 340, passedPg: false,
  durationSec: 139, submittedAt: "2026-01-01T00:00:00Z",
  answers: Object.fromEntries(Array.from({ length: 110 }, (_, i) => [`q${i}`, { selected: i < 100 ? "A" : null, score: i < 60 ? 5 : 0, timeSpentSec: 1 }])),
  ...over,
} as AttemptRecord);
const topics = (n: number, category = "TIU") => Array.from({ length: n }, (_, i) => ({ category, subTopic: `Topik ${i}`, total: 1, maxScore: 5, earnedScore: 1, accuracyPct: 20, avgTimeSec: 1 }) as SubTopicStat);
const prediction = predictBknSafeZone({ scoreTotal: 340, passedPg: false, instansiNama: null, maxPossibleScore: 550, kuotaInstansi: null });
const LONG = { userName: "Raden Ajeng Kusumaningtyas Prawirodirdjo Hadiningrat Suryaningrum, S.Kom., M.Kom.", instansiNama: "Kementerian Pendayagunaan Aparatur Negara dan Reformasi Birokrasi" };

it.each([["SKD", {}], ["SKB", { examType: "SKB", scoreSkb: 300 }], ["cumlaude", { jalurKebutuhan: "CUMLAUDE" }], ["nama panjang", LONG]] as const)("semua teks berada di dalam lembar: %s", (_, over) => {
  const r = describeResult({ attempt: attempt(over as Partial<AttemptRecord>), title: "Tryout SKD #15 — TKP Dilema Birokrasi & Anti-Radikalisme", rank: { position: 12, total: 3400 } });
  const sheets = [
    { size: CERTIFICATE, words: pageWords(CERTIFICATE, (p, qr) => drawCertificate(p, r, qr)) },
    { size: CARD, words: cardWords((s) => drawScoreCard(s, r, null)) },
    ...reportPages(r, topics(10), prediction).map((draw) => ({ size: REPORT, words: pageWords(REPORT, draw) })),
  ];
  for (const { size, words } of sheets) {
    expect(words.length).toBeGreaterThan(10);
    for (const t of words) {
      expect(t.x, t.text).toBeGreaterThanOrEqual(0);
      expect(t.x + t.width, t.text).toBeLessThanOrEqual(size.w);
      expect(t.y, t.text).toBeLessThanOrEqual(size.h);
    }
  }
});

it("rapor satu lembar untuk paket yang ada, dan bertambah utuh kalau topiknya sangat banyak", () => {
  const r = describeResult({ attempt: attempt(), title: "Tes" });
  expect(reportPages(r, [...topics(5, "TWK"), ...topics(10), ...topics(6, "TKP")], prediction)).toHaveLength(1);
  expect(reportPages(r, topics(13, "SKB"), null)).toHaveLength(1);
  expect(reportPages(r, [], prediction)).toHaveLength(1);
  const many = [...topics(5, "TWK"), ...topics(40), ...topics(6, "TKP")];
  const { first, rest } = planTopics(many, true);
  expect(first).toBeNull();
  expect(rest.flat().flatMap((c) => c.items)).toHaveLength(many.length);
  expect(reportPages(r, many, prediction)).toHaveLength(1 + rest.length);
});

it("ambang batas mengikuti jalur peserta", () => {
  const umum = describeResult({ attempt: attempt(), title: "Tes" });
  expect(umum.rows.map((x) => x.note)).toEqual(["Lolos", "Kurang 10", "Lolos"]);
  const cumlaude = describeResult({ attempt: attempt({ jalurKebutuhan: "CUMLAUDE" }), title: "Tes" });
  expect(cumlaude.rows.map((x) => x.of)).toEqual([undefined, "85", undefined]);
  expect(cumlaude.totalNote).toBe("Ambang total 311");
});

it("PDF berisi tepat satu halaman per lembar, teks asli, dan tabel xref yang benar", () => {
  const page = new Page(794, 1123, measure);
  page.text("A (B) — é", 10, 20, { size: 12 });
  const pdf = buildPdf({ pages: [page, page], size: [595.28, 841.89], title: "Rapor", fonts: new Map([["sans-500", new Uint8Array([0, 1, 0, 0])]]), measure });
  const text = new TextDecoder("latin1").decode(pdf);
  expect(text.match(/\/Type \/Page /g)).toHaveLength(2);
  expect(text).toContain("/Count 2");
  expect(text).toContain("[<4120284229209720e9>] TJ");
  expect(text).not.toContain("/Image");
  const start = Number(text.match(/startxref\n(\d+)/)![1]);
  expect(text.slice(start, start + 4)).toBe("xref");
  [...text.matchAll(/^(\d{10}) 00000 n/gm)].forEach((m, i) => expect(text.slice(Number(m[1])).startsWith(`${i + 1} 0 obj`)).toBe(true));
});

it("huruf di luar huruf dokumen dikembalikan ke huruf dasarnya", () => {
  expect(printable("Nguyễn Šárka  é 😀")).toBe("Nguyen Sárka é");
});

it("nama file terbaca dan aman", () => {
  expect(fileName("Rapor", "Tryout SKD #02 — HOTS Campuran", "Peserta Demo", "pdf")).toBe("Rapor - Tryout SKD 02 HOTS Campuran - Peserta Demo.pdf");
  expect(fileName("Kartu Skor", "SKB #02 — Keuangan Negara, APBN & Perpajakan (Gratis)", "A/B: <C>", "png")).toBe("Kartu Skor - SKB 02 Keuangan Negara APBN dan Perpajakan - A B C.png");
});
