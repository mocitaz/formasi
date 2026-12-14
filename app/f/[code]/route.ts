import { NextRequest, NextResponse } from "next/server";
import { getDataset } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

/** Redirect tautan ringkas /f/<kode> ke /formasi/<id>. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const norm = code.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
  if (norm.length < 6) return new Response("Not found", { status: 404 });

  const base = process.env.NODE_ENV === "production" ? SITE_URL : req.url;

  const ds = await getDataset();
  const exact = ds.byId.get(norm);
  if (exact) {
    return NextResponse.redirect(new URL(`/formasi/${exact.id}`, base), 307);
  }

  const compact = norm.replace(/-/g, "");
  const match = ds.list.find((f) => f.id.replace(/-/g, "").toLowerCase().startsWith(compact));
  if (!match) return new Response("Not found", { status: 404 });

  return NextResponse.redirect(new URL(`/formasi/${match.id}`, base), 307);
}
