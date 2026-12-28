import { createHash } from "node:crypto";
import type { SessionUser } from "@/lib/auth/session";
import { momen } from "@/lib/momen";
import type { Broadcast } from "./broadcast-types";
import type { AttemptRecord, DashboardAnnouncement, SandboxOrder } from "./runtime";

export type Notice = {
  id: string;
  kind: "announcement" | "session" | "order" | "report" | "target" | "profile" | "tryout";
  title: string;
  detail: string;
  action?: string;
  href?: string;
  date?: string;
  expiresAt?: number;
};

export type NoticeFeed = { owner: string; items: Notice[] };
type Input = {
  user: Pick<SessionUser, "id" | "targetFormasiId" | "prodiLabel">;
  announcement: DashboardAnnouncement;
  orders: Pick<SandboxOrder, "orderCode" | "status" | "productName" | "snapshot" | "paymentIssue" | "paymentData" | "createdAt" | "paidAt" | "productId">[];
  attempts: Pick<AttemptRecord, "id" | "packageTitle" | "submittedAt">[];
  sessions: { packageId: string; expiresAt: number }[];
  packages: { id: string; title: string; slug: string }[];
  products: { id: string; slug: string }[];
  /** Sudah disaring sesuai kelompok pembacanya. */
  broadcasts?: Pick<Broadcast, "id" | "title" | "detail" | "href" | "createdAt">[];
};

function announcementLink(value: string) {
  const href = value.trim();
  if (!/^(?:\/(?!\/)|https:\/\/)/i.test(href) || /[\\\s]/.test(href)) return;
  try {
    const url = new URL(href, "https://portal.invalid");
    if (url.protocol === "https:") return href;
  } catch { return; }
}

export function buildNoticeFeed(input: Input, now = Date.now()): NoticeFeed {
  const { user, announcement, orders, attempts, sessions, packages, products } = input;
  const items: Notice[] = [];
  const recent: Notice[] = [];
  const billing = "/dashboard?tab=transaksi";
  const newest = (a: Notice, b: Notice) => Date.parse(b.date!) - Date.parse(a.date!);
  const cutoff = now - 30 * 86400000;

  for (const session of [...sessions].sort((a,b) => a.expiresAt - b.expiresAt)) {
    const pkg = packages.find(p => p.id === session.packageId);
    if (!pkg || !(session.expiresAt > now)) continue;
    items.push({
      id: `session:${pkg.id}:${session.expiresAt}`, kind: "session", expiresAt: session.expiresAt,
      title: "Tryout masih berlangsung", detail: pkg.title,
      action: "Lanjutkan tryout", href: "/tryout/" + encodeURIComponent(pkg.slug),
    });
  }

  for (const order of orders) {
    const { orderCode, productName, status, paymentIssue } = order;
    const base = { kind: "order" as const, detail: `${productName} · ${orderCode}`, date: order.paidAt ?? order.createdAt };
    const id = `order:${orderCode}:${status}`;
    if (paymentIssue) {
      items.push({ ...base, id: id + ":issue", title: "Pembayaran perlu diperiksa", action: "Periksa pesanan", href: billing });
    } else if (status === "PENDING") {
      const expiry = Date.parse(order.paymentData?.expiresAt ?? "");
      const slug = order.snapshot?.product.slug ?? products.find(p => p.id === order.productId)?.slug;
      const checkout = slug && !(expiry <= now);
      items.push({ ...base, id, title: checkout ? "Menunggu pembayaran" : "Periksa status pembayaran",
        action: checkout ? "Lanjut bayar" : "Buka tagihan",
        href: checkout ? `/checkout/${encodeURIComponent(slug)}?order=${encodeURIComponent(orderCode)}` : billing });
    } else if (Date.parse(base.date) >= cutoff) {
      const title = { PAID: "Pembayaran berhasil", CANCELLED: "Pesanan dibatalkan", EXPIRED: "Pembayaran kedaluwarsa" }[status];
      recent.push({ ...base, id, title, action: "Lihat transaksi", href: billing });
    }
  }

  for (const b of input.broadcasts ?? []) {
    items.push({ id: `broadcast:${b.id}`, kind: "announcement", title: b.title, detail: b.detail, date: b.createdAt,
      href: b.href ?? undefined, action: b.href ? "Buka" : undefined });
  }

  const moment = momen(now);
  if (moment?.phase === "lolos") {
    items.push({ id: "momen:lolos", kind: "tryout", title: moment.title, detail: moment.detail, action: moment.action, href: "/dashboard?tab=tryout" });
  }
  if (moment?.phase === "sanggah") {
    items.push({ id: "momen:sanggah", kind: "announcement", title: moment.title, detail: moment.detail, action: moment.action, href: moment.href });
  }

  if (announcement.isActive && announcement.message.trim()) {
    const href = announcementLink(announcement.ctaHref);
    // Seed announcements get a fresh timestamp on each read, so key by content.
    const version = createHash("sha256").update(JSON.stringify([
      announcement.title, announcement.message, announcement.ctaLabel, href,
    ])).digest("hex").slice(0, 20);
    items.push({ id: `announcement:${announcement.id}:${version}`, kind: "announcement",
      title: announcement.title || "Pengumuman", detail: announcement.message, date: announcement.updatedAt,
      href, action: href ? announcement.ctaLabel.trim() || "Selengkapnya" : undefined });
  }
  for (const attempt of attempts) {
    if (!(Date.parse(attempt.submittedAt) >= cutoff)) continue;
    recent.push({ id: "report:" + attempt.id, kind: "report", title: "Rapor sudah tersedia",
      detail: attempt.packageTitle, date: attempt.submittedAt, action: "Buka rapor",
      href: "/dashboard/riwayat/" + encodeURIComponent(attempt.id) });
  }
  items.push(...recent.sort(newest).slice(0, 10));
  if (!attempts.length && !items.some(n => n.kind === "session") && packages.length) {
    items.push({ id: "first-tryout", kind: "tryout", title: "Mulai tryout pertama",
      detail: "Pilih paket untuk mengetahui skor awalmu.", action: "Pilih tryout", href: "/dashboard?tab=tryout" });
  }
  if (!user.targetFormasiId) items.push({ id: "target", kind: "target", title: "Tentukan target formasi",
    detail: "Bandingkan rasio pelamar dan kuota instansi.", action: "Pilih target", href: "/dashboard?tab=target" });
  if (!user.prodiLabel) items.push({ id: "profile", kind: "profile", title: "Lengkapi program studi",
    detail: "Tambahkan pendidikan untuk menyaring lowongan yang sesuai.", action: "Lengkapi profil", href: "/dashboard?tab=profil" });
  return { owner: user.id, items };
}
