import type { TryoutPdfParams } from "@/lib/pdf/tryout/shared";
import { buildSertifikatPdfHtml } from "@/lib/pdf/tryout/certificate";
import { buildRaporTryoutPdfHtml } from "@/lib/pdf/tryout/report";

export type { SubTopicRow, TryoutPdfParams } from "@/lib/pdf/tryout/shared";
export { buildSertifikatPdfHtml } from "@/lib/pdf/tryout/certificate";
export { buildRaporTryoutPdfHtml } from "@/lib/pdf/tryout/report";

function printHtmlViaIframe(html: string) {
  if (typeof window === "undefined") return;
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();

  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1500);
    }
  }, 120);
}

export function exportSertifikatPdf(p: TryoutPdfParams) {
  printHtmlViaIframe(buildSertifikatPdfHtml(p));
}

export function exportRaporTryoutPdf(p: TryoutPdfParams) {
  printHtmlViaIframe(buildRaporTryoutPdfHtml(p));
}
