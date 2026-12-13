import { getDataset } from "@/lib/data";
import { buildSitemap, SITEMAP_HEADERS, SITEMAP_NAMES, sitemapXml } from "@/lib/sitemap";
import { readBankStore } from "@/lib/tryout/bank";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const file = (await params).name;
  const name = SITEMAP_NAMES.find((n) => `${n}.xml` === file);
  if (!name) return new Response("Sitemap tidak ditemukan", { status: 404 });
  const packages = name === "tryout" ? (await readBankStore()).packages : [];
  return new Response(sitemapXml(buildSitemap(name, await getDataset(), packages)), { headers: SITEMAP_HEADERS });
}
