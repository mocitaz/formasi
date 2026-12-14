import { NextResponse } from "next/server";
import { z } from "zod";
import { badRequest, staffRoute } from "@/lib/auth/admin-api";
import type { AdminProduct } from "@/lib/tryout/bank";
import { togglePaymentMethod, updateProduct } from "@/lib/tryout/content";
import { appendAuditLog } from "@/lib/tryout/runtime";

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

const summary = (p: AdminProduct) => `Rp${p.priceIdr.toLocaleString("id-ID")} / ${p.durationDays} hari / ${p.isActive ? "dijual" : "tidak dijual"}`;

export const PATCH = staffRoute("ADMIN", async ({ req, staff }) => {
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? "Data tidak valid.");

  if (parsed.data.type === "payment_method") {
    const { code, enabled, label } = parsed.data;
    const paymentMethods = await togglePaymentMethod(code, enabled, label, staff);
    await appendAuditLog(staff.email, "UPDATE_PAYMENT_METHOD", code, enabled ? "Ditampilkan di checkout" : "Disembunyikan dari checkout");
    return NextResponse.json({ paymentMethods });
  }

  const { id, priceIdr, strikePriceIdr, durationDays, isActive } = parsed.data;
  const { before, product } = await updateProduct(
    id,
    {
      ...(priceIdr !== undefined ? { priceIdr } : {}),
      ...(strikePriceIdr !== undefined ? { strikePriceIdr } : {}),
      ...(durationDays !== undefined ? { durationDays } : {}),
      ...(isActive !== undefined ? { isActive } : {}),
    },
    staff,
  );
  await appendAuditLog(staff.email, "UPDATE_PRODUCT", product.name, `${summary(before)} → ${summary(product)}`);
  return NextResponse.json({ product });
});
