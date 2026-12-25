import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import replacedJson from "@/data/soal-diganti.json";
import { getDb, schema, ensureRuntimeSchema } from "@/lib/db";
import * as runtime from "@/lib/tryout/runtime";
import * as bank from "@/lib/tryout/bank";
import { reopenPackage, setRankExcluded } from "@/lib/admin/participant";
import { findAttemptById, findExamSession, startExamSession, submitExamSession } from "@/lib/tryout/attempts";
import { attemptQuestions, prepareQuestions, sessionQuestions } from "@/lib/tryout/question-versions";
import { toSafeQuestion, type BankQuestion, type TryoutPackage } from "@/lib/tryout/taxonomy";
import { POST as draftRoute } from "@/app/api/tryout/draft/route";
import { POST as submitRoute } from "@/app/api/tryout/submit/route";
import { sendTryoutResultEmail } from "@/lib/email/brevo";
import { POST as startRoute } from "@/app/api/tryout/start/route";
import { POST as studyRoute } from "@/app/api/tryout/check-study/route";

let email: string;
vi.mock("@/lib/email/brevo", () => ({ sendTryoutResultEmail: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ getCurrentUser: async () => ({ email, name: "Uji", targetInstansiSlug: null, targetInstansiNama: null, id: email, activeTier: "FREE", role: "USER" }) }));
vi.mock("@/lib/cache/store", () => ({ checkRateLimitAsync: async () => ({ allowed: true }) }));

function question(id: string): BankQuestion {
  return {
    id, category: "TWK", examType: "SKD", status: "PUBLISHED", difficulty: "MEDIUM",
    subTopic: "Integritas", stem: "Soal asli " + id, explanation: "Penjelasan asli", imageUrl: "/awal.svg",
    options: (["A","B","C","D","E"] as const).map(key => ({ key, text: key, score: key === "A" ? 5 : 0, rationale: "Awal " + key })),
  };
}

