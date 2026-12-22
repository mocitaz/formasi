import { createHash } from "node:crypto";
import { and, eq, inArray, isNull } from "drizzle-orm";
import replacedJson from "@/data/soal-diganti.json";
import { getDb, isDbConfigured, schema, type DbOrTx } from "@/lib/db";
import { readRuntimeStore, writeRuntimeStore, type AttemptRecord, type ExamSessionRecord, type RuntimeStore } from "./runtime";
import type { BankQuestion } from "./taxonomy";

export class ExamFlowError extends Error {
  constructor(message: string, readonly status: 403 | 404 | 409) {
    super(message);
  }
}

function unavailable(): never {
  throw new ExamFlowError("Arsip soal tidak lengkap. Sesi dan nilai lama tetap tersimpan. Hubungi pengelola tryout.", 409);
}

function digest(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

/** Urutan acak hanya disimpan di sesi. Dua peserta dengan materi identik berbagi satu set. */
export function prepareQuestions(questions: BankQuestion[]) {
  // JSONB tidak menjamin urutan properti. Urutkan kunci, pertahankan urutan opsi.
  const rows = questions.map(snapshot => {
    const canonical = JSON.stringify(snapshot, (_, value) =>
      value && typeof value === "object" && !Array.isArray(value)
        ? Object.fromEntries(Object.keys(value).sort().map(k => [k, value[k]]))
        : value,
    );
    return { id: createHash("sha256").update(canonical).digest("hex"), snapshot };
  });
  rows.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const versions = Object.fromEntries(rows.map(r => [r.snapshot.id, r.id]));
  if (!rows.length || Object.keys(versions).length !== rows.length) unavailable();
  return { rows, set: { id: digest(versions), versions } };
}

type Prepared = ReturnType<typeof prepareQuestions>;

export async function saveQuestionsPg(tx: DbOrTx, { rows, set }: Prepared) {
  const sets = schema.appQuestionSets;
  const versions = schema.appQuestionVersions;
  const [existing] = await tx.select({ id: sets.id }).from(sets).where(eq(sets.id, set.id));
  if (existing) return;

  // Kirim payload besar hanya untuk soal baru. Urutan insert konsisten saat dua sesi mulai bersamaan.
  const known = await tx.select({ id: versions.id }).from(versions).where(inArray(versions.id, rows.map(r => r.id)));
  const ids = new Set(known.map(r => r.id));
  const missing = rows.filter(r => !ids.has(r.id));
  if (missing.length) await tx.insert(versions).values(missing).onConflictDoNothing();
  await tx.insert(sets).values(set).onConflictDoNothing();
}

export function saveQuestionsLocal(runtime: RuntimeStore, { rows, set }: Prepared) {
  const sets = runtime.questionSets ??= {};
  const versions = runtime.questionVersions ??= {};
  for (const row of rows) versions[row.id] ??= structuredClone(row.snapshot);
  sets[set.id] ??= set.versions;
}

/**
 * Soal yang isinya diganti total sebelum versi soal diarsipkan, sementara ID-nya tetap. Sesi dan hasil tanpa versi
 * memakai isi lama ini, supaya jawaban peserta tidak ditempelkan ke pertanyaan yang tidak pernah mereka lihat.
 */
const replaced = new Map((replacedJson as BankQuestion[]).map(q => [q.id, q]));
export const replacedIds: ReadonlySet<string> = new Set(replaced.keys());

function legacyBank(bank: BankQuestion[]) {
  const byId = new Map(bank.map(q => [q.id, q]));
  // Teks yang masih sama berarti suntingan admin atas soal lama, jadi versi bank tetap dipakai.
  for (const [id, old] of replaced) if (byId.get(id)?.stem !== old.stem) byId.set(id, old);
  return byId;
}

/** Sesi pra-migrasi yang masih aktif dibekukan sekali pada akses pertama, tanpa menebak soal yang hilang. */
export async function pinLegacySession(session: ExamSessionRecord, bank: BankQuestion[]): Promise<ExamSessionRecord> {
  if (session.questionSetId) return session;
  const byId = legacyBank(bank);
  const prepared = prepareQuestions(session.questionIds.map(id => byId.get(id) ?? unavailable()));
  const questionSetId = prepared.set.id;
  if (!isDbConfigured()) {
    const runtime = await readRuntimeStore();
    const current = runtime.examSessions?.find(s => s.id === session.id);
    if (!current || current.submittedAt) unavailable();
    if (!current.questionSetId) {
      saveQuestionsLocal(runtime, prepared);
      current.questionSetId = questionSetId;
      await writeRuntimeStore(runtime);
    }
    return current;
  }
  const t = schema.appExamSessions;
  return getDb().transaction(async tx => {
    const [current] = await tx.select({ setId: t.questionSetId }).from(t)
      .where(and(eq(t.id, session.id), isNull(t.submittedAt))).for("update");
    if (!current) unavailable();
    if (current.setId) return { ...session, questionSetId: current.setId };
    await saveQuestionsPg(tx, prepared);
    await tx.update(t).set({ questionSetId }).where(eq(t.id, session.id));
    return { ...session, questionSetId };
  });
}

type QuestionOrder = Pick<ExamSessionRecord, "questionIds" | "questionSetId">;

/** Muat satu soal untuk mode belajar, atau seluruh sesi dalam satu batch. Jangan campur arsip dengan bank aktif. */
export async function sessionQuestions(session: QuestionOrder, onlyId?: string): Promise<BankQuestion[]> {
  const { questionSetId, questionIds } = session;
  if (!questionSetId || !questionIds.length || (onlyId && !questionIds.includes(onlyId))) unavailable();
  const ids = onlyId ? [onlyId] : questionIds;
  const local = isDbConfigured() ? null : await readRuntimeStore();
  const t = schema.appQuestionSets;
  const refs = local
    ? local.questionSets?.[questionSetId]
    : (await getDb().select().from(t).where(eq(t.id, questionSetId)))[0]?.versions;
  if (!refs) unavailable();
  const keys = ids.map(id => refs[id] ?? unavailable());
  const v = schema.appQuestionVersions;
  const rows = local
    ? keys.map(id => ({ id, snapshot: local.questionVersions?.[id] }))
    : await getDb().select().from(v).where(inArray(v.id, keys));
  const snapshots = new Map(rows.map(row => [row.id, row.snapshot]));
  return keys.map((key, i) => {
    const q = snapshots.get(key);
    return q && q.id === ids[i] ? q : unavailable();
  });
}

export async function attemptQuestions(attempt: AttemptRecord, bank: BankQuestion[], fallbackIds: string[] = []) {
  const sessionId = attempt.examSessionId;
  if (!sessionId) {
    // Riwayat lama tidak menyimpan versi. Jangan pernah menghitung ulang skor tersimpan.
    const ids = Object.keys(attempt.answers);
    const byId = legacyBank(bank);
    return (ids.length ? ids : fallbackIds).map(id => byId.get(id)).filter((q): q is BankQuestion => {
      if (!q) return false;
      const answer = attempt.answers[q.id];
      // Jangan tampilkan kunci yang bertentangan dengan poin historis peserta.
      return !answer?.selected || q.options.find(o => o.key === answer.selected)?.score === answer.score;
    });
  }
  const t = schema.appExamSessions;
  const session = isDbConfigured()
    ? (await getDb().select({ questionIds: t.questionIds, questionSetId: t.questionSetId })
        .from(t).where(eq(t.id, sessionId)))[0]
    : (await readRuntimeStore()).examSessions?.find(s => s.id === sessionId);
  if (!session) unavailable();
  return sessionQuestions(session);
}
