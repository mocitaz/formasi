import { useState } from "react";
import { FileDown } from "lucide-react";
import { SECONDARY } from "./FormasiActions";

export function PdfButton({ download }: { download: () => Promise<void> }) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  return (
    <button type="button" disabled={state === "busy"} className={SECONDARY}
      onClick={() => {
        setState("busy");
        download().then(() => setState("idle"), () => setState("failed"));
      }}>
      <FileDown aria-hidden className="size-3.5" />
      <span aria-live="polite">{state === "busy" ? "Menyiapkan…" : state === "failed" ? "Gagal, coba lagi" : "Unduh PDF"}</span>
    </button>
  );
}
