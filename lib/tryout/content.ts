import crypto from "node:crypto";
import { assembleSkd, sortPackageQuestionIds, type PackageSortMode } from "./assemble";
import { mutateBank, type AdminProduct, type LocalBankStore, type PaymentMethodConfig } from "./bank";
import { firstError } from "./question-check";
import { deleteRevisions, findRevision, listRevisions, rejectRevision, type ContentRevision } from "./revisions";
import { EDITOR_STATUSES, isLive, type StaffRole } from "./roles";
import { SUBTOPICS_BY_CATEGORY, type BankQuestion, type ContentStatus, type TryoutPackage } from "./taxonomy";
import { withoutTables } from "./table";

/** Semua perubahan isi oleh staf. Wewenang diperiksa di sini, jadi berlaku dari mana pun fungsinya dipanggil. */

export type Staff = { email: string; role: StaffRole };
export type Proposal = ContentRevision<"QUESTION">;

export class ContentError extends Error {
  constructor(
    message: string,
    readonly status: 400 | 403 | 404 | 409,
  ) {
    super(message);
  }
}

const adminOnly = (staff: Staff, what: string) => {
  if (staff.role !== "ADMIN") throw new ContentError(`Hanya admin yang bisa ${what}.`, 403);
};
const CHANGED = "Soal ini sudah diubah orang lain sejak Anda membukanya. Muat ulang halaman, lalu ulangi perubahan Anda.";
const newQuestionId = (category: string) => `q-${category.toLowerCase()}-${crypto.randomBytes(4).toString("hex")}`;

function replaceQuestion(store: LocalBankStore, q: BankQuestion) {
  const idx = store.questions.findIndex((x) => x.id === q.id);
  if (idx >= 0) store.questions[idx] = q;
  else store.questions.unshift(q);
}

/* ------------------------------- Soal ------------------------------- */

/** Membuka soal ke latihan publik berarti membuka kuncinya, jadi hanya mengikuti pilihan admin. */
function resolvePractice(store: LocalBankStore, id: string, wanted: boolean | undefined, cur: BankQuestion | undefined, staff: Staff): boolean {
  const before = cur?.practice ?? false;
  if (staff.role !== "ADMIN" || wanted === undefined) return before;
  if (wanted && !before && (store.packages.some((p) => p.questionIds.includes(id)) || store.lockedQuestionIds?.includes(id))) {
    throw new ContentError("Soal yang dipakai atau pernah dipakai paket tidak bisa dibuka di latihan publik.", 400);
  }
  return wanted;
}

export type QuestionInput = Omit<BankQuestion, "id" | "createdAt" | "updatedAt" | "reviewNote"> & { id?: string };

const openProposals = async (questionId: string, db: Parameters<typeof listRevisions>[1]) =>
  (await listRevisions({ kind: "QUESTION", targetId: questionId, actions: ["PENDING", "REJECTED"] }, db)) as Proposal[];

export async function listProposals(targetId?: string): Promise<Proposal[]> {
  return (await listRevisions({ kind: "QUESTION", actions: ["PENDING", "REJECTED"], targetId, limit: targetId ? 1 : 300 })) as Proposal[];
}

/**
 * `seen` adalah versi yang dibuka di layar. Bila soal atau usulannya sudah berganti sejak itu, simpanan ditolak.
 * Editor yang mengubah soal tayang menghasilkan usulan; versi yang dilihat peserta tidak berubah sampai admin menyetujui.
 */
