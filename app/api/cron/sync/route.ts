import { revalidatePath, revalidateTag } from "next/cache";
import { DATA_TAG } from "@/lib/data";
import { runSync } from "@/lib/sync/run";

// Opsional untuk Vercel Pro: vercel.json crons -> GET /api/cron/sync (header Authorization: Bearer $CRON_SECRET).
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const logs: string[] = [];
  const res = await runSync({ log: (m) => logs.push(m), skipRevalidate: true });
  if (res.ok) {
    revalidateTag(DATA_TAG);
    revalidatePath("/", "layout");
  }
  return Response.json(
    { ok: res.ok, changed: res.changed, rows: res.meta.rows, totalKuota: res.meta.totalKuota, diff: res.diff, error: res.error, logs },
    { status: res.ok ? 200 : 502 },
  );
}
