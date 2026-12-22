import { and, eq, isNull } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { ExamFlowError } from "./question-versions";
import { readRuntimeStore, writeRuntimeStore, type ExamSessionRecord } from "./runtime";
import type { DraftState, ExamDraft } from "./exam-draft";

export function draftState(session: Pick<ExamSessionRecord, "draft" | "draftRevision">): DraftState {
  return { draft: session.draft ?? null, revision: session.draftRevision ?? 0 };
}

export class DraftConflict extends ExamFlowError {
  constructor(readonly state: DraftState) {
    super("Ada perubahan jawaban dari sesi lain.", 409);
  }
}

// Mode file lokal memakai satu antrean untuk operasi baca-ubah-tulis ujian.
let queue = Promise.resolve();
export function localExamWrite<T>(work: () => Promise<T>) {
  const result = queue.then(work);
  queue = result.then(() => undefined, () => undefined);
  return result;
}

type DraftInput = { sessionId: string; revision: number; draft: ExamDraft };

export async function saveExamDraft(email: string, { sessionId, revision, draft }: DraftInput) {
  const owner = email.trim().toLowerCase();
  function check(session?: Pick<ExamSessionRecord, "questionIds" | "draftRevision" | "draft" | "submittedAt">) {
    if (!session) throw new ExamFlowError("Sesi tidak ditemukan.", 404);
    if (session.submittedAt) throw new ExamFlowError("Ujian sudah selesai. Buka riwayat untuk melihat hasil.", 409);
    if ((session.draftRevision ?? 0) !== revision) throw new DraftConflict(draftState(session));
    const allowed = new Set(session.questionIds);
    const ids = [...Object.keys(draft.answers), ...draft.flagged, ...Object.keys(draft.crossed)];
    if (draft.currentIdx >= allowed.size || ids.some(id => !allowed.has(id))) {
      throw new ExamFlowError("Draf tidak sesuai dengan daftar soal sesi.", 409);
    }
    // Klien tidak memiliki aksi hapus pilihan. Tolak draf parsial yang menghilangkan pilihan tersimpan.
    if (Object.entries(session.draft?.answers ?? {}).some(([id, a]) => a.selected && !draft.answers[id]?.selected)) {
      throw new DraftConflict(draftState(session));
    }
  }
  if (!isDbConfigured()) return localExamWrite(async () => {
    const runtime = await readRuntimeStore();
    const session = runtime.examSessions?.find(s => s.id === sessionId && s.userEmail === owner);
    if (!session) throw new ExamFlowError("Sesi tidak ditemukan.", 404);
    check(session);
    session.draft = draft;
    session.draftRevision = revision + 1;
    await writeRuntimeStore(runtime);
    return session.draftRevision;
  });
  await ensureRuntimeSchema();
  const t = schema.appExamSessions;
  const match = and(eq(t.id, sessionId), eq(t.userEmail, owner));
  const read = async () => {
    const [row] = await getDb().select({
      questionIds: t.questionIds, draft: t.draft, draftRevision: t.draftRevision, submittedAt: t.submittedAt,
    }).from(t).where(match);
    return row && { ...row, submittedAt: row.submittedAt?.toISOString() ?? null };
  };
  check(await read());
  const [saved] = await getDb().update(t).set({ draft, draftRevision: revision + 1 })
    .where(and(match, isNull(t.submittedAt), eq(t.draftRevision, revision))).returning({ revision: t.draftRevision });
  if (!saved) {
    check(await read());
    throw new ExamFlowError("Sesi berubah. Muat ulang untuk melanjutkan.", 409);
  }
  return saved.revision;
}
