import { NextResponse } from "next/server";
import { checkAdminAccess } from "@/lib/auth/admin";
import { readRuntimeStore } from "@/lib/tryout/runtime";

function esc(v: string | number | null | undefined): string {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET() {
  const access = await checkAdminAccess({ adminOnly: true });
  if (!access.ok) return NextResponse.json({ error: "Khusus ADMIN." }, { status: access.reason === "unauthenticated" ? 401 : 403 });

  const runtime = await readRuntimeStore();
  const header = ["order_code", "created_at", "paid_at", "user_name", "user_email", "product", "tier", "payment_method", "amount_idr", "status"];
  const lines = [
    header.join(","),
    ...runtime.orders.map((o) =>
      [o.orderCode, o.createdAt, o.paidAt ?? "", o.userName, o.userEmail, o.productName, o.tier, o.paymentMethod, o.amountIdr, o.status]
        .map(esc)
        .join(","),
    ),
  ];

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="portalcpns-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
