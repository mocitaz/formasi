import { NextResponse } from "next/server";
import { checkAdminAccess } from "@/lib/auth/admin";
import { readBankStore } from "@/lib/tryout/bank";

export async function GET() {
  const access = await checkAdminAccess();
  if (!access.ok) {
    return NextResponse.json({ error: "Akses admin diperlukan." }, { status: access.reason === "unauthenticated" ? 401 : 403 });
  }
  const store = await readBankStore();
  return NextResponse.json({
    mode: access.mode,
    ...store,
  });
}
