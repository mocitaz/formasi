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

export const dynamic = "force-dynamic";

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

    const visitorHash = computeVisitorHash(ip, ua);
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

    await recordPageView({
      path: normalizedPath,
      visitorHash,
      referrer,
      device,
    });

    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse(null, { status: 204 });
  }
}
