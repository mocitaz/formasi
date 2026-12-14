import { NextResponse } from "next/server";
import { badRequest, staffRoute } from "@/lib/auth/admin-api";
import { MAX_IMAGE_BYTES, saveQuestionImage } from "@/lib/tryout/question-images";
import { appendAuditLog } from "@/lib/tryout/runtime";

const TOO_BIG = "Gambar terlalu besar. Maksimal 1 MB.";

/** Isi permintaan adalah berkasnya langsung. */
export const POST = staffRoute("STAFF", async ({ req, staff }) => {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_IMAGE_BYTES) return NextResponse.json({ error: TOO_BIG }, { status: 413 });
  const data = Buffer.from(await req.arrayBuffer());
  if (data.length > MAX_IMAGE_BYTES) return NextResponse.json({ error: TOO_BIG }, { status: 413 });
  const url = await saveQuestionImage(data, staff.email);
  if (!url) return badRequest("Berkas harus berupa gambar PNG, JPG, atau WebP.");
  await appendAuditLog(staff.email, "UPLOAD_IMAGE", url, `${Math.ceil(data.length / 1024)} KB`);
  return NextResponse.json({ url }, { status: 201 });
});
