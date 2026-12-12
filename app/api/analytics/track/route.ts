import { NextResponse } from "next/server";
import {
  computeVisitorHash,
  detectDevice,
  isBotUserAgent,
  normalizePathname,
  normalizeReferrer,
  recordPageView,
} from "@/lib/analytics/store";

export const dynamic = "force-dynamic";

function extractClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "0.0.0.0";
}

export async function POST(request: Request) {
  try {
    const ua = request.headers.get("user-agent") ?? "";
    if (isBotUserAgent(ua)) {
      return new NextResponse(null, { status: 204 });
    }

    const body = (await request.json().catch(() => null)) as {
      path?: unknown;
      referrer?: unknown;
    } | null;

    if (!body || typeof body.path !== "string") {
      return new NextResponse(null, { status: 204 });
    }

    const normalizedPath = normalizePathname(body.path);
    if (!normalizedPath) {
      return new NextResponse(null, { status: 204 });
    }

    const ip = extractClientIp(request);
    const visitorHash = computeVisitorHash(ip, ua);
    const host = request.headers.get("host")?.split(":")[0] ?? undefined;
    const referrer = normalizeReferrer(typeof body.referrer === "string" ? body.referrer : null, host);
    const device = detectDevice(ua);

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
