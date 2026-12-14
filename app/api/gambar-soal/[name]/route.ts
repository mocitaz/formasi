import { readQuestionImage } from "@/lib/tryout/question-images";

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const image = await readQuestionImage((await params).name);
  if (!image) return new Response("Gambar tidak ditemukan.", { status: 404 });
  return new Response(new Uint8Array(image.data), {
    headers: { "Content-Type": image.mime, "Cache-Control": "public, max-age=31536000, immutable", "X-Robots-Tag": "noindex" },
  });
}
