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

async function tokenFor(email: string, known: Map<string, OptOut>): Promise<string> {
  const found = known.get(email);
  if (found) return found.token;
  const entry = { email, token: crypto.randomBytes(18).toString("base64url"), optedOut: false };
  if (isDbConfigured()) await getDb().insert(schema.appEmailOptOuts).values(entry).onConflictDoNothing();
  else {
    const runtime = await readRuntimeStore();
    runtime.emailOptOuts = [...(runtime.emailOptOuts ?? []), entry];
    await writeRuntimeStore(runtime);
  }
  return entry.token;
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
  if (isDbConfigured()) {
    await ensureUserStatusColumn();
    await ensureRuntimeSchema();
    const u = schema.users;
    const l = schema.appEmailLog;
    const [users, logs] = await Promise.all([
      getDb().select({ email: u.email, name: u.name, status: u.status }).from(u).where(eq(u.role, "USER")),
      getDb().select({ email: l.toEmail }).from(l).where(and(eq(l.subject, CAMPAIGN_SUBJECT), eq(l.ok, true))),
    ]);
    people = users.filter((x) => x.status !== "SUSPENDED");
    sent = new Set(logs.map((x) => x.email));
  } else {
    const runtime = await readRuntimeStore();
    people = runtime.users.filter((x) => x.role === "USER" && x.status !== "SUSPENDED");
    sent = new Set((runtime.emailLog ?? []).filter((x) => x.subject === CAMPAIGN_SUBJECT && x.ok).map((x) => x.toEmail));
  }
  const optOuts = new Map((await readOptOuts()).map((o) => [o.email, o]));
  const eligible = people.map((p) => ({ ...p, email: p.email.toLowerCase() }));
  return {
    optOuts,
    sent: eligible.filter((p) => sent.has(p.email)).length,
    optedOut: eligible.filter((p) => optOuts.get(p.email)?.optedOut).length,
    waiting: eligible.filter((p) => !sent.has(p.email) && !optOuts.get(p.email)?.optedOut),
  };
}

export async function campaignStatus(now = Date.now()) {
  const { sent, optedOut, waiting } = await audience();
  return {
    open: now >= HASIL_WINDOW.start && now <= HASIL_WINDOW.end,
    opensAt: new Date(HASIL_WINDOW.start).toISOString(),
    closesAt: new Date(HASIL_WINDOW.end).toISOString(),
    subject: CAMPAIGN_SUBJECT,
    batch: CAMPAIGN_BATCH,
    sent, optedOut, waiting: waiting.length,
    preview: campaignMessage("Peserta", "#").html,
  };
}

export async function sendCampaignBatch(): Promise<{ sent: number; failed: number }> {
  const { waiting, optOuts } = await audience();
  let sent = 0;
  let failed = 0;
  for (const person of waiting.slice(0, CAMPAIGN_BATCH)) {
    const token = await tokenFor(person.email, optOuts);
    const message = campaignMessage(person.name, `${SITE_URL.replace(/\/$/, "")}/berhenti-email?t=${token}`);
    const result = await sendBrevoEmail({
      toEmail: person.email, toName: person.name, subject: CAMPAIGN_SUBJECT, htmlContent: message.html, textContent: message.text,
    });
    if (result.ok) sent += 1;
    else failed += 1;
    // Kuota habis atau layanan bermasalah: berhenti, jangan terus mencoba
    if (failed >= 3 && sent === 0) break;
  }
  return { sent, failed };
}
