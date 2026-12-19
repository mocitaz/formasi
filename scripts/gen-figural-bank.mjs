import fs from "node:fs";
import path from "node:path";

const REPO = process.cwd();
const IMG_DIR = path.join(REPO, "public", "images", "soal", "v2");
fs.mkdirSync(IMG_DIR, { recursive: true });

const KEYS = ["A", "B", "C", "D", "E"];

// Deterministic PRNG (Mulberry32)
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithKey(items, correctIdx, rng) {
  const tagged = items.map((item, idx) => ({ item, isCorrect: idx === correctIdx }));
  for (let i = tagged.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
  }
  const ansIdx = tagged.findIndex((t) => t.isCorrect);
  return { list: tagged.map((t) => t.item), ansKey: KEYS[ansIdx] };
}

/* -------------------- High-Clarity Geometric Primitives -------------------- */
// All tiles draw inside a 120×120 coordinate space (centered at 60, 60)

function polygonPoints(cx, cy, r, sides, rotDeg = -90) {
  const pts = [];
  for (let i = 0; i < sides; i++) {
    const a = ((rotDeg + (360 / sides) * i) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
}

function drawBaseShape(kind, cx, cy, r, fill, stroke = "#0F172A", sw = 2.4) {
  if (kind === "circle") {
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  }
  if (kind === "square") {
    return `<rect x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  }
  if (kind === "diamond") {
    return `<polygon points="${polygonPoints(cx, cy, r * 1.12, 4, -90)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  }
  if (kind === "triangle") {
    return `<polygon points="${polygonPoints(cx, cy + 3, r * 1.15, 3, -90)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  }
  if (kind === "pentagon") {
    return `<polygon points="${polygonPoints(cx, cy + 1, r * 1.08, 5, -90)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  }
  if (kind === "hexagon") {
    return `<polygon points="${polygonPoints(cx, cy, r * 1.08, 6, -90)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  }
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
}

// 1. Tile: Pie-sector + orbiting dot + center pointer (Serial & Analogi)
function drawSectorOrbitTile({ sectorIdx, dotPos, accent = "#DC2626", innerDot = false, pointerDir = null }) {
  // sectorIdx: 0=TR, 1=BR, 2=BL, 3=TL
  const angles = [
    [-90, 0],
    [0, 90],
    [90, 180],
    [180, 270],
  ];
  const [a0, a1] = angles[((sectorIdx % 4) + 4) % 4];
  const r = 34;
  const cx = 60;
  const cy = 60;
  const x0 = (cx + r * Math.cos((a0 * Math.PI) / 180)).toFixed(1);
  const y0 = (cy + r * Math.sin((a0 * Math.PI) / 180)).toFixed(1);
  const x1 = (cx + r * Math.cos((a1 * Math.PI) / 180)).toFixed(1);
  const y1 = (cy + r * Math.sin((a1 * Math.PI) / 180)).toFixed(1);

  // dotPos: 0..7 around outer corners/edges (clockwise starting top-left)
  const ring = [
    [22, 22],
    [60, 14],
    [98, 22],
    [106, 60],
    [98, 98],
    [60, 106],
    [22, 98],
    [14, 60],
  ];
  const [dx, dy] = ring[((dotPos % 8) + 8) % 8];

  let out = `
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.4"/>
    <path d="M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1} Z" fill="${accent}" stroke="#0F172A" stroke-width="1.8"/>
    <line x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="#94A3B8" stroke-width="1.2"/>
    <line x1="${cx}" y1="${cy - r}" x2="${cx}" y2="${cy + r}" stroke="#94A3B8" stroke-width="1.2"/>
    <circle cx="${dx}" cy="${dy}" r="7.5" fill="${innerDot ? "#FFFFFF" : "#0F172A"}" stroke="#0F172A" stroke-width="2.2"/>
  `;
  if (pointerDir !== null) {
    const rad = ((pointerDir * 45 - 90) * Math.PI) / 180;
    const px = (cx + 22 * Math.cos(rad)).toFixed(1);
    const py = (cy + 22 * Math.sin(rad)).toFixed(1);
    out += `<line x1="${cx}" y1="${cy}" x2="${px}" y2="${py}" stroke="#0F172A" stroke-width="2.8" stroke-linecap="round"/>`;
    out += `<circle cx="${cx}" cy="${cy}" r="3.5" fill="#0F172A"/>`;
  }
  return out;
}

// 2. Tile: 3x3 Matrix Grid with moving black/red/hollow markers
function drawGrid3x3Tile({ blackCell, redCell, hollowCell = null }) {
  const start = 18;
  const cell = 28;
  let out = `<rect x="${start}" y="${start}" width="${cell * 3}" height="${cell * 3}" rx="6" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.2"/>`;
  for (let i = 1; i < 3; i++) {
    out += `<line x1="${start + cell * i}" y1="${start}" x2="${start + cell * i}" y2="${start + cell * 3}" stroke="#CBD5E1" stroke-width="1.5"/>`;
    out += `<line x1="${start}" y1="${start + cell * i}" x2="${start + cell * 3}" y2="${start + cell * i}" stroke="#CBD5E1" stroke-width="1.5"/>`;
  }
  const centerOf = (idx) => {
    const c = ((idx % 9) + 9) % 9;
    return [start + (c % 3) * cell + cell / 2, start + Math.floor(c / 3) * cell + cell / 2];
  };
  if (blackCell !== null) {
    const [x, y] = centerOf(blackCell);
    out += `<circle cx="${x}" cy="${y}" r="8.5" fill="#0F172A"/>`;
  }
  if (redCell !== null) {
    const [x, y] = centerOf(redCell);
    out += `<rect x="${x - 7.5}" y="${y - 7.5}" width="15" height="15" rx="2.5" fill="#DC2626" stroke="#0F172A" stroke-width="1.4"/>`;
  }
  if (hollowCell !== null) {
    const [x, y] = centerOf(hollowCell);
    out += `<polygon points="${polygonPoints(x, y + 1, 9, 3, -90)}" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>`;
  }
  return out;
}

// 3. Tile: Rotating Asymmetric Arrow/Flag with side pips (great for Serial, Analogi, Ketidaksamaan)
function drawAsymSymbolTile({ angleDeg, mirrored = false, pips = 2, headFill = "#0F172A", flagColor = "#DC2626" }) {
  const scaleX = mirrored ? -1 : 1;
  let inner = `
    <line x1="0" y1="30" x2="0" y2="-28" stroke="#0F172A" stroke-width="3.2" stroke-linecap="round"/>
    <polygon points="0,-34 -11,-16 11,-16" fill="${headFill}" stroke="#0F172A" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M 0 -6 L 24 -6 L 18 6 L 0 6 Z" fill="${flagColor}" stroke="#0F172A" stroke-width="1.8" stroke-linejoin="round"/>
    <line x1="-14" y1="22" x2="10" y2="22" stroke="#0F172A" stroke-width="2.6" stroke-linecap="round"/>
  `;
  for (let i = 0; i < pips; i++) {
    inner += `<circle cx="-18" cy="${-12 + i * 13}" r="4.2" fill="#0F172A"/>`;
  }
  return `<g transform="translate(60,60) rotate(${angleDeg}) scale(${scaleX},1)">${inner}</g>`;
}

// 4. Tile: Nested Dual-Shape Transformation (Outer shape + Inner shape + corner dots)
function drawNestedShapeTile({ outer, inner, outerFill = "#FFFFFF", innerFill = "#0F172A", dots = 0, rot = 0 }) {
  let out = `<g transform="translate(60,60) rotate(${rot})">`;
  out += drawBaseShape(outer, 0, 0, 34, outerFill, "#0F172A", 2.4);
  out += drawBaseShape(inner, 0, 0, 15, innerFill, "#0F172A", 2.0);
  out += `</g>`;
  const dotCoords = [
    [20, 20],
    [100, 20],
    [100, 100],
    [20, 100],
  ];
  for (let i = 0; i < Math.min(4, dots); i++) {
    const [dx, dy] = dotCoords[i];
    out += `<circle cx="${dx}" cy="${dy}" r="5.5" fill="#DC2626"/>`;
  }
  return out;
}

// 5. Tile: Polygon sides + internal lines / clock hand
function drawPolygonClockTile({ sides, handDir, fill = "#F8FAFC", accentDot = true }) {
  const cx = 60;
  const cy = 60;
  const poly = `<polygon points="${polygonPoints(cx, cy, 36, sides, -90)}" fill="${fill}" stroke="#0F172A" stroke-width="2.5" stroke-linejoin="round"/>`;
  const rad = ((handDir * 45 - 90) * Math.PI) / 180;
  const hx = (cx + 26 * Math.cos(rad)).toFixed(1);
  const hy = (cy + 26 * Math.sin(rad)).toFixed(1);
  const hand = `<line x1="${cx}" y1="${cy}" x2="${hx}" y2="${hy}" stroke="#DC2626" stroke-width="3.2" stroke-linecap="round"/>`;
  const tip = accentDot ? `<circle cx="${hx}" cy="${hy}" r="4.5" fill="#DC2626"/>` : "";
  const hub = `<circle cx="${cx}" cy="${cy}" r="4.5" fill="#0F172A"/>`;
  return poly + hand + tip + hub;
}

/* -------------------- SVG Wrappers -------------------- */

function wrapOptionSvg(innerContent) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <rect x="2" y="2" width="116" height="116" rx="14" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/>
  ${innerContent}
</svg>`;
}

function wrapSerialStemSvg(tiles) {
  // 3 given tiles + 1 question mark box
  const W = 620;
  const H = 160;
  let body = `<rect width="${W}" height="${H}" rx="16" fill="#FFFFFF"/>`;
  const xs = [20, 174, 328, 482];
  for (let i = 0; i < 4; i++) {
    const x = xs[i];
    if (i < 3) {
      body += `<rect x="${x}" y="12" width="120" height="120" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.8"/>`;
      body += `<g transform="translate(${x},12)">${tiles[i]}</g>`;
      body += `<text x="${x + 60}" y="150" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#475569">(${i + 1})</text>`;
      // arrow
      const ax = x + 128;
      body += `<line x1="${ax}" y1="72" x2="${ax + 14}" y2="72" stroke="#94A3B8" stroke-width="2.2" stroke-linecap="round"/>`;
      body += `<polygon points="${ax + 20},72 ${ax + 12},67 ${ax + 12},77" fill="#94A3B8"/>`;
    } else {
      body += `<rect x="${x}" y="12" width="120" height="120" rx="14" fill="#FEF2F2" stroke="#DC2626" stroke-width="2.2" stroke-dasharray="6 5"/>`;
      body += `<text x="${x + 60}" y="84" text-anchor="middle" font-family="system-ui,sans-serif" font-size="34" font-weight="800" fill="#DC2626">?</text>`;
      body += `<text x="${x + 60}" y="150" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#DC2626">(4)</text>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${body}</svg>`;
}

function wrapAnalogiStemSvg(t1, t2, t3) {
  const W = 640;
  const H = 160;
  let body = `<rect width="${W}" height="${H}" rx="16" fill="#FFFFFF"/>`;
  const positions = [20, 174, 346, 500];

  // (1) -> (2)
  body += `<rect x="${positions[0]}" y="12" width="120" height="120" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.8"/>`;
  body += `<g transform="translate(${positions[0]},12)">${t1}</g>`;
  body += `<text x="${positions[0] + 60}" y="150" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#475569">(1)</text>`;

  body += `<line x1="148" y1="72" x2="162" y2="72" stroke="#0F172A" stroke-width="2.2" stroke-linecap="round"/>`;
  body += `<polygon points="168,72 160,67 160,77" fill="#0F172A"/>`;

  body += `<rect x="${positions[1]}" y="12" width="120" height="120" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.8"/>`;
  body += `<g transform="translate(${positions[1]},12)">${t2}</g>`;
  body += `<text x="${positions[1] + 60}" y="150" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#475569">(2)</text>`;

  // Separator ::
  body += `<circle cx="320" cy="64" r="3.2" fill="#94A3B8"/><circle cx="320" cy="80" r="3.2" fill="#94A3B8"/>`;

  // (3) -> ?
  body += `<rect x="${positions[2]}" y="12" width="120" height="120" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.8"/>`;
  body += `<g transform="translate(${positions[2]},12)">${t3}</g>`;
  body += `<text x="${positions[2] + 60}" y="150" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#475569">(3)</text>`;

  body += `<line x1="474" y1="72" x2="488" y2="72" stroke="#DC2626" stroke-width="2.2" stroke-linecap="round"/>`;
  body += `<polygon points="494,72 486,67 486,77" fill="#DC2626"/>`;

  body += `<rect x="${positions[3]}" y="12" width="120" height="120" rx="14" fill="#FEF2F2" stroke="#DC2626" stroke-width="2.2" stroke-dasharray="6 5"/>`;
  body += `<text x="${positions[3] + 60}" y="84" text-anchor="middle" font-family="system-ui,sans-serif" font-size="34" font-weight="800" fill="#DC2626">?</text>`;
  body += `<text x="${positions[3] + 60}" y="150" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#DC2626">(4)</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${body}</svg>`;
}

/* -------------------- Puzzle Builders -------------------- */

function saveSvg(filename, content) {
  fs.writeFileSync(path.join(IMG_DIR, filename), content, "utf8");
  return `/images/soal/v2/${filename}`;
}

function buildSerialQuestion(id, seqIndex, difficulty, rng) {
  const variant = seqIndex % 4;
  let stemTiles, correctTile, distractors, stemText, explanation, quickTip;

  if (variant === 0) {
    // Sector + orbiting dot + alternating dot fill
    const s0 = seqIndex % 4;
    const sStep = seqIndex % 2 === 0 ? 1 : 3; // +90 CW or CCW
    const d0 = (seqIndex * 3) % 8;
    const dStep = difficulty === "HOTS" ? 3 : 2;
    const altFill = difficulty !== "EASY";
    const mk = (k) =>
      drawSectorOrbitTile({
        sectorIdx: s0 + k * sStep,
        dotPos: d0 + k * dStep,
        innerDot: altFill ? k % 2 === 1 : false,
        accent: seqIndex % 3 === 0 ? "#0F172A" : "#DC2626",
      });
    stemTiles = [mk(0), mk(1), mk(2)];
    correctTile = mk(3);
    distractors = [
      drawSectorOrbitTile({ sectorIdx: s0 + 2 * sStep, dotPos: d0 + 3 * dStep, innerDot: altFill, accent: seqIndex % 3 === 0 ? "#0F172A" : "#DC2626" }),
      drawSectorOrbitTile({ sectorIdx: s0 + 3 * sStep, dotPos: d0 + 2 * dStep, innerDot: altFill, accent: seqIndex % 3 === 0 ? "#0F172A" : "#DC2626" }),
      drawSectorOrbitTile({ sectorIdx: s0 + 3 * sStep, dotPos: d0 + 4 * dStep, innerDot: altFill, accent: seqIndex % 3 === 0 ? "#0F172A" : "#DC2626" }),
      drawSectorOrbitTile({ sectorIdx: s0 + 3 * sStep + 2, dotPos: d0 + 3 * dStep, innerDot: !altFill, accent: seqIndex % 3 === 0 ? "#0F172A" : "#DC2626" }),
    ];
    stemText = "Perhatikan pola serial gambar (1), (2), dan (3) di bawah ini. Gambar lanjutan yang tepat untuk mengisi kotak (4) adalah...";
    explanation = `Juring berputar ${sStep === 1 ? "90° searah jarum jam" : "90° berlawanan jarum jam"} di setiap langkah, sedangkan titik luar bergeser ${dStep} posisi searah jarum jam${altFill ? " sambil bergantian warna isi (hitam-putih)" : ""}. Pada langkah ke-4, hanya satu opsi yang memenuhi semua perubahan tersebut secara bersamaan.`;
    quickTip = "Lacak satu elemen dulu (arah rotasi juring) untuk langsung mengeliminasi 2–3 opsi, lalu cek posisi titik luar.";
  } else if (variant === 1) {
    // 3x3 Grid movement (perimeter clockwise vs diagonal/row shift)
    const perim = [0, 1, 2, 5, 8, 7, 6, 3];
    const p0 = seqIndex % 8;
    const pStep = seqIndex % 2 === 0 ? 2 : 1;
    const r0 = (seqIndex + 4) % 8;
    const rStep = -1;
    const mk = (k) =>
      drawGrid3x3Tile({
        blackCell: perim[(p0 + k * pStep) % 8],
        redCell: perim[(((r0 + k * rStep) % 8) + 8) % 8],
        hollowCell: difficulty === "HOTS" ? (k * 4) % 9 : null,
      });
    stemTiles = [mk(0), mk(1), mk(2)];
    correctTile = mk(3);
    distractors = [
      drawGrid3x3Tile({ blackCell: perim[(p0 + 2 * pStep) % 8], redCell: perim[(((r0 + 3 * rStep) % 8) + 8) % 8], hollowCell: difficulty === "HOTS" ? 3 : null }),
      drawGrid3x3Tile({ blackCell: perim[(p0 + 3 * pStep) % 8], redCell: perim[(((r0 + 2 * rStep) % 8) + 8) % 8], hollowCell: difficulty === "HOTS" ? 3 : null }),
      drawGrid3x3Tile({ blackCell: perim[(p0 + 4 * pStep) % 8], redCell: perim[(((r0 + 3 * rStep) % 8) + 8) % 8], hollowCell: difficulty === "HOTS" ? 3 : null }),
      drawGrid3x3Tile({ blackCell: perim[(p0 + 3 * pStep) % 8], redCell: perim[(((r0 + 4 * rStep) % 8) + 8) % 8], hollowCell: difficulty === "HOTS" ? 7 : null }),
    ];
    stemText = "Amati pergerakan simbol di dalam petak 3×3 dari gambar (1) hingga (3). Susunan yang tepat pada gambar (4) adalah...";
    explanation = `Lingkaran hitam bergerak menyusuri sisi luar petak sebanyak ${pStep} langkah searah jarum jam, sementara persegi merah bergerak 1 langkah berlawanan arah jarum jam. Kombinasi posisi pada langkah ke-4 tepat ditunjukkan oleh kunci jawaban.`;
    quickTip = "Pisahkan jalur lingkaran hitam (searah) dan persegi merah (berlawanan) agar tidak terkecoh.";
  } else if (variant === 2) {
    // Polygon sides + clock hand rotation
    const startSides = 3 + (seqIndex % 2);
    const dir0 = seqIndex % 8;
    const dirStep = difficulty === "HOTS" ? 3 : 2;
    const mk = (k) =>
      drawPolygonClockTile({
        sides: startSides + k,
        handDir: dir0 + k * dirStep,
        fill: k % 2 === 0 ? "#F8FAFC" : "#FEE2E2",
      });
    stemTiles = [mk(0), mk(1), mk(2)];
    correctTile = mk(3);
    distractors = [
      drawPolygonClockTile({ sides: startSides + 2, handDir: dir0 + 3 * dirStep, fill: "#FEE2E2" }),
      drawPolygonClockTile({ sides: startSides + 3, handDir: dir0 + 2 * dirStep, fill: "#FEE2E2" }),
      drawPolygonClockTile({ sides: startSides + 3, handDir: dir0 + 3 * dirStep, fill: "#F8FAFC" }),
      drawPolygonClockTile({ sides: startSides + 4, handDir: dir0 + 3 * dirStep + 2, fill: "#FEE2E2" }),
    ];
    stemText = "Perhatikan perubahan jumlah sisi poligon, warna bidang, dan arah jarum pada gambar (1) sampai (3). Gambar (4) yang sesuai pola adalah...";
    explanation = `Jumlah sisi poligon bertambah +1 tiap langkah (${startSides} → ${startSides + 1} → ${startSides + 2} → ${startSides + 3} sisi), warna bidang bergantian terang-merah muda, dan jarum merah berputar ${dirStep * 45}° searah jarum jam setiap langkah.`;
    quickTip = "Hitung jumlah sisi poligon terlebih dahulu—biasanya langsung menyisakan 2 kandidat, lalu cocokkan arah jarum.";
  } else {
    // Rotating Asymmetric Arrow + pip count progression
    const a0 = (seqIndex * 45) % 360;
    const aStep = seqIndex % 2 === 0 ? 90 : -90;
    const mk = (k) =>
      drawAsymSymbolTile({
        angleDeg: a0 + k * aStep,
        mirrored: false,
        pips: (k % 3) + 1,
        flagColor: k % 2 === 0 ? "#DC2626" : "#FFFFFF",
      });
    stemTiles = [mk(0), mk(1), mk(2)];
    correctTile = mk(3);
    distractors = [
      drawAsymSymbolTile({ angleDeg: a0 + 3 * aStep, mirrored: true, pips: 1, flagColor: "#FFFFFF" }),
      drawAsymSymbolTile({ angleDeg: a0 + 2 * aStep, mirrored: false, pips: 1, flagColor: "#FFFFFF" }),
      drawAsymSymbolTile({ angleDeg: a0 + 3 * aStep, mirrored: false, pips: 2, flagColor: "#FFFFFF" }),
      drawAsymSymbolTile({ angleDeg: a0 + 3 * aStep, mirrored: false, pips: 1, flagColor: "#DC2626" }),
    ];
    stemText = "Tentukan gambar (4) yang paling tepat untuk melanjutkan pola rotasi dan perubahan elemen pada deret berikut.";
    explanation = `Simbol panah berbendera berputar ${Math.abs(aStep)}° ${aStep > 0 ? "searah" : "berlawanan"} jarum jam tanpa dicerminkan, warna bendera bergantian merah-putih, dan jumlah titik samping berulang 1 → 2 → 3 → 1.`;
    quickTip = "Perhatikan sisi bendera relatif terhadap ujung panah agar tidak tertipu oleh opsi yang terbalik (pencerminan).";
  }

  const stemUrl = saveSvg(`${id}-stem.svg`, wrapSerialStemSvg(stemTiles));
  const { list, ansKey } = shuffleWithKey([correctTile, ...distractors], 0, rng);
  const options = list.map((tile, idx) => ({
    key: KEYS[idx],
    text: "",
    imageUrl: saveSvg(`${id}-opt-${KEYS[idx]}.svg`, wrapOptionSvg(tile)),
    score: KEYS[idx] === ansKey ? 5 : 0,
  }));

  return {
    id,
    examType: "SKD",
    category: "TIU",
    subTopic: "Figural — Serial",
    difficulty,
    stem: stemText,
    imageUrl: stemUrl,
    options,
    explanation,
    quickTip,
    reference: "Kisi-kisi TIU Figural Serial PermenPAN-RB CPNS 2026",
    status: "PUBLISHED",
  };
}

function buildAnalogiQuestion(id, seqIndex, difficulty, rng) {
  const variant = seqIndex % 3;
  const shapes = ["circle", "square", "triangle", "diamond", "pentagon", "hexagon"];
  let t1, t2, t3, correctTile, distractors, stemText, explanation, quickTip;

  if (variant === 0) {
    // Inner-outer swap + color inversion + dot +1
    const o1 = shapes[seqIndex % shapes.length];
    const i1 = shapes[(seqIndex + 2) % shapes.length];
    const o3 = shapes[(seqIndex + 3) % shapes.length];
    const i3 = shapes[(seqIndex + 5) % shapes.length];
    const d1 = (seqIndex % 2) + 1;
    const d3 = ((seqIndex + 1) % 2) + 1;

    t1 = drawNestedShapeTile({ outer: o1, inner: i1, outerFill: "#FFFFFF", innerFill: "#0F172A", dots: d1 });
    t2 = drawNestedShapeTile({ outer: i1, inner: o1, outerFill: "#0F172A", innerFill: "#FFFFFF", dots: d1 + 1 });
    t3 = drawNestedShapeTile({ outer: o3, inner: i3, outerFill: "#FFFFFF", innerFill: "#0F172A", dots: d3 });
    correctTile = drawNestedShapeTile({ outer: i3, inner: o3, outerFill: "#0F172A", innerFill: "#FFFFFF", dots: d3 + 1 });
    distractors = [
      drawNestedShapeTile({ outer: o3, inner: i3, outerFill: "#0F172A", innerFill: "#FFFFFF", dots: d3 + 1 }),
      drawNestedShapeTile({ outer: i3, inner: o3, outerFill: "#FFFFFF", innerFill: "#0F172A", dots: d3 + 1 }),
      drawNestedShapeTile({ outer: i3, inner: o3, outerFill: "#0F172A", innerFill: "#FFFFFF", dots: d3 }),
      drawNestedShapeTile({ outer: i3, inner: o3, outerFill: "#0F172A", innerFill: "#FFFFFF", dots: Math.min(4, d3 + 2) }),
    ];
    stemText = "Perhatikan hubungan perubahan dari gambar (1) ke gambar (2). Tentukan gambar (4) agar hubungan (3) ke (4) setara dengan (1) ke (2).";
    explanation = "Transformasi dari (1) ke (2) menukar posisi bangun luar dan bangun dalam, membalik warna isi (putih ↔ hitam), serta menambah +1 titik merah di sudut. Menerapkan aturan yang sama pada (3) menghasilkan tepat satu opsi yang sesuai.";
    quickTip = "Cek tiga hal berurutan: tukar bangun luar-dalam → balik warna → tambah 1 titik merah.";
  } else if (variant === 1) {
    // Reflection + 90° rotation + flag color swap
    const a1 = (seqIndex * 90) % 360;
    const a3 = (a1 + 90) % 360;
    const pips1 = (seqIndex % 2) + 1;
    const pips3 = ((seqIndex + 1) % 3) + 1;
    t1 = drawAsymSymbolTile({ angleDeg: a1, mirrored: false, pips: pips1, flagColor: "#DC2626" });
    t2 = drawAsymSymbolTile({ angleDeg: a1 + 90, mirrored: true, pips: pips1, flagColor: "#FFFFFF" });
    t3 = drawAsymSymbolTile({ angleDeg: a3, mirrored: false, pips: pips3, flagColor: "#DC2626" });
    correctTile = drawAsymSymbolTile({ angleDeg: a3 + 90, mirrored: true, pips: pips3, flagColor: "#FFFFFF" });
    distractors = [
      drawAsymSymbolTile({ angleDeg: a3 + 90, mirrored: false, pips: pips3, flagColor: "#FFFFFF" }),
      drawAsymSymbolTile({ angleDeg: a3 - 90, mirrored: true, pips: pips3, flagColor: "#FFFFFF" }),
      drawAsymSymbolTile({ angleDeg: a3 + 90, mirrored: true, pips: pips3, flagColor: "#DC2626" }),
      drawAsymSymbolTile({ angleDeg: a3 + 180, mirrored: true, pips: pips3, flagColor: "#FFFFFF" }),
    ];
    stemText = "Pilihlah gambar (4) yang tepat sehingga pola transformasi (3) → (4) sama persis dengan pola transformasi (1) → (2).";
    explanation = "Dari (1) ke (2), simbol berputar 90° searah jarum jam, dicerminkan (posisi bendera dan titik berpindah sisi), dan warna bendera berubah dari merah menjadi putih. Terapkan transformasi identik pada gambar (3).";
    quickTip = "Pastikan arah kepala panah (rotasi +90°) DAN sisi bendera (pencerminan) keduanya cocok.";
  } else {
    // Sector mirror/opposite + outer dot +2 + pointer
    const s1 = seqIndex % 4;
    const d1 = (seqIndex * 2) % 8;
    const s3 = (seqIndex + 1) % 4;
    const d3 = (seqIndex * 2 + 3) % 8;
    t1 = drawSectorOrbitTile({ sectorIdx: s1, dotPos: d1, innerDot: false, accent: "#DC2626" });
    t2 = drawSectorOrbitTile({ sectorIdx: s1 + 2, dotPos: d1 + 2, innerDot: true, accent: "#0F172A" });
    t3 = drawSectorOrbitTile({ sectorIdx: s3, dotPos: d3, innerDot: false, accent: "#DC2626" });
    correctTile = drawSectorOrbitTile({ sectorIdx: s3 + 2, dotPos: d3 + 2, innerDot: true, accent: "#0F172A" });
    distractors = [
      drawSectorOrbitTile({ sectorIdx: s3 + 1, dotPos: d3 + 2, innerDot: true, accent: "#0F172A" }),
      drawSectorOrbitTile({ sectorIdx: s3 + 2, dotPos: d3 + 4, innerDot: true, accent: "#0F172A" }),
      drawSectorOrbitTile({ sectorIdx: s3 + 2, dotPos: d3 + 2, innerDot: false, accent: "#0F172A" }),
      drawSectorOrbitTile({ sectorIdx: s3 + 2, dotPos: d3 + 2, innerDot: true, accent: "#DC2626" }),
    ];
    stemText = "Tentukan padanan gambar (4) agar hubungan transformasi (3) ke (4) setara dengan (1) ke (2) di bawah ini.";
    explanation = "Juring berpindah ke kuadran seberangnya (rotasi 180°) dan berubah warna menjadi hitam, titik luar bergeser 2 posisi searah jarum jam, serta isi titik luar berubah menjadi putih bertepi hitam.";
    quickTip = "Cari juring di kuadran seberang berwarna gelap dulu, lalu verifikasi titik putih di posisi +2 langkah.";
  }

  const stemUrl = saveSvg(`${id}-stem.svg`, wrapAnalogiStemSvg(t1, t2, t3));
  const { list, ansKey } = shuffleWithKey([correctTile, ...distractors], 0, rng);
  const options = list.map((tile, idx) => ({
    key: KEYS[idx],
    text: "",
    imageUrl: saveSvg(`${id}-opt-${KEYS[idx]}.svg`, wrapOptionSvg(tile)),
    score: KEYS[idx] === ansKey ? 5 : 0,
  }));

  return {
    id,
    examType: "SKD",
    category: "TIU",
    subTopic: "Figural — Analogi",
    difficulty,
    stem: stemText,
    imageUrl: stemUrl,
    options,
    explanation,
    quickTip,
    reference: "Kisi-kisi TIU Figural Analogi PermenPAN-RB CPNS 2026",
    status: "PUBLISHED",
  };
}

function buildKetidaksamaanQuestion(id, seqIndex, difficulty, rng) {
  const variant = seqIndex % 3;
  let oddTile, normalTiles, stemText, explanation, quickTip;

  if (variant === 0) {
    // 4 pure rotations of asymmetric symbol vs 1 mirror-flipped! (Classic CAT BKN #1 pattern!)
    const baseAngle = (seqIndex * 35) % 360;
    const pips = (seqIndex % 3) + 1;
    const flagColor = seqIndex % 2 === 0 ? "#DC2626" : "#0F172A";
    const angles = [baseAngle, baseAngle + 75, baseAngle + 160, baseAngle + 255];
    normalTiles = angles.map((a) => drawAsymSymbolTile({ angleDeg: a, mirrored: false, pips, flagColor }));
    oddTile = drawAsymSymbolTile({ angleDeg: baseAngle + 115, mirrored: true, pips, flagColor });
    stemText = "Dari kelima gambar di bawah ini, empat gambar merupakan hasil rotasi dari objek yang sama. Manakah SATU gambar yang berbeda (hasil pencerminan)?";
    explanation = "Empat gambar lainnya dapat diperoleh hanya dengan memutar (rotasi) bidang datar tanpa membalik benda—posisi bendera selalu berada di sisi kanan arah panah dan titik di sisi kiri. Hanya satu gambar yang dicerminkan sehingga posisi bendera dan titiknya tertukar sisi.";
    quickTip = "Bayangkan diri Anda berdiri menghadap ujung panah: cek apakah bendera ada di tangan kanan atau kiri.";
  } else if (variant === 1) {
    // 4 nested shapes where outer sides = inner sides + 1 (or same fill rule) vs 1 breaker
    const pairs = [
      ["square", "triangle"],
      ["pentagon", "square"],
      ["hexagon", "pentagon"],
      ["diamond", "triangle"],
    ];
    const rotBase = (seqIndex * 15) % 90;
    normalTiles = pairs.map(([o, i], idx) =>
      drawNestedShapeTile({
        outer: o,
        inner: i,
        outerFill: "#FFFFFF",
        innerFill: idx % 2 === 0 ? "#0F172A" : "#DC2626",
        dots: 2,
        rot: rotBase + idx * 10,
      }),
    );
    // Odd one has 3 dots instead of 2 (or inner sides > outer sides)
    oddTile = drawNestedShapeTile({
      outer: "triangle",
      inner: "square",
      outerFill: "#FFFFFF",
      innerFill: "#0F172A",
      dots: 2,
      rot: rotBase + 20,
    });
    stemText = "Amati hubungan antara bangun luar dan bangun dalam pada kelima gambar berikut. Manakah satu gambar yang TIDAK mengikuti pola yang sama?";
    explanation = "Pada empat gambar lainnya, jumlah sisi bangun luar selalu lebih banyak 1 sisi daripada bangun di dalamnya (4→3, 5→4, 6→5). Hanya satu gambar yang melanggar aturan karena bangun luarnya segitiga (3 sisi) sedangkan dalamnya persegi (4 sisi).";
    quickTip = "Bandingkan jumlah sisi bangun luar vs bangun dalam pada setiap opsi.";
  } else {
    // 4 sector+dot tiles where dot is ALWAYS adjacent to shaded sector, vs 1 where dot is opposite
    const baseSectors = [0, 1, 2, 3];
    const accent = seqIndex % 2 === 0 ? "#DC2626" : "#0F172A";
    // sector 0 (TR) -> corner 2 (TR); sector 1 (BR) -> corner 4 (BR); sector 2 (BL) -> corner 6 (BL); sector 3 (TL) -> corner 0 (TL)
    const matchingCorner = [2, 4, 6, 0];
    normalTiles = baseSectors.map((s) =>
      drawSectorOrbitTile({ sectorIdx: s, dotPos: matchingCorner[s], accent, innerDot: false }),
    );
    const oddSector = seqIndex % 4;
    const oppositeCorner = matchingCorner[(oddSector + 2) % 4];
    oddTile = drawSectorOrbitTile({ sectorIdx: oddSector, dotPos: oppositeCorner, accent, innerDot: false });
    stemText = "Perhatikan posisi juring berwarna dan titik hitam pada kelima pilihan gambar berikut. Manakah satu gambar yang berbeda dari keempat lainnya?";
    explanation = "Pada empat gambar lainnya, titik hitam di luar lingkaran selalu terletak di sudut yang SEARAH / berdekatan dengan kuadran juring berwarna. Hanya satu gambar yang menempatkan titik hitam di sudut yang berseberangan.";
    quickTip = "Cek posisi relatif titik hitam terhadap juring berwarna: sama kuadran atau berseberangan.";
  }

  const { list, ansKey } = shuffleWithKey([oddTile, ...normalTiles], 0, rng);
  const options = list.map((tile, idx) => ({
    key: KEYS[idx],
    text: "",
    imageUrl: saveSvg(`${id}-opt-${KEYS[idx]}.svg`, wrapOptionSvg(tile)),
    score: KEYS[idx] === ansKey ? 5 : 0,
  }));

  return {
    id,
    examType: "SKD",
    category: "TIU",
    subTopic: "Figural — Ketidaksamaan",
    difficulty,
    stem: stemText,
    imageUrl: null,
    options,
    explanation,
    quickTip,
    reference: "Kisi-kisi TIU Figural Ketidaksamaan PermenPAN-RB CPNS 2026",
    status: "PUBLISHED",
  };
}

/* -------------------- Execute Upgrade (84 Existing) + New (80 New) -------------------- */

const existingPath = path.join(REPO, "data", "bank-soal", "tiu-figural.json");
const existing = JSON.parse(fs.readFileSync(existingPath, "utf8"));
const rng = mulberry32(20261219);

const upgraded = existing.map((q, idx) => {
  const sub = q.subTopic || "";
  if (sub.includes("Serial")) return buildSerialQuestion(q.id, idx, q.difficulty, rng);
  if (sub.includes("Analogi")) return buildAnalogiQuestion(q.id, idx, q.difficulty, rng);
  return buildKetidaksamaanQuestion(q.id, idx, q.difficulty, rng);
});

// Generate 80 NEW figural questions (8 packages × 10 figural: 4 Analogi, 3 Ketidaksamaan, 3 Serial)
const newFigural = [];
let numCounter = 85;
for (let pkgIdx = 0; pkgIdx < 8; pkgIdx++) {
  const pattern = [
    ["Analogi", "EASY"],
    ["Analogi", "MEDIUM"],
    ["Analogi", "MEDIUM"],
    ["Analogi", "HOTS"],
    ["Ketidaksamaan", "EASY"],
    ["Ketidaksamaan", "MEDIUM"],
    ["Ketidaksamaan", "HOTS"],
    ["Serial", "MEDIUM"],
    ["Serial", "MEDIUM"],
    ["Serial", "HOTS"],
  ];
  for (const [kind, diff] of pattern) {
    const id = `q-tiu-f-${String(numCounter).padStart(3, "0")}`;
    const seq = numCounter;
    numCounter++;
    if (kind === "Serial") newFigural.push(buildSerialQuestion(id, seq, diff, rng));
    else if (kind === "Analogi") newFigural.push(buildAnalogiQuestion(id, seq, diff, rng));
    else newFigural.push(buildKetidaksamaanQuestion(id, seq, diff, rng));
  }
}

const combined = [...upgraded, ...newFigural];
fs.writeFileSync(existingPath, JSON.stringify(combined, null, 2) + "\n", "utf8");

// Verify zero duplicate option SVGs within any question
let dupOptErrors = 0;
for (const q of combined) {
  const contents = q.options.map((o) => fs.readFileSync(path.join(REPO, "public", o.imageUrl), "utf8"));
  if (new Set(contents).size !== 5) dupOptErrors++;
}
console.log(`Generated ${upgraded.length} upgraded + ${newFigural.length} new = ${combined.length} visual-option Figural questions!`);
console.log(`Duplicate option SVG errors: ${dupOptErrors}`);
