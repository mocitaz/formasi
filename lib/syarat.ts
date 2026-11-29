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

/* ------------------------------------------------------------------ */
/* Tag syarat presisi untuk mesin rekomendasi                          */
/* ------------------------------------------------------------------ */

/**
 * Id syarat yang bisa dicocokkan dengan profil pelamar. Urutan penting: aturan
 * yang lebih spesifik diperiksa lebih dulu (mis. "toefl-550" sebelum "bahasa-inggris").
 */
export const REC_SYARAT: { id: string; label: string; re: RegExp }[] = [
  { id: "toefl-550", label: "TOEFL ITP ≥ 550 / IELTS ≥ 6", re: /toefl itp[^.]*minimal 550/i },
  { id: "toefl-500", label: "TOEFL ITP ≥ 500 / IELTS ≥ 5,5", re: /toefl itp[^.]*minimal 500/i },
  { id: "bahasa-inggris", label: "Sertifikat TOEFL/IELTS/TOEIC", re: /\b(toefl|ielts|toeic)\b/i },
  { id: "bahasa-spanyol", label: "Sertifikat bahasa Spanyol", re: /bahasa spanyol/i },
  { id: "bahasa-prancis", label: "Sertifikat bahasa Prancis", re: /bahasa prancis|bahasa perancis/i },
  { id: "pelaut-keterampilan", label: "Sertifikat BST/SCRB/SAT/AFF/Rating Dek", re: /scrb|rating dek/i },
  { id: "bst", label: "Sertifikat BST / BST-F", re: /\bbst(-f)?\b|basic safety training/i },
  { id: "ankapin", label: "Sertifikat ANKAPIN II", re: /\bankapin\b/i },
  { id: "atkapin", label: "Sertifikat ATKAPIN II", re: /\batkapin\b/i },
  { id: "kompetensi-kehutanan", label: "Sertifikat kompetensi pengendalian kebakaran hutan", re: /pengendalian kebakaran hutan/i },
  { id: "tinggi-badan", label: "Tinggi badan & BMI", re: /\b(tinggi badan|body mass index|indeks massa tubuh)\b/i },
  { id: "buta-warna", label: "Tidak buta warna", re: /buta warna/i },
  { id: "belum-menikah", label: "Belum pernah menikah", re: /belum (pernah )?menikah|tidak pernah menikah/i },
  { id: "bela-diri", label: "Sertifikat bela diri", re: /bela diri/i },
  { id: "kesediaan-penempatan", label: "Bersedia ditempatkan", re: /kesediaan penempatan/i },
  { id: "bebas-mutasi", label: "Tidak mengajukan mutasi", re: /tidak mengajukan mutasi/i },
  { id: "skck", label: "SKCK", re: /\bskck\b|catatan kepolisian/i },
  { id: "rapor", label: "Rapor asli", re: /rapor/i },
];

/** Satu dokumen bisa memicu beberapa aturan; aturan bahasa Inggris generik dilewati bila sudah ada versi berskor. */
export function extractSyaratRec(
  persyaratan: { nama: string; wajib: boolean; khusus?: string | null }[],
  jenisFormasi: string,
): { wajib: string[]; opsional: string[] } {
  const wajib = new Set<string>();
  const opsional = new Set<string>();
  for (const p of persyaratan) {
    if (p.khusus && p.khusus !== jenisFormasi) continue;
    const text = cleanDocText(p.nama);
    const hits = REC_SYARAT.filter((r) => r.re.test(text)).map((r) => r.id);
    const scored = hits.some((h) => h === "toefl-500" || h === "toefl-550");
    const pelaut = hits.includes("pelaut-keterampilan");
    for (const id of hits) {
      if (scored && id === "bahasa-inggris") continue;
      if (scored && id === "toefl-500" && hits.includes("toefl-550")) continue;
      if (pelaut && id === "bst") continue;
      (p.wajib ? wajib : opsional).add(id);
    }
  }
  for (const id of wajib) opsional.delete(id);
  return { wajib: [...wajib], opsional: [...opsional] };
}