export async function saveQuestion(
  input: QuestionInput,
  staff: Staff,
  seen?: { updatedAt: string | null; proposalId: string | null },
): Promise<{ question: BankQuestion; created: boolean } | { proposalFor: string }> {
  return mutateBank(async ({ store, db, log }) => {
    const id = input.id?.trim() || newQuestionId(input.category);
    const cur = store.questions.find((q) => q.id === id);
    if (seen && input.id && !cur) throw new ContentError("Soal ini sudah dihapus dari bank soal.", 409);
    if (seen && cur && (cur.updatedAt ?? null) !== seen.updatedAt) throw new ContentError(CHANGED, 409);

    if (staff.role !== "ADMIN" && cur && isLive(cur.status)) {
      const open = await openProposals(id, db ?? undefined);
      if (seen && (open[0]?.id ?? null) !== seen.proposalId) throw new ContentError(CHANGED, 409);
      await deleteRevisions(open.map((p) => p.id), db ?? undefined);
      log({
        kind: "QUESTION",
        action: "PENDING",
        snapshot: { ...input, id, status: cur.status, practice: cur.practice, createdAt: cur.createdAt },
        baseUpdatedAt: cur.updatedAt ?? null,
        actor: staff.email,
      });
      return { proposalFor: id };
    }
    if (staff.role !== "ADMIN" && !EDITOR_STATUSES.includes(input.status)) {
      throw new ContentError("Hanya admin yang bisa menayangkan soal. Simpan sebagai Draf atau Perlu ditinjau.", 403);
    }

    const now = new Date().toISOString();
    const practice = resolvePractice(store, id, input.practice, cur, staff);
    const question: BankQuestion = { ...input, id, practice, createdAt: cur?.createdAt ?? now, updatedAt: now, reviewNote: null };
    if (cur) log({ kind: "QUESTION", action: "UPDATE", snapshot: cur, actor: staff.email });
    replaceQuestion(store, question);
    return { question, created: !cur };
  });
}

export type BulkChange = { status?: ContentStatus; subTopic?: string; difficulty?: BankQuestion["difficulty"] };

/** Ubah banyak soal sekaligus. Semua atau tidak sama sekali, dan tiap versi lama tersimpan di riwayat. */
export async function bulkUpdateQuestions(ids: string[], change: BulkChange, staff: Staff): Promise<{ updated: number }> {
  adminOnly(staff, "mengubah banyak soal sekaligus");
  return mutateBank(({ store, log }) => {
    const wanted = new Set(ids);
    const now = new Date().toISOString();
    let updated = 0;
    store.questions = store.questions.map((cur) => {
      if (!wanted.has(cur.id)) return cur;
      if (change.subTopic && !(SUBTOPICS_BY_CATEGORY[cur.category] as readonly string[]).includes(change.subTopic)) {
        throw new ContentError(`Subtopik "${change.subTopic}" bukan bagian dari ${cur.category}.`, 400);
      }
      const next = { ...cur, ...change, updatedAt: now };
      if (change.status === "PUBLISHED") {
        const problem = firstError(next);
        if (problem) throw new ContentError(`${cur.id} belum bisa ditayangkan: ${problem}`, 400);
      }
      updated += 1;
      log({ kind: "QUESTION", action: "UPDATE", snapshot: cur, actor: staff.email });
      return next;
    });
    if (!updated) throw new ContentError("Soal tidak ditemukan.", 404);
    return { updated };
  });
}

/** Impor dari editor masuk antrean tinjauan dan tidak bisa menimpa soal yang sudah tayang. */
export async function importQuestions(items: QuestionInput[], staff: Staff): Promise<{ imported: number; inReview: number }> {
  return mutateBank(({ store, log }) => {
    const now = new Date().toISOString();
    let inReview = 0;
    items.forEach((input, i) => {
      const id = input.id?.trim() || newQuestionId(input.category);
      const cur = store.questions.find((q) => q.id === id);
      let status = input.status;
      if (staff.role !== "ADMIN") {
        if (cur && isLive(cur.status)) throw new ContentError(`Soal ke-${i + 1}: ID ${id} sudah tayang. Ubah lewat editor supaya bisa ditinjau admin.`, 403);
        if (!EDITOR_STATUSES.includes(status)) status = "REVIEW";
      }
      if (status === "REVIEW") inReview += 1;
      if (cur) log({ kind: "QUESTION", action: "UPDATE", snapshot: cur, actor: staff.email });
      replaceQuestion(store, { ...input, id, status, practice: resolvePractice(store, id, input.practice, cur, staff), createdAt: cur?.createdAt ?? now, updatedAt: now, reviewNote: null });
    });
    return { imported: items.length, inReview };
  });
}

