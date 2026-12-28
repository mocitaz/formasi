/**
 * Email massal untuk peserta. Tidak pernah terkirim sendiri: Admin memilih email dan tujuannya, lalu menekan kirim.
 * Satu peserta hanya menerima tiap email sekali, dan bisa berhenti berlangganan.
 */
import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { PENDAFTARAN_WINDOW, SKD_WINDOW } from "@/lib/jadwal";
import { HASIL_WINDOW } from "@/lib/momen";
import { SITE_URL } from "@/lib/site";
import { segmentPeople, type Segment } from "@/lib/tryout/broadcasts";
import { readRuntimeStore, writeRuntimeStore } from "@/lib/tryout/runtime";
import { brevoCredits, escapeHtml, sendBrevoEmail, wrapEmailLayout, type EmailAssetOverrides } from "./brevo";

/** Paling banyak per pengiriman, termasuk saat sisa jatah Brevo (300 per hari) tidak terbaca. */
export const CAMPAIGN_BATCH = 250;
/** Disisakan supaya kode OTP dan bukti pembayaran tetap terkirim. */
export const OTP_RESERVE = 50;
/** Cloudflare memutus permintaan di 100 detik; satu email bisa menunggu sampai 15 detik. */
const BATCH_MS = 75_000;
const DAY = 86_400_000;
const BASE = SITE_URL.replace(/\/$/, "");

export type OptOut = { email: string; token: string; optedOut: boolean };
type Copy = { subject: string; preheader: string; category: string; opening: string[]; action: string; href: string; closing: string[] };
type Campaign = { label: string; start: number; end: number; copy: (now: number) => Copy };

export const CAMPAIGN_IDS = ["h1-pendaftaran-2026", "pasca-pendaftaran-2026", "lolos-administrasi-2027"] as const;
export type CampaignId = (typeof CAMPAIGN_IDS)[number];

const CLOSE = PENDAFTARAN_WINDOW.end.getTime();
const CLOSE_DATE = PENDAFTARAN_WINDOW.end.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Jakarta" });

const SKD_DATE = SKD_WINDOW.start.toLocaleDateString("id-ID", { day: "numeric", month: "long", timeZone: "Asia/Jakarta" });

export const CAMPAIGNS: Record<CampaignId, Campaign> = {
  "h1-pendaftaran-2026": {
    label: "H-1 penutupan pendaftaran",
    // Dari awal H-1 sampai pendaftaran ditutup
    start: CLOSE + 1000 - 2 * DAY,
    end: CLOSE,
    copy: (now) => {
      const today = now > CLOSE - DAY;
      return {
        subject: today ? "Hari ini terakhir daftar CPNS, formasimu sudah pas?" : "Besok terakhir daftar CPNS, formasimu sudah pas?",
        preheader: "Sebelum submit, cek dulu seberapa ramai instansi tujuanmu.",
        category: "Info Pendaftaran",
        opening: [
          `Pendaftaran CPNS ditutup ${today ? "hari ini" : "besok"}, ${CLOSE_DATE}. Sudah yakin dengan formasi pilihanmu?`,
          "Kalau belum submit, coba cek sekali lagi. Lihat instansi tujuanmu sudah seramai apa dan berapa pelamar yang bersaing untuk satu kursi. Siapa tahu ada pilihan lain yang lebih longgar dan tetap cocok dengan jurusanmu.",
        ],
        action: "Cek rasio instansi",
        href: "/instansi",
        closing: ["Kalau sudah mantap, pastikan pendaftaranmu di SSCASN benar-benar sudah submit, ya. Jangan tunggu menit terakhir.", "Semoga lancar!"],
      };
    },
  },
  "pasca-pendaftaran-2026": {
    label: "Pendaftaran sudah ditutup",
    // Dari pendaftaran ditutup sampai sebelum hasil administrasi diumumkan
    start: CLOSE + 1000,
    end: HASIL_WINDOW.start - 1000,
    copy: () => ({
      subject: "Pendaftaran CPNS sudah ditutup, sekarang siapkan SKD",
      preheader: `SKD mulai ${SKD_DATE}. Cari tahu skor awalmu dari sekarang.`,
      category: "Info Seleksi",
      opening: [
        "Pendaftaran CPNS sudah ditutup. Kalau berkasmu sudah terkirim, langkah pertama sudah kamu lewati.",
        `Hasil administrasi diumumkan 5–8 Januari, lalu SKD mulai ${SKD_DATE}. Kelihatannya masih lama, tapi latihannya lebih ringan kalau dicicil dari sekarang.`,
        "Coba satu tryout dulu untuk tahu posisi awalmu. Dari situ kelihatan mana yang perlu dikejar: TWK, TIU, atau TKP.",
      ],
      action: "Coba tryout gratis",
      href: "/tryout",
      closing: ["Kalau nanti hasil administrasimu TMS, masa sanggahnya 9–11 Januari. Halaman Bantuan Sanggah di Portal CPNS bisa membantumu mengecek kelayakannya.", "Semangat, ya!"],
    }),
  },
  "lolos-administrasi-2027": {
    label: "Lolos administrasi",
    start: HASIL_WINDOW.start,
    end: HASIL_WINDOW.end,
    copy: () => ({
      subject: "Lolos administrasi? Mulai latihan SKD",
      preheader: "Ukur skor awalmu dengan simulasi CAT gratis.",
      category: "Info Seleksi",
      opening: ["Pengumuman seleksi administrasi CPNS berlangsung 5–8 Januari. Kalau kamu lolos, tahap berikutnya SKD.", "Mulai latihan sekarang dengan simulasi CAT gratis di Portal CPNS."],
      action: "Mulai latihan",
      href: "/tryout",
      closing: [],
    }),
  },
};

