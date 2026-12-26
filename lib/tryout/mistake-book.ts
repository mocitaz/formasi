/**
 * Buku Salah per akun. Isinya diturunkan dari hasil ujian di server, jadi sama di semua perangkat.
 * Yang disimpan hanya pilihan peserta: soal yang dibuang, atau yang ditambahkan sendiri.
 */
import { eq } from "drizzle-orm";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { listAttemptsForUser } from "./attempts";
import { readBankStore } from "./bank";
import { attemptQuestions } from "./question-versions";
import { readRuntimeStore, writeRuntimeStore } from "./runtime";
import type { BankQuestion } from "./taxonomy";

export const MISTAKE_LIMIT = 500;

export type MistakeMark = { questionId: string; hidden: boolean; updatedAt: string };
export type MistakeEntry = { question: BankQuestion; lastSelected: string | null; savedAt: string };
type Source = { submittedAt: string; answers: Record<string, { selected?: string | null; score?: number }>; questions: BankQuestion[] };

export function buildMistakes(sources: Source[], marks: MistakeMark[]): MistakeEntry[] {
  const byId = new Map(marks.map((m) => [m.questionId, m]));
  const found = new Map<string, MistakeEntry>();
  const mastered = new Set<string>();
  // Terbaru dulu: jawaban terakhir yang menentukan. Soal yang kini dijawab benar keluar, kecuali ditambahkan sendiri
  for (const source of [...sources].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))) {
    for (const question of source.questions) {
      if (found.has(question.id) || mastered.has(question.id)) continue;
      const answer = source.answers[question.id];
      const mark = byId.get(question.id);
      const added = mark?.hidden === false;
      if (!added && (answer?.score ?? 0) >= 5) {
        mastered.add(question.id);
        continue;
      }
      // Soal yang dibuang muncul lagi hanya bila salah dijawab di ujian setelahnya
      if (mark?.hidden && source.submittedAt <= mark.updatedAt) continue;
      found.set(question.id, { question, lastSelected: answer?.selected ?? null, savedAt: source.submittedAt });
    }
  }
  return [...found.values()].slice(0, MISTAKE_LIMIT);
}

async function readMarks(email: string): Promise<MistakeMark[]> {
  if (!isDbConfigured()) return (await readRuntimeStore()).mistakeMarks?.filter((m) => m.userEmail === email) ?? [];
  const t = schema.appMistakeMarks;
  const rows = await getDb().select().from(t).where(eq(t.userEmail, email));
  return rows.map((r) => ({ questionId: r.questionId, hidden: r.hidden, updatedAt: r.updatedAt.toISOString() }));
}

export async function getMistakes(userEmail: string): Promise<{ items: MistakeEntry[]; hidden: string[] }> {
  const email = userEmail.toLowerCase();
  const [attempts, marks, bank] = await Promise.all([listAttemptsForUser(email), readMarks(email), readBankStore()]);
  const sources: Source[] = [];
  for (const attempt of attempts) {
    try {
      sources.push({ submittedAt: attempt.submittedAt, answers: attempt.answers, questions: await attemptQuestions(attempt, bank.questions) });
    } catch {
      // Arsip soal satu ujian yang rusak tidak boleh mengosongkan seluruh Buku Salah
    }
  }
  return { items: buildMistakes(sources, marks), hidden: marks.filter((m) => m.hidden).map((m) => m.questionId) };
}

export async function setMistakeMark(userEmail: string, questionId: string, hidden: boolean): Promise<void> {
  const email = userEmail.toLowerCase();
  if (!isDbConfigured()) {
    const runtime = await readRuntimeStore();
    runtime.mistakeMarks = [
      ...(runtime.mistakeMarks ?? []).filter((m) => m.userEmail !== email || m.questionId !== questionId),
      { userEmail: email, questionId, hidden, updatedAt: new Date().toISOString() },
    ];
    await writeRuntimeStore(runtime);
    return;
  }
  const t = schema.appMistakeMarks;
  await getDb().insert(t).values({ userEmail: email, questionId, hidden })
    .onConflictDoUpdate({ target: [t.userEmail, t.questionId], set: { hidden, updatedAt: new Date() } });
}
