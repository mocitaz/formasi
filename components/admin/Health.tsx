"use client";

import Link from "next/link";
import { Archive, BellRing, CreditCard, Database, Gauge, HardDrive, Mail, RefreshCw, Server, type LucideIcon } from "lucide-react";
import { relatif, tanggalJam } from "@/lib/format";
import type { HealthStatus, systemHealth } from "@/lib/admin/health";
import { useAdminPage } from "./useAdminPage";
import { Dot, PageHeader, StatusText, type DotTone, type StatusTone } from "./page";
import { ReloadButton } from "./Refresh";
import { buttonClass, Panel } from "./ui";

const STATUS: Record<HealthStatus, { tone: StatusTone; dot: DotTone; label: string }> = {
  ok: { tone: "green", dot: "green", label: "Baik" },
  warn: { tone: "amber", dot: "amber", label: "Perhatikan" },
  error: { tone: "red", dot: "red", label: "Bermasalah" },
  off: { tone: "slate", dot: "blue", label: "Tidak aktif" },
};

const ICON: Record<string, LucideIcon> = { database: Database, redis: Gauge, sync: RefreshCw, payment: CreditCard, backup: Archive, disk: HardDrive, email: Mail, alert: BellRing };
/** Halaman tempat masalahnya bisa ditangani. */
const LINK: Record<string, [string, string]> = { sync: ["formasi-sync", "Radar formasi"], payment: ["pesanan", "Pesanan"], email: ["email", "Email Center"] };

export function Health() {
  const { data, message, refreshing, reload } = useAdminPage<Awaited<ReturnType<typeof systemHealth>>>("/api/admin/health");
  if (!data) return message;
  const urgent = data.checks.filter((c) => c.status === "error" || c.status === "warn").sort((a, b) => (a.status === b.status ? 0 : a.status === "error" ? -1 : 1));
  const hours = Math.floor(data.uptimeSec / 3600);

  return (
    <div className="mx-auto max-w-[1080px] space-y-6">
      <PageHeader title="Kesehatan sistem" desc={urgent.length ? `${urgent.length} hal perlu diperiksa` : "Semua berjalan baik"}>
        <ReloadButton busy={refreshing} stamp={data} onClick={reload} label="Cek lagi" />
      </PageHeader>

      <Panel>
        <ul className="divide-y divide-slate-100 px-4 py-2 sm:px-5">
          {[...urgent, ...data.checks.filter((c) => !urgent.includes(c))].map((c) => {
            const to = LINK[c.id];
            return (
              <li key={c.id} className="flex items-center gap-4 py-3 text-[12px]">
                <Dot icon={ICON[c.id] ?? Server} tone={STATUS[c.status].dot} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[12.5px] text-slate-900">{c.label}</h2>
                  <p className="mt-0.5 text-slate-500">{c.value}{c.at && <span title={tanggalJam(c.at)}> · {relatif(c.at)}</span>}</p>
                  {c.note && <p className="mt-0.5 text-[11.5px] text-slate-500">{c.note}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-4 max-sm:flex-col max-sm:items-end max-sm:gap-1.5">
                  <StatusText tone={STATUS[c.status].tone}>{STATUS[c.status].label}</StatusText>
                  {to && <Link href={`/admin?tab=${to[0]}`} className={buttonClass("outline", "sm")}>{to[1]}</Link>}
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>
      <p className="text-[11.5px] text-slate-500">Versi {data.version.slice(0, 7)}, menyala {hours >= 48 ? `${Math.floor(hours / 24)} hari` : hours ? `${hours} jam` : `${Math.floor(data.uptimeSec / 60)} menit`}.</p>
    </div>
  );
}
