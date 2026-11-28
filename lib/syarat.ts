import type { Persyaratan } from "./types";

export type SyaratTag = {
  id: string;
  label: string;
  tone: "warn" | "info";
};

/** Bersihkan tag HTML mentah (mis. <b>...</b>) yang kadang muncul di teks persyaratan SSCASN. */
export function cleanDocText(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const RULES: { id: string; label: string; tone: "warn" | "info"; re: RegExp }[] = [
  { id: "tinggi-badan", label: "Tinggi Badan / BMI", tone: "warn", re: /\b(tinggi badan|berat badan|indeks massa tubuh|body mass index|\bbmi\b)/i },
  { id: "buta-warna", label: "Tidak Buta Warna", tone: "warn", re: /buta warna/i },
  { id: "bahasa", label: "Sertifikat Bahasa (TOEFL/IELTS)", tone: "warn", re: /\b(toefl|ielts|toeic|sertifikat bahasa)\b/i },
  { id: "belum-menikah", label: "Belum Menikah", tone: "warn", re: /belum (pernah )?menikah|tidak pernah menikah/i },
  { id: "bela-diri", label: "Sertifikat Bela Diri", tone: "warn", re: /bela diri/i },
  { id: "bebas-mutasi", label: "Bebas Mutasi", tone: "warn", re: /tidak mengajukan mutasi|bebas.*mutasi/i },
  { id: "cum-laude", label: "Bukti Cum Laude", tone: "warn", re: /cum\s*laude|lulusan terbaik/i },
  { id: "skck", label: "SKCK", tone: "info", re: /\bskck\b|catatan kepolisian/i },
  { id: "surat-sehat", label: "Surat Sehat Dokter", tone: "info", re: /surat keterangan (sehat|dokter)/i },
  { id: "akreditasi", label: "Bukti Akreditasi", tone: "info", re: /\bakreditasi\b|ban-pt|pddikti/i },
  { id: "e-meterai", label: "Meterai / e-Meterai", tone: "info", re: /e-?meterai|bermeterai|meterai/i },
];

/** Ekstrak ringkasan syarat kritis otomatis dari daftar dokumen persyaratan SSCASN. */
export function extractSyaratKritis(docs: Pick<Persyaratan, "nama">[]): SyaratTag[] {
  const joined = docs.map((d) => cleanDocText(d.nama)).join("\n");
  const out: SyaratTag[] = [];
  for (const r of RULES) {
    if (r.re.test(joined)) out.push({ id: r.id, label: r.label, tone: r.tone });
  }
  return out;
}
