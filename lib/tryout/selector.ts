import type { BankQuestion, QuestionCategory, TryoutPackage } from "./taxonomy";

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Memilih soal dari pool sesuai kuota sambil memprioritaskan soal yang BELUM pernah
 * dikerjakan user (anti-repeat) dan menjaga sebaran subtopik tetap merata.
 */
function pickBalancedUnseen(
  pool: BankQuestion[],
  count: number,
  seenCounts: Map<string, number>,
): BankQuestion[] {
  if (count <= 0 || pool.length === 0) return [];

  // Kelompokkan berdasarkan subTopic agar sebaran kisi-kisi tetap proporsional
  const bySub = new Map<string, BankQuestion[]>();
  for (const q of pool) {
    const list = bySub.get(q.subTopic) ?? [];
    list.push(q);
    bySub.set(q.subTopic, list);
  }

  // Di dalam tiap subtopik: acak dulu, lalu urutkan berdasarkan paling jarang dilihat user (0 = belum pernah)
  for (const [sub, list] of bySub.entries()) {
    const shuffled = shuffleArray(list);
    shuffled.sort((a, b) => (seenCounts.get(a.id) ?? 0) - (seenCounts.get(b.id) ?? 0));
    bySub.set(sub, shuffled);
  }

  // Ambil round-robin antar subtopik (urutan subtopik diacak)
  const subKeys = shuffleArray(Array.from(bySub.keys()));
  const selected: BankQuestion[] = [];
  const cursors = new Map<string, number>(subKeys.map((k) => [k, 0]));

  while (selected.length < count) {
    let addedInPass = false;
    for (const sub of subKeys) {
      if (selected.length >= count) break;
      const list = bySub.get(sub) ?? [];
      const cur = cursors.get(sub) ?? 0;
      if (cur < list.length) {
        selected.push(list[cur]);
        cursors.set(sub, cur + 1);
        addedInPass = true;
      }
    }
    if (!addedInPass) break;
  }

  return shuffleArray(selected);
}

/**
 * Smart Question Delivery & Anti-Repeat Engine:
 * - Percobaan pertama di suatu paket: memakai komposisi kurasi paket tersebut dengan urutan soal diacak di dalam tiap blok kategori (TWK → TIU → TKP atau SKB).
 * - Percobaan ulang (retake): otomatis merotasi soal dari seluruh bank soal PUBLISHED yang BELUM pernah dikerjakan user, mempertahankan proporsi kategori & subtopik yang sama persis.
 */
export function selectQuestionsForSession(input: {
  pkg: TryoutPackage;
  allQuestions: BankQuestion[];
  priorAttemptsOnPkg: number;
  seenQuestionCounts: Map<string, number>;
}): { questions: BankQuestion[]; isRotatedRetake: boolean } {
  const { pkg, allQuestions, priorAttemptsOnPkg, seenQuestionCounts } = input;
  const qById = new Map(allQuestions.map((q) => [q.id, q]));
  const curated = pkg.questionIds
    .map((id) => qById.get(id))
    // Soal yang ditarik (Draf, Perlu ditinjau, Arsip) tidak diberikan ke sesi baru
    .filter((q): q is BankQuestion => q?.status === "PUBLISHED");

  // Percobaan pertama: gunakan set soal kurasi paket, acak urutan di dalam masing-masing kategori (TWK -> TIU -> TKP)
  if (priorAttemptsOnPkg === 0) {
    if (pkg.examType === "SKB") {
      return { questions: shuffleArray(curated), isRotatedRetake: false };
    }
    const order: QuestionCategory[] = ["TWK", "TIU", "TKP"];
    const grouped = order.flatMap((cat) => shuffleArray(curated.filter((q) => q.category === cat)));
    return { questions: grouped, isRotatedRetake: false };
  }

  // Retake (percobaan ke-2 dst): ambil soal baru yang belum pernah dikerjakan user
  const published = allQuestions.filter((q) => q.status === "PUBLISHED");

  if (pkg.examType === "SKB") {
    const targetSubTopics = new Set(curated.map((q) => q.subTopic));
    const skbPool = published.filter(
      (q) => q.category === "SKB" && (targetSubTopics.size === 0 || targetSubTopics.has(q.subTopic)),
    );
    const chosen = pickBalancedUnseen(skbPool, curated.length, seenQuestionCounts);
    return { questions: chosen.length > 0 ? chosen : shuffleArray(curated), isRotatedRetake: true };
  }

  // SKD: pertahankan kuota tepat per kategori (mis. 30 TWK + 35 TIU + 45 TKP atau 9 + 10 + 11)
  const quotas: Record<"TWK" | "TIU" | "TKP", number> = {
    TWK: curated.filter((q) => q.category === "TWK").length,
    TIU: curated.filter((q) => q.category === "TIU").length,
    TKP: curated.filter((q) => q.category === "TKP").length,
  };

  const twk = pickBalancedUnseen(
    published.filter((q) => q.category === "TWK"),
    quotas.TWK,
    seenQuestionCounts,
  );
  const tiu = pickBalancedUnseen(
    published.filter((q) => q.category === "TIU"),
    quotas.TIU,
    seenQuestionCounts,
  );
  const tkp = pickBalancedUnseen(
    published.filter((q) => q.category === "TKP"),
    quotas.TKP,
    seenQuestionCounts,
  );

  const rotated = [...twk, ...tiu, ...tkp];
  return {
    questions: rotated.length === curated.length ? rotated : shuffleArray(curated),
    isRotatedRetake: true,
  };
}
