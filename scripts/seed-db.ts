import { eq } from "drizzle-orm";
import { getDb, isDbConfigured, schema } from "../lib/db";
import { readBankStore } from "../lib/tryout/bank";

async function main() {
  if (!isDbConfigured()) {
    console.error("DATABASE_URL belum diatur di environment (.env.local).");
    process.exit(1);
  }
  const db = getDb();
  const bank = await readBankStore();

  console.log(`Syncing ${bank.products.length} products, ${bank.questions.length} questions, ${bank.packages.length} packages to PostgreSQL...`);

  // 1. Upsert products by slug
  for (const p of bank.products) {
    await db
      .insert(schema.products)
      .values({
        slug: p.slug,
        name: p.name,
        description: p.description,
        priceIdr: p.priceIdr,
        durationDays: p.durationDays,
        tier: p.tier,
        isActive: p.isActive,
      })
      .onConflictDoUpdate({
        target: schema.products.slug,
        set: {
          name: p.name,
          description: p.description,
          priceIdr: p.priceIdr,
          durationDays: p.durationDays,
          tier: p.tier,
          isActive: p.isActive,
        },
      });
  }

  // 2. Idempotent sync of questions (keyed by stem + imageUrl to avoid duplicates across re-runs)
  const existingRows = await db
    .select({ id: schema.questions.id, stem: schema.questions.stem, imageUrl: schema.questions.imageUrl })
    .from(schema.questions);
  const existingKeyMap = new Map<string, string>();
  for (const r of existingRows) {
    existingKeyMap.set(`${r.stem}__${r.imageUrl ?? ""}`, r.id);
  }

  const questionIdMap = new Map<string, string>();
  let insertedCount = 0;
  let updatedCount = 0;

  for (const q of bank.questions) {
    const key = `${q.stem}__${q.imageUrl ?? ""}`;
    const optionsPayload = q.options.map((o) => ({
      key: o.key,
      text: o.text,
      score: o.score,
      ...(o.imageUrl ? { imageUrl: o.imageUrl } : {}),
      ...(o.rationale ? { rationale: o.rationale } : {}),
    }));

    const existingId = existingKeyMap.get(key);
    if (existingId) {
      await db
        .update(schema.questions)
        .set({
          examType: q.examType,
          category: q.category,
          subTopic: q.subTopic,
          difficulty: q.difficulty,
          options: optionsPayload,
          explanation: q.explanation,
          quickTip: q.quickTip ?? null,
          reference: q.reference ?? null,
          skbTags: q.skbTags ?? [],
          status: q.status,
          updatedAt: new Date(),
        })
        .where(eq(schema.questions.id, existingId));
      questionIdMap.set(q.id, existingId);
      updatedCount++;
    } else {
      const [inserted] = await db
        .insert(schema.questions)
        .values({
          examType: q.examType,
          category: q.category,
          subTopic: q.subTopic,
          difficulty: q.difficulty,
          stem: q.stem,
          imageUrl: q.imageUrl ?? null,
          options: optionsPayload,
          explanation: q.explanation,
          quickTip: q.quickTip ?? null,
          reference: q.reference ?? null,
          skbTags: q.skbTags ?? [],
          status: q.status,
        })
        .returning({ id: schema.questions.id });
      if (inserted) {
        questionIdMap.set(q.id, inserted.id);
        existingKeyMap.set(key, inserted.id);
        insertedCount++;
      }
    }
  }

  // 3. Upsert exam_packages & refresh exam_package_questions cleanly
  for (const pkg of bank.packages) {
    const [upsertedPkg] = await db
      .insert(schema.examPackages)
      .values({
        slug: pkg.slug,
        title: pkg.title,
        description: pkg.description,
        examType: pkg.examType,
        durationMinutes: pkg.durationMinutes,
        isFree: pkg.isFree,
        isScheduled: pkg.isScheduled,
        status: pkg.status,
      })
      .onConflictDoUpdate({
        target: schema.examPackages.slug,
        set: {
          title: pkg.title,
          description: pkg.description,
          examType: pkg.examType,
          durationMinutes: pkg.durationMinutes,
          isFree: pkg.isFree,
          isScheduled: pkg.isScheduled,
          status: pkg.status,
        },
      })
      .returning({ id: schema.examPackages.id });

    if (upsertedPkg) {
      await db.delete(schema.examPackageQuestions).where(eq(schema.examPackageQuestions.packageId, upsertedPkg.id));
      const rows: { packageId: string; questionId: string; orderIndex: number }[] = [];
      let order = 1;
      for (const oldQid of pkg.questionIds) {
        const dbQid = questionIdMap.get(oldQid);
        if (!dbQid) continue;
        rows.push({ packageId: upsertedPkg.id, questionId: dbQid, orderIndex: order++ });
      }
      if (rows.length > 0) {
        await db.insert(schema.examPackageQuestions).values(rows).onConflictDoNothing();
      }
    }
  }

  console.log(`Seed PostgreSQL selesai! Inserted: ${insertedCount}, Updated: ${updatedCount}, Packages: ${bank.packages.length}.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
