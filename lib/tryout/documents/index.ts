import { CERTIFICATE, drawCertificate } from "./certificate";
import { Page, paint } from "./page";
import { buildPdf } from "./pdf";
import { A4, family, loadFonts, measurer, qrMatrix } from "./render";
import { REPORT, reportPages } from "./report";
import { describeResult, fileName, type ResultInput } from "./result";
import { CARD, drawScoreCard } from "./score-card";
import { createSheet, loadQr } from "./sheet";

export type { ResultInput } from "./result";
export type DocumentKind = "report" | "certificate" | "card";
export type DocumentFile = { format: "PDF" | "PNG"; name: string; url: string };
/** Gambar pratinjau per lembar dan berkas yang siap diunduh. */
export type PreparedDocument = { previews: string[]; ratio: number; files: DocumentFile[] };

/** 2,5 kali 96 dpi: tajam saat dicetak, dan masih di bawah batas kanvas iPhone. */
const PNG_SCALE = 2.5;

function toUrl(canvas: HTMLCanvasElement) {
  return new Promise<string>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error("Gagal membuat gambar."))), "image/png"));
}

/** Menyiapkan satu dokumen hasil di browser: pratinjau lebih dulu, berkasnya langsung siap diunduh. */
export async function prepareDocument(kind: DocumentKind, input: ResultInput): Promise<PreparedDocument> {
  const result = describeResult(input);
  const name = (label: Parameters<typeof fileName>[0], extension: "pdf" | "png") => fileName(label, result.title, result.name, extension);
  if (kind === "card") {
    const { canvas, sheet } = await createSheet(CARD.w, CARD.h, 2);
    drawScoreCard(sheet, result, await loadQr());
    const url = await toUrl(canvas);
    return { previews: [url], ratio: CARD.w / CARD.h, files: [{ format: "PNG", name: name("Kartu Skor", "png"), url }] };
  }

  const [fonts, qr] = await Promise.all([loadFonts(), qrMatrix()]);
  const measure = measurer();
  const certificate = kind === "certificate";
  const { w, h } = certificate ? CERTIFICATE : REPORT;
  const draws = certificate ? [(page: Page) => drawCertificate(page, result, qr)] : reportPages(result, input.topics ?? [], input.prediction ?? null);
  const pages = draws.map((draw) => {
    const page = new Page(w, h, measure);
    draw(page, qr);
    return page;
  });
  const previews = await Promise.all(pages.map((page) => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * PNG_SCALE);
    canvas.height = Math.round(h * PNG_SCALE);
    const ctx = canvas.getContext("2d")!;
    ctx.scale(PNG_SCALE, PNG_SCALE);
    paint(ctx, page, family);
    return toUrl(canvas);
  }));
  const pdfName = name(certificate ? "Sertifikat" : "Rapor", "pdf");
  const pdf = buildPdf({ pages, size: certificate ? [A4[1], A4[0]] : A4, title: pdfName.replace(/\.pdf$/, ""), fonts, measure });
  const files: DocumentFile[] = [{ format: "PDF", name: pdfName, url: URL.createObjectURL(new Blob([pdf], { type: "application/pdf" })) }];
  if (certificate) files.push({ format: "PNG", name: name("Sertifikat", "png"), url: previews[0] });
  return { previews, ratio: w / h, files };
}

export function releaseDocument({ previews, files }: PreparedDocument) {
  for (const url of new Set([...previews, ...files.map((f) => f.url)])) URL.revokeObjectURL(url);
}