const testUrl = process.env.TEST_DATABASE_URL;
for (const postgres of [false, true]) {
  describe.skipIf(postgres && !testUrl)(postgres ? "Versi soal PostgreSQL" : "Versi soal lokal", () => {
    let local: runtime.RuntimeStore;
    let pkg: TryoutPackage;
    let questions: BankQuestion[];
    const start = (userEmail = email) => startExamSession({ pkg, userEmail, mode: "STUDY", extendedTime: false });
    const submit = () => submitExamSession({
      pkg, userEmail: email, userName: "Uji", instansiNama: null, instansiSlug: null, jalurKebutuhan: "UMUM",
      answers: { [pkg.questionIds[0]]: { selected: "A", timeSpentSec: 1 } },
    });
    beforeEach(async () => {
      vi.clearAllMocks();
      vi.stubEnv("DATABASE_URL", postgres ? testUrl! : "");
      if (postgres) await ensureRuntimeSchema();
      else {
        local = { attempts: [], users: [], examSessions: [] } as unknown as runtime.RuntimeStore;
        vi.spyOn(runtime, "readRuntimeStore").mockImplementation(async () => structuredClone(local));
        vi.spyOn(runtime, "writeRuntimeStore").mockImplementation(async store => { local = structuredClone(store); });
      }
      email = randomUUID() + "@test.invalid";
      questions = [question(randomUUID()), question(randomUUID())];
      pkg = {
        id: randomUUID(), slug: "uji", title: "Uji", description: "", examType: "SKD", durationMinutes: 30,
        status: "PUBLISHED", isFree: true, isScheduled: false, questionIds: questions.map(q => q.id),
      };
      vi.spyOn(bank, "readBankStore").mockImplementation(async () => ({ questions, packages: [pkg], paymentMethods: [], products: [] }));
    });
    afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

    const request = (body: object) => new Request("http://local/", { method: "POST", body: JSON.stringify(body) });
    function draftBody(sessionId: string, revision = 0) {
      return {
        sessionId, revision, draft: {
          answers: { [questions[0].id]: { selected: "A", timeSpentSec: 7 } },
          currentIdx: 1, flagged: [questions[1].id], crossed: { [questions[0].id]: ["B"] }, jalur: "UMUM", instansiSlug: "",
        },
      };
    }

    it("simpan bersamaan memakai revisi dan tidak menimpa atau membuka draf akun lain", async () => {
      const s = await start();
      const body = draftBody(s.id);
      const saves = await Promise.all([draftRoute(request(body)), draftRoute(request(body))]);
      expect(saves.map(r => r.status).sort()).toEqual([200, 409]);
      expect((await saves.find(r => r.status === 409)!.json()).conflict).toEqual({ revision: 1, draft: body.draft });
      const resumed = await (await startRoute(request({ packageSlug: pkg.slug, mode: "EXAM" }))).json();
      expect(resumed.session).toMatchObject({ id: s.id, revision: 1, draft: body.draft, mode: "STUDY" });
      expect((await findExamSession(email, pkg.id))?.startedAt).toBe(s.startedAt);
      const invalid = draftBody(s.id, 1);
      invalid.draft.flagged = ["bukan-soal-sesi"];
      expect((await draftRoute(request(invalid))).status).toBe(409);
      expect((await draftRoute(request({ ...body, revision: -1 }))).status).toBe(400);
      email = "lain-" + email;
      expect((await draftRoute(request(body))).status).toBe(404);
    });

    it("submit ulang mengembalikan hasil pertama, memakai cadangan dan membersihkan draf sekali", async () => {
      const s = await start();
      const draft = draftBody(s.id);
      expect((await draftRoute(request(draft))).status).toBe(200);
      const body = { sessionId: s.id, packageSlug: pkg.slug, answers: {}, revision: 1 };
      expect((await submitRoute(request({ ...body, revision: 0 }))).status).toBe(409);
      expect((await submitRoute(request({ ...body, sessionId: "salah" }))).status).toBe(409);
      const first = await submitRoute(request(body));
      expect(first.status).toBe(201);
      const result = await first.json();
      expect(result.attempt.scoreTotal).toBe(5);
      const retry = await submitRoute(request({ ...body, answers: { [questions[0].id]: { selected: "C" } } }));
      expect(retry.status).toBe(200);
      const replay = await retry.json();
      expect(replay.attempt).toEqual(result.attempt);
      expect(replay.questions).toEqual(result.questions);
      expect(sendTryoutResultEmail).toHaveBeenCalledTimes(1);
      expect((await findExamSession(email, pkg.id))?.draft).toBeNull();
      expect((await draftRoute(request(draftBody(s.id, 1)))).status).toBe(409);
    });

    it("draf dan submit yang bersamaan tidak bisa saling menimpa", async () => {
      const s = await start();
      const body = { sessionId: s.id, packageSlug: pkg.slug, answers: {}, revision: 0 };
      const [save, complete] = await Promise.all([
        draftRoute(request(draftBody(s.id))),
        submitRoute(request(body)),
      ]);
      expect([save.status, complete.status]).toEqual(save.ok ? [200, 409] : [409, 201]);
      if (save.ok) {
        const { conflict } = await complete.json();
        expect(conflict.revision).toBe(1);
        const final = await submitRoute(request({ ...body, revision: conflict.revision }));
        expect((await final.json()).attempt.scoreTotal).toBe(5);
      }
      const closed = await findExamSession(email, pkg.id);
      expect(closed?.submittedAt).toBeTruthy();
      expect(closed?.draft).toBeNull();
    });

    it("tiga submit serentak hanya mencatat satu hasil dan mengirim satu email", async () => {
      await start();
      const results = await Promise.all([submit(), submit(), submit()]);
      expect(new Set(results.map(r => r.attempt.id)).size).toBe(1);
      expect(results.filter(r => r.replayed)).toHaveLength(2);
      expect(sendTryoutResultEmail).toHaveBeenCalledTimes(1);
    });

    it("memakai versi dan urutan awal untuk lanjut, belajar, nilai, dan riwayat setelah revisi dan penghapusan", async () => {
      const session = await start();
      const original = await sessionQuestions(session);
      const first = structuredClone(questions[0]);
      questions[0].stem = "Soal baru";
      questions[0].options.reverse();
      questions[0].options.forEach(o => { o.score = o.key === "B" ? 5 : 0; });
      questions[0].explanation = "Baru";
      questions[0].imageUrl = "/baru.svg";
      questions.pop();
      pkg.questionIds.pop();
      const req = (body: object) => new Request("http://local/", { method: "POST", body: JSON.stringify({ packageSlug: pkg.slug, ...body }) });
      const resume = await (await startRoute(req({ mode: "EXAM" }))).json();
      expect(resume.questions).toEqual(original.map(toSafeQuestion));
      expect(resume.session.mode).toBe("STUDY");
      const study = await (await studyRoute(req({ questionId: first.id }))).json();
      expect(study.options).toEqual(first.options);
      expect(study.explanation).toBe(first.explanation);
      const result = await submit();
      expect(result.attempt.scoreTotal).toBe(5);
      expect(result.questions).toEqual(original);
      const saved = (await findAttemptById(result.attempt.id))!;
      expect(saved.examSessionId).toBe(session.id);
      expect(await attemptQuestions(saved, [])).toEqual(original);
      expect((await sessionQuestions(await start("lain-" + email)))[0]).toEqual(questions[0]);
    });

    it("berbagi set lintas urutan dan hanya menambah satu versi ketika satu soal berubah", async () => {
      const a = await start();
      const initial = prepareQuestions([...questions].reverse());
      expect(a.questionSetId).toBe(initial.set.id);
      expect(prepareQuestions(await sessionQuestions(a)).set.id).toBe(a.questionSetId);
      expect((await start("dua-" + email)).questionSetId).toBe(a.questionSetId);
      questions[0].options[1].rationale = "Alasan baru";
      const b = await start("tiga-" + email);
      expect(b.questionSetId).not.toBe(a.questionSetId);
      const sets = postgres
        ? await getDb().select().from(schema.appQuestionSets).where(inArray(schema.appQuestionSets.id, [a.questionSetId!, b.questionSetId!]))
        : Object.values(local.questionSets!).map(versions => ({ versions }));
      expect(sets).toHaveLength(2);
      expect(new Set(sets.flatMap(set => Object.values(set.versions))).size).toBe(3);
    });

    it("membekukan sesi lama saat dilanjutkan tanpa mengubah timer dan mendukung riwayat tanpa versi", async () => {
      const legacy = { id: randomUUID(), userEmail: email, packageId: pkg.id, questionIds: pkg.questionIds,
        mode: "STUDY" as const, durationSec: 600, startedAt: new Date().toISOString(), submittedAt: null };
      if (postgres) await getDb().insert(schema.appExamSessions).values({ ...legacy, startedAt: new Date(legacy.startedAt) });
      else local.examSessions!.push(legacy);
      const pinned = await start();
      expect(pinned.questionSetId).toBeTruthy();
      expect(pinned.startedAt).toBe(legacy.startedAt);
      const result = await submit();
      const old = { ...result.attempt, examSessionId: null };
      expect(await attemptQuestions(old, questions)).toEqual(questions);
      questions[0].options[0].score = 0;
      expect(await attemptQuestions(old, questions)).toEqual([questions[1]]);
      expect(old.scoreTotal).toBe(5);
    });

    it("sesi dan riwayat tanpa versi memakai isi asli soal yang sudah diganti", async () => {
      const old = replacedJson[0] as BankQuestion;
      const now = { ...old, stem: "Pertanyaan pengganti" };
      questions = [now, questions[1]];
      pkg.questionIds = questions.map(q => q.id);
      const legacy = { id: randomUUID(), userEmail: email, packageId: pkg.id, questionIds: pkg.questionIds,
        mode: "EXAM" as const, durationSec: 600, startedAt: new Date().toISOString(), submittedAt: null };
      if (postgres) await getDb().insert(schema.appExamSessions).values({ ...legacy, startedAt: new Date(legacy.startedAt) });
      else local.examSessions!.push(legacy);
      expect((await sessionQuestions(await start()))[0].stem).toBe(old.stem);
      const done = { ...(await submit()).attempt, examSessionId: null };
      expect((await attemptQuestions(done, questions))[0].stem).toBe(old.stem);
      const edited = { ...old, explanation: "Disunting admin" };
      expect((await attemptQuestions(done, [edited, questions[1]]))[0]).toEqual(edited);
      expect((await sessionQuestions(await start("baru-" + email))).find(q => q.id === old.id)?.stem).toBe(now.stem);
    });

    it("menahan submit bila versi hilang dan tidak menutup sesi", async () => {
      await start();
      const key = prepareQuestions(questions).rows[0].id;
      if (postgres) await getDb().delete(schema.appQuestionVersions).where(eq(schema.appQuestionVersions.id, key));
      else delete local.questionVersions![key];
      await expect(submit()).rejects.toMatchObject({ status: 409 });
      expect((await findExamSession(email, pkg.id))?.submittedAt).toBeNull();
    });

    it("moderasi peringkat dan buka ulang percobaan menyimpan hasil lama", async () => {
      const exam = async () => {
        const s = await startExamSession({ pkg, userEmail: email, mode: "EXAM", extendedTime: false });
        return (await submitExamSession({
          pkg, userEmail: email, userName: "Uji", instansiNama: null, instansiSlug: null, jalurKebutuhan: "UMUM", tabSwitches: 3,
          sessionId: s.id, answers: { [pkg.questionIds[0]]: { selected: "A", timeSpentSec: 1 } },
        })).attempt;
      };
      const first = await exam();
      expect(await findAttemptById(first.id)).toMatchObject({ isFirstAttempt: true, tabSwitches: 3 });

      expect(await setRankExcluded(first.id, true)).toMatchObject({ isFirstAttempt: false, rankExcluded: true });
      expect(await setRankExcluded(first.id, true)).toBeNull();
      expect(await setRankExcluded(first.id, false)).toMatchObject({ isFirstAttempt: true, rankExcluded: false });

      const archived = await reopenPackage({ email, packageId: pkg.id, reason: "listrik padam", actor: "admin@test.invalid" });
      expect(archived?.attempt?.id).toBe(first.id);
      expect(await findAttemptById(first.id)).toBeNull();
      expect(await findExamSession(email, pkg.id)).toBeNull();
      expect(await reopenPackage({ email, packageId: pkg.id, reason: "ulang lagi", actor: "a" })).toBeNull();

      const second = await exam();
      expect(second.isFirstAttempt).toBe(false);
      expect(await setRankExcluded(second.id, false)).toBeNull();
    });
  });
}
