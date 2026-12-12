import { NextResponse } from "next/server";
import { z } from "zod";
import { calculateVoucherDiscount } from "@/lib/tryout/analytics";
import { readRuntimeStore } from "@/lib/tryout/runtime";

const CheckSchema = z.object({
  code: z.string().trim().min(2).max(40),
  amountIdr: z.number().int().min(0),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = CheckSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Kode voucher tidak valid." }, { status: 400 });

  const runtime = await readRuntimeStore();
  const voucher = runtime.vouchers.find((v) => v.code.toUpperCase() === parsed.data.code.toUpperCase());
  if (!voucher) return NextResponse.json({ error: "Kode voucher tidak ditemukan." }, { status: 404 });

  const calc = calculateVoucherDiscount(voucher, parsed.data.amountIdr);
  if (!calc.ok) return NextResponse.json({ error: calc.error }, { status: 400 });

  return NextResponse.json({
    code: voucher.code,
    discountIdr: calc.discountIdr,
    finalIdr: calc.finalIdr,
  });
}
