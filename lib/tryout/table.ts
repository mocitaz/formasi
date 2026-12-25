/** Tabel di teks soal, ditulis seperti Markdown. Baris "Tabel: ..." tepat di atasnya menjadi judul. */
export type TableAlign = "left" | "center" | "right";
export type QuestionTable = { caption: string | null; head: string[]; align: TableAlign[]; rows: string[][] };
export type Block = { type: "line"; value: string } | { type: "table"; table: QuestionTable };

const RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
const NUMERIC = /^(Rp\s*)?[-+−]?[\d.,]+\s*(%|[\p{L}²³°/]+)?$/u;

/** Pisahkan sel. Tanda | di dalam rumus $…$ atau yang ditulis \| tetap menjadi isi sel. */
function cells(line: string): string[] {
  const out = [""];
  let math = false;
  const s = line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "");
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\" && s[i + 1] === "|" && !math) out[out.length - 1] += s[++i];
    else if (s[i] === "|" && !math) out.push("");
    else {
      if (s[i] === "$" && s[i - 1] !== "\\") math = !math;
      out[out.length - 1] += s[i];
    }
  }
  return out.map((c) => c.trim());
}

const isRow = (line: string | undefined) => Boolean(line?.trim().startsWith("|"));

export function splitBlocks(text: string): Block[] {
  const lines = text.split("\n");
  const out: Block[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!isRow(lines[i]) || !isRow(lines[i + 1]) || !RULE.test(lines[i + 1])) {
      out.push({ type: "line", value: lines[i] });
      continue;
    }
    const head = cells(lines[i]);
    const marks = cells(lines[i + 1]);
    const rows: string[][] = [];
    for (i += 2; isRow(lines[i]); i++) {
      const row = cells(lines[i]);
      rows.push(head.map((_, c) => row[c] ?? ""));
    }
    i -= 1;
    const align = head.map((_, c): TableAlign => {
      const m = marks[c] ?? "";
      if (m.endsWith(":")) return m.startsWith(":") ? "center" : "right";
      if (m.startsWith(":") || c === 0) return "left";
      const filled = rows.map((r) => r[c]).filter((v) => v && v !== "-" && v !== "…" && v !== "...");
      return filled.length > 0 && filled.every((v) => NUMERIC.test(v.replace(/[$*{}]/g, ""))) ? "right" : "left";
    });
    let last = out.length - 1;
    while (last >= 0 && out[last].type === "line" && !(out[last] as { value: string }).value.trim()) last -= 1;
    const before = out[last];
    const title = before?.type === "line" && last === out.length - 1 ? /^Tabel:\s*(.+)$/.exec(before.value.trim()) : null;
    if (title) out.pop();
    out.push({ type: "table", table: { caption: title?.[1] ?? null, head, align, rows } });
  }
  return out;
}

/** Untuk potongan satu-dua baris di daftar: tabelnya dilewati. */
export function withoutTables(text: string): string {
  if (!text.includes("|")) return text;
  return splitBlocks(text).flatMap((b) => (b.type === "line" && b.value.trim() ? [b.value] : [])).join("\n") || "Soal tabel";
}

/** Baris yang jumlah selnya tidak sama dengan kepala tabel, untuk peringatan di editor. */
export function unevenRows(text: string): boolean {
  const lines = text.split("\n");
  return lines.some((line, i) => {
    if (!isRow(line) || !isRow(lines[i + 1]) || !RULE.test(lines[i + 1])) return false;
    const n = cells(line).length;
    for (let r = i + 1; isRow(lines[r]); r++) if (cells(lines[r]).length !== n) return true;
    return false;
  });
}
