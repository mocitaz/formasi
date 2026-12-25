import { cookies } from "next/headers";
import { browserKey, recordInteraction } from "@/lib/analytics/events";
import { VISITOR_COOKIE } from "@/lib/analytics/browser";
import { NextResponse } from "next/server";
import {
  computeVisitorHash,
  detectDevice,
  isBotUserAgent,
  normalizePathname,
  normalizeReferrer,
  recordPageView,
} from "@/lib/analytics/store";
import { checkRateLimit, clientIp } from "@/lib/cache/store";
import { logActivity } from "@/lib/activity";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/** Jejak aktivitas: tim tidak dicatat, panel admin juga tidak. */
async function logVisit(path: string) {
  if (path.startsWith("/admin")) return;
  const user = await getCurrentUser().catch(() => null);
  if (user && user.role !== "USER") return;
  await logActivity({ kind: /^\/formasi\/[^/]+$/.test(path) ? "formasi" : "page", path, userId: user?.id, email: user?.email, name: user?.name });
}

export async function POST(request: Request) {
  try {
    const ua = request.headers.get("user-agent") ?? "";
    if (isBotUserAgent(ua)) {
      return new NextResponse(null, { status: 204 });
    }

    const ip = clientIp(request);
    const rl = checkRateLimit(`analytics:pv:${ip}`, 120, 60);
    if (!rl.allowed) {
      return new NextResponse(null, { status: 204 });
    }

    const body = (await request.json().catch(() => null)) as {
      path?: unknown;
      event?: unknown;
      attemptId?: unknown;
      referrer?: unknown;
      search?: unknown;
      viewportWidth?: unknown;
      maxTouchPoints?: unknown;
    } | null;

    if (!body || typeof body.path !== "string") {
      return new NextResponse(null, { status: 204 });
    }

    const normalizedPath = normalizePathname(body.path);
    if (!normalizedPath) {
      return new NextResponse(null, { status: 204 });
    }

    const visitor = browserKey((await cookies()).get(VISITOR_COOKIE)?.value);
    if (body.event !== undefined) {
      if (body.event === "formasi_search" || body.event === "score_report_viewed" || body.event === "pricing_viewed") {
        await recordInteraction(normalizedPath, visitor, body.event, body.attemptId);
      }
      return new NextResponse(null, { status: 204 });
    }
    const visitorHash = visitor ?? computeVisitorHash(ip, ua);
    const host = request.headers.get("host")?.split(":")[0] ?? undefined;
    const referrer = normalizeReferrer(
      typeof body.referrer === "string" ? body.referrer : null,
      host,
      typeof body.search === "string" ? body.search : null,
      ua,
    );
    const device = detectDevice(ua, {
      secChMobile: request.headers.get("sec-ch-ua-mobile"),
      viewportWidth: typeof body.viewportWidth === "number" ? body.viewportWidth : null,
      maxTouchPoints: typeof body.maxTouchPoints === "number" ? body.maxTouchPoints : null,
    });

    const recorded = await recordPageView({
      path: normalizedPath,
      visitorHash,
      referrer,
      device,
    });
    if (recorded) await recordInteraction(normalizedPath, visitor);
    if (recorded) await logVisit(normalizedPath);

    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse(null, { status: 204 });
  }
}
