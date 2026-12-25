/**
 * Email "Lolos administrasi?" untuk peserta. Tidak pernah terkirim sendiri: Admin menekannya, per gelombang.
 * Satu peserta hanya menerima sekali, dan bisa berhenti berlangganan.
 */
import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import { ensureRuntimeSchema, ensureUserStatusColumn, getDb, isDbConfigured, schema } from "@/lib/db";
import { HASIL_WINDOW } from "@/lib/momen";
import { SITE_URL } from "@/lib/site";
import { readRuntimeStore, writeRuntimeStore } from "@/lib/tryout/runtime";
import { sendBrevoEmail } from "./brevo";

export const CAMPAIGN_SUBJECT = "Lolos administrasi? Mulai latihan SKD";
export const CAMPAIGN_BATCH = 100;
const CAMPAIGN_ID = "lolos-administrasi-2027";

export type OptOut = { email: string; token: string; optedOut: boolean };

export function campaignMessage(name: string, unsubscribeUrl: string) {
  const hello = `Halo ${name.trim().split(/\s+/)[0] || "Peserta"},`;
  const body = "Pengumuman seleksi administrasi CPNS berlangsung 5–8 Januari. Kalau kamu lolos, tahap berikutnya SKD. Mulai latihan sekarang dengan simulasi CAT gratis di Portal CPNS.";
  const link = `${SITE_URL.replace(/\/$/, "")}/tryout`;
  const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return {
    html: `<p>${escape(hello)}</p><p>${body}</p><p><a href="${link}" style="display:inline-block;background:#a6333c;color:#fff;padding:11px 20px;border-radius:999px;text-decoration:none">Mulai latihan</a></p><p style="color:#64748b;font-size:12px">Portal CPNS bukan situs resmi pemerintah. <a href="${unsubscribeUrl}">Berhenti menerima email seperti ini</a>.</p>`,
    text: `${hello}\n\n${body}\n\n${link}\n\nPortal CPNS bukan situs resmi pemerintah.\nBerhenti menerima email seperti ini: ${unsubscribeUrl}`,
  };
}

async function readOptOuts(): Promise<OptOut[]> {
  if (!isDbConfigured()) return (await readRuntimeStore()).emailOptOuts ?? [];
  await ensureRuntimeSchema();
  return getDb().select().from(schema.appEmailOptOuts);
}

async function optOutFor(email: string, known: Map<string, OptOut>): Promise<OptOut> {
  const found = known.get(email);
  if (found) return found;
  const entry = { email, token: crypto.randomBytes(18).toString("base64url"), optedOut: false };
  if (isDbConfigured()) {
    const t = schema.appEmailOptOuts;
    await getDb().insert(t).values(entry).onConflictDoNothing();
    // Proses lain bisa lebih dulu menyimpan token. Yang dikirim harus token yang benar-benar tersimpan.
    const [saved] = await getDb().select().from(t).where(eq(t.email, email)).limit(1);
    if (!saved) throw new Error("Tautan berhenti berlangganan tidak tersimpan.");
    return saved;
  }
  const runtime = await readRuntimeStore();
  runtime.emailOptOuts = [...(runtime.emailOptOuts ?? []), entry];
  await writeRuntimeStore(runtime);
  return entry;
}

/** False bila penerima ini sudah diambil pengiriman lain. */
async function claim(email: string): Promise<boolean> {
  if (isDbConfigured()) {
    const t = schema.appCampaignClaims;
    const rows = await getDb().insert(t).values({ campaign: CAMPAIGN_ID, email }).onConflictDoNothing().returning({ email: t.email });
    return rows.length > 0;
  }
  const runtime = await readRuntimeStore();
  if (runtime.campaignClaims?.some((c) => c.email === email)) return false;
  runtime.campaignClaims = [...(runtime.campaignClaims ?? []), { email, sent: false }];
  await writeRuntimeStore(runtime);
  return true;
}

/** `sent` menandai terkirim, `release` melepas klaim supaya bisa dicoba lagi. */
async function settle(email: string, result: "sent" | "release"): Promise<void> {
  if (isDbConfigured()) {
    const t = schema.appCampaignClaims;
    const mine = and(eq(t.campaign, CAMPAIGN_ID), eq(t.email, email));
    if (result === "sent") await getDb().update(t).set({ sentAt: new Date() }).where(mine);
    else await getDb().delete(t).where(mine);
    return;
  }
  const runtime = await readRuntimeStore();
  runtime.campaignClaims = (runtime.campaignClaims ?? []).flatMap((c) =>
    c.email !== email ? [c] : result === "sent" ? [{ email, sent: true }] : []);
  await writeRuntimeStore(runtime);
}

export async function unsubscribe(token: string): Promise<boolean> {
  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    const t = schema.appEmailOptOuts;
    return (await getDb().update(t).set({ optedOut: true }).where(eq(t.token, token)).returning({ email: t.email })).length > 0;
  }
  const runtime = await readRuntimeStore();
  const found = runtime.emailOptOuts?.find((o) => o.token === token);
  if (!found) return false;
  found.optedOut = true;
  await writeRuntimeStore(runtime);
  return true;
}

