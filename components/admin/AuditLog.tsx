"use client";

import { useEffect, useState } from "react";
import { tanggalJam } from "@/lib/format";
import type { AdminAuditLog } from "@/lib/tryout/runtime";
import { AUDIT_LABEL, readableDetail } from "./labels";
import { callApi, Empty, Panel, PanelHeader, TD, TH } from "./ui";

export function AuditLog({ initial }: { initial: AdminAuditLog[] }) {
  const [logs, setLogs] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  // Tindakan selama sesi ini dicatat server, jadi ambil versi terbaru tiap kali menu dibuka
  useEffect(() => {
    let alive = true;
    void callApi<{ auditLogs: AdminAuditLog[] }>("/api/admin/growth").then((r) => {
      if (!alive) return;
      if (r.ok) setLogs(r.data.auditLogs);
      else setError(r.error);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <Panel>
      <PanelHeader title="100 tindakan terakhir" />
      {error && <p className="border-b border-line bg-amber-50 px-5 py-2.5 text-[13px] text-amber-950">Daftar ini mungkin belum terbaru. {error}</p>}
      {logs.length === 0 ? (
        <Empty title="Belum ada tindakan" />
      ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[720px] text-[13.5px]">
            <thead className="border-b border-line bg-surface">
              <tr>
                <th className={TH}>Waktu</th>
                <th className={TH}>Tindakan</th>
                <th className={TH}>Rincian</th>
                <th className={TH}>Oleh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className={`${TD} whitespace-nowrap text-muted tabular-nums`}>{tanggalJam(l.createdAt)}</td>
                  <td className={`${TD} whitespace-nowrap text-ink`}>{AUDIT_LABEL[l.action] ?? l.action}</td>
                  <td className={`${TD} text-ink wrap-anywhere`}>
                    {readableDetail(l.detail)}
                    <span className="block text-xs text-muted">{l.target}</span>
                  </td>
                  <td className={`${TD} text-muted`}>{l.actor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