export async function deleteQuestion(id: string, staff: Staff): Promise<BankQuestion> {
  return mutateBank(async ({ store, db, log }) => {
    const cur = store.questions.find((q) => q.id === id);
    if (!cur) throw new ContentError("Soal tidak ditemukan.", 404);
    const inPackages = store.packages.filter((p) => p.questionIds.includes(id)).map((p) => p.id);
    if (isLive(cur.status) || inPackages.length > 0) adminOnly(staff, "menghapus soal yang sudah tayang atau dipakai paket");
    store.questions = store.questions.filter((q) => q.id !== id);
    store.packages = store.packages.map((p) => (p.questionIds.includes(id) ? { ...p, questionIds: p.questionIds.filter((x) => x !== id) } : p));
    // Kalau kelak dipulihkan di luar paketnya, soal ini tetap tidak bocor ke latihan publik
    if (inPackages.length) store.lockedQuestionIds = [...new Set([...(store.lockedQuestionIds ?? []), id])];
    await deleteRevisions((await openProposals(id, db ?? undefined)).map((p) => p.id), db ?? undefined);
    log({ kind: "QUESTION", action: "DELETE", snapshot: cur, packageIds: inPackages, actor: staff.email });
    return cur;
  });
}

export type ReviewDecision =
  | { target: "question"; id: string; updatedAt: string | null; approve: boolean; note?: string }
  | { target: "proposal"; id: string; approve: boolean; note?: string };

/** Setujui atau kembalikan. Keputusan ditolak bila isinya sudah berganti sejak admin membacanya. */
export async function decideReview(d: ReviewDecision, staff: Staff): Promise<{ questionId: string }> {
  adminOnly(staff, "menyetujui atau mengembalikan soal");
  const note = d.note?.trim() ?? "";
  if (!d.approve && note.length < 3) throw new ContentError("Tulis alasan pengembalian supaya penulis tahu apa yang perlu diperbaiki.", 400);

  return mutateBank(async ({ store, db, log }) => {
    const now = new Date().toISOString();
    const publish = (next: BankQuestion, cur: BankQuestion | undefined) => {
      const problem = firstError(next);
      if (problem) throw new ContentError(`Belum bisa ditayangkan: ${problem}`, 400);
      if (cur) log({ kind: "QUESTION", action: "UPDATE", snapshot: cur, actor: staff.email });
      replaceQuestion(store, { ...next, updatedAt: now, reviewNote: null });
      return { questionId: next.id };
    };

    if (d.target === "proposal") {
      const p = (await findRevision(d.id, db ?? undefined)) as Proposal | null;
      if (!p || p.action !== "PENDING") throw new ContentError("Usulan ini sudah diganti atau diputuskan. Muat ulang daftarnya.", 409);
      const cur = store.questions.find((q) => q.id === p.targetId);
      if (!cur) throw new ContentError("Soal aslinya sudah dihapus.", 409);
      if (!d.approve) {
        await rejectRevision(p.id, note, db ?? undefined);
        return { questionId: cur.id };
      }
      const done = publish({ ...p.snapshot, status: cur.status, practice: cur.practice, createdAt: cur.createdAt }, cur);
      await deleteRevisions([p.id], db ?? undefined);
      return done;
    }

    const cur = store.questions.find((q) => q.id === d.id);
    if (!cur || cur.status !== "REVIEW" || (cur.updatedAt ?? null) !== d.updatedAt) {
      throw new ContentError("Soal ini sudah berubah sejak Anda membukanya. Muat ulang daftarnya.", 409);
    }
    if (d.approve) return publish({ ...cur, status: "PUBLISHED" }, cur);
    replaceQuestion(store, { ...cur, status: "DRAFT", reviewNote: note, updatedAt: now });
    return { questionId: cur.id };
  });
}

/* ------------------------------- Paket ------------------------------- */

