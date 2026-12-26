"use client";

import Link from "next/link";
import { Archive, BellRing, ChevronRight, CreditCard, Database, Gauge, HardDrive, Mail, RefreshCw, Server, type LucideIcon } from "lucide-react";
import { relatif, tanggalJam } from "@/lib/format";
import type { HealthStatus, systemHealth } from "@/lib/admin/health";
import { useAdminPage } from "./useAdminPage";
import { PageHero } from "./PageHero";
import { ReloadButton } from "./Refresh";
import { Badge } from "./ui";

const BADGE: Record<HealthStatus, { tone: "green" | "amber" | "red" | "neutral"; label: string }> = {
  ok: { tone: "green", label: "Baik" },
  warn: { tone: "amber", label: "Perhatikan" },
  error: { tone: "red", label: "Bermasalah" },
  off: { tone: "neutral", label: "Tidak aktif" },
};

const TINT: Record<HealthStatus, string> = {
  ok: "bg-emerald-50 text-emerald-600", warn: "bg-amber-50 text-amber-700", error: "bg-maroon-50 text-maroon-600", off: "bg-slate-100 text-slate-400",
};
const ICON: Record<string, LucideIcon> = { database: Database, redis: Gauge, sync: RefreshCw, payment: CreditCard, backup: Archive, disk: HardDrive, email: Mail, alert: BellRing };
/** Halaman tempat masalahnya bisa ditangani. */
const LINK: Record<string, [string, string]> = { sync: ["formasi-sync", "Buka Radar formasi"], payment: ["pesanan", "Buka Pesanan"], email: ["email", "Buka Email Center"] };

export function Health() {
  const { data, message, refreshing, reload } = useAdminPage<Awaited<ReturnType<typeof systemHealth>>>("/api/admin/health");
  if (!data) return message;
  const count = (s: HealthStatus) => data.checks.filter((c) => c.status === s).length;
  const urgent = data.checks.filter((c) => c.status === "error" || c.status === "warn").sort((a, b) => (a.status === b.status ? 0 : a.status === "error" ? -1 : 1));
  const hours = Math.floor(data.uptimeSec / 3600);

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHero
        eyebrow="Kesehatan sistem"
        title={urgent.length ? `${urgent.length} hal perlu diperiksa` : "Semua berjalan baik"}
        detail={urgent[0] ? `${urgent[0].label}: ${urgent[0].value.toLowerCase()}.` : `Terakhir dicek ${tanggalJam(data.checkedAt)}.`}
        art="korpri-duo"
        actions={<ReloadButton busy={refreshing} stamp={data} onClick={reload} label="Cek lagi" />}
        stats={[
          { label: "Baik", value: String(count("ok")), note: `dari ${data.checks.length} pemeriksaan` },
          { label: "Bermasalah", value: String(count("error") + count("warn")), note: count("off") ? `${count("off")} tidak aktif di sini` : urgent.length ? "perlu dilihat" : "tidak ada", warn: urgent.length > 0 },
          { label: "Server menyala", value: hours >= 48 ? `${Math.floor(hours / 24)} hari` : hours ? `${hours} jam` : `${Math.floor(data.uptimeSec / 60)} mnt`, note: "sejak dimulai ulang" },
          { label: "Versi", value: data.version.slice(0, 7), note: "yang sedang jalan" },
        ]}
      />

      <ul className="grid items-stretch gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {data.checks.map((c) => {
          const Icon = ICON[c.id] ?? Server;
          const to = LINK[c.id];
          return (
            <li key={c.id} className="flex flex-col rounded-[20px] bg-white p-5 shadow-[0_3px_18px_#401a2008]">
              <span className="flex items-center justify-between gap-2">
                <span className={`grid size-10 place-items-center rounded-xl ${TINT[c.status]}`}><Icon aria-hidden size={18} /></span>
                <Badge tone={BADGE[c.status].tone}>{BADGE[c.status].label}</Badge>
              </span>
              <h2 className="mt-4 text-[12px] text-slate-500">{c.label}</h2>
              <p className="mt-0.5 text-[15px] leading-5 font-semibold text-slate-900">{c.value}</p>
              {c.at && <p className="mt-1 text-[11.5px] text-slate-500" title={tanggalJam(c.at)}>{relatif(c.at)}</p>}
              {c.note && <p className="mt-2 text-[12px] leading-4 text-slate-500">{c.note}</p>}
              {to && <Link href={`/admin?tab=${to[0]}`} className="mt-auto inline-flex items-center gap-0.5 pt-3 text-[12.5px] font-medium text-maroon-700 hover:underline">{to[1]} <ChevronRight aria-hidden size={14} /></Link>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
