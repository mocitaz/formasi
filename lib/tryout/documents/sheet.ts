/**
 * Kanvas kartu skor. Bentuk header dan footer mengikuti template poster Portal CPNS,
 * jadi ubah bersama bila templatenya berubah.
 */
export const INK = "#0F172A";
export const GREY = "#64748B";
export const LINE = "#E7E5E1";
export const RED = "#DC2626";
export const PASS = "#15803D";
export const FAIL = "#B91C1C";
const PAPER = "#FAF9F7";
export const QR_TARGET = "https://portalcpns.com/tryout";

/** Ikon Threads (viewBox 24×24). */
const THREADS = "M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z";

type TextStyle = { size: number; weight?: number; color?: string; align?: CanvasTextAlign };

export class Sheet {
  constructor(readonly ctx: CanvasRenderingContext2D, readonly w: number, readonly h: number, private readonly family: string) {
    ctx.textBaseline = "alphabetic";
  }

  measure(value: string, size: number, weight = 500) {
    this.ctx.font = `${weight} ${size}px ${this.family}`;
    return this.ctx.measureText(value).width;
  }

  /** Menggambar teks dan mengembalikan lebarnya. */
  text(value: string, x: number, y: number, { size, weight = 500, color = INK, align = "left" }: TextStyle) {
    const { ctx } = this;
    const width = this.measure(value, size, weight);
    const left = align === "right" ? x - width : align === "center" ? x - width / 2 : x;
    ctx.fillStyle = color;
    ctx.textAlign = "left";
    ctx.fillText(value, left, y);
    return width;
  }

  /** Memotong teks satu baris dengan elipsis. */
  clip(value: string, width: number, size: number, weight = 500) {
    if (this.measure(value, size, weight) <= width) return value;
    let out = value;
    while (out.length > 1 && this.measure(`${out}…`, size, weight) > width) out = out.slice(0, -1);
    return `${out.trimEnd()}…`;
  }

  wrap(value: string, width: number, size: number, weight = 500, max = 2) {
    const lines = [""];
    for (const word of value.split(/\s+/)) {
      const last = lines[lines.length - 1];
      const next = last ? `${last} ${word}` : word;
      if (!last || this.measure(next, size, weight) <= width) lines[lines.length - 1] = next;
      else lines.push(word);
    }
    return lines.length <= max ? lines : [...lines.slice(0, max - 1), this.clip(lines.slice(max - 1).join(" "), width, size, weight)];
  }

  box(x: number, y: number, w: number, h: number, r: number | number[], color: string) {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.roundRect(x, y, w, h, r);
    this.ctx.fill();
  }

  dot(x: number, y: number, r: number, color: string) {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.arc(x, y, r, 0, Math.PI * 2);
    this.ctx.fill();
  }

  /** Batang capaian, dengan garis hitam di ambang batasnya. */
  bar(x: number, y: number, w: number, h: number, ratio: number, color: string, mark?: number) {
    this.box(x, y, w, h, h / 2, "#EEF0F3");
    const filled = w * Math.max(0, Math.min(1, ratio));
    if (filled > 0) this.box(x, y, Math.max(h, filled), h, h / 2, color);
    if (mark !== undefined) this.box(x + w * mark - h * 0.14, y - h * 0.5, h * 0.28, h * 2, h * 0.14, INK);
  }

