import { NextResponse } from "next/server";
import { csvCell } from "@/lib/admin/csv";
import { staffRoute } from "@/lib/auth/admin-api";
import { listAllOrders } from "@/lib/tryout/orders";
import { appendAuditLog } from "@/lib/tryout/runtime";

export const GET = staffRoute("ADMIN", async ({ user }) => {
  const orders = await listAllOrders();
  const header = ["order_code", "created_at", "paid_at", "user_name", "user_email", "product", "tier", "payment_method", "amount_idr", "status"];
  const lines = [
    header.join(","),
    ...orders.map((o) =>
      [o.orderCode, o.createdAt, o.paidAt ?? "", o.userName, o.userEmail, o.productName, o.tier, o.paymentMethod, o.amountIdr, o.status]
        .map(csvCell)
        .join(","),
    ),
  ];

  // Berisi data pribadi pembeli, jadi pengunduhannya dicatat
  await appendAuditLog(user.email, "EXPORT_ORDERS", "orders.csv", `${orders.length} pesanan diunduh`);
  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Cache-Control": "private, no-store",
      "Content-Disposition": `attachment; filename="portalcpns-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
});
