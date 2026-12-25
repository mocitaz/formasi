import { sendBrevoEmail } from "./brevo";

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function sendReportReply(toEmail: string, message: string) {
  const intro = "Terima kasih sudah melaporkan soal di Portal CPNS. Ini tanggapan dari tim kami:";
  return sendBrevoEmail({
    toEmail,
    subject: "Tanggapan atas laporan soalmu — Portal CPNS",
    htmlContent: `<p>${intro}</p><p style="white-space:pre-line">${escape(message)}</p>`,
    textContent: `${intro}\n\n${message}`,
  });
}
