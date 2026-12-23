import { getCurrentUser } from "@/lib/auth/session";
import { loadNoticeFeed } from "@/lib/tryout/notification-feed";

export const dynamic = "force-dynamic";

export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Silakan masuk kembali." }, { status: 401, headers });
  return Response.json(await loadNoticeFeed(user), { headers });
}
