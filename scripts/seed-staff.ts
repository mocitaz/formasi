import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb, isDbConfigured, schema } from "../lib/db";
import { readRuntimeStore, writeRuntimeStore, type ManagedUser } from "../lib/tryout/runtime";

type StaffInput = {
  email: string;
  password: string;
  name: string;
  role: "ADMIN" | "EDITOR";
};

function collectStaffFromEnv(): StaffInput[] {
  const list: StaffInput[] = [];
  if (process.env.STAFF_ADMIN_EMAIL && process.env.STAFF_ADMIN_PASSWORD) {
    list.push({
      email: process.env.STAFF_ADMIN_EMAIL.trim().toLowerCase(),
      password: process.env.STAFF_ADMIN_PASSWORD,
      name: process.env.STAFF_ADMIN_NAME?.trim() || "Admin Portal CPNS",
      role: "ADMIN",
    });
  }
  if (process.env.STAFF_EDITOR_EMAIL && process.env.STAFF_EDITOR_PASSWORD) {
    list.push({
      email: process.env.STAFF_EDITOR_EMAIL.trim().toLowerCase(),
      password: process.env.STAFF_EDITOR_PASSWORD,
      name: process.env.STAFF_EDITOR_NAME?.trim() || "Editor Portal CPNS",
      role: "EDITOR",
    });
  }
  return list;
}

async function main() {
  const staff = collectStaffFromEnv();
  if (staff.length === 0) {
    console.error(
      "Set minimal STAFF_ADMIN_EMAIL & STAFF_ADMIN_PASSWORD (dan/atau STAFF_EDITOR_EMAIL & STAFF_EDITOR_PASSWORD) di environment.",
    );
    process.exit(1);
  }

  if (isDbConfigured()) {
    const db = getDb();
    for (const s of staff) {
      const passwordHash = await bcrypt.hash(s.password, 10);
      const existing = await db
        .select({ id: schema.users.id })
        .from(schema.users)
        .where(eq(schema.users.email, s.email))
        .limit(1);

      if (existing[0]) {
        await db
          .update(schema.users)
          .set({ name: s.name, role: s.role, passwordHash, updatedAt: new Date() })
          .where(eq(schema.users.id, existing[0].id));
        console.log(`[PostgreSQL] Updated ${s.role}: ${s.email}`);
      } else {
        await db.insert(schema.users).values({
          email: s.email,
          name: s.name,
          role: s.role,
          passwordHash,
        });
        console.log(`[PostgreSQL] Created ${s.role}: ${s.email}`);
      }
    }
    process.exit(0);
  }

  // Local sandbox store (.data/tryout-runtime.json)
  const runtime = await readRuntimeStore();
  for (const s of staff) {
    const passwordHash = await bcrypt.hash(s.password, 10);
    const idx = runtime.users.findIndex((u) => u.email.toLowerCase() === s.email);
    if (idx >= 0) {
      runtime.users[idx] = {
        ...runtime.users[idx],
        name: s.name,
        role: s.role,
        status: "ACTIVE",
        activeTier: "ALL_ACCESS",
        passwordHash,
      };
      console.log(`[Local Store] Updated ${s.role}: ${s.email}`);
    } else {
      const created: ManagedUser = {
        id: `usr-${crypto.randomBytes(4).toString("hex")}`,
        name: s.name,
        email: s.email,
        passwordHash,
        role: s.role,
        status: "ACTIVE",
        jalurKebutuhan: "UMUM",
        targetInstansiSlug: null,
        targetInstansiNama: null,
        activeTier: "ALL_ACCESS",
        attemptsCount: 0,
        createdAt: new Date().toISOString(),
      };
      runtime.users.unshift(created);
      console.log(`[Local Store] Created ${s.role}: ${s.email}`);
    }
  }
  await writeRuntimeStore(runtime);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
