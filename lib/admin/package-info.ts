import { SKD_COMPOSITION, type TryoutPackage } from "@/lib/tryout/taxonomy";
import type { PackageQuestion } from "@/lib/tryout/assemble";
import { CATEGORIES } from "@/components/admin/labels";

const SKD_CATS = ["TWK", "TIU", "TKP"] as const;

export function describePackage(pkg: TryoutPackage, byId: Map<string, PackageQuestion>) {
  const items = pkg.questionIds.map((id) => byId.get(id)).filter((q): q is PackageQuestion => Boolean(q));
  const count = (c: string) => items.filter((q) => q.category === c).length;
  const composition = CATEGORIES.filter((c) => count(c) > 0).map((c) => `${count(c)} ${c}`).join(" · ");
  const unpublished = items.filter((q) => q.status !== "PUBLISHED").length;
  const leakedPractice = items.filter((q) => q.practice === true).length;
  const problems: string[] = [];
  if (items.length === 0) problems.push("Paket kosong, tidak tampil ke peserta");
  if (pkg.examType === "SKD" && items.length >= 90 && SKD_CATS.some((c) => count(c) !== SKD_COMPOSITION[c].count)) {
    problems.push("Komposisi tidak sesuai 30 TWK, 35 TIU, 45 TKP");
  }
  if (unpublished) problems.push(`${unpublished} soal di dalamnya belum tayang`);
  if (leakedPractice) problems.push(`${leakedPractice} soal latihan publik masuk paket — segera rapikan!`);
  return { total: items.length, composition, problems };
}

