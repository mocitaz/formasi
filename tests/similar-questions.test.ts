import { describe, expect, it } from "vitest";
import { activeQuestions, duplicateCount, similarQuestions } from "@/lib/admin/similar";

const q = (id: string, stem: string, category = "TWK") => ({ id, category, stem });

describe("soal mirip", () => {
  it("menemukan teks yang sama walau tanda baca berbeda, hanya dalam kategori yang sama", () => {
    const pairs = similarQuestions([
      q("a", "Pancasila sebagai dasar negara disahkan pada tanggal?"),
      q("b", "Pancasila sebagai dasar negara, disahkan pada tanggal..."),
      q("c", "Pancasila sebagai dasar negara disahkan pada tanggal?", "TIU"),
      q("d", "Berapa hasil dari dua belas dikali sembilan?"),
    ]);
    expect(pairs.map((p) => [p.a.id, p.b.id, p.score])).toEqual([["a", "b", 100]]);
  });
  it("soal gambar dengan kalimat sama hanya mirip bila gambarnya sama", () => {
    const gambar = (id: string, file: string) => ({ ...q(id, "Tentukan gambar berikutnya dari pola ini.", "TIU"), imageUrl: `/images/soal/${file}.svg` });
    const pairs = similarQuestions([gambar("a", "fig-ana-15"), gambar("b", "fig-ana-25"), gambar("c", "fig-odd-01")]);
    expect(pairs.map((p) => [p.a.id, p.b.id])).toEqual([["a", "b"]]);
  });
});

describe("soal kembar", () => {
  const opsi = ["Melapor kepada pimpinan unit", "Menolak lalu mencatatnya", "Menerima dan menyimpannya", "Membagikan ke rekan kerja", "Mengabaikan kejadian itu"];
  const soal = (stem: string, options: string[], category = "TWK", imageUrl: string | null = null) =>
    ({ category, stem, imageUrl, options: options.map((text) => ({ text, imageUrl: null })) });

  it("mengenali cerita yang hanya berganti nama instansi dan urutan opsi", () => {
    expect(duplicateCount([soal("Di Dinas A, sikapmu...", opsi), soal("Di Kementerian B, sikapmu...", [...opsi].reverse())])).toBe(1);
  });
  it("pilihan sama dengan jawaban berbeda bukan kembar", () => {
    const berskor = (stem: string, benar: number) => ({ category: "TWK", stem, options: opsi.map((text, i) => ({ text, score: i === benar ? 5 : 0 })) });
    expect(duplicateCount([berskor("Siapa yang mengusulkan?", 0), berskor("Siapa yang menguji?", 1)])).toBe(0);
    expect(duplicateCount([berskor("Di Dinas A...", 0), berskor("Di Dinas B...", 0)])).toBe(1);
  });
  it("melewati arsip dan soal lama yang tidak dipakai paket", () => {
    const questions = ["paket", "lama", "baru", "arsip"].map((id) => ({ id, status: id === "arsip" ? "ARCHIVED" : "PUBLISHED" }));
    const active = activeQuestions({ questions, packages: [{ questionIds: ["paket"] }], lockedQuestionIds: ["paket", "lama"] });
    expect(active.map((x) => x.id)).toEqual(["paket", "baru"]);
  });
  it("tidak menyamakan hitungan dan gambar yang memang berbeda", () => {
    expect(duplicateCount([soal("2 + 3 = ...", ["5", "6", "7", "8", "9"], "TIU"), soal("1 + 4 = ...", ["5", "6", "7", "8", "9"], "TIU")])).toBe(0);
    const kosong = ["", "", "", "", ""];
    expect(duplicateCount([soal("Gambar lanjutannya...", kosong, "TIU", "/images/soal/fig-ser-01.svg"), soal("Gambar lanjutannya...", kosong, "TIU", "/images/soal/fig-odd-01.svg")])).toBe(0);
  });
  it("mengenali berkas gambar yang isinya sama walau namanya berbeda", () => {
    const kosong = ["", "", "", "", ""];
    expect(duplicateCount([soal("Padanannya...", kosong, "TIU", "/images/soal/fig-ana-15.svg"), soal("Padanannya...", kosong, "TIU", "/images/soal/fig-ana-25.svg")])).toBe(1);
  });
});
