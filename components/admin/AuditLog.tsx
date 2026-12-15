"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock3, History, Users } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { num, relatif, tanggalJam } from "@/lib/format";
import type { AdminAuditLog } from "@/lib/tryout/runtime";
import { Figures } from "./Figures";
import { AUDIT_LABEL, readableDetail } from "./labels";
import { callApi, Empty, Panel, PanelHeader, SearchInput, TD, TH } from "./ui";

export function AuditLog({ initial }: { initial: AdminAuditLog[] }) {
  const [logs, setLogs] = useState(initial);
  const [search, setSearch] = useState("");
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

  const uniqueActors = useMemo(() => new Set(logs.map((l) => l.actor)).size, [logs]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        (AUDIT_LABEL[l.action] ?? l.action).toLowerCase().includes(q) ||
        l.actor.toLowerCase().includes(q) ||
        l.target.toLowerCase().includes(q) ||
        readableDetail(l.detail).toLowerCase().includes(q),
    );
  }, [logs, search]);

  return (
    <div className="space-y-4">
      <Figures
        items={[
          {
            label: "Tindakan Tercatat",
            value: num(logs.length),
            note: "maksimal 100 log terakhir",
            icon: History,
            hero: true,
          },
          {
            label: "Aktor Terlibat",
            value: num(uniqueActors),
            note: "admin & editor aktif",
            icon: Users,
          },
          {
            label: "Aktivitas Terakhir",
            value: logs[0] ? relatif(logs[0].createdAt) : "—",
            note: logs[0] ? AUDIT_LABEL[logs[0].action] ?? logs[0].action : "belum ada log",
            tone: "emerald",
            icon: Clock3,
          },
        ]}
      />

      <Panel>
        <PanelHeader
          title="Riwayat Tindakan (100 Terakhir)"
          desc="Catatan perubahan soal, paket, pesanan, harga, dan pengaturan oleh staf."
          action={
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Cari tindakan, rincian, atau aktor..."
              className="w-full sm:w-72"
            />
          }
        />
        {error && (
          <p className="border-b border-black/[0.05] bg-amber-50 px-5 py-2.5 text-[12.5px] font-medium text-amber-950 sm:px-6">
            Daftar ini mungkin belum terbaru. {error}
          </p>
        )}
        {filtered.length === 0 ? (
          <Empty title={logs.length === 0 ? "Belum ada tindakan" : "Tidak ada log yang cocok"} />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[780px] table-fixed text-[13px]">
              <colgroup>
                <col className="w-[18%]" />
                <col className="w-[20%]" />
                <col className="w-[40%]" />
                <col className="w-[22%]" />
              </colgroup>
              <thead className="border-b border-black/[0.05] bg-[#F8F9FA]">
                <tr>
                  <th className={`${TH} !pl-5`}>Waktu</th>
                  <th className={TH}>Tindakan</th>
                  <th className={TH}>Rincian</th>
                  <th className={`${TH} !pr-5`}>Oleh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {filtered.map((l) => (
                  <tr key={l.id} className="transition-colors hover:bg-[#F8F9FA]">
                    <td className={`${TD} whitespace-nowrap text-[12px] text-[#64748B] tabular-nums`}>{tanggalJam(l.createdAt)}</td>
                    <td className={`${TD} whitespace-nowrap`}>
                      <span className="inline-flex rounded-full bg-[#F4F5F7] px-2.5 py-0.5 text-[11.5px] font-medium text-[#0F172A]">
                        {AUDIT_LABEL[l.action] ?? l.action}
                      </span>
                    </td>
                    <td className={`${TD} text-[#0F172A] wrap-anywhere`}>
                      <p className="font-medium">{readableDetail(l.detail)}</p>
                      <span className="mt-0.5 block font-mono text-[11px] text-[#94A3B8]">{l.target}</span>
                    </td>
                    <td className={TD}>
                      <div className="flex items-center gap-2">
                        <UserAvatar name={l.actor} size="sm" />
                        <span className="truncate text-[12.5px] font-medium text-[#475569]">{l.actor}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