export async function createPackage(
  input: { title: string; description: string; isFree: boolean; status: ContentStatus; publishAt?: string | null },
  staff: Staff,
): Promise<TryoutPackage> {
  adminOnly(staff, "merakit paket");
  return mutateBank(({ store }) => {
    const { questionIds } = assembleSkd(store.questions, store.packages, store.lockedQuestionIds);
    if (questionIds.length === 0) throw new ContentError("Belum ada soal tayang untuk dirakit.", 400);
    const slug = input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const pkg: TryoutPackage = {
      id: `pkg-${crypto.randomBytes(4).toString("hex")}`,
      slug: `${slug || "tryout-skd"}-${crypto.randomBytes(2).toString("hex")}`,
      ...input,
      examType: "SKD",
      durationMinutes: 100,
      isScheduled: false,
      questionIds,
      createdAt: new Date().toISOString(),
    };
    store.packages.unshift(pkg);
    return pkg;
  });
}

export async function updatePackage(
  id: string,
  patch: Partial<Pick<TryoutPackage, "title" | "description" | "isFree" | "status" | "questionIds" | "publishAt">> & {
    sortMode?: PackageSortMode;
  },
  staff: Staff,
): Promise<TryoutPackage> {
  const touchesAdminFields =
    patch.isFree !== undefined ||
    patch.status !== undefined ||
    patch.publishAt !== undefined ||
    patch.questionIds !== undefined ||
    patch.sortMode !== undefined;
  if (touchesAdminFields) adminOnly(staff, "mengubah akses, status, atau susunan soal paket");

  return mutateBank(({ store, log }) => {
    const idx = store.packages.findIndex((p) => p.id === id);
    if (idx < 0) throw new ContentError("Paket tidak ditemukan.", 404);
    const cur = store.packages[idx];
    const byId = new Map(store.questions.map((q) => [q.id, q]));

    let nextQuestionIds = cur.questionIds;
    if (patch.questionIds !== undefined) {
      const seen = new Set<string>();
      const cleaned: string[] = [];
      for (const qid of patch.questionIds) {
        if (seen.has(qid)) continue;
        seen.add(qid);
        const q = byId.get(qid);
        if (!q) continue;
        if (q.practice === true) {
          throw new ContentError(`Soal latihan publik (${qid}) tidak boleh dimasukkan ke paket tryout.`, 400);
        }
        cleaned.push(qid);
      }
      nextQuestionIds = cleaned;
    }

    if (patch.sortMode) {
      nextQuestionIds = sortPackageQuestionIds(nextQuestionIds, byId, patch.sortMode).questionIds;
    }

    log({ kind: "PACKAGE", action: "UPDATE", snapshot: cur, actor: staff.email });
    const { sortMode: _ignored, ...rest } = patch;
    void _ignored;
    store.packages[idx] = { ...cur, ...rest, questionIds: nextQuestionIds };
    return store.packages[idx];
  });
}

export async function tidyAllPackages(
  mode: PackageSortMode,
  staff: Staff,
): Promise<{ packages: TryoutPackage[]; updatedCount: number; removedPracticeTotal: number }> {
  adminOnly(staff, "merapikan susunan semua paket");
  return mutateBank(({ store, log }) => {
    const byId = new Map(store.questions.map((q) => [q.id, q]));
    let updatedCount = 0;
    let removedPracticeTotal = 0;
    store.packages = store.packages.map((pkg) => {
      const res = sortPackageQuestionIds(pkg.questionIds, byId, mode);
      removedPracticeTotal += res.removedPractice;
      const changed =
        res.questionIds.length !== pkg.questionIds.length ||
        res.questionIds.some((qid, i) => qid !== pkg.questionIds[i]);
      if (!changed) return pkg;
      updatedCount += 1;
      log({ kind: "PACKAGE", action: "UPDATE", snapshot: pkg, actor: staff.email });
      return { ...pkg, questionIds: res.questionIds };
    });
    return { packages: store.packages, updatedCount, removedPracticeTotal };
  });
}