  /** Kertas krem dengan pendar halus di dua sudut. */
  paper() {
    const { ctx, w, h } = this;
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, w, h);
    const r = Math.max(w, h) * 0.46;
    for (const [x, y, color, alpha] of [[w * 0.93, h * 0.04, "254,226,226", 0.5], [w * 0.05, h * 0.82, "241,245,249", 0.8]] as const) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
      glow.addColorStop(0, `rgba(${color},${alpha})`);
      glow.addColorStop(1, `rgba(${color},0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }
  }

  /** Logo sembilan titik; x dan y adalah pusat titik pertama. */
  private logo(x: number, y: number, gap: number) {
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
      this.dot(x + col * gap, y + row * gap, gap * 0.32, row === 2 && col === 2 ? RED : GREY);
    }
  }

  header(title: string, note: string) {
    const right = this.w - 56;
    this.logo(60, 50, 12.5);
    this.text("Portal CPNS", 102, 63, { size: 21, weight: 700 });
    this.text("Formasi & Simulasi CAT 2026", 102, 80, { size: 12, color: GREY });
    this.text(title, right, 63, { size: 16, weight: 700, align: "right" });
    this.text(note, right, 80, { size: 12, color: GREY, align: "right" });
  }

  /** Footer merah dengan potongan diagonal putih dan kartu QR yang menembus garis atasnya. */
  footer(lines: [string, string, string], qr: HTMLImageElement | null) {
    const { ctx, w } = this;
    const h = 158;
    const left = 56;
    ctx.save();
    ctx.translate(0, this.h - h);
    const red = ctx.createLinearGradient(0, 0, w, h);
    red.addColorStop(0, "#991B1B");
    red.addColorStop(0.5, "#B91C1C");
    red.addColorStop(1, "#DC2626");
    ctx.fillStyle = red;
    ctx.fillRect(0, 0, w, h + 1);
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(left + 310, 0);
    ctx.lineTo(left + 439, h + 1);
    ctx.lineTo(0, h + 1);
    ctx.closePath();
    ctx.fill();

    const hash = this.text("#", left, 66, { size: 24, weight: 800, color: RED });
    this.text("WaktunyaCPNS", left + hash, 66, { size: 24, weight: 800 });
    const y = 108;
    const social = { size: 15, weight: 600, color: "#334155" };
    ctx.strokeStyle = RED;
    ctx.lineWidth = 1.6;
    let x = left;
    ctx.stroke(new Path2D(`M${x + 8} ${y - 13}a8 8 0 1 0 0 16a8 8 0 1 0 0-16zM${x} ${y - 5}h16M${x + 8} ${y - 13}c-5 4-5 12 0 16c5-4 5-12 0-16`));
    x += 22;
    x += this.text("portalcpns.com", x, y, social) + 10;
    this.dot(x + 1, y - 5, 1.8, "#94A3B8");
    x += 13;
    ctx.beginPath();
    ctx.roundRect(x, y - 13, 16, 16, 5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 8, y - 5, 3.6, 0, Math.PI * 2);
    ctx.stroke();
    this.dot(x + 12.2, y - 9.2, 1.2, RED);
    x += 21;
    ctx.save();
    ctx.translate(x, y - 13);
    ctx.scale(16 / 24, 16 / 24);
    ctx.fillStyle = RED;
    ctx.fill(new Path2D(THREADS));
    ctx.restore();
    x += 22;
    this.text("@dariportalcpns", x, y, social);

    const qrX = w - left - 126;
    const right = qr ? qrX - 24 : w - left;
    this.text(lines[0], right, 58, { size: 20, weight: 700, color: "#FFFFFF", align: "right" });
    this.text(lines[1], right, 86, { size: 15, color: "#FEE2E2", align: "right" });
    this.text(lines[2], right, 120, { size: 12, color: "rgba(255,255,255,0.85)", align: "right" });
    // Tanpa QR pun kartunya tetap lengkap: alamat situs tertulis di kiri
    if (qr) {
      ctx.save();
      ctx.shadowColor = "rgba(15,23,42,0.24)";
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
      this.box(qrX, -28, 126, 168, 16, "#FFFFFF");
      ctx.restore();
      this.box(qrX, -28, 126, 28, [16, 16, 0, 0], INK);
      this.text("coba di sini", qrX + 63, -9, { size: 13, weight: 700, color: "#FFFFFF", align: "center" });
      ctx.drawImage(qr, qrX + 10, 8, 106, 106);
      this.text("portalcpns.com", qrX + 63, 130, { size: 11, weight: 600, color: GREY, align: "center" });
    }
    ctx.restore();
  }
}

/** Kanvas baru dengan huruf situs yang sudah siap dipakai. */
export async function createSheet(w: number, h: number, scale: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser ini tidak bisa membuat gambar.");
  // Nama keluarga font dibaca dari halaman karena next/font memberinya nama acak
  const family = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
  await Promise.all([500, 600, 700, 800].map((weight) => document.fonts.load(`${weight} 24px ${family}`))).catch(() => {});
  ctx.scale(scale, scale);
  return { canvas, sheet: new Sheet(ctx, w, h, family) };
}

export async function loadQr() {
  try {
    const { default: QRCode } = await import("qrcode");
    const image = new window.Image();
    image.src = await QRCode.toDataURL(QR_TARGET, { margin: 0, width: 636, color: { dark: INK, light: "#FFFFFF" } });
    await image.decode();
    return image;
  } catch {
    return null;
  }
}
