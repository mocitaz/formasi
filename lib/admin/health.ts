/** Ringkasan kesehatan server untuk Admin. Hanya status dan waktu; isi environment tidak pernah dikirim. */
import { readdir, stat, statfs } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { sql } from "drizzle-orm";
import { pingRedis } from "@/lib/cache/store";
import { getMeta } from "@/lib/data";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { activePaymentProvider, isBorderPayLiveKey } from "@/lib/payment/adapter";
import { readRuntimeStore } from "@/lib/tryout/runtime";

export type HealthStatus = "ok" | "warn" | "error" | "off";
export type HealthCheck = { id: string; label: string; status: HealthStatus; value: string; note?: string; at?: string | null };

const HOUR = 3_600_000;
const isProd = () => process.env.NODE_ENV === "production";
/** Di luar server produksi, hal yang belum dipasang bukan masalah. */
const missing = (): HealthStatus => (isProd() ? "warn" : "off");

async function database(): Promise<HealthCheck> {
  const base = { id: "database", label: "Database" };
  if (!isDbConfigured()) return { ...base, status: isProd() ? "error" : "off", value: "Mode berkas", note: "Data disimpan di folder .data." };
  const start = Date.now();
  try {
    await getDb().execute(sql`SELECT 1`);
    const ms = Date.now() - start;
    return { ...base, status: ms > 500 ? "warn" : "ok", value: `Tersambung · ${ms} ms` };
  } catch {
    return { ...base, status: "error", value: "Tidak bisa dihubungi", note: "Periksa layanan PostgreSQL dan log server." };
  }
}

async function redis(): Promise<HealthCheck> {
  const base = { id: "redis", label: "Redis (pembatas permintaan)" };
  const ok = await pingRedis();
  if (ok === null) return { ...base, status: missing(), value: "Tidak dipakai" };
  return ok
    ? { ...base, status: "ok", value: "Tersambung" }
    : { ...base, status: "warn", value: "Tidak menjawab", note: "Pembatas sementara memakai memori server." };
}

async function dataset(): Promise<HealthCheck> {
  const base = { id: "sync", label: "Sinkron data BKN" };
  const meta = await getMeta().catch(() => null);
  if (!meta?.checkedAt) return { ...base, status: "error", value: "Belum pernah berhasil" };
  const age = Date.now() - Date.parse(meta.checkedAt);
  const status = meta.failStreak >= 3 ? "error" : meta.failStreak > 0 || age > 24 * HOUR ? "warn" : "ok";
  return {
    ...base,
    status,
    value: meta.failStreak ? `Gagal ${meta.failStreak}× berturut-turut` : age > 24 * HOUR ? "Lebih dari sehari" : "Lancar",
    note: meta.lastError ? meta.lastError.slice(0, 200) : undefined,
    at: meta.checkedAt,
  };
}

async function payment(): Promise<HealthCheck> {
  const base = { id: "payment", label: "Pembayaran" };
  const provider = activePaymentProvider();
  let lastPaid: string | null = null;
  let stuck = 0;
  try {
    if (isDbConfigured()) {
      const t = schema.appOrders;
      const [row] = await getDb().select({
        last: sql<string | null>`max(${t.paidAt})`,
        stuck: sql<number>`count(*) filter (where ${t.status} = 'PENDING' and ${t.paymentIssue} is not null)::int`,
      }).from(t);
      lastPaid = row?.last ? new Date(row.last).toISOString() : null;
      stuck = row?.stuck ?? 0;
    } else {
      const { orders } = await readRuntimeStore();
      lastPaid = orders.map((o) => o.paidAt).filter(Boolean).sort().at(-1) ?? null;
      stuck = orders.filter((o) => o.status === "PENDING" && o.paymentIssue).length;
    }
  } catch {
    return { ...base, status: "error", value: "Pesanan tidak bisa dibaca" };
  }
  const live = provider === "borderpay" && isBorderPayLiveKey();
  return {
    ...base,
    status: stuck ? "warn" : live ? "ok" : missing(),
    value: live ? "BorderPay aktif" : provider === "sandbox" ? "Mode uji" : `${provider} (bukan kunci live)`,
    note: stuck ? `${stuck} pesanan menunggu punya catatan masalah.` : lastPaid ? "Waktu itu pembayaran lunas terakhir." : "Belum ada pembayaran lunas.",
    at: lastPaid,
  };
}

async function backup(): Promise<HealthCheck> {
  const base = { id: "backup", label: "Backup database" };
  const dir = process.env.BACKUP_DIR?.trim() || path.join(os.homedir(), "backups");
  try {
    const files = await readdir(dir);
    const times = await Promise.all(files.map(async (f) => {
      const info = await stat(path.join(/* turbopackIgnore: true */ dir, f));
      return info.isFile() && info.size > 0 ? info.mtimeMs : 0;
    }));
    const newest = Math.max(0, ...times);
    if (!newest) return { ...base, status: missing(), value: "Belum ada berkas" };
    const late = Date.now() - newest > 26 * HOUR;
    return { ...base, status: late ? "error" : "ok", value: late ? "Terlambat" : "Ada yang baru", at: new Date(newest).toISOString() };
  } catch {
    return { ...base, status: missing(), value: "Folder backup tidak ditemukan" };
  }
}

async function disk(): Promise<HealthCheck> {
  const base = { id: "disk", label: "Ruang disk" };
  try {
    const info = await statfs(process.cwd());
    const free = info.bavail / info.blocks;
    const gb = Math.round((info.bavail * info.bsize) / 1e9);
    return { ...base, status: free < 0.05 ? "error" : free < 0.15 ? "warn" : "ok", value: `${gb} GB kosong (${Math.round(free * 100)}%)` };
  } catch {
    return { ...base, status: "off", value: "Tidak bisa dibaca" };
  }
}

const configured = (id: string, label: string, on: boolean, off: string): HealthCheck =>
  ({ id, label, status: on ? "ok" : missing(), value: on ? "Terpasang" : "Belum dipasang", note: on ? undefined : off });

export async function systemHealth(): Promise<{ checks: HealthCheck[]; version: string; uptimeSec: number; checkedAt: string }> {
  const checks = await Promise.all([database(), redis(), dataset(), payment(), backup(), disk()]);
  checks.push(
    configured("email", "Email", Boolean(process.env.BREVO_API_KEY?.trim()), "Email hasil ujian dan kode masuk tidak terkirim."),
    configured("alert", "Peringatan otomatis", Boolean(process.env.ALERT_WEBHOOK_URL?.trim()), "Kegagalan sinkron hanya ketahuan bila halaman ini dibuka."),
  );
  return {
    checks,
    version: (process.env.FORMASI_BUILD_ID ?? "lokal").slice(0, 12),
    uptimeSec: Math.round(process.uptime()),
    checkedAt: new Date().toISOString(),
  };
}