export async function deletePackage(id: string, staff: Staff): Promise<TryoutPackage> {
  adminOnly(staff, "menghapus paket");
  return mutateBank(({ store, log }) => {
    const pkg = store.packages.find((p) => p.id === id);
    if (!pkg) throw new ContentError("Paket tidak ditemukan.", 404);
    store.packages = store.packages.filter((p) => p.id !== id);
    store.lockedQuestionIds = [...new Set([...(store.lockedQuestionIds ?? []), ...pkg.questionIds])];
    log({ kind: "PACKAGE", action: "DELETE", snapshot: pkg, actor: staff.email });
    return pkg;
  });
}

/** Soal kembali ke paket-paket asalnya dengan status semula. Paket kembali sebagai Draf supaya sempat diperiksa. */
export async function restoreDeleted(revisionId: string, staff: Staff): Promise<{ kind: "QUESTION" | "PACKAGE"; id: string; label: string }> {
  adminOnly(staff, "memulihkan yang terhapus");
  return mutateBank(async ({ store, db }) => {
    const rev = await findRevision(revisionId, db ?? undefined);
    if (!rev || rev.action !== "DELETE" || rev.kind === "PRODUCT") throw new ContentError("Data terhapus ini tidak ditemukan.", 404);
    if (rev.kind === "PACKAGE") {
      const pkg = rev.snapshot as TryoutPackage;
      if (store.packages.some((p) => p.id === pkg.id)) throw new ContentError("Paket ini sudah dipulihkan.", 409);
      const known = new Set(store.questions.map((q) => q.id));
      store.packages.unshift({ ...pkg, status: "DRAFT", questionIds: pkg.questionIds.filter((id) => known.has(id)) });
      await deleteRevisions([rev.id], db ?? undefined);
      return { kind: "PACKAGE", id: pkg.id, label: pkg.title };
    }
    const q = rev.snapshot as BankQuestion;
    if (store.questions.some((x) => x.id === q.id)) throw new ContentError("Soal ini sudah dipulihkan.", 409);
    replaceQuestion(store, { ...q, updatedAt: new Date().toISOString() });
    store.packages = store.packages.map((p) =>
      rev.packageIds.includes(p.id) && !p.questionIds.includes(q.id) ? { ...p, questionIds: [...p.questionIds, q.id] } : p,
    );
    await deleteRevisions([rev.id], db ?? undefined);
    return { kind: "QUESTION", id: q.id, label: withoutTables(q.stem).slice(0, 80) };
  });
}

/* ------------------------- Produk & pembayaran ------------------------- */

export async function updateProduct(
  id: string,
  patch: Partial<Pick<AdminProduct, "priceIdr" | "strikePriceIdr" | "durationDays" | "isActive" | "promoPriceIdr" | "promoStartsAt" | "promoEndsAt">>,
  staff: Staff,
): Promise<{ before: AdminProduct; product: AdminProduct }> {
  adminOnly(staff, "mengubah harga");
  return mutateBank(({ store, log }) => {
    const idx = store.products.findIndex((p) => p.id === id);
    if (idx < 0) throw new ContentError("Produk tidak ditemukan.", 404);
    const before = store.products[idx];
    log({ kind: "PRODUCT", action: "UPDATE", snapshot: before, actor: staff.email });
    store.products[idx] = { ...before, ...patch };
    return { before, product: store.products[idx] };
  });
}

export async function togglePaymentMethod(code: string, enabled: boolean, label: string | undefined, staff: Staff): Promise<PaymentMethodConfig[]> {
  adminOnly(staff, "mengatur metode pembayaran");
  return mutateBank(({ store }) => {
    const exists = store.paymentMethods.some((m) => m.code === code);
    store.paymentMethods = exists
      ? store.paymentMethods.map((m) => (m.code === code ? { ...m, enabled } : m))
      : [...store.paymentMethods, { code, label: label ?? code, enabled }];
    return store.paymentMethods;
  });
}
