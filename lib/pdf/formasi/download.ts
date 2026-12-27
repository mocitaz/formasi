import { buildPdf } from "@/lib/tryout/documents/pdf";
import { A4, loadFonts, measurer, qrMatrix } from "@/lib/tryout/documents/render";
import { compareDocument, savedDocument, type CompareInput, type SavedInput } from "./document";

type Job = { kind: "tersimpan"; input: Omit<SavedInput, "date"> } | { kind: "bandingkan"; input: Omit<CompareInput, "date"> };

/** Membuat PDF di browser lalu langsung mengunduhnya. */
export async function downloadFormasiPdf(job: Job) {
  const [fonts, qr] = await Promise.all([loadFonts(), qrMatrix()]);
  const measure = measurer();
  const date = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
  const pages = job.kind === "tersimpan" ? savedDocument({ ...job.input, date }, measure, qr) : compareDocument({ ...job.input, date }, measure, qr);
  const title = job.kind === "tersimpan" ? "Formasi Tersimpan - Portal CPNS" : "Perbandingan Formasi - Portal CPNS";
  const url = URL.createObjectURL(new Blob([buildPdf({ pages, size: A4, title, fonts, measure })], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${title}.pdf`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
