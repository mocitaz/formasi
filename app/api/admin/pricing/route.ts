import { NextResponse } from "next/server";
import { z } from "zod";
import { badRequest, staffRoute } from "@/lib/auth/admin-api";
import { confirmAction } from "@/lib/auth/confirm";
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
    promoPriceIdr: z.number().int().min(0).optional(),
    promoStartsAt: z.string().datetime({ offset: true }).nullable().optional(),
    promoEndsAt: z.string().datetime({ offset: true }).nullable().optional(),
  }),
  z.object({
    type: z.literal("payment_method"),
    code: z.string().min(1),
    label: z.string().max(80).optional(),
    enabled: z.boolean(),
  }),
]);

const summary = (p: AdminProduct) => `Rp${p.priceIdr.toLocaleString("id-ID")} / ${p.durationDays} hari / ${p.isActive ? "dijual" : "tidak dijual"}`;

export const PATCH = staffRoute("ADMIN", async ({ req, staff, user }) => {
  const body = await req.json().catch(() => null);
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? "Data tidak valid.");

  if (parsed.data.type === "payment_method") {
    const { code, enabled, label } = parsed.data;
    const paymentMethods = await togglePaymentMethod(code, enabled, label, staff);
    await appendAuditLog(staff.email, "UPDATE_PAYMENT_METHOD", code, enabled ? "Ditampilkan di checkout" : "Disembunyikan dari checkout");
    return NextResponse.json({ paymentMethods });
  }

  const { id, priceIdr, strikePriceIdr, durationDays, isActive, promoPriceIdr, promoStartsAt, promoEndsAt } = parsed.data;
  if (promoPriceIdr) {
    if (priceIdr !== undefined && promoPriceIdr >= priceIdr) return badRequest("Harga promo harus lebih rendah dari harga normal.");
    if (!promoEndsAt) return badRequest("Isi kapan promo berakhir.");
    if (promoStartsAt && Date.parse(promoStartsAt) >= Date.parse(promoEndsAt)) return badRequest("Promo berakhir sebelum dimulai.");
  }
  const confirmed = await confirmAction(user, body);
  if (confirmed instanceof NextResponse) return confirmed;
  const { before, product } = await updateProduct(
    id,
    {
      ...(priceIdr !== undefined ? { priceIdr } : {}),
      ...(strikePriceIdr !== undefined ? { strikePriceIdr } : {}),
      ...(durationDays !== undefined ? { durationDays } : {}),
      ...(isActive !== undefined ? { isActive } : {}),
      ...(promoPriceIdr !== undefined ? { promoPriceIdr } : {}),
      ...(promoStartsAt !== undefined ? { promoStartsAt } : {}),
      ...(promoEndsAt !== undefined ? { promoEndsAt } : {}),
    },
    staff,
  );
  await appendAuditLog(staff.email, "UPDATE_PRODUCT", product.name, `${summary(before)} → ${summary(product)}${product.promoPriceIdr ? ` · promo Rp${product.promoPriceIdr.toLocaleString("id-ID")} sampai ${product.promoEndsAt}` : ""} · alasan: ${confirmed.reason}`);
  return NextResponse.json({ product });
});
