import { getDb, isDbConfigured, schema } from "../lib/db";
import { readBankStore } from "../lib/tryout/bank";

async function main() {
  if (!isDbConfigured()) {
    console.error("DATABASE_URL belum diatur di environment (.env.local).");
    process.exit(1);
  }
  const db = getDb();
  const bank = await readBankStore();

  console.log(`Seeding ${bank.products.length} products, ${bank.questions.length} questions, ${bank.packages.length} packages...`);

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
      .onConflictDoNothing({ target: schema.products.slug });
  }

  const questionIdMap = new Map<string, string>();
  for (const q of bank.questions) {
    const [inserted] = await db
      .insert(schema.questions)
      .values({
        examType: q.examType,
        category: q.category,
        subTopic: q.subTopic,
        difficulty: q.difficulty,
        stem: q.stem,
        imageUrl: q.imageUrl ?? null,
        options: q.options.map((o) => ({ key: o.key, text: o.text, score: o.score })),
        explanation: q.explanation,
        quickTip: q.quickTip ?? null,
        reference: q.reference ?? null,
        skbTags: q.skbTags ?? [],
        status: q.status,
      })
      .returning({ id: schema.questions.id });
    if (inserted) questionIdMap.set(q.id, inserted.id);
  }

  for (const pkg of bank.packages) {
    const [insertedPkg] = await db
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
      .onConflictDoNothing({ target: schema.examPackages.slug })
      .returning({ id: schema.examPackages.id });

    if (insertedPkg) {
      let order = 1;
      for (const oldQid of pkg.questionIds) {
        const dbQid = questionIdMap.get(oldQid);
        if (!dbQid) continue;
        await db
          .insert(schema.examPackageQuestions)
          .values({ packageId: insertedPkg.id, questionId: dbQid, orderIndex: order++ })
          .onConflictDoNothing();
      }
    }
  }

  console.log("Seed PostgreSQL selesai!");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
