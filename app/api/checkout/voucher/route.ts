import { NextResponse } from "next/server";
import { z } from "zod";
import { calculateVoucherDiscount } from "@/lib/tryout/analytics";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimitAsync } from "@/lib/cache/store";
import { findVoucherByCode } from "@/lib/tryout/growth";
import { hasPaidOrder, hasUsedVoucher, VOUCHER_FIRST_BUY_ONLY, VOUCHER_USED, WELCOME_VOUCHER_CODE } from "@/lib/tryout/orders";

const CheckSchema = z.object({
  code: z.string().trim().min(2).max(40),
  amountIdr: z.number().int().min(0),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  const rl = await checkRateLimitAsync(`voucher:${user.id}`, 20, 600);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Terlalu banyak percobaan kode voucher. Coba lagi nanti." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = CheckSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Kode voucher tidak valid." }, { status: 400 });

  const voucher = await findVoucherByCode(parsed.data.code);
  if (!voucher) return NextResponse.json({ error: "Kode voucher tidak ditemukan." }, { status: 404 });

  const calc = calculateVoucherDiscount(voucher, parsed.data.amountIdr);
  if (!calc.ok) return NextResponse.json({ error: calc.error }, { status: 400 });
  if (await hasUsedVoucher(user.email, voucher.id, user.id)) return NextResponse.json({ error: VOUCHER_USED }, { status: 400 });
  if (
    voucher.code.toUpperCase() === WELCOME_VOUCHER_CODE &&
    (user.activeTier !== "FREE" || (await hasPaidOrder(user.email, user.id)))
  ) {
    return NextResponse.json({ error: VOUCHER_FIRST_BUY_ONLY }, { status: 400 });
  }

  return NextResponse.json({
    code: voucher.code,
    discountIdr: calc.discountIdr,
    finalIdr: calc.finalIdr,
  });
}
