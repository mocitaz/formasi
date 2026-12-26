import { isStandardSkd } from "@/components/dashboard/recommendation";
import { skdChecks } from "@/components/dashboard/useDashboardProgress";
import type { AttemptRecord } from "@/lib/tryout/runtime";
import { summarizeAttempt } from "@/lib/tryout/attempt-summary";

/**
 * Kartu skor PNG 1080×1350 (rasio 4:5) dengan header dan footer paten poster Portal CPNS.
 * Ukuran huruf header dan footer mengikuti template, jadi ubah bersama bila templatenya berubah.
 */
const W = 1080;
const H = 1350;
const FOOTER = H - 158;
const INK = "#0F172A";
const GREY = "#64748B";
const RED = "#DC2626";
const PASS = "#15803D";
const FAIL = "#B91C1C";
const QR_TARGET = "https://portalcpns.com/tryout";

/** Ikon Threads (viewBox 24×24). */
const THREADS = "M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z";

export type CardRank = { position: number; total: number } | null;

type Row = { label: string; name: string; value: string; ratio: number; mark?: number; status?: string; ok?: boolean };

const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new window.Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = src;
});

export async function downloadScoreCardPng(attempt: AttemptRecord, pkgTitle: string, totalQuestions = 110, rank: CardRank = null) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Nama keluarga font dibaca dari halaman karena next/font memberinya nama acak
  const family = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
  await Promise.all([400, 500, 600, 700, 800].map((w) => document.fonts.load(`${w} 24px ${family}`))).catch(() => {});

  const isSkb = attempt.examType === "SKB" || (attempt.scoreSkb ?? 0) > 0;
  const summary = summarizeAttempt(attempt);
  const standard = isStandardSkd(summary);
  const maxScore = Math.max(1, totalQuestions * 5);
  const score = isSkb ? (attempt.scoreSkb ?? attempt.scoreTotal) : attempt.scoreTotal;

  const font = (size: number, weight: number) => { ctx.font = `${weight} ${size}px ${family}`; };
  const text = (value: string, x: number, y: number, size: number, weight = 500, color = INK, align: CanvasTextAlign = "left") => {
    font(size, weight);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
    return ctx.measureText(value).width;
  };
  const box = (x: number, y: number, w: number, h: number, r: number | number[], color: string | CanvasGradient) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };
  const dot = (x: number, y: number, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  /** Maksimal dua baris; sisanya dipotong dengan elipsis. */
  const wrap = (value: string, width: number, size: number, weight: number) => {
    font(size, weight);
    const out = [""];
    for (const word of value.split(" ")) {
      const last = out[out.length - 1];
      const next = last ? `${last} ${word}` : word;
      if (!last || ctx.measureText(next).width <= width) out[out.length - 1] = next;
      else out.push(word);
    }
    return out.length <= 2 ? out : [out[0], `${out[1].replace(/.{2}$/, "")}…`];
  };

  // Latar dan pendar halus
  ctx.fillStyle = "#FAF9F7";
  ctx.fillRect(0, 0, W, H);
  for (const [x, y, color] of [[W - 80, 60, "rgba(254,226,226,"], [60, 1100, "rgba(241,245,249,"]] as const) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 620);
    glow.addColorStop(0, `${color}${x > W / 2 ? 0.45 : 0.72})`);
    glow.addColorStop(1, `${color}0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }

  // Header: logo sembilan titik, nama, dan info ringkas di kanan
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
    dot(60 + col * 12.5, 50 + row * 12.5, 4, row === 2 && col === 2 ? RED : GREY);
  }
  text("Portal CPNS", 102, 63, 21, 700);
  text("Formasi & Simulasi CAT 2026", 102, 80, 12, 500, GREY);
  const date = new Date(attempt.submittedAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
  text(isSkb ? "Tryout SKB" : "Tryout SKD", W - 56, 63, 16, 700, INK, "right");
  text(date, W - 56, 80, 12, 500, GREY, "right");

  // Peserta dan paket
  const firstName = (attempt.userName.trim().split(/\s+/)[0] || "Peserta").slice(0, 18);
  text("Hasil tryout", 56, 192, 24, 500, GREY);
  text(firstName, 56, 256, 58, 800);
  const title = wrap(pkgTitle.replace(/\s*\(Gratis\)$/, ""), W - 112, 30, 600);
  title.forEach((line, i) => text(line, 56, 308 + i * 40, 30, 600, "#334155"));

  // Skor total dan status
  const top = 308 + title.length * 40;
  const scoreWidth = text(String(score), 48, top + 206, 220, 800);
  text(`/ ${maxScore}`, 72 + scoreWidth, top + 206, 44, 600, GREY);
  const status = isSkb ? "Skor SKB CAT" : !standard ? "Latihan SKD" : attempt.passedPg ? "Lolos passing grade" : "Belum lolos passing grade";
  text(status, 56, top + 270, 36, 700, isSkb || !standard ? INK : attempt.passedPg ? PASS : FAIL);

  // Rincian
  let rows: Row[];
  if (isSkb) {
    const correct = Object.values(attempt.answers).filter((a) => a.score === 5).length;
    rows = [
      { label: "Skala 100", name: "Nilai konversi", value: ((score / maxScore) * 100).toFixed(1).replace(".", ","), ratio: score / maxScore },
      { label: "Bobot 60%", name: "Kontribusi ke nilai akhir", value: `${((score / maxScore) * 60).toFixed(1).replace(".", ",")} dari 60`, ratio: score / maxScore },
      { label: "Soal tepat", name: "Jawaban bernilai penuh", value: `${correct} dari ${totalQuestions}`, ratio: correct / Math.max(1, totalQuestions) },
    ];
  } else {
    const checks = standard ? skdChecks(summary, attempt.jalurKebutuhan) : [];
    rows = ([["TWK", "Wawasan Kebangsaan", attempt.scoreTwk, 150], ["TIU", "Intelegensia Umum", attempt.scoreTiu, 175], ["TKP", "Karakteristik Pribadi", attempt.scoreTkp, 225]] as const)
      .map(([code, name, value, max]) => {
        const check = checks.find((c) => c.code === code);
        return check
          ? { label: code, name, value: `${value} dari ${check.pg}`, ratio: value / max, mark: check.pg / max, ok: check.ok, status: check.ok ? "Lolos" : `Kurang ${check.pg - value}` }
          : { label: code, name, value: String(value), ratio: value / max };
      });
  }
  const panelTop = top + 312;
  ctx.save();
  ctx.shadowColor = "rgba(15,23,42,0.07)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  box(56, panelTop, W - 112, 354, 28, "#FFFFFF");
  ctx.restore();
  rows.forEach((row, i) => {
    const y = panelTop + 62 + i * 108;
    const labelWidth = text(row.label, 96, y, 28, 800);
    text(row.name, 108 + labelWidth, y, 20, 500, GREY);
    text(row.value, W - 96, y, 28, 700, INK, "right");
    const barWidth = row.status ? 732 : 888;
    box(96, y + 20, barWidth, 14, 7, "#EEF0F3");
    const filled = barWidth * Math.max(0, Math.min(1, row.ratio));
    if (filled > 0) box(96, y + 20, Math.max(14, filled), 14, 7, row.ok ? PASS : "#B91C1C");
    if (row.mark !== undefined) box(96 + barWidth * row.mark - 2, y + 13, 4, 28, 2, INK);
    if (row.status) text(row.status, W - 96, y + 35, 20, 700, row.ok ? PASS : FAIL, "right");
  });
  if (standard && !isSkb) text("Garis hitam menandai ambang batas.", 56, panelTop + 394, 18, 500, GREY);
  if (rank) {
    text(`Peringkat ${rank.position.toLocaleString("id-ID")} dari ${rank.total.toLocaleString("id-ID")} peserta`, W - 56, panelTop + 394, 24, 700, INK, "right");
  }

  // Footer paten: merah di kanan, potongan diagonal putih di kiri
  const red = ctx.createLinearGradient(0, FOOTER, W, H);
  red.addColorStop(0, "#991B1B");
  red.addColorStop(0.5, "#B91C1C");
  red.addColorStop(1, "#DC2626");
  ctx.fillStyle = red;
  ctx.fillRect(0, FOOTER, W, H - FOOTER);
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(0, FOOTER);
  ctx.lineTo(495 * 0.74, FOOTER);
  ctx.lineTo(495, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  const hash = text("#", 56, FOOTER + 66, 24, 800, RED);
  text("WaktunyaCPNS", 56 + hash, FOOTER + 66, 24, 800);

  const line = FOOTER + 108;
  ctx.strokeStyle = RED;
  ctx.lineWidth = 1.6;
  const stroke = (path: Path2D) => ctx.stroke(path);
  // globe
  let x = 56;
  stroke(new Path2D(`M${x + 8} ${line - 13}a8 8 0 1 0 0 16a8 8 0 1 0 0-16zM${x} ${line - 5}h16M${x + 8} ${line - 13}c-5 4-5 12 0 16c5-4 5-12 0-16`));
  x += 22;
  x += text("portalcpns.com", x, line, 15, 600, "#334155") + 10;
  x += text("·", x, line, 15, 600, "#334155") + 10;
  // Instagram
  ctx.beginPath();
  ctx.roundRect(x, line - 13, 16, 16, 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 8, line - 5, 3.6, 0, Math.PI * 2);
  ctx.stroke();
  dot(x + 12.2, line - 9.2, 1.2, RED);
  x += 21;
  // Threads
  ctx.save();
  ctx.translate(x, line - 13);
  ctx.scale(16 / 24, 16 / 24);
  ctx.fillStyle = RED;
  ctx.fill(new Path2D(THREADS));
  ctx.restore();
  x += 22;
  text("@dariportalcpns", x, line, 15, 600, "#334155");

  // Ajakan di sisi merah, rata kanan di sebelah kartu QR
  const qrX = W - 56 - 126;
  const right = qrX - 24;
  text("Coba Simulasi CAT Gratis", right, FOOTER + 58, 20, 700, "#FFFFFF", "right");
  text("Scan QR untuk buka portalcpns.com", right, FOOTER + 86, 15, 500, "#FEE2E2", "right");
  text("Platform independen untuk persiapan seleksi CPNS 2026", right, FOOTER + 122, 11, 500, "rgba(255,255,255,0.8)", "right");

  // Kartu QR mengambang menembus garis atas footer
  const qrY = FOOTER - 28;
  ctx.save();
  ctx.shadowColor = "rgba(15,23,42,0.24)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  box(qrX, qrY, 126, 168, 16, "#FFFFFF");
  ctx.restore();
  box(qrX, qrY, 126, 28, [16, 16, 0, 0], INK);
  text("coba di sini", qrX + 63, qrY + 19, 13, 700, "#FFFFFF", "center");
  try {
    const { default: QRCode } = await import("qrcode");
    const code = await loadImage(await QRCode.toDataURL(QR_TARGET, { margin: 0, width: 424, color: { dark: INK, light: "#FFFFFF" } }));
    ctx.drawImage(code, qrX + 10, qrY + 36, 106, 106);
  } catch {
    // Tanpa QR pun kartu tetap bisa diunduh; alamatnya tertulis di bawah
  }
  text("portalcpns.com", qrX + 63, qrY + 158, 11, 600, GREY, "center");

  const link = document.createElement("a");
  link.download = `kartu-skor-portalcpns-${score}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
