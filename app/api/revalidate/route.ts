import { revalidatePath, revalidateTag } from "next/cache";
import { DATA_TAG } from "@/lib/data";

function authorized(req: Request): boolean {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return false;
  return req.headers.get("authorization") === `Bearer ${secret}`;
}

export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  revalidateTag(DATA_TAG);
  revalidatePath("/", "layout");
  return Response.json({ ok: true, revalidated: DATA_TAG, at: new Date().toISOString() });
}
