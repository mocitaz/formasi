export const dynamic = "force-dynamic";

export function GET() {
  const buildId = process.env.FORMASI_BUILD_ID ?? "local";
  return Response.json(
    { sha: buildId === "local" ? null : buildId.slice(0, 40), buildId },
    { headers: { "Cache-Control": "no-store, max-age=0", "X-Robots-Tag": "noindex" } },
  );
}