export function campaignMessage(id: CampaignId, name: string, unsubscribeUrl: string, now = Date.now(), assets?: EmailAssetOverrides) {
  const c = CAMPAIGNS[id].copy(now);
  const hello = `Halo ${name.trim().split(/\s+/)[0] || "Peserta"},`;
  const link = `${BASE}${c.href}`;
  const p = (text: string) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#334155;">${escapeHtml(text)}</p>`;
  const why = "Kamu menerima email ini karena punya akun di Portal CPNS. Kami bukan situs resmi pemerintah.";
  return {
    subject: c.subject,
    html: wrapEmailLayout({
      title: c.subject, preheader: c.preheader, categoryLabel: c.category, assets,
      bodyHtml: `${[hello, ...c.opening].map(p).join("")}
        <p style="margin:8px 0 24px;"><a href="${link}" style="display:inline-block;padding:12px 22px;border-radius:10px;background-color:#0F172A;font-size:14px;font-weight:600;color:#FFFFFF;text-decoration:none;">${escapeHtml(c.action)}</a></p>
        ${c.closing.map(p).join("")}`,
      footerHtml: `${why} <a href="${escapeHtml(unsubscribeUrl)}" style="color:#64748B;">Berhenti menerima email seperti ini</a>.`,
    }),
    text: [hello, ...c.opening, `${c.action}: ${link}`, ...c.closing, "Tim Portal CPNS", why, `Berhenti menerima email seperti ini: ${unsubscribeUrl}`].join("\n\n"),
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
async function claim(campaign: CampaignId, email: string): Promise<boolean> {
  if (isDbConfigured()) {
    const t = schema.appCampaignClaims;
    const rows = await getDb().insert(t).values({ campaign, email }).onConflictDoNothing().returning({ email: t.email });
    return rows.length > 0;
  }
  const runtime = await readRuntimeStore();
  if (runtime.campaignClaims?.some((c) => c.campaign === campaign && c.email === email)) return false;
  runtime.campaignClaims = [...(runtime.campaignClaims ?? []), { campaign, email, sent: false }];
  await writeRuntimeStore(runtime);
  return true;
}

/** `sent` menandai terkirim, `release` melepas klaim supaya bisa dicoba lagi. */
async function settle(campaign: CampaignId, email: string, result: "sent" | "release"): Promise<void> {
  if (isDbConfigured()) {
    const t = schema.appCampaignClaims;
    const mine = and(eq(t.campaign, campaign), eq(t.email, email));
    if (result === "sent") await getDb().update(t).set({ sentAt: new Date() }).where(mine);
    else await getDb().delete(t).where(mine);
    return;
  }
  const runtime = await readRuntimeStore();
  runtime.campaignClaims = (runtime.campaignClaims ?? []).flatMap((c) =>
    c.campaign !== campaign || c.email !== email ? [c] : result === "sent" ? [{ ...c, sent: true }] : []);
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

/** Peserta aktif di kelompok ini yang belum menerima dan tidak berhenti berlangganan. */
async function audience(campaign: CampaignId, segment: Segment) {
  const people = (await segmentPeople(segment)).map((p) => ({ email: p.email.toLowerCase(), name: p.name }));
  let claims: { email: string; sent: boolean }[];
  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    const c = schema.appCampaignClaims;
    claims = (await getDb().select({ email: c.email, sentAt: c.sentAt }).from(c).where(eq(c.campaign, campaign)))
      .map((x) => ({ email: x.email, sent: Boolean(x.sentAt) }));
  } else claims = ((await readRuntimeStore()).campaignClaims ?? []).filter((c) => c.campaign === campaign);
  const claimed = new Map(claims.map((c) => [c.email, c.sent]));
  const optOuts = new Map((await readOptOuts()).map((o) => [o.email, o]));
  return {
    optOuts,
    sent: people.filter((p) => claimed.get(p.email) === true).length,
    unsure: people.filter((p) => claimed.get(p.email) === false).length,
    optedOut: people.filter((p) => optOuts.get(p.email)?.optedOut).length,
    waiting: people.filter((p) => !claimed.has(p.email) && !optOuts.get(p.email)?.optedOut),
  };
}

export const campaignOpen = (id: CampaignId, now = Date.now()) => now >= CAMPAIGNS[id].start && now <= CAMPAIGNS[id].end;

/** Tanpa pilihan, yang tampil adalah email yang sedang bisa dikirim. */
export const currentCampaign = (now = Date.now()): CampaignId =>
  CAMPAIGN_IDS.find((id) => campaignOpen(id, now)) ?? CAMPAIGN_IDS.find((id) => CAMPAIGNS[id].start > now) ?? CAMPAIGN_IDS[0];

/** Jumlah yang boleh dikirim sekarang. Bila sisa jatah tidak terbaca, Brevo sendiri yang menolak saat habis. */
const allowance = (credits: number | null) => Math.min(CAMPAIGN_BATCH, credits === null ? CAMPAIGN_BATCH : Math.max(0, credits - OTP_RESERVE));

export async function campaignStatus(id: CampaignId, segment: Segment = "ALL", now = Date.now()) {
  const [{ sent, unsure, optedOut, waiting }, credits] = await Promise.all([audience(id, segment), brevoCredits()]);
  const message = campaignMessage(id, "Nadia", "#", now, { logoSrc: "/brand/portalcpns-email-logo.png", signatureAvatarSrc: "/brand/email-signature-avatar.jpg" });
  return {
    id, segment,
    options: CAMPAIGN_IDS.map((x) => ({ id: x, label: CAMPAIGNS[x].label })),
    open: campaignOpen(id, now),
    opensAt: new Date(CAMPAIGNS[id].start).toISOString(),
    closesAt: new Date(CAMPAIGNS[id].end).toISOString(),
    subject: message.subject,
    preview: message.html,
    credits, reserve: OTP_RESERVE,
    next: Math.min(waiting.length, allowance(credits)),
    sent, unsure, optedOut, waiting: waiting.length,
  };
}

/** Contoh ke satu alamat. Tautan berhentinya asli, jadi bisa ikut dicoba. Tidak dihitung sebagai penerima. */
export async function sendCampaignSample(id: CampaignId, toEmail: string) {
  const email = toEmail.toLowerCase();
  const known = new Map((await readOptOuts()).map((o) => [o.email, o]));
  const { token } = await optOutFor(email, known);
  const message = campaignMessage(id, "Nadia", `${BASE}/berhenti-email?t=${token}`);
  return sendBrevoEmail({ toEmail: email, subject: `[TEST] ${message.subject}`, htmlContent: message.html, textContent: message.text });
}

export type CampaignResult = { sent: number; failed: number; unsure: number; stopped: string | null };

/** Ditolak karena kunci, kuota, atau batas laju. Penerima berikutnya pasti ditolak juga. */
const STOP: Record<number, string> = {
  401: "Kunci Brevo ditolak.", 402: "Kuota Brevo habis.", 403: "Akun Brevo menolak pengiriman.", 429: "Batas kirim Brevo tercapai.",
};

export async function sendCampaignBatch(id: CampaignId, segment: Segment = "ALL"): Promise<CampaignResult> {
  const started = Date.now();
  const [{ waiting, optOuts }, credits] = await Promise.all([audience(id, segment), brevoCredits()]);
  const total: CampaignResult = { sent: 0, failed: 0, unsure: 0, stopped: null };
  let inARow = 0;
  for (const person of waiting.slice(0, allowance(credits))) {
    if (Date.now() - started > BATCH_MS) break;
    const optOut = await optOutFor(person.email, optOuts);
    if (optOut.optedOut || !(await claim(id, person.email))) continue;
    const message = campaignMessage(id, person.name, `${BASE}/berhenti-email?t=${optOut.token}`);
    const result = await sendBrevoEmail({
      toEmail: person.email, toName: person.name, subject: message.subject, htmlContent: message.html, textContent: message.text,
    });
    if (result.ok) {
      total.sent += 1;
      inARow = 0;
      await settle(id, person.email, "sent");
      continue;
    }
    inARow += 1;
    // Bila tidak jelas terkirim atau tidak, klaimnya dibiarkan: lebih baik terlewat daripada menerima dua kali
    if (result.uncertain) total.unsure += 1;
    else {
      total.failed += 1;
      await settle(id, person.email, "release");
    }
    total.stopped = (result.status && STOP[result.status]) || (inARow >= 3 ? "Tiga email berturut-turut gagal." : null);
    if (total.stopped) break;
  }
  return total;
}
