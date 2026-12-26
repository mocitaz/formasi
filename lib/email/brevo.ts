import { logEmail } from "./log";
import { SITE_URL } from "@/lib/site";

const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";

export type EmailAssetOverrides = {
  logoSrc?: string;
  signatureAvatarSrc?: string;
};

export type EmailTemplateId =
  | "otp_verify"
  | "password_changed"
  | "welcome"
  | "order_pending"
  | "order_paid"
  | "tryout_result";

export function isEmailConfigured(): boolean {
  return Boolean(process.env.BREVO_API_KEY?.trim());
}

function getSender() {
  return {
    email: process.env.BREVO_SENDER_EMAIL?.trim() || "noreply@portalcpns.com",
    name: process.env.BREVO_SENDER_NAME?.trim() || "Portal CPNS",
  };
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDurationId(sec: number): string {
  const safe = Math.max(0, Math.round(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}m ${String(s).padStart(2, "0")}d`;
}

export function wrapEmailLayout(opts: {
  title: string;
  preheader: string;
  categoryLabel: string;
  bodyHtml: string;
  /** Pengganti catatan kaki email otomatis. */
  footerHtml?: string;
  assets?: EmailAssetOverrides;
}): string {
  const baseUrl = SITE_URL.replace(/\/$/, "");
  const logoUrl = opts.assets?.logoSrc || `${baseUrl}/brand/portalcpns-email-logo.png`;
  const avatarUrl = opts.assets?.signatureAvatarSrc || `${baseUrl}/brand/email-signature-avatar.jpg`;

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
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
    ${escapeHtml(opts.preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F6F7F9;padding:32px 16px 44px;">
    <tr>
      <td align="center">
        <!-- Kartu Utama Basic White Clean -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #E5E7EB;border-radius:16px;overflow:hidden;">
          <!-- Header Logo & Kategori -->
          <tr>
            <td style="padding:24px 32px 20px;border-bottom:1px solid #F1F5F9;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="left" valign="middle">
                    <a href="${baseUrl}" style="text-decoration:none;display:inline-block;">
                      <img src="${logoUrl}" width="140" height="28" alt="Portal CPNS" style="display:block;border:0;outline:none;text-decoration:none;height:28px;width:auto;" />
                    </a>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#F8FAFC;border:1px solid #E2E8F0;font-size:10.5px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#475569;">
                      ${escapeHtml(opts.categoryLabel)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Konten Utama -->
          <tr>
            <td style="padding:28px 32px 32px;">
              ${opts.bodyHtml}
            </td>
          </tr>

          <!-- Footer Human Signature Strip -->
          <tr>
            <td style="padding:22px 32px;background-color:#FAFAFB;border-top:1px solid #F1F5F9;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td width="46" valign="middle">
                    <img src="${avatarUrl}" width="40" height="40" alt="Tim Portal CPNS" style="display:block;width:40px;height:40px;border-radius:999px;object-fit:cover;border:1px solid #E2E8F0;" />
                  </td>
                  <td valign="middle" style="padding-left:12px;">
                    <div style="font-size:13px;font-weight:700;color:#0F172A;line-height:1.3;">Tim Portal CPNS</div>
                    <div style="font-size:12px;color:#64748B;line-height:1.4;">Teman Belajar Menuju NIP 2026 &nbsp;·&nbsp; <a href="mailto:halo@portalcpns.com" style="color:#0F172A;font-weight:600;text-decoration:none;">halo@portalcpns.com</a></div>
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:14px;padding-top:12px;border-top:1px solid #EEF2F6;">
                <tr>
                  <td style="font-size:11.5px;line-height:1.6;color:#64748B;">
                    <a href="${baseUrl}/tryout" style="color:#475569;font-weight:600;text-decoration:none;">Tryout CAT</a>
                    &nbsp;&middot;&nbsp;
                    <a href="${baseUrl}/cari" style="color:#475569;font-weight:600;text-decoration:none;">Cari Formasi</a>
                    &nbsp;&middot;&nbsp;
                    <a href="${baseUrl}/informasi" style="color:#475569;font-weight:600;text-decoration:none;">Jadwal BKN</a>
                    &nbsp;&middot;&nbsp;
                    <a href="${baseUrl}/faq" style="color:#475569;font-weight:600;text-decoration:none;">Pusat Bantuan</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <!-- Footer Legal di Luar Kartu -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin-top:18px;">
          <tr>
            <td align="center" style="padding:0 16px;font-size:11.5px;line-height:1.6;color:#94A3B8;">
              <p style="margin:0 0 4px;">
                <a href="${baseUrl}" style="color:#64748B;text-decoration:none;font-weight:600;">Portal CPNS</a>
                &nbsp;·&nbsp; Platform Independen Persiapan Seleksi CPNS 2026
              </p>
              <p style="margin:0;">
                ${opts.footerHtml ?? "Email ini dikirim secara otomatis. Jika kamu tidak merasa melakukan permintaan ini, silakan abaikan."}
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
  assets?: EmailAssetOverrides;
}): string {
  const isReset = input.purpose === "RESET_PASSWORD";
  const subject = isReset
    ? `${input.code} — Kode Reset Password Portal CPNS`
    : `${input.code} — Kode Verifikasi Akun Portal CPNS`;
  const heading = isReset ? "Atur Ulang Password Akun" : "Verifikasi Alamat Email";
  const intro = isReset
    ? "Kami menerima permintaan untuk mengatur ulang password akun Portal CPNS kamu. Gunakan kode verifikasi 6 digit di bawah ini untuk melanjutkan."
    : "Satu langkah lagi untuk mengaktifkan akun Portal CPNS kamu. Masukkan kode verifikasi 6 digit berikut pada halaman pendaftaran.";

  return wrapEmailLayout({
    title: subject,
    preheader: `Kode verifikasi kamu adalah ${input.code}. Berlaku selama ${input.validMinutes} menit.`,
    categoryLabel: "Keamanan Akun",
    assets: input.assets,
    bodyHtml: `
      <h1 style="margin:0 0 10px;font-size:21px;font-weight:700;letter-spacing:-0.025em;line-height:1.3;color:#0F172A;">
        ${heading}
      </h1>
      <p style="margin:0 0 24px;font-size:14.5px;line-height:1.65;color:#475569;">
        ${intro}
      </p>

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

export function renderPasswordChangedEmailHtml(input: {
  toName: string;
  method: "change" | "reset";
  changedAtLabel?: string;
  assets?: EmailAssetOverrides;
}): string {
  const baseUrl = SITE_URL.replace(/\/$/, "");
  const safeName = escapeHtml(input.toName.split(" ")[0] || "Pejuang NIP");
  const isReset = input.method === "reset";
  const timeLabel =
    input.changedAtLabel ||
    new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(new Date()) + " WIB";

  return wrapEmailLayout({
    title: "Password Akun Portal CPNS Berhasil Diperbarui",
    preheader: "Password akun Portal CPNS kamu baru saja diperbarui. Pastikan aktivitas ini dilakukan olehmu.",
    categoryLabel: "Keamanan Akun",
    assets: input.assets,
    bodyHtml: `
      <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#0F172A;margin-bottom:8px;">
        Konfirmasi Perubahan Keamanan
      </div>
      <h1 style="margin:0 0 10px;font-size:21px;font-weight:700;letter-spacing:-0.025em;line-height:1.3;color:#0F172A;">
        Passwordmu telah diperbarui
      </h1>
      <p style="margin:0 0 22px;font-size:14.5px;line-height:1.65;color:#475569;">
        Halo <strong style="color:#0F172A;">${safeName}</strong>, password akun Portal CPNS kamu baru saja ${isReset ? "diatur ulang melalui verifikasi OTP" : "diperbarui dari halaman profil"}. Semua sesi login di perangkat lain telah otomatis dikeluarkan.
      </p>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;border:1px solid #E5E7EB;border-radius:12px;overflow:hidden;font-size:13px;">
        <tr>
          <td style="padding:11px 16px;color:#64748B;border-bottom:1px solid #F1F5F9;">Aktivitas</td>
          <td align="right" style="padding:11px 16px;font-weight:600;color:#0F172A;border-bottom:1px solid #F1F5F9;">
            ${isReset ? "Reset Password via OTP" : "Ubah Password Profil"}
          </td>
        </tr>
        <tr>
          <td style="padding:11px 16px;color:#64748B;border-bottom:1px solid #F1F5F9;">Waktu</td>
          <td align="right" style="padding:11px 16px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:600;color:#0F172A;border-bottom:1px solid #F1F5F9;">
            ${escapeHtml(timeLabel)}
          </td>
        </tr>
        <tr style="background-color:#FAFAFB;">
          <td style="padding:11px 16px;color:#64748B;">Status Sesi</td>
          <td align="right" style="padding:11px 16px;font-weight:600;color:#059669;">Perangkat Lain Dikeluarkan</td>
        </tr>
      </table>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;">
        <tr>
          <td style="border-left:2px solid #DC2626;padding-left:14px;font-size:12.5px;line-height:1.6;color:#475569;">
            Jika kamu <strong style="color:#0F172A;">tidak merasa melakukan perubahan ini</strong>, segera reset ulang passwordmu dan hubungi <a href="mailto:halo@portalcpns.com" style="color:#0F172A;font-weight:600;text-decoration:none;">halo@portalcpns.com</a>.
          </td>
        </tr>
      </table>

      <table role="presentation" cellspacing="0" cellpadding="0">
        <tr>
          <td style="border-radius:10px;background-color:#0F172A;">
            <a href="${baseUrl}/masuk" style="display:inline-block;padding:12px 22px;font-size:13.5px;font-weight:600;color:#FFFFFF;text-decoration:none;">
              Masuk ke Akun &rarr;
            </a>
          </td>
        </tr>
      </table>
    `,
  });
}

export function renderWelcomeEmailHtml(input: {
  toName: string;
  assets?: EmailAssetOverrides;
}): string {
  const baseUrl = SITE_URL.replace(/\/$/, "");
  const safeName = escapeHtml(input.toName.split(" ")[0] || "Pejuang NIP");
  const subject = "Selamat Datang di Portal CPNS — Siap Hadapi Seleksi 2026";

  const items = [
    {
      num: "01",
      title: "Simulasi CAT 110 Soal Berwaktu",
      desc: "Latihan SKD & SKB dengan sistem penilaian resmi dan pemeringkatan tie-breaker.",
    },
    {
      num: "02",
      title: "Pencarian Formasi & Edaran Instansi",
      desc: "Cek ribuan formasi CPNS 2026 per jurusan, kuota, dan dokumen pengumuman resmi.",
    },
    {
      num: "03",
      title: "Rapor Analisis & Sertifikat Simulasi",
      desc: "Evaluasi kekuatan tiap subtopik TWK, TIU, dan TKP lengkap dengan sertifikat PNG.",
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
    preheader: "Akun Portal CPNS kamu sudah aktif. Mulai simulasi CAT gratis sekarang.",
    categoryLabel: "Selamat Datang",
    assets: input.assets,
    bodyHtml: `
      <h1 style="margin:0 0 10px;font-size:21px;font-weight:700;letter-spacing:-0.025em;line-height:1.3;color:#0F172A;">
        Halo ${safeName}, akunmu siap digunakan
      </h1>
      <p style="margin:0 0 22px;font-size:14.5px;line-height:1.65;color:#475569;">
        Terima kasih telah bergabung di <strong style="color:#0F172A;">Portal CPNS</strong>. Berikut fitur utama yang bisa langsung kamu pakai untuk persiapan seleksi CPNS 2026:
      </p>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 26px;">
        ${rowsHtml}
      </table>

      <table role="presentation" cellspacing="0" cellpadding="0">
        <tr>
          <td style="border-radius:10px;background-color:#0F172A;">
            <a href="${baseUrl}/tryout" style="display:inline-block;padding:12px 22px;font-size:13.5px;font-weight:600;color:#FFFFFF;text-decoration:none;">
              Mulai Tryout Gratis &rarr;
            </a>
          </td>
          <td style="width:10px;"></td>
          <td style="border-radius:10px;border:1px solid #E2E8F0;background-color:#FFFFFF;">
            <a href="${baseUrl}/cari" style="display:inline-block;padding:11px 18px;font-size:13.5px;font-weight:600;color:#0F172A;text-decoration:none;">
              Cari Formasi
            </a>
          </td>
        </tr>
      </table>
    `,
  });
}

export function renderOrderPendingEmailHtml(input: {
  toName: string;
  orderCode: string;
  productName: string;
  amountIdr: number;
  paymentMethodLabel?: string;
  checkoutUrl?: string;
  expiresAt?: string;
  assets?: EmailAssetOverrides;
}): string {
  const baseUrl = SITE_URL.replace(/\/$/, "");
  const safeName = escapeHtml(input.toName.split(" ")[0] || "Pejuang NIP");
  const formatted = formatIdr(input.amountIdr);
  const payLink = input.checkoutUrl || `${baseUrl}/dashboard?tab=paket`;
  const subject = `Menunggu Pembayaran (${input.orderCode}) — Portal CPNS`;

  const expiresRow = input.expiresAt
    ? `
        <tr>
          <td style="padding:12px 16px;color:#64748B;border-bottom:1px solid #F1F5F9;">Batas Waktu</td>
          <td align="right" style="padding:12px 16px;font-weight:600;color:#B45309;border-bottom:1px solid #F1F5F9;">
            ${escapeHtml(input.expiresAt)}
          </td>
        </tr>`
    : "";

  return wrapEmailLayout({
    title: subject,
    preheader: `Tagihan ${formatted} untuk ${input.productName} menunggu pembayaranmu.`,
    categoryLabel: "Tagihan Menunggu",
    assets: input.assets,
    bodyHtml: `
      <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#B45309;margin-bottom:8px;">
        Menunggu Pembayaran
      </div>
      <h1 style="margin:0 0 10px;font-size:21px;font-weight:700;letter-spacing:-0.025em;line-height:1.3;color:#0F172A;">
        Selesaikan pembayaran paketmu
      </h1>
      <p style="margin:0 0 22px;font-size:14.5px;line-height:1.65;color:#475569;">
        Halo <strong style="color:#0F172A;">${safeName}</strong>, pesanan paket belajarmu sudah tercatat. Selesaikan pembayaran agar akses tryout langsung aktif otomatis.
      </p>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;border:1px solid #E5E7EB;border-radius:12px;overflow:hidden;font-size:13.5px;">
        <tr>
          <td style="padding:12px 16px;color:#64748B;border-bottom:1px solid #F1F5F9;">Kode Tagihan</td>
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
        ${
          input.paymentMethodLabel
            ? `<tr>
          <td style="padding:12px 16px;color:#64748B;border-bottom:1px solid #F1F5F9;">Metode</td>
          <td align="right" style="padding:12px 16px;font-weight:600;color:#0F172A;border-bottom:1px solid #F1F5F9;">
            ${escapeHtml(input.paymentMethodLabel)}
          </td>
        </tr>`
            : ""
        }
        ${expiresRow}
        <tr style="background-color:#FAFAFB;">
          <td style="padding:14px 16px;font-weight:600;color:#0F172A;">Total Tagihan</td>
          <td align="right" style="padding:14px 16px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:16px;font-weight:800;color:#0F172A;">
            ${escapeHtml(formatted)}
          </td>
        </tr>
      </table>

      <table role="presentation" cellspacing="0" cellpadding="0">
        <tr>
          <td style="border-radius:10px;background-color:#0F172A;">
            <a href="${escapeHtml(payLink)}" style="display:inline-block;padding:12px 22px;font-size:13.5px;font-weight:600;color:#FFFFFF;text-decoration:none;">
              Lanjutkan Pembayaran &rarr;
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
  assets?: EmailAssetOverrides;
}): string {
  const baseUrl = SITE_URL.replace(/\/$/, "");
  const formatted = formatIdr(input.amountIdr);
  const subject = `Tiket Tryout Aktif (${input.orderCode}) — Portal CPNS`;

  return wrapEmailLayout({
    title: subject,
    preheader: `Pembayaran ${formatted} untuk ${input.productName} telah diterima dan aktif.`,
    categoryLabel: "Tiket Tryout Aktif",
    assets: input.assets,
    bodyHtml: `
      <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#059669;margin-bottom:8px;">
        Lunas &nbsp;·&nbsp; Tiket Aktif Otomatis
      </div>
      <h1 style="margin:0 0 10px;font-size:21px;font-weight:700;letter-spacing:-0.025em;line-height:1.3;color:#0F172A;">
        Konfirmasi Tiket &amp; Pembayaran
      </h1>
      <p style="margin:0 0 22px;font-size:14.5px;line-height:1.65;color:#475569;">
        Halo <strong style="color:#0F172A;">${escapeHtml(input.toName)}</strong>, pembayaranmu telah diterima. Tiket paket tryout kamu sekarang sudah aktif dan siap dikerjakan.
      </p>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;border:1px solid #E5E7EB;border-radius:12px;overflow:hidden;font-size:13.5px;">
        <tr>
          <td style="padding:12px 16px;color:#64748B;border-bottom:1px solid #F1F5F9;">Kode Transaksi</td>
          <td align="right" style="padding:12px 16px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:700;color:#0F172A;border-bottom:1px solid #F1F5F9;">
            ${escapeHtml(input.orderCode)}
          </td>
        </tr>
        <tr>
          <td style="padding:12px 16px;color:#64748B;border-bottom:1px solid #F1F5F9;">Paket Tryout</td>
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
          <td align="right" style="padding:14px 16px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:16px;font-weight:800;color:#0F172A;">
            ${escapeHtml(formatted)}
          </td>
        </tr>
      </table>

      <table role="presentation" cellspacing="0" cellpadding="0">
        <tr>
          <td style="border-radius:10px;background-color:#0F172A;">
            <a href="${baseUrl}/tryout" style="display:inline-block;padding:12px 22px;font-size:13.5px;font-weight:600;color:#FFFFFF;text-decoration:none;">
              Mulai Tryout Sekarang &rarr;
            </a>
          </td>
          <td style="width:10px;"></td>
          <td style="border-radius:10px;border:1px solid #E2E8F0;background-color:#FFFFFF;">
            <a href="${baseUrl}/dashboard" style="display:inline-block;padding:11px 18px;font-size:13.5px;font-weight:600;color:#0F172A;text-decoration:none;">
              Buka Dashboard
            </a>
          </td>
        </tr>
      </table>
    `,
  });
}

export function renderTryoutResultEmailHtml(input: {
  toName: string;
  attemptId: string;
  packageTitle: string;
  examType: "SKD" | "SKB" | "DRILL";
  scoreTotal: number;
  scoreTwk: number;
  scoreTiu: number;
  scoreTkp: number;
  scoreSkb?: number;
  passedPg: boolean;
  durationSec: number;
  assets?: EmailAssetOverrides;
}): string {
  const baseUrl = SITE_URL.replace(/\/$/, "");
  const safeName = escapeHtml(input.toName.split(" ")[0] || "Pejuang NIP");
  const reportUrl = `${baseUrl}/dashboard/riwayat/${encodeURIComponent(input.attemptId)}`;
  const certUrl = `${reportUrl}?sertifikat=1`;
  const isSkd = input.examType === "SKD";
  const statusColor = input.passedPg ? "#059669" : "#DC2626";
  const statusBg = input.passedPg ? "#ECFDF5" : "#FEF2F2";
  const statusLabel = input.passedPg ? "Lolos Passing Grade" : "Belum Lolos PG";

  const subtestCards = isSkd
    ? `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;">
        <tr>
          <td width="32%" style="background-color:#FAFAFB;border:1px solid #E5E7EB;border-radius:10px;padding:14px 12px;text-align:center;">
            <div style="font-size:11px;font-weight:700;letter-spacing:0.06em;color:#64748B;">TWK</div>
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:22px;font-weight:800;color:#0F172A;margin:4px 0 2px;">${input.scoreTwk}</div>
            <div style="font-size:11px;font-weight:600;color:${input.scoreTwk >= 65 ? "#059669" : "#64748B"};">PG 65</div>
          </td>
          <td width="2%"></td>
          <td width="32%" style="background-color:#FAFAFB;border:1px solid #E5E7EB;border-radius:10px;padding:14px 12px;text-align:center;">
            <div style="font-size:11px;font-weight:700;letter-spacing:0.06em;color:#64748B;">TIU</div>
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:22px;font-weight:800;color:#0F172A;margin:4px 0 2px;">${input.scoreTiu}</div>
            <div style="font-size:11px;font-weight:600;color:${input.scoreTiu >= 80 ? "#059669" : "#64748B"};">PG 80</div>
          </td>
          <td width="2%"></td>
          <td width="32%" style="background-color:#FAFAFB;border:1px solid #E5E7EB;border-radius:10px;padding:14px 12px;text-align:center;">
            <div style="font-size:11px;font-weight:700;letter-spacing:0.06em;color:#64748B;">TKP</div>
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:22px;font-weight:800;color:#0F172A;margin:4px 0 2px;">${input.scoreTkp}</div>
            <div style="font-size:11px;font-weight:600;color:${input.scoreTkp >= 166 ? "#059669" : "#64748B"};">PG 166</div>
          </td>
        </tr>
      </table>`
    : `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;border:1px solid #E5E7EB;border-radius:12px;font-size:13.5px;">
        <tr>
          <td style="padding:12px 16px;color:#64748B;">Skor SKB</td>
          <td align="right" style="padding:12px 16px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:800;color:#0F172A;">${input.scoreSkb ?? input.scoreTotal}</td>
        </tr>
      </table>`;

  return wrapEmailLayout({
    title: `Rapor Tryout (${input.scoreTotal}) — ${input.packageTitle}`,
    preheader: `Skor tryout kamu ${input.scoreTotal} (${statusLabel}). Review pembahasan & unduh sertifikat sekarang.`,
    categoryLabel: "Rapor Tryout CAT",
    assets: input.assets,
    bodyHtml: `
      <div style="margin-bottom:10px;">
        <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:${statusBg};font-size:11px;font-weight:700;color:${statusColor};">
          ${statusLabel}
        </span>
      </div>
      <h1 style="margin:0 0 8px;font-size:21px;font-weight:700;letter-spacing:-0.025em;line-height:1.3;color:#0F172A;">
        Hasil Simulasimu Sudah Siap
      </h1>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
        Halo <strong style="color:#0F172A;">${safeName}</strong>, berikut ringkasan skor dari sesi <strong style="color:#0F172A;">${escapeHtml(input.packageTitle)}</strong>.
      </p>

      <!-- Kartu Skor Total -->
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 14px;border:1px solid #E5E7EB;border-radius:12px;overflow:hidden;">
        <tr>
          <td style="padding:18px 20px;background-color:#FFFFFF;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td valign="middle">
                  <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#64748B;">Skor Total</div>
                  <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:32px;font-weight:800;letter-spacing:-0.03em;color:#0F172A;line-height:1.15;margin-top:2px;">
                    ${input.scoreTotal}
                  </div>
                </td>
                <td align="right" valign="middle">
                  <div style="font-size:11px;font-weight:600;color:#64748B;">Durasi Pengerjaan</div>
                  <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:14px;font-weight:700;color:#0F172A;margin-top:3px;">
                    ${formatDurationId(input.durationSec)}
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>

      ${subtestCards}

      <table role="presentation" cellspacing="0" cellpadding="0">
        <tr>
          <td style="border-radius:10px;background-color:#0F172A;">
            <a href="${reportUrl}" style="display:inline-block;padding:12px 20px;font-size:13.5px;font-weight:600;color:#FFFFFF;text-decoration:none;">
              Lihat Hasil &amp; Review &rarr;
            </a>
          </td>
          <td style="width:10px;"></td>
          <td style="border-radius:10px;border:1px solid #E2E8F0;background-color:#FFFFFF;">
            <a href="${certUrl}" style="display:inline-block;padding:11px 18px;font-size:13.5px;font-weight:600;color:#0F172A;text-decoration:none;">
              Download Sertifikat
            </a>
          </td>
        </tr>
      </table>
    `,
  });
}

export function renderEmailPreviewById(
  templateId: EmailTemplateId,
  assets?: EmailAssetOverrides,
): { subject: string; html: string; label: string; hasHeroBanner: boolean } {
  switch (templateId) {
    case "otp_verify":
      return {
        label: "OTP Verifikasi / Reset",
        subject: "482910 — Kode Verifikasi Akun Portal CPNS",
        hasHeroBanner: false,
        html: renderOtpEmailHtml({
          code: "482910",
          purpose: "VERIFY_EMAIL",
          validMinutes: 10,
          assets,
        }),
      };
    case "password_changed":
      return {
        label: "Keamanan Akun (Password)",
        subject: "Password Akun Portal CPNS Berhasil Diperbarui",
        hasHeroBanner: true,
        html: renderPasswordChangedEmailHtml({
          toName: "Nadia Putri",
          method: "change",
          changedAtLabel: "15 Des 2026, 14.30 WIB",
          assets,
        }),
      };
    case "welcome":
      return {
        label: "Selamat Datang",
        subject: "Selamat Datang di Portal CPNS — Siap Hadapi Seleksi 2026",
        hasHeroBanner: true,
        html: renderWelcomeEmailHtml({ toName: "Nadia Putri", assets }),
      };
    case "order_pending":
      return {
        label: "Pembayaran Menunggu",
        subject: "Menunggu Pembayaran (INV-2612-8841) — Portal CPNS",
        hasHeroBanner: true,
        html: renderOrderPendingEmailHtml({
          toName: "Nadia Putri",
          orderCode: "INV-2612-8841",
          productName: "Paket Pejuang NIP — 10x Tryout CAT SKD",
          amountIdr: 49000,
          paymentMethodLabel: "QRIS Otomatis",
          expiresAt: "15 Des 2026, 16.30 WIB",
          assets,
        }),
      };
    case "order_paid":
      return {
        label: "Konfirmasi Tiket Tryout",
        subject: "Tiket Tryout Aktif (INV-2612-8841) — Portal CPNS",
        hasHeroBanner: true,
        html: renderOrderPaidEmailHtml({
          toName: "Nadia Putri",
          orderCode: "INV-2612-8841",
          productName: "Paket Pejuang NIP — 10x Tryout CAT SKD",
          amountIdr: 49000,
          assets,
        }),
      };
    case "tryout_result":
      return {
        label: "Rapor Hasil Tryout",
        subject: "Rapor Tryout (412) — Tryout Nasional SKD 2026 #1",
        hasHeroBanner: true,
        html: renderTryoutResultEmailHtml({
          toName: "Nadia Putri",
          attemptId: "att-demo-preview",
          packageTitle: "Tryout Nasional SKD 2026 #1",
          examType: "SKD",
          scoreTotal: 412,
          scoreTwk: 105,
          scoreTiu: 125,
          scoreTkp: 182,
          passedPg: true,
          durationSec: 4920,
          assets,
        }),
      };
  }
}

export type SendResult = {
  ok: boolean;
  error?: string;
  /** Kode HTTP dari Brevo saat permintaan ditolak. */
  status?: number;
  /** Koneksi putus setelah permintaan dikirim: email mungkin sudah diterima Brevo. */
  uncertain?: boolean;
};

const BREVO_TIMEOUT_MS = 15_000;

export async function sendBrevoEmail(input: {
  toEmail: string;
  toName?: string;
  subject: string;
  htmlContent: string;
  textContent: string;
}): Promise<SendResult> {
  const result = await deliver(input);
  await logEmail(input.toEmail, input.subject, result.ok, result.error);
  return result;
}

async function deliver(input: {
  toEmail: string;
  toName?: string;
  subject: string;
  htmlContent: string;
  textContent: string;
}): Promise<SendResult> {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  if (!apiKey) {
    return { ok: false, error: "BREVO_API_KEY belum dikonfigurasi." };
  }

  try {
    const res = await fetch(BREVO_ENDPOINT, {
      method: "POST",
      signal: AbortSignal.timeout(BREVO_TIMEOUT_MS),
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
      return { ok: false, error: `Gagal mengirim email (${res.status}).`, status: res.status };
    }
    return { ok: true };
  } catch (err) {
    console.error("[Brevo] Network error:", err);
    return { ok: false, error: "Gagal terhubung ke server email.", uncertain: true };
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
    ? "Kami menerima permintaan untuk mengatur ulang password akun Portal CPNS kamu. Gunakan kode verifikasi 6 digit berikut:"
    : "Masukkan kode verifikasi 6 digit berikut untuk mengaktifkan akun Portal CPNS kamu:";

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

export async function sendPasswordChangedEmail(input: {
  toEmail: string;
  toName: string;
  method: "change" | "reset";
}): Promise<void> {
  if (!isEmailConfigured()) return;
  const baseUrl = SITE_URL.replace(/\/$/, "");
  const subject = "Password Akun Portal CPNS Berhasil Diperbarui";
  const html = renderPasswordChangedEmailHtml({
    toName: input.toName,
    method: input.method,
  });
  const text = `Halo ${input.toName},\n\nPassword akun Portal CPNS kamu baru saja diperbarui. Semua sesi di perangkat lain telah dikeluarkan.\nJika bukan kamu, segera reset password di ${baseUrl}/lupa-password atau hubungi halo@portalcpns.com.`;

  await sendBrevoEmail({
    toEmail: input.toEmail,
    toName: input.toName,
    subject,
    htmlContent: html,
    textContent: text,
  }).catch(() => {});
}

export async function sendWelcomeEmail(input: { toEmail: string; toName: string }): Promise<void> {
  if (!isEmailConfigured()) return;
  const baseUrl = SITE_URL.replace(/\/$/, "");
  const subject = "Selamat Datang di Portal CPNS — Siap Hadapi Seleksi 2026";
  const html = renderWelcomeEmailHtml({ toName: input.toName });
  const text = `Halo ${input.toName}!\n\nAkun Portal CPNS kamu sudah aktif.\nMulai tryout gratis: ${baseUrl}/tryout\nCari formasi CPNS 2026: ${baseUrl}/cari\n\n— Portal CPNS`;

  await sendBrevoEmail({
    toEmail: input.toEmail,
    toName: input.toName,
    subject,
    htmlContent: html,
    textContent: text,
  }).catch(() => {});
}

export async function sendOrderPendingEmail(input: {
  toEmail: string;
  toName: string;
  orderCode: string;
  productName: string;
  amountIdr: number;
  paymentMethodLabel?: string;
  checkoutUrl?: string;
  expiresAt?: string;
}): Promise<void> {
  if (!isEmailConfigured()) return;
  const baseUrl = SITE_URL.replace(/\/$/, "");
  const formatted = formatIdr(input.amountIdr);
  const subject = `Menunggu Pembayaran (${input.orderCode}) — Portal CPNS`;
  const html = renderOrderPendingEmailHtml(input);
  const text = `Menunggu Pembayaran (${input.orderCode})\nPaket: ${input.productName}\nTotal: ${formatted}\nLanjutkan pembayaran di ${input.checkoutUrl || `${baseUrl}/dashboard?tab=paket`}`;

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
  const formatted = formatIdr(input.amountIdr);
  const subject = `Tiket Tryout Aktif (${input.orderCode}) — Portal CPNS`;
  const html = renderOrderPaidEmailHtml({
    toName: input.toName,
    orderCode: input.orderCode,
    productName: input.productName,
    amountIdr: input.amountIdr,
  });
  const text = `Konfirmasi Tiket & Pembayaran (${input.orderCode})\nPaket: ${input.productName}\nTotal: ${formatted}\nMulai tryout di ${baseUrl}/tryout`;

  await sendBrevoEmail({
    toEmail: input.toEmail,
    toName: input.toName,
    subject,
    htmlContent: html,
    textContent: text,
  }).catch(() => {});
}

export async function sendTryoutResultEmail(input: {
  toEmail: string;
  toName: string;
  attemptId: string;
  packageTitle: string;
  examType: "SKD" | "SKB" | "DRILL";
  scoreTotal: number;
  scoreTwk: number;
  scoreTiu: number;
  scoreTkp: number;
  scoreSkb?: number;
  passedPg: boolean;
  durationSec: number;
}): Promise<void> {
  if (!isEmailConfigured()) return;
  const baseUrl = SITE_URL.replace(/\/$/, "");
  const reportUrl = `${baseUrl}/dashboard/riwayat/${encodeURIComponent(input.attemptId)}`;
  const subject = `Rapor Tryout (${input.scoreTotal}) — ${input.packageTitle}`;
  const html = renderTryoutResultEmailHtml(input);
  const text = `Rapor Tryout ${input.packageTitle}\nSkor Total: ${input.scoreTotal} (${input.passedPg ? "Lolos PG" : "Belum Lolos PG"})\nTWK: ${input.scoreTwk} | TIU: ${input.scoreTiu} | TKP: ${input.scoreTkp}\nLihat hasil & download sertifikat: ${reportUrl}`;

  await sendBrevoEmail({
    toEmail: input.toEmail,
    toName: input.toName,
    subject,
    htmlContent: html,
    textContent: text,
  }).catch(() => {});
}

/** Sisa jatah kirim menurut Brevo. Null bila tidak bisa dibaca. */
export async function brevoCredits(): Promise<number | null> {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  if (!apiKey) return null;
  try {
    const res = await fetch("https://api.brevo.com/v3/account", { headers: { "api-key": apiKey, accept: "application/json" }, signal: AbortSignal.timeout(5_000) });
    if (!res.ok) return null;
    const { plan } = (await res.json()) as { plan?: { type: string; credits: number }[] };
    const credits = plan?.find((p) => p.type !== "sms")?.credits;
    return typeof credits === "number" ? Math.max(0, Math.floor(credits)) : null;
  } catch {
    return null;
  }
}
