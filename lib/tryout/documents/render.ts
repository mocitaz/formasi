import { FONTS, type FontId, type Measure, type Qr } from "./page";
import { QR_TARGET } from "./sheet";

/** Dalam poin. */
export const A4: [number, number] = [595.28, 841.89];

let fontFiles: Promise<ReadonlyMap<FontId, Uint8Array>> | null = null;
export const family = (font: FontId) => `dokumen-${font}`;

/** Huruf dokumen diambil sekali, dipakai kanvas dan ditanam ke PDF. */
export function loadFonts() {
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

export function measurer(): Measure {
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

export async function qrMatrix(): Promise<Qr | null> {
  try {
    const { default: QRCode } = await import("qrcode");
    const { size, data } = QRCode.create(QR_TARGET, { errorCorrectionLevel: "M" }).modules;
    return { size, data };
  } catch {
    return null;
  }
}
