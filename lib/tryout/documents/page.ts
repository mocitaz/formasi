/**
 * Satu lembar dokumen sebagai daftar bentuk. Daftar yang sama digambar ke kanvas (pratinjau dan PNG)
 * dan ditulis sebagai vektor ke PDF, jadi keduanya selalu persis sama.
 */
export const COLOR = {
  ink: "#0F172A", text: "#334155", grey: "#64748B", line: "#DDD6CB", paper: "#FDFBF7", tint: "#F5F0E8",
  red: "#DC2626", deep: "#991B1B", brand: "#B91C1C", pass: "#15803D", amber: "#D97706", white: "#FFFFFF",
};

export const FONTS = ["sans-500", "sans-600", "sans-700", "sans-800", "serif-400", "serif-700", "serif-italic"] as const;
export type FontId = (typeof FONTS)[number];
export type Point = [number, number];
export type Op =
  | { type: "text"; value: string; x: number; y: number; size: number; font: FontId; color: string; /** Jarak tiap huruf dari awal teks. */ offsets: number[] }
  | { type: "rect"; x: number; y: number; w: number; h: number; color: string }
  | { type: "frame"; x: number; y: number; w: number; h: number; color: string; width: number }
  | { type: "circle"; x: number; y: number; r: number; color: string; /** Diisi bila hanya garis luar. */ width?: number }
  | { type: "polygon"; points: Point[]; fill: string | { from: Point; to: Point; colors: [string, string] } };
/** Lebar teks dalam ukuran 1000, termasuk kerning. */
export type Measure = (value: string, font: FontId) => number;
export type Qr = { size: number; data: ArrayLike<number> };

/** Huruf serifnya hanya memuat huruf Latin dasar; nama beraksen memakai huruf sans. */
const SERIF_SAFE = /^[\x20-\x23\x25-\x3b\x3d\x3f-\x5b\x5d\x5f\x61-\x7a–—‘’“”]*$/;
/** Karakter yang ada di huruf dokumen. Sisanya dikembalikan ke huruf dasarnya, atau dibuang. */
const KNOWN = /[\x20-\x7e\xa1-\xac\xae-\xff–—‘’“”…•]/;

export function printable(value: string) {
  return Array.from(value.normalize("NFC"), (ch) => (KNOWN.test(ch) ? ch : Array.from(ch.normalize("NFD")).filter((c) => KNOWN.test(c)).join(""))).join("").replace(/\s+/g, " ").trim();
}

type TextStyle = { size: number; font?: FontId; color?: string; align?: "left" | "center" | "right"; /** Renggang antarhuruf. */ tracking?: number };

export class Page {
  readonly ops: Op[] = [];

  constructor(readonly w: number, readonly h: number, private readonly measureText: Measure) {
    this.rect(0, 0, w, h, COLOR.paper);
  }

  private resolve(value: string, font: FontId): FontId {
    return font.startsWith("serif") && !SERIF_SAFE.test(value) ? (font === "serif-700" ? "sans-700" : "sans-500") : font;
  }

  width(value: string, size: number, font: FontId = "sans-500", tracking = 0) {
    return (this.measureText(value, this.resolve(value, font)) * size) / 1000 + tracking * Math.max(0, value.length - 1);
  }

  text(raw: string, x: number, y: number, { size, font: wanted = "sans-500", color = COLOR.ink, align = "left", tracking = 0 }: TextStyle) {
    const value = printable(raw);
    const font = this.resolve(value, wanted);
    const offsets = Array.from({ length: value.length + 1 }, (_, i) => (this.measureText(value.slice(0, i), font) * size) / 1000 + tracking * Math.max(0, i === value.length ? i - 1 : i));
    const width = offsets[value.length];
    const left = align === "right" ? x - width : align === "center" ? x - width / 2 : x;
    if (value) this.ops.push({ type: "text", value, x: left, y, size, font, color, offsets });
    return width;
  }

