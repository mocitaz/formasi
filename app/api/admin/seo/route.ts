import { NextResponse } from "next/server";
import { z } from "zod";
import { staffRoute } from "@/lib/auth/admin-api";
import { pingIndexNow } from "@/lib/seo/indexnow";
import { generateAiSeoStrategy } from "@/lib/seo/advisor";
import { auditSinglePath, buildCatalog, getSeoMonitorSummary } from "@/lib/seo/monitor";

export const dynamic = "force-dynamic";

const PostSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("audit_url"),
    path: z.string().trim().min(1).max(200),
  }),
  z.object({
    action: z.literal("ping_indexnow"),
    paths: z.array(z.string().trim().min(1).max(250)).max(100).optional(),
  }),
  z.object({
    action: z.literal("ai_strategy"),
    days: z.number().int().min(7).max(30).optional(),
  }),
]);

function resolveOrigin(req: Request): string {
  const url = new URL(req.url);
  const isLoopback = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  const port = (isLoopback && url.port) || process.env.PORT || "3000";
  return `http://127.0.0.1:${port}`;
}

export const GET = staffRoute("ADMIN", async ({ req }) => {
  const sp = new URL(req.url).searchParams;
  const days = Number(sp.get("days") ?? 14);
  const forceRefresh = sp.get("refresh") === "1";
  const data = await getSeoMonitorSummary({
    days: Number.isFinite(days) ? days : 14,
    origin: resolveOrigin(req),
    forceRefresh,
    quick: sp.get("quick") === "1",
  });
  return NextResponse.json(data);
});

export const POST = staffRoute("ADMIN", async ({ req }) => {
  const body = await req.json().catch(() => null);
  const parsed = PostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Payload permintaan SEO tidak valid." }, { status: 400 });
  }

  if (parsed.data.action === "ping_indexnow") {
    const result = await pingIndexNow(parsed.data.paths);
    if (!result.ok) {
      return NextResponse.json({ error: result.message, result }, { status: 502 });
    }
    return NextResponse.json({ result });
  }

  if (parsed.data.action === "ai_strategy") {
    try {
      const summary = await getSeoMonitorSummary({
        days: parsed.data.days ?? 14,
        origin: resolveOrigin(req),
        forceRefresh: false,
      });
      const strategy = await generateAiSeoStrategy(summary, await buildCatalog());
      return NextResponse.json({ strategy });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Gagal membuat strategi AI." },
        { status: 502 },
      );
    }
  }

  const clean = parsed.data.path.startsWith("/") ? parsed.data.path : `/${parsed.data.path}`;
  const audit = await auditSinglePath(resolveOrigin(req), clean);
  return NextResponse.json({ audit });
});
