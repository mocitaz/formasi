import type { AttemptRecord } from "./runtime";
import { SUBTOPICS_BY_CATEGORY, type BankQuestion, type TryoutPackage } from "./taxonomy";

export type SkdCategory = "TWK" | "TIU" | "TKP";
export type PlanTopic = { category: SkdCategory; topic: string; /** 0-100, null bila belum pernah dikerjakan */ accuracyPct: number | null; answered: number };
export type PlanDay = { date: string; kind: "DRILL" | "TRYOUT" | "REVIEW" | "DIAGNOSTIK"; title: string; detail: string; href: string };
export type PlanPhase = { name: "Fondasi" | "Simulasi" | "Pemantapan"; goal: string };
export type StudyPlan = { daysLeft: number; phase: PlanPhase; weakest: PlanTopic[]; days: PlanDay[] };

const DAY_MS = 86_400_000;
const WIB_MS = 7 * 3_600_000;
const wibDay = (d: Date) => Math.floor((d.getTime() + WIB_MS) / DAY_MS);
const isoDay = (n: number) => new Date(n * DAY_MS).toISOString().slice(0, 10);

/** Subtopik TIU yang sekeluarga digabung, karena masing-masing hanya punya sedikit soal latihan. */
const topicOf = (category: SkdCategory, subTopic: string) => (category === "TIU" ? subTopic.split(" — ")[0] : subTopic);

const isSkd = (c: BankQuestion["category"]): c is SkdCategory => c !== "SKB";

/** Akurasi per topik dari seluruh jawaban peserta, terlemah dulu. Topik yang belum tersentuh ada di urutan awal setelah yang di bawah 50%. */
export function rankTopics(attempts: Pick<AttemptRecord, "answers">[], questions: Pick<BankQuestion, "id" | "category" | "subTopic">[]): PlanTopic[] {
  const acc = new Map<string, { category: SkdCategory; topic: string; earned: number; n: number }>();
  for (const category of ["TIU", "TWK", "TKP"] as const) {
    for (const sub of SUBTOPICS_BY_CATEGORY[category]) {
      const topic = topicOf(category, sub);
      acc.set(`${category}|${topic}`, { category, topic, earned: 0, n: 0 });
    }
  }
  const byId = new Map(questions.map((q) => [q.id, q]));
  for (const a of attempts) {
    for (const [id, ans] of Object.entries(a.answers)) {
      const q = byId.get(id);
      if (!q || !isSkd(q.category)) continue;
      const row = acc.get(`${q.category}|${topicOf(q.category, q.subTopic)}`);
      if (!row) continue;
      row.earned += ans.score;
      row.n += 1;
    }
  }
  return [...acc.values()]
    .map((r) => ({ category: r.category, topic: r.topic, answered: r.n, accuracyPct: r.n ? Math.round((r.earned / (r.n * 5)) * 100) : null }))
    .sort((a, b) => (a.accuracyPct ?? 50) - (b.accuracyPct ?? 50));
}

function phaseFor(daysLeft: number): PlanPhase {
  if (daysLeft <= 14) return { name: "Pemantapan", goal: "Jaga ritme dan ulangi soal yang pernah salah. Jangan menambah materi baru." };
  if (daysLeft <= 35) return { name: "Simulasi", goal: "Biasakan 110 soal dalam 100 menit, lalu bedah hasilnya." };
  return { name: "Fondasi", goal: "Angkat topik terlemah dulu sampai stabil di atas ambang batas." };
}

/** Rencana 7 hari ke depan. Murni dari riwayat peserta, jadi berubah sendiri setiap selesai tryout. */
export function buildStudyPlan(input: {
  now: Date;
  skdStart: Date;
  attempts: Pick<AttemptRecord, "answers">[];
  questions: Pick<BankQuestion, "id" | "category" | "subTopic">[];
  /** Paket SKD yang boleh dibuka peserta dan belum pernah dikerjakan. */
  available: Pick<TryoutPackage, "slug" | "title" | "questionIds" | "isFree">[];
}): StudyPlan {
  const today = wibDay(input.now);
  const daysLeft = Math.max(0, wibDay(input.skdStart) - today);
  const phase = phaseFor(daysLeft);
  const topics = rankTopics(input.attempts, input.questions);
  const full = input.available.filter((p) => p.questionIds.length >= 110);
  const diagnostik = input.attempts.length ? undefined : input.available.find((p) => p.isFree && p.questionIds.length < 110);

  // Topik terlemah diulang setelah 4 topik, bukan setelah semuanya habis
  const queue = topics.slice(0, 4);
  // Satu simulasi penuh per pekan, dua saat fase Simulasi
  const tryoutWeekdays = phase.name === "Simulasi" ? [3, 6] : [6];

  const days: PlanDay[] = [];
  let drill = 0;
  let nextFull = 0;
  for (let i = 0; i < Math.min(7, daysLeft); i++) {
    const n = today + i;
    const date = isoDay(n);
    const weekday = new Date(n * DAY_MS).getUTCDay();
    if (i === 0 && diagnostik) {
      days.push({ date, kind: "DIAGNOSTIK", title: "Tryout diagnostik", detail: `${diagnostik.questionIds.length} soal untuk memetakan topik terlemahmu.`, href: `/tryout/${diagnostik.slug}` });
      continue;
    }
    if (tryoutWeekdays.includes(weekday) && full[nextFull] && daysLeft - i > 2) {
      const p = full[nextFull++];
      days.push({ date, kind: "TRYOUT", title: p.title, detail: "Simulasi penuh 110 soal, 100 menit tanpa jeda.", href: `/tryout/${p.slug}` });
      continue;
    }
    if (weekday === 0 || daysLeft - i <= 2) {
      days.push({ date, kind: "REVIEW", title: "Bedah Buku Salah", detail: "Kerjakan ulang soal yang pernah salah, tanpa materi baru.", href: "/dashboard?tab=buku-salah" });
      continue;
    }
    const t = queue[drill++ % queue.length];
    days.push({
      date,
      kind: "DRILL",
      title: `${t.category} · ${t.topic}`,
      detail: t.accuracyPct === null ? "Belum pernah kamu kerjakan. Mulai dari satu sesi latihan." : `Akurasimu ${t.accuracyPct}% dari ${t.answered} soal.`,
      href: `/latihan?subTopic=${encodeURIComponent(t.topic)}`,
    });
  }
  return { daysLeft, phase, weakest: queue, days };
}
