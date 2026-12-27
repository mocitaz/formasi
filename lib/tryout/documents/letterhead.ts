import { COLOR as C, type Page, type Qr } from "./page";

/** Kop dan kaki lembar yang sama untuk semua dokumen A4 Portal CPNS. */
export function drawLetterhead(p: Page, { label, value, foot }: { label: string; value: string; foot: [string, string] }, qr: Qr | null) {
  const X = 56;
  const W = p.w - X * 2;
  p.logo(X + 5, 46, 13, C.grey, C.red);
  p.text("Portal CPNS", X + 47, 61, { size: 21, font: "sans-800" });
  p.text("Formasi & Simulasi CAT 2026", X + 47, 78, { size: 11, color: C.grey });
  p.text(label, X + W, 60, { size: 11, color: C.grey, align: "right" });
  p.text(value, X + W, 78, { size: 13, font: "sans-700", align: "right" });
  p.rect(X, 95, W, 2.6, C.ink);
  p.rect(X, 100, W, 0.8, C.ink);

  const top = p.h - 82;
  p.polygon([[0, top], [p.w, top], [p.w, p.h], [0, p.h]], { from: [300, top], to: [p.w, p.h], colors: [C.deep, C.red] });
  p.polygon([[0, top], [292, top], [356, p.h], [0, p.h]], C.white);
  const hash = p.text("#", X, top + 36, { size: 15, font: "sans-800", color: C.red });
  p.text("WaktunyaCPNS", X + hash, top + 36, { size: 15, font: "sans-800" });
  p.text("portalcpns.com  ·  @dariportalcpns", X, top + 56, { size: 10.5, font: "sans-600", color: C.text });
  const right = X + W - (qr ? 88 : 0);
  p.text(foot[0], right, top + 36, { size: 12.5, font: "sans-700", color: C.white, align: "right" });
  p.text(foot[1], right, top + 56, { size: 10, color: "#FEE2E2", align: "right" });
  if (qr) {
    p.rect(X + W - 73, top - 14, 74, 82, "#E7DFD3");
    p.rect(X + W - 72, top - 13, 72, 80, C.white);
    p.qr(qr, X + W - 65, top - 6, 58);
    p.text("portalcpns.com", X + W - 36, top + 61.5, { size: 7.5, font: "sans-600", color: C.grey, align: "center" });
  }
}
