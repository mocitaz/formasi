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

function wrapEmailLayout(opts: {
  title: string;
  preheader: string;
  categoryLabel: string;
  bodyHtml: string;
  logoSrc?: string;
}): string {
  const baseUrl = SITE_URL.replace(/\/$/, "");
  const logoUrl = opts.logoSrc || `${baseUrl}/brand/portalcpns-email-logo.png`;

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeHtml(opts.title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F6F7F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;-webkit-font-smoothing:antialiased;">
  <!-- Preheader tersembunyi untuk preview inbox -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
    ${escapeHtml(opts.preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F6F7F9;padding:36px 16px 44px;">
    <tr>
      <td align="center">
        <!-- Kartu Utama Basic White -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background-color:#FFFFFF;border:1px solid #E5E7EB;border-radius:16px;overflow:hidden;">
          <!-- Header Logo & Kategori -->
          <tr>
            <td style="padding:26px 32px 22px;border-bottom:1px solid #F1F5F9;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="left" valign="middle">
                    <a href="${baseUrl}" style="text-decoration:none;display:inline-block;">
                      <img src="${logoUrl}" width="140" height="28" alt="Portal CPNS" style="display:block;border:0;outline:none;text-decoration:none;height:28px;width:auto;" />
                    </a>
                  </td>
                  <td align="right" valign="middle" style="font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#64748B;">
                    ${escapeHtml(opts.categoryLabel)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Konten Utama -->
          <tr>
            <td style="padding:32px;">
              ${opts.bodyHtml}
            </td>
          </tr>

          <!-- Footer Ringkas Dalam Kartu -->
          <tr>
            <td style="padding:20px 32px;background-color:#FAFAFB;border-top:1px solid #F1F5F9;">
              <p style="margin:0;font-size:12px;line-height:1.65;color:#64748B;">
                Butuh bantuan? Hubungi kami di
                <a href="mailto:halo@portalcpns.com" style="color:#0F172A;font-weight:600;text-decoration:none;">halo@portalcpns.com</a>
                atau kunjungi
                <a href="${baseUrl}/faq" style="color:#0F172A;font-weight:600;text-decoration:none;">Pusat Bantuan</a>.
              </p>
            </td>
          </tr>
        </table>

        <!-- Footer Legal di Luar Kartu -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;margin-top:18px;">
          <tr>
            <td align="center" style="padding:0 16px;font-size:11.5px;line-height:1.6;color:#94A3B8;">
              <p style="margin:0 0 4px;">
                <a href="${baseUrl}" style="color:#64748B;text-decoration:none;font-weight:600;">Portal CPNS</a>
                &nbsp;·&nbsp; Platform Independen Persiapan Seleksi CPNS 2026
              </p>
              <p style="margin:0;">
                Email ini dikirim secara otomatis. Jika Anda tidak merasa melakukan permintaan ini, silakan abaikan.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderOtpEmailHtml(input: {
  code: string;
  purpose: "VERIFY_EMAIL" | "RESET_PASSWORD";
  validMinutes: number;
  logoSrc?: string;
}): string {
  const isReset = input.purpose === "RESET_PASSWORD";
  const subject = isReset
    ? `${input.code} — Kode Reset Password Portal CPNS`
    : `${input.code} — Kode Verifikasi Akun Portal CPNS`;
  const heading = isReset ? "Atur Ulang Password Akun" : "Verifikasi Alamat Email";
  const intro = isReset
    ? "Kami menerima permintaan untuk mengatur ulang password akun Portal CPNS Anda. Gunakan kode verifikasi 6 digit di bawah ini untuk melanjutkan."
    : "Satu langkah lagi untuk mengaktifkan akun Portal CPNS Anda. Masukkan kode verifikasi 6 digit berikut pada halaman pendaftaran.";

  return wrapEmailLayout({
    title: subject,
    preheader: `Kode verifikasi Anda adalah ${input.code}. Berlaku selama ${input.validMinutes} menit.`,
    categoryLabel: "Keamanan Akun",
    logoSrc: input.logoSrc,
    bodyHtml: `
      <h1 style="margin:0 0 10px;font-size:21px;font-weight:700;letter-spacing:-0.025em;line-height:1.3;color:#0F172A;">
        ${heading}
      </h1>
      <p style="margin:0 0 24px;font-size:14.5px;line-height:1.65;color:#475569;">
        ${intro}
      </p>

      <!-- Kotak OTP Bersih & Fokus -->
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;background-color:#FAFAFB;border:1px solid #E5E7EB;border-radius:12px;">
        <tr>
          <td align="center" style="padding:22px 20px;">
            <div style="font-size:11px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:#64748B;margin-bottom:8px;">
              Kode Verifikasi (OTP)
            </div>
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:34px;font-weight:800;letter-spacing:0.28em;color:#0F172A;padding-left:0.28em;">
              ${escapeHtml(input.code)}
            </div>
            <div style="margin-top:10px;font-size:12px;color:#64748B;">
              Berlaku <strong style="color:#0F172A;">${input.validMinutes} menit</strong> &nbsp;·&nbsp; Hanya untuk 1 kali pakai
            </div>
          </td>
        </tr>
      </table>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td style="border-left:2px solid #E2E8F0;padding-left:14px;font-size:12.5px;line-height:1.65;color:#64748B;">
            Demi keamanan akun, <strong style="color:#334155;">jangan bagikan kode ini kepada siapa pun</strong>, termasuk pihak yang mengatasnamakan Portal CPNS.
          </td>
        </tr>
      </table>
    `,
  });
}

export function renderWelcomeEmailHtml(input: {
  toName: string;
  logoSrc?: string;
}): string {
  const baseUrl = SITE_URL.replace(/\/$/, "");
  const safeName = escapeHtml(input.toName.split(" ")[0] || "Pejuang NIP");
  const subject = "Selamat Datang di Portal CPNS — Siap Hadapi Seleksi 2026";

  const items = [
    {
      num: "01",
      title: "Simulasi CAT 110 Soal Berwaktu",
      desc: "Latihan SKD & SKB dengan sistem penilaian dan pemeringkatan tie-breaker.",
    },
    {
      num: "02",
      title: "Jadwal & Rangkuman Edaran 23 Instansi",
      desc: "Pantau tahapan seleksi dan unduh dokumen PDF pengumuman instansi target.",
    },
    {
      num: "03",
      title: "Analisis Skor & Sertifikat Simulasi",
      desc: "Evaluasi kekuatan tiap subtopik TWK, TIU, dan TKP setelah ujian selesai.",
    },
  ];

  const rowsHtml = items
    .map(
      (it, idx) => `
      <tr>
        <td style="padding:${idx === 0 ? "0 0 14px" : "14px 0"};${idx > 0 ? "border-top:1px solid #F1F5F9;" : ""}">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            <tr>
              <td width="30" valign="top" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;font-weight:700;color:#DC2626;padding-top:2px;">
                ${it.num}
              </td>
              <td valign="top">
                <div style="font-size:13.5px;font-weight:600;color:#0F172A;margin-bottom:2px;">${it.title}</div>
                <div style="font-size:12.5px;line-height:1.55;color:#64748B;">${it.desc}</div>
              </td>
            </tr>
          </table>
        </td>
      </tr>`,
    )
    .join("");

  return wrapEmailLayout({
    title: subject,
    preheader: "Akun Portal CPNS Anda sudah aktif. Mulai simulasi CAT gratis sekarang.",
    categoryLabel: "Selamat Datang",
    logoSrc: input.logoSrc,
    bodyHtml: `
      <h1 style="margin:0 0 10px;font-size:21px;font-weight:700;letter-spacing:-0.025em;line-height:1.3;color:#0F172A;">
        Halo ${safeName}, akun Anda siap digunakan
      </h1>
      <p style="margin:0 0 24px;font-size:14.5px;line-height:1.65;color:#475569;">
        Terima kasih telah bergabung di <strong style="color:#0F172A;">Portal CPNS</strong>. Berikut fitur utama yang bisa langsung Anda manfaatkan untuk persiapan seleksi CPNS 2026:
      </p>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 26px;">
        ${rowsHtml}
      </table>

      <table role="presentation" cellspacing="0" cellpadding="0">
        <tr>
          <td style="border-radius:10px;background-color:#DC2626;">
            <a href="${baseUrl}/tryout" style="display:inline-block;padding:12px 22px;font-size:13.5px;font-weight:600;color:#FFFFFF;text-decoration:none;">
              Mulai Tryout Gratis &rarr;
            </a>
          </td>
          <td style="width:10px;"></td>
          <td style="border-radius:10px;border:1px solid #E2E8F0;background-color:#FFFFFF;">
            <a href="${baseUrl}/informasi" style="display:inline-block;padding:11px 18px;font-size:13.5px;font-weight:600;color:#0F172A;text-decoration:none;">
              Jadwal &amp; Edaran
            </a>
          </td>
        </tr>
      </table>
    `,
  });
}

export function renderOrderPaidEmailHtml(input: {
  toName: string;
  orderCode: string;
  productName: string;
  amountIdr: number;
  logoSrc?: string;
}): string {
  const baseUrl = SITE_URL.replace(/\/$/, "");
  const formatted = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(input.amountIdr);
  const subject = `Pembayaran Berhasil (${input.orderCode}) — Portal CPNS`;

  return wrapEmailLayout({
    title: subject,
    preheader: `Pembayaran ${formatted} untuk ${input.productName} telah diterima dan aktif.`,
    categoryLabel: "Bukti Pembayaran",
    logoSrc: input.logoSrc,
    bodyHtml: `
      <div style="font-size:11.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#059669;margin-bottom:8px;">
        Lunas &nbsp;·&nbsp; Aktivasi Otomatis
      </div>
      <h1 style="margin:0 0 10px;font-size:21px;font-weight:700;letter-spacing:-0.025em;line-height:1.3;color:#0F172A;">
        Pembayaran Anda telah diterima
      </h1>
      <p style="margin:0 0 24px;font-size:14.5px;line-height:1.65;color:#475569;">
        Halo <strong style="color:#0F172A;">${escapeHtml(input.toName)}</strong>, terima kasih atas kepercayaan Anda. Paket belajar Anda kini sudah aktif dan dapat langsung digunakan.
      </p>

      <!-- Tabel Rincian Transaksi Minimalis -->
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 26px;border:1px solid #E5E7EB;border-radius:12px;overflow:hidden;font-size:13.5px;">
        <tr>
          <td style="padding:12px 16px;color:#64748B;border-bottom:1px solid #F1F5F9;">Kode Transaksi</td>
          <td align="right" style="padding:12px 16px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:700;color:#0F172A;border-bottom:1px solid #F1F5F9;">
            ${escapeHtml(input.orderCode)}
          </td>
        </tr>
        <tr>
          <td style="padding:12px 16px;color:#64748B;border-bottom:1px solid #F1F5F9;">Paket Belajar</td>
          <td align="right" style="padding:12px 16px;font-weight:600;color:#0F172A;border-bottom:1px solid #F1F5F9;">
            ${escapeHtml(input.productName)}
          </td>
        </tr>
        <tr>
          <td style="padding:12px 16px;color:#64748B;border-bottom:1px solid #F1F5F9;">Status</td>
          <td align="right" style="padding:12px 16px;font-weight:600;color:#059669;border-bottom:1px solid #F1F5F9;">
            Lunas (Aktif)
          </td>
        </tr>
        <tr style="background-color:#FAFAFB;">
          <td style="padding:14px 16px;font-weight:600;color:#0F172A;">Total Dibayar</td>
          <td align="right" style="padding:14px 16px;font-size:16px;font-weight:800;color:#0F172A;">
            ${escapeHtml(formatted)}
          </td>
        </tr>
      </table>

      <table role="presentation" cellspacing="0" cellpadding="0">
        <tr>
          <td style="border-radius:10px;background-color:#0F172A;">
            <a href="${baseUrl}/dashboard" style="display:inline-block;padding:12px 22px;font-size:13.5px;font-weight:600;color:#FFFFFF;text-decoration:none;">
              Buka Dashboard Belajar &rarr;
            </a>
          </td>
        </tr>
      </table>
    `,
  });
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
  const heading = isReset ? "Atur Ulang Password Akun" : "Verifikasi Alamat Email";
  const intro = isReset
    ? "Kami menerima permintaan untuk mengatur ulang password akun Portal CPNS Anda. Gunakan kode verifikasi 6 digit berikut:"
    : "Masukkan kode verifikasi 6 digit berikut untuk mengaktifkan akun Portal CPNS Anda:";

  const html = renderOtpEmailHtml({
    code: input.code,
    purpose: input.purpose,
    validMinutes: input.validMinutes,
  });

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
  const subject = "Selamat Datang di Portal CPNS — Siap Hadapi Seleksi 2026";
  const html = renderWelcomeEmailHtml({ toName: input.toName });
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
  const formatted = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(input.amountIdr);
  const subject = `Pembayaran Berhasil (${input.orderCode}) — Portal CPNS`;
  const html = renderOrderPaidEmailHtml({
    toName: input.toName,
    orderCode: input.orderCode,
    productName: input.productName,
    amountIdr: input.amountIdr,
  });
  const text = `Pembayaran Diterima (${input.orderCode})\nPaket: ${input.productName}\nTotal: ${formatted}\nAkses paket aktif di ${baseUrl}/dashboard`;

  await sendBrevoEmail({
    toEmail: input.toEmail,
    toName: input.toName,
    subject,
    htmlContent: html,
    textContent: text,
  }).catch(() => {});
}
