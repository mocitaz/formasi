import { NextResponse } from "next/server";
import { csvCell } from "@/lib/admin/csv";
import { staffRoute } from "@/lib/auth/admin-api";
import { exportUsers } from "@/lib/auth/admin-users";
import { appendAuditLog } from "@/lib/tryout/runtime";

export const GET = staffRoute("ADMIN", async ({ req, user }) => {
  const users = await exportUsers(new URL(req.url).searchParams);
  const header = ["name", "email", "role", "package", "status", "tryouts", "paid_orders", "last_active", "created_at"];
  const lines = [
    header.join(","),
    ...users.map((u) =>
      [u.name, u.email, u.role, u.role === "USER" ? u.activeTier : "STAFF", u.status, u.attemptsCount, u.paidOrders, u.lastActiveAt, u.createdAt]
        .map(csvCell)
        .join(","),
    ),
  ];
  // Berisi data pribadi peserta, jadi pengunduhannya dicatat
  await appendAuditLog(user.email, "EXPORT_USERS", "users.csv", `${users.length} akun diunduh`);
  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Cache-Control": "private, no-store",
      "Content-Disposition": `attachment; filename="portalcpns-users-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
});
