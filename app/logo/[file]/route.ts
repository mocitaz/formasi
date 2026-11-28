import { readBuffer } from "@/lib/storage";

const TYPES: Record<string, string> = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml" };

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const m = file.match(/^([a-z0-9-]+)\.(webp|png|jpg|svg)$/);
  if (!m) return new Response("Not found", { status: 404 });
  const buf = await readBuffer(`logo/${file}`);
  if (!buf) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": TYPES[m[2]],
      "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800",
      ...(m[2] === "svg" ? { "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" } : {}),
    },
  });
}