  /** Mengecilkan huruf sampai muat, lalu memotong dengan elipsis bila tetap tidak muat. */
  fitted(raw: string, x: number, y: number, width: number, { min, ...style }: TextStyle & { min: number }) {
    let value = printable(raw);
    const natural = this.width(value, style.size, style.font);
    const size = natural <= width ? style.size : Math.max(min, Math.floor((style.size * width * 10) / natural) / 10);
    if (this.width(value, size, style.font) > width) {
      // Huruf serif tidak punya karakter elipsis
      const dots = style.font?.startsWith("serif") ? "..." : "…";
      while (value.length > 1 && this.width(value + dots, size, style.font) > width) value = value.slice(0, -1);
      value = value.trimEnd() + dots;
    }
    return this.text(value, x, y, { ...style, size });
  }

  rect(x: number, y: number, w: number, h: number, color: string) {
    this.ops.push({ type: "rect", x, y, w, h, color });
  }

  frame(inset: number, width: number, color: string) {
    this.ops.push({ type: "frame", x: inset, y: inset, w: this.w - inset * 2, h: this.h - inset * 2, color, width });
  }

  circle(x: number, y: number, r: number, color: string, width?: number) {
    this.ops.push({ type: "circle", x, y, r, color, width });
  }

  polygon(points: Point[], fill: Extract<Op, { type: "polygon" }>["fill"]) {
    this.ops.push({ type: "polygon", points, fill });
  }

  logo(x: number, y: number, gap: number, color: string, accent: string) {
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
      this.circle(x + col * gap, y + row * gap, gap * 0.32, row === 2 && col === 2 ? accent : color);
    }
  }

  qr({ size, data }: Qr, x: number, y: number, width: number) {
    const cell = width / size;
    // Modul yang bersebelahan digabung jadi satu garis supaya tidak ada celah tipis
    for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) {
      if (!data[row * size + col]) continue;
      const start = col;
      while (col + 1 < size && data[row * size + col + 1]) col++;
      this.rect(x + start * cell, y + row * cell, (col - start + 1) * cell, cell + 0.02, COLOR.ink);
    }
  }
}

/** Menggambar daftar bentuk ke kanvas. `family` memetakan huruf dokumen ke nama font di browser. */
export function paint(ctx: CanvasRenderingContext2D, page: Page, family: (font: FontId) => string) {
  const trace = (points: Point[]) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  };
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  for (const op of page.ops) {
    if (op.type === "text") {
      ctx.fillStyle = op.color;
      ctx.font = `${op.size}px ${family(op.font)}`;
      // Per huruf, supaya letaknya sama dengan di PDF
      Array.from({ length: op.value.length }, (_, i) => ctx.fillText(op.value[i], op.x + op.offsets[i], op.y));
    } else if (op.type === "rect") {
      ctx.fillStyle = op.color;
      ctx.fillRect(op.x, op.y, op.w, op.h);
    } else if (op.type === "frame") {
      ctx.strokeStyle = op.color;
      ctx.lineWidth = op.width;
      ctx.strokeRect(op.x, op.y, op.w, op.h);
    } else if (op.type === "circle") {
      ctx.beginPath();
      ctx.arc(op.x, op.y, op.r, 0, Math.PI * 2);
      if (op.width) { ctx.strokeStyle = op.color; ctx.lineWidth = op.width; ctx.stroke(); } else { ctx.fillStyle = op.color; ctx.fill(); }
    } else {
      if (typeof op.fill === "string") ctx.fillStyle = op.fill;
      else {
        const { from, to, colors } = op.fill;
        const gradient = ctx.createLinearGradient(...from, ...to);
        gradient.addColorStop(0, colors[0]);
        gradient.addColorStop(1, colors[1]);
        ctx.fillStyle = gradient;
      }
      trace(op.points);
      ctx.fill();
    }
  }
}
