import type { FontId, Measure, Page, Point } from "./page";

const WINDOWS_1252: Record<string, number> = { "…": 0x85, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95, "–": 0x96, "—": 0x97 };
const CHARS: [number, string][] = [
  ...Array.from({ length: 224 }, (_, i): [number, string] => [32 + i, i < 95 || i >= 128 ? String.fromCharCode(32 + i) : ""]),
];
for (const [ch, code] of Object.entries(WINDOWS_1252)) CHARS[code - 32][1] = ch;

const byte = (ch: string) => WINDOWS_1252[ch] ?? (ch.charCodeAt(0) < 256 ? ch.charCodeAt(0) : 0x3f);
const hex = (code: number, digits = 2) => code.toString(16).padStart(digits, "0");
const n = (value: number) => String(Math.round(value * 1000) / 1000);
const rgb = (color: string) => [1, 3, 5].map((i) => n(parseInt(color.slice(i, i + 2), 16) / 255)).join(" ");

/**
 * PDF vektor tanpa pustaka: teksnya teks sungguhan dengan huruf yang ditanam, jadi tajam di semua ukuran,
 * bisa dicari dan disalin. Jumlah lembarnya persis sama dengan jumlah `pages`.
 */
export function buildPdf({ pages, size: [W, H], title, fonts, measure }: {
  pages: Page[];
  /** Ukuran kertas dalam poin. */
  size: [number, number];
  title: string;
  fonts: ReadonlyMap<FontId, Uint8Array>;
  measure: Measure;
}): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (data: string | Uint8Array) => {
    const bytes = typeof data === "string" ? encoder.encode(data) : data;
    parts.push(bytes);
    length += bytes.length;
  };
  let last = 2;
  const object = (dict: string, stream?: Uint8Array, id = ++last) => {
    offsets[id] = length;
    push(`${id} 0 obj\n${dict}\n`);
    if (stream) { push("stream\n"); push(stream); push("\nendstream\n"); }
    push("endobj\n");
    return id;
  };

  push("%PDF-1.7\n");
  push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const used = [...new Set(pages.flatMap((page) => page.ops.flatMap((op) => (op.type === "text" ? [op.font] : []))))];
  const widths = new Map(used.map((font) => [font, CHARS.map(([, ch]) => (ch ? measure(ch, font) : 0))]));
  const fontRefs = used.map((font, i) => {
    const file = fonts.get(font);
    if (!file) throw new Error(`Huruf ${font} belum dimuat.`);
    const name = `PCPNS${String.fromCharCode(65 + i)}+${font}`;
    const data = object(`<< /Length ${file.length} /Length1 ${file.length} >>`, file);
    const flags = font.startsWith("serif") ? (font === "serif-italic" ? 98 : 34) : 32;
    const descriptor = object(`<< /Type /FontDescriptor /FontName /${name} /Flags ${flags} /FontBBox [-200 -300 1400 1050] /ItalicAngle ${font === "serif-italic" ? -14 : 0} /Ascent 950 /Descent -250 /CapHeight 700 /StemV 90 /FontFile2 ${data} 0 R >>`);
    return object(`<< /Type /Font /Subtype /TrueType /BaseFont /${name} /Encoding /WinAnsiEncoding /FirstChar 32 /LastChar 255 /Widths [${widths.get(font)!.map(n).join(" ")}] /FontDescriptor ${descriptor} 0 R >>`);
  });

  const pageRefs = pages.map((page) => {
    const k = W / page.w;
    const px = (x: number) => n(x * k);
    const py = (y: number) => n(H - y * k);
    const at = ([x, y]: Point) => `${px(x)} ${py(y)}`;
    const shadings: string[] = [];
    const out = page.ops.map((op) => {
      if (op.type === "text") {
        // Selisih antara letak yang diinginkan dan lebar huruf bawaan ditulis sebagai penyesuaian TJ
        const own = widths.get(op.font)!;
        const run = Array.from({ length: op.value.length }, (_, i) => {
          const code = byte(op.value[i]);
          const step = ((op.offsets[i + 1] - op.offsets[i]) * 1000) / op.size;
          const shift = i < op.value.length - 1 ? own[code - 32] - step : 0;
          return `<${hex(code)}>${Math.abs(shift) > 0.5 ? n(shift) : ""}`;
        }).join("").replace(/></g, "");
        return `BT /F${used.indexOf(op.font)} ${n(op.size * k)} Tf ${rgb(op.color)} rg ${px(op.x)} ${py(op.y)} Td [${run}] TJ ET`;
      }
      if (op.type === "rect") return `${rgb(op.color)} rg ${px(op.x)} ${py(op.y + op.h)} ${px(op.w)} ${px(op.h)} re f`;
      if (op.type === "frame") return `${rgb(op.color)} RG ${px(op.width)} w ${px(op.x)} ${py(op.y + op.h)} ${px(op.w)} ${px(op.h)} re S`;
      if (op.type === "circle") {
        const { x, y, r } = op;
        const c = r * 0.5523;
        const path = `${at([x + r, y])} m ${at([x + r, y + c])} ${at([x + c, y + r])} ${at([x, y + r])} c ${at([x - c, y + r])} ${at([x - r, y + c])} ${at([x - r, y])} c ${at([x - r, y - c])} ${at([x - c, y - r])} ${at([x, y - r])} c ${at([x + c, y - r])} ${at([x + r, y - c])} ${at([x + r, y])} c h`;
        return op.width ? `${rgb(op.color)} RG ${px(op.width)} w ${path} S` : `${rgb(op.color)} rg ${path} f`;
      }
      const path = `${op.points.map((p, i) => `${at(p)} ${i ? "l" : "m"}`).join(" ")} h`;
      if (typeof op.fill === "string") return `${rgb(op.fill)} rg ${path} f`;
      const { from, to, colors } = op.fill;
      shadings.push(`/S${shadings.length} << /ShadingType 2 /ColorSpace /DeviceRGB /Coords [${at(from)} ${at(to)}] /Extend [true true] /Function << /FunctionType 2 /Domain [0 1] /C0 [${rgb(colors[0])}] /C1 [${rgb(colors[1])}] /N 1 >> >>`);
      return `q ${path} W n /S${shadings.length - 1} sh Q`;
    });
    const content = encoder.encode(out.join("\n"));
    const stream = object(`<< /Length ${content.length} >>`, content);
    return object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << ${fontRefs.map((id, i) => `/F${i} ${id} 0 R`).join(" ")} >> /Shading << ${shadings.join(" ")} >> >> /Contents ${stream} 0 R >>`);
  });

  object(`<< /Type /Pages /Count ${pages.length} /Kids [${pageRefs.map((id) => `${id} 0 R`).join(" ")}] >>`, undefined, 2);
  object("<< /Type /Catalog /Pages 2 0 R /Lang (id-ID) /ViewerPreferences << /DisplayDocTitle true >> >>", undefined, 1);
  const utf16 = Array.from({ length: title.length }, (_, i) => hex(title.charCodeAt(i), 4)).join("");
  const info = object(`<< /Title <feff${utf16}> /Author (Portal CPNS) /Creator (portalcpns.com) >>`);
  const xref = length;
  push(`xref\n0 ${last + 1}\n0000000000 65535 f \n${Array.from({ length: last }, (_, i) => `${String(offsets[i + 1]).padStart(10, "0")} 00000 n \n`).join("")}`);
  push(`trailer\n<< /Size ${last + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const file = new Uint8Array(length);
  let position = 0;
  for (const part of parts) { file.set(part, position); position += part.length; }
  return file;
}
