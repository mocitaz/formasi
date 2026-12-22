import type { JalurKebutuhan, QuestionOptionItem } from "./taxonomy";

export type Choice = QuestionOptionItem["key"];
export type ExamAnswers = Record<string, { selected: Choice | null; timeSpentSec: number }>;
export type ExamDraft = {
  answers: ExamAnswers;
  flagged: string[];
  crossed: Record<string, string[]>;
  currentIdx: number;
  jalur: JalurKebutuhan;
  instansiSlug: string;
};
export type DraftState = { revision: number; draft: ExamDraft | null };
export type LocalDraft = ExamDraft & {
  sessionId?: string; // Draf sebelum migrasi hanya memiliki waktu mulai.
  startedAt: number;
  revision?: number;
  base?: Record<string, Choice>;
};

export function selections(answers: ExamAnswers) {
  return Object.fromEntries(Object.entries(answers).flatMap(([id, a]) => a.selected ? [[id, a.selected]] : [])) as Record<string, Choice>;
}

/** Bandingkan dengan pilihan terakhir yang dikonfirmasi server. Waktu baca bukan perubahan pilihan. */
export function mergeDraft(local: LocalDraft | null, remote: DraftState, ids: string[]) {
  const server = remote.draft;
  const base = local?.base ?? {};
  const useServer = server && (!local || (local.revision ?? 0) < remote.revision);
  const source = useServer ? server : local;
  if (!source) return null;
  const conflicts: string[] = [];
  const answers: ExamAnswers = {};
  for (const id of ids) {
    const a = local?.answers[id];
    const b = server?.answers[id];
    if (!a && !b) continue;
    const changedHere = a?.selected && a.selected !== base[id];
    if (changedHere && b?.selected && b.selected !== base[id] && b.selected !== a.selected) conflicts.push(id);
    answers[id] = {
      selected: changedHere ? a.selected : b?.selected ?? a?.selected ?? null,
      timeSpentSec: Math.max(a?.timeSpentSec ?? 0, b?.timeSpentSec ?? 0),
    };
  }
  const draft: ExamDraft = {
    answers,
    flagged: source.flagged.filter(id => ids.includes(id)),
    crossed: Object.fromEntries(Object.entries(source.crossed).filter(([id]) => ids.includes(id))),
    currentIdx: Math.min(ids.length - 1, Math.max(0, source.currentIdx)),
    jalur: source.jalur,
    instansiSlug: source.instansiSlug,
  };
  return { draft, conflicts };
}