/** Peserta aktif yang belum menerima dan tidak berhenti berlangganan. */
async function audience() {
  let people: { email: string; name: string }[];
  let sent: Set<string>;
  let claims: { email: string; sent: boolean }[];
  if (isDbConfigured()) {
    await ensureUserStatusColumn();
    await ensureRuntimeSchema();
    const u = schema.users;
    const l = schema.appEmailLog;
    const c = schema.appCampaignClaims;
    const [users, logs, claimed] = await Promise.all([
      getDb().select({ email: u.email, name: u.name, status: u.status }).from(u).where(eq(u.role, "USER")),
      getDb().select({ email: l.toEmail }).from(l).where(and(eq(l.subject, CAMPAIGN_SUBJECT), eq(l.ok, true))),
      getDb().select({ email: c.email, sentAt: c.sentAt }).from(c).where(eq(c.campaign, CAMPAIGN_ID)),
    ]);
    people = users.filter((x) => x.status !== "SUSPENDED");
    sent = new Set(logs.map((x) => x.email.toLowerCase()));
    claims = claimed.map((x) => ({ email: x.email, sent: Boolean(x.sentAt) }));
  } else {
    const runtime = await readRuntimeStore();
    people = runtime.users.filter((x) => x.role === "USER" && x.status !== "SUSPENDED");
    sent = new Set((runtime.emailLog ?? []).filter((x) => x.subject === CAMPAIGN_SUBJECT && x.ok).map((x) => x.toEmail.toLowerCase()));
    claims = runtime.campaignClaims ?? [];
  }
  for (const c of claims) if (c.sent) sent.add(c.email);
  const unsure = new Set(claims.filter((c) => !sent.has(c.email)).map((c) => c.email));
  const optOuts = new Map((await readOptOuts()).map((o) => [o.email, o]));
  const eligible = people.map((p) => ({ ...p, email: p.email.toLowerCase() }));
  return {
    optOuts,
    sent: eligible.filter((p) => sent.has(p.email)).length,
    unsure: eligible.filter((p) => unsure.has(p.email)).length,
    optedOut: eligible.filter((p) => optOuts.get(p.email)?.optedOut).length,
    waiting: eligible.filter((p) => !sent.has(p.email) && !unsure.has(p.email) && !optOuts.get(p.email)?.optedOut),
  };
}

export async function campaignStatus(now = Date.now()) {
  const { sent, unsure, optedOut, waiting } = await audience();
  return {
    open: now >= HASIL_WINDOW.start && now <= HASIL_WINDOW.end,
    opensAt: new Date(HASIL_WINDOW.start).toISOString(),
    closesAt: new Date(HASIL_WINDOW.end).toISOString(),
    subject: CAMPAIGN_SUBJECT,
    batch: CAMPAIGN_BATCH,
    sent, unsure, optedOut, waiting: waiting.length,
    preview: campaignMessage("Peserta", "#").html,
  };
}

export type CampaignResult = { sent: number; failed: number; unsure: number; stopped: string | null };

/** Ditolak karena kunci, kuota, atau batas laju. Penerima berikutnya pasti ditolak juga. */
const STOP: Record<number, string> = {
  401: "Kunci Brevo ditolak.", 402: "Kuota Brevo habis.", 403: "Akun Brevo menolak pengiriman.", 429: "Batas kirim Brevo tercapai.",
};

export async function sendCampaignBatch(): Promise<CampaignResult> {
  const { waiting, optOuts } = await audience();
  const total: CampaignResult = { sent: 0, failed: 0, unsure: 0, stopped: null };
  let inARow = 0;
  for (const person of waiting.slice(0, CAMPAIGN_BATCH)) {
    const optOut = await optOutFor(person.email, optOuts);
    if (optOut.optedOut || !(await claim(person.email))) continue;
    const message = campaignMessage(person.name, `${SITE_URL.replace(/\/$/, "")}/berhenti-email?t=${optOut.token}`);
    const result = await sendBrevoEmail({
      toEmail: person.email, toName: person.name, subject: CAMPAIGN_SUBJECT, htmlContent: message.html, textContent: message.text,
    });
    if (result.ok) {
      total.sent += 1;
      inARow = 0;
      await settle(person.email, "sent");
      continue;
    }
    inARow += 1;
    // Bila tidak jelas terkirim atau tidak, klaimnya dibiarkan: lebih baik terlewat daripada menerima dua kali
    if (result.uncertain) total.unsure += 1;
    else {
      total.failed += 1;
      await settle(person.email, "release");
    }
    total.stopped = (result.status && STOP[result.status]) || (inARow >= 3 ? "Tiga email berturut-turut gagal." : null);
    if (total.stopped) break;
  }
  return total;
}
