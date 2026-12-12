import { SITE_URL } from "@/lib/site";

const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";

export function isEmailConfigured(): boolean {
  return Boolean(process.env.BREVO_API_KEY?.trim());
}

function getSender() {
  return {
    email: process.env.BREVO_SENDER_EMAIL?.trim() || "noreply@portalcpns.com",
    name: process.env.BREVO_SENDER_NAME?.trim() || "Portal CPNS",
  };
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  const baseUrl = SITE_URL.replace(/\/$/, "");
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F3F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F3F5F9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:20px;overflow:hidden;">
          <tr>
            <td style="padding:24px 28px 18px;border-bottom:1px solid #F1F5F9;">
              <span style="display:inline-block;font-size:17px;font-weight:700;letter-spacing:-0.02em;color:#0F172A;">
                Portal <span style="color:#DC2626;">CPNS</span>
              </span>
              <span style="float:right;font-size:12px;color:#64748B;line-height:24px;">portalcpns.com</span>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background:#F8FAFC;border-top:1px solid #F1F5F9;font-size:12px;line-height:1.6;color:#64748B;">
              Email ini dikirim otomatis oleh <a href="${baseUrl}" style="color:#0F172A;text-decoration:none;font-weight:600;">Portal CPNS</a>.
              Jika Anda tidak merasa melakukan permintaan ini, silakan abaikan email ini.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendBrevoEmail(input: {
  toEmail: string;
  toName?: string;
  subject: string;
  htmlContent: string;
  textContent: string;
}): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  if (!apiKey) {
    return { ok: false, error: "BREVO_API_KEY belum dikonfigurasi." };
  }

  try {
    const res = await fetch(BREVO_ENDPOINT, {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: getSender(),
        to: [{ email: input.toEmail, name: input.toName || input.toEmail }],
        subject: input.subject,
        htmlContent: input.htmlContent,
        textContent: input.textContent,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      console.error("[Brevo] Failed to send email:", res.status, errBody);
      return { ok: false, error: `Gagal mengirim email (${res.status}).` };
    }
    return { ok: true };
  } catch (err) {
    console.error("[Brevo] Network error:", err);
    return { ok: false, error: "Gagal terhubung ke server email." };
  }
}

export async function sendOtpEmail(input: {
  toEmail: string;
  toName?: string;
  code: string;
  purpose: "VERIFY_EMAIL" | "RESET_PASSWORD";
  validMinutes: number;
}): Promise<{ ok: boolean; error?: string }> {
  const isReset = input.purpose === "RESET_PASSWORD";
  const subject = isReset
    ? `${input.code} — Kode Reset Password Portal CPNS`
    : `${input.code} — Kode Verifikasi Akun Portal CPNS`;
  const heading = isReset ? "Reset Password Akun" : "Verifikasi Alamat Email";
  const intro = isReset
    ? "Kami menerima permintaan untuk mengatur ulang password akun Portal CPNS Anda. Masukkan kode verifikasi berikut:"
    : "Terima kasih telah mendaftar di Portal CPNS. Masukkan kode verifikasi 6 digit berikut untuk mengaktifkan akun Anda:";

  const html = wrapEmailLayout(
    subject,
    `
      <h1 style="margin:0 0 10px;font-size:20px;font-weight:700;letter-spacing:-0.02em;color:#0F172A;">${heading}</h1>
      <p style="margin:0 0 22px;font-size:14px;line-height:1.65;color:#475569;">${intro}</p>
      <div style="margin:0 0 22px;padding:18px 20px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:14px;text-align:center;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#64748B;margin-bottom:6px;">Kode OTP Anda</div>
        <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:32px;font-weight:800;letter-spacing:0.24em;color:#0F172A;">${escapeHtml(input.code)}</div>
      </div>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#64748B;">
        Kode ini berlaku selama <strong>${input.validMinutes} menit</strong> dan hanya dapat digunakan satu kali. Demi keamanan, jangan bagikan kode ini kepada siapa pun.
      </p>
    `,
  );

  const text = `${heading}\n\n${intro}\n\nKode OTP: ${input.code}\nBerlaku selama ${input.validMinutes} menit. Jangan bagikan kode ini kepada siapa pun.\n\n— Portal CPNS (portalcpns.com)`;

  return sendBrevoEmail({
    toEmail: input.toEmail,
    toName: input.toName,
    subject,
    htmlContent: html,
    textContent: text,
  });
}

export async function sendWelcomeEmail(input: { toEmail: string; toName: string }): Promise<void> {
  if (!isEmailConfigured()) return;
  const baseUrl = SITE_URL.replace(/\/$/, "");
  const safeName = escapeHtml(input.toName.split(" ")[0] || "Pejuang NIP");
  const subject = "Selamat Datang di Portal CPNS — Siap Tembus CAT 2026!";

  const html = wrapEmailLayout(
    subject,
    `
      <h1 style="margin:0 0 10px;font-size:20px;font-weight:700;letter-spacing:-0.02em;color:#0F172A;">Halo, ${safeName}!</h1>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.65;color:#475569;">
        Akun <strong>Portal CPNS</strong> Anda sudah aktif. Mulai persiapan seleksi CPNS 2026 dengan simulasi CAT 110 soal, 1.100+ bank soal tervalidasi, serta pantauan jadwal &amp; edaran 23 instansi.
      </p>
      <table role="presentation" cellspacing="0" cellpadding="0" style="margin:20px 0 22px;">
        <tr>
          <td style="border-radius:12px;background:#DC2626;">
            <a href="${baseUrl}/tryout" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:600;color:#FFFFFF;text-decoration:none;">Mulai Tryout Gratis</a>
          </td>
          <td style="width:10px;"></td>
          <td style="border-radius:12px;background:#F1F5F9;">
            <a href="${baseUrl}/informasi" style="display:inline-block;padding:12px 18px;font-size:14px;font-weight:600;color:#0F172A;text-decoration:none;">Cek Jadwal &amp; Edaran</a>
          </td>
        </tr>
      </table>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#64748B;">
        Semoga persiapan Anda lancar dan tembus NIP tahun ini!
      </p>
    `,
  );

  const text = `Halo ${input.toName}!\n\nAkun Portal CPNS Anda sudah aktif.\nMulai tryout gratis: ${baseUrl}/tryout\nJadwal & edaran 23 instansi: ${baseUrl}/informasi\n\n— Portal CPNS`;

  await sendBrevoEmail({
    toEmail: input.toEmail,
    toName: input.toName,
    subject,
    htmlContent: html,
    textContent: text,
  }).catch(() => {});
}

export async function sendOrderPaidEmail(input: {
  toEmail: string;
  toName: string;
  orderCode: string;
  productName: string;
  amountIdr: number;
}): Promise<void> {
  if (!isEmailConfigured()) return;
  const baseUrl = SITE_URL.replace(/\/$/, "");
  const formatted = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(
    input.amountIdr,
  );
  const subject = `Pembayaran Berhasil (${input.orderCode}) — Portal CPNS`;

  const html = wrapEmailLayout(
    subject,
    `
      <h1 style="margin:0 0 10px;font-size:20px;font-weight:700;letter-spacing:-0.02em;color:#0F172A;">Pembayaran Diterima!</h1>
      <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#475569;">
        Halo <strong>${escapeHtml(input.toName)}</strong>, paket belajar Anda telah aktif secara otomatis.
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 22px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:14px;padding:14px 18px;font-size:13.5px;">
        <tr><td style="padding:5px 0;color:#64748B;">Kode Transaksi</td><td align="right" style="padding:5px 0;font-weight:700;color:#0F172A;">${escapeHtml(input.orderCode)}</td></tr>
        <tr><td style="padding:5px 0;color:#64748B;">Paket</td><td align="right" style="padding:5px 0;font-weight:600;color:#0F172A;">${escapeHtml(input.productName)}</td></tr>
        <tr><td style="padding:5px 0;color:#64748B;">Total Dibayar</td><td align="right" style="padding:5px 0;font-weight:700;color:#059669;">${escapeHtml(formatted)}</td></tr>
      </table>
      <a href="${baseUrl}/dashboard" style="display:inline-block;padding:12px 22px;border-radius:12px;background:#0F172A;font-size:14px;font-weight:600;color:#FFFFFF;text-decoration:none;">Buka Dashboard Belajar</a>
    `,
  );

  const text = `Pembayaran Diterima (${input.orderCode})\nPaket: ${input.productName}\nTotal: ${formatted}\nAkses paket aktif di ${baseUrl}/dashboard`;

  await sendBrevoEmail({
    toEmail: input.toEmail,
    toName: input.toName,
    subject,
    htmlContent: html,
    textContent: text,
  }).catch(() => {});
}
