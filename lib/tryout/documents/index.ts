import { CERTIFICATE, drawCertificate } from "./certificate";
import { FONTS, Page, paint, type FontId, type Measure, type Qr } from "./page";
import { buildPdf } from "./pdf";
import { REPORT, reportPages } from "./report";
import { describeResult, fileName, type ResultInput } from "./result";
import { CARD, drawScoreCard } from "./score-card";
import { QR_TARGET, createSheet, loadQr } from "./sheet";

export type { ResultInput } from "./result";
export type DocumentKind = "report" | "certificate" | "card";
export type DocumentFile = { format: "PDF" | "PNG"; name: string; url: string };
/** Gambar pratinjau per lembar dan berkas yang siap diunduh. */
export type PreparedDocument = { previews: string[]; ratio: number; files: DocumentFile[] };

const A4: [number, number] = [595.28, 841.89];
/** 2,5 kali 96 dpi: tajam saat dicetak, dan masih di bawah batas kanvas iPhone. */
const PNG_SCALE = 2.5;

function toUrl(canvas: HTMLCanvasElement) {
  return new Promise<string>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error("Gagal membuat gambar."))), "image/png"));
}

let fontFiles: Promise<ReadonlyMap<FontId, Uint8Array>> | null = null;
const family = (font: FontId) => `dokumen-${font}`;

/** Huruf dokumen diambil sekali, dipakai kanvas dan ditanam ke PDF. */
function loadFonts() {
  fontFiles ??= Promise.all(FONTS.map(async (font): Promise<[FontId, Uint8Array]> => {
    const response = await fetch(`/fonts/dokumen/${font}.ttf`);
    if (!response.ok) throw new Error("Huruf dokumen gagal dimuat.");
    const data = await response.arrayBuffer();
    document.fonts.add(await new FontFace(family(font), data.slice(0)).load());
    return [font, new Uint8Array(data)];
  })).then((entries) => new Map(entries)).catch((error) => {
    fontFiles = null;
    throw error;
  });
  return fontFiles;
}

function measurer(): Measure {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) throw new Error("Browser ini tidak bisa membuat dokumen.");
  const cache = new Map<string, number>();
  return (value, font) => {
    const key = `${font}:${value}`;
    let width = cache.get(key);
    if (width === undefined) {
      ctx.font = `1000px ${family(font)}`;
      width = ctx.measureText(value).width;
      cache.set(key, width);
    }
    return width;
  };
}

async function qrMatrix(): Promise<Qr | null> {
  try {
    const { default: QRCode } = await import("qrcode");
    const { size, data } = QRCode.create(QR_TARGET, { errorCorrectionLevel: "M" }).modules;
    return { size, data };
  } catch {
    return null;
  }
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
