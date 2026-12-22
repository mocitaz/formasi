import type { Formasi } from "@/lib/types";
import type { InstansiCompareStat, RationalVerdict } from "@/lib/pdf/formasi/analysis";
import { buildBandingkanPdfHtml } from "@/lib/pdf/formasi/comparison";
import { buildTersimpanPdfHtml } from "@/lib/pdf/formasi/saved";

export { type InstansiCompareStat, type RationalVerdict, rasioTier, extractToeflSummary, computeRationalVerdict } from "@/lib/pdf/formasi/analysis";
export { buildBandingkanPdfHtml } from "@/lib/pdf/formasi/comparison";
export { buildTersimpanPdfHtml } from "@/lib/pdf/formasi/saved";

function openPrintIframe(html: string) {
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

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1500);
    }
  };

  const imgs = Array.from(doc.images);
  if (imgs.length === 0) {
    window.setTimeout(triggerPrint, 120);
  } else {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.setTimeout(triggerPrint, 120);
    };
    let remaining = imgs.length;
    for (const img of imgs) {
      if (img.complete) {
        remaining -= 1;
      } else {
        img.addEventListener("load", () => {
          remaining -= 1;
          if (remaining <= 0) finish();
        });
        img.addEventListener("error", () => {
          remaining -= 1;
          if (remaining <= 0) finish();
        });
      }
    }
    if (remaining <= 0) finish();
    else window.setTimeout(finish, 1200);
  }
}

export function exportBandingkanPdf(params: {
  items: Formasi[];
  stats: Record<string, InstansiCompareStat>;
  verdict: RationalVerdict | null;
  pelamarUpdatedLabel: string | null;
}) {
  if (!params.items.length || typeof window === "undefined") return;
  const html = buildBandingkanPdfHtml({ ...params, origin: window.location.origin });
  openPrintIframe(html);
}

export function exportTersimpanPdf(params: {
  items: Formasi[];
  stats: Record<string, InstansiCompareStat>;
  metaMap?: Record<string, { pinned?: boolean; note?: string }>;
  pelamarUpdatedLabel: string | null;
}) {
  if (!params.items.length || typeof window === "undefined") return;
  const html = buildTersimpanPdfHtml({ ...params, origin: window.location.origin });
  openPrintIframe(html);
}
