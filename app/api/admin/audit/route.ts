import { NextResponse } from "next/server";
import { AUDIT_EXPORT_LIMIT, AUDIT_PAGE_SIZE, auditSummary, parseAuditFilter, queryAudit } from "@/lib/admin/audit";
import { avatarsFor } from "@/lib/admin/avatars";
import { csvCell } from "@/lib/admin/csv";
import { staffRoute } from "@/lib/auth/admin-api";

export const dynamic = "force-dynamic";

export const GET = staffRoute("ADMIN", async ({ req }) => {
  const params = new URL(req.url).searchParams;
  const filter = parseAuditFilter(params);

  if (params.get("format") === "csv") {
    const { logs } = await queryAudit(filter, AUDIT_EXPORT_LIMIT);
    const lines = [
      "created_at,actor,action,target,detail",
      ...logs.map((l) => [l.createdAt, l.actor, l.action, l.target, l.detail].map(csvCell).join(",")),
    ];
    return new NextResponse(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="portalcpns-riwayat-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  const page = Math.max(1, Math.floor(Number(params.get("page")) || 1));
  const [{ logs, total }, summary] = await Promise.all([queryAudit(filter, AUDIT_PAGE_SIZE, (page - 1) * AUDIT_PAGE_SIZE), auditSummary()]);
  return NextResponse.json({ summary, logs, avatars: await avatarsFor(logs.map((l) => l.actor)), total, page, pages: Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE)), size: AUDIT_PAGE_SIZE });
});
