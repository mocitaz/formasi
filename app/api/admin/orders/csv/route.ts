import { NextResponse } from "next/server";
import { checkAdminAccess } from "@/lib/auth/admin";
import { listAllOrders } from "@/lib/tryout/orders";

function esc(v: string | number | null | undefined): string {
  const raw = String(v ?? "");
  // Nama diisi peserta: awali dengan apostrof agar Excel tidak menjalankannya sebagai formula
  const s = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET() {
  const access = await checkAdminAccess({ adminOnly: true });
  if (!access.ok) return NextResponse.json({ error: "Khusus ADMIN." }, { status: access.reason === "unauthenticated" ? 401 : 403 });

  const orders = await listAllOrders();
  const header = ["order_code", "created_at", "paid_at", "user_name", "user_email", "product", "tier", "payment_method", "amount_idr", "status"];
  const lines = [
    header.join(","),
    ...orders.map((o) =>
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
