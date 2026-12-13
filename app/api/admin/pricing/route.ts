import { NextResponse } from "next/server";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/admin";
import { togglePaymentMethod, updateProduct } from "@/lib/tryout/bank";

const PatchSchema = z.union([
  z.object({
    type: z.literal("product"),
    id: z.string().min(1),
    priceIdr: z.number().int().min(0).optional(),
    strikePriceIdr: z.number().int().min(0).optional(),
    durationDays: z.number().int().min(1).max(1095).optional(),
    isActive: z.boolean().optional(),
  }),
  z.object({
    type: z.literal("payment_method"),
    code: z.string().min(1),
    label: z.string().max(80).optional(),
    enabled: z.boolean(),
  }),
]);

export async function PATCH(req: Request) {
  const access = await checkAdminAccess({ adminOnly: true });
  if (!access.ok) {
    return NextResponse.json({ error: "Khusus ADMIN." }, { status: access.reason === "unauthenticated" ? 401 : 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON tidak valid." }, { status: 400 });
  }

  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Payload tidak valid." }, { status: 400 });
  }

  if (parsed.data.type === "payment_method") {
    const methods = await togglePaymentMethod(parsed.data.code, parsed.data.enabled, parsed.data.label);
    return NextResponse.json({ paymentMethods: methods });
  }

  const { id, priceIdr, strikePriceIdr, durationDays, isActive } = parsed.data;
  const updated = await updateProduct(id, {
    ...(priceIdr !== undefined ? { priceIdr } : {}),
    ...(strikePriceIdr !== undefined ? { strikePriceIdr } : {}),
    ...(durationDays !== undefined ? { durationDays } : {}),
    ...(isActive !== undefined ? { isActive } : {}),
  });
  if (!updated) return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  return NextResponse.json({ product: updated });
}
