import { useEffect, useRef, useState } from "react";

const PRESETS = ["Salah ketik atau ejaan", "Rumus atau gambar tidak jelas", "Kunci jawaban perlu dicek ulang", "Pembahasan kurang jelas"];

/** Laporan kendala soal ke tim editor. */
export function ReportQuestionDialog({ questionId, number, onClose }: { questionId: string; number: number; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);

  async function send() {
    setState("busy");
    setError(null);
    try {
      const res = await fetch("/api/tryout/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, reason: reason.trim() }),
      });
      if (res.ok) return setState("sent");
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Laporan gagal dikirim. Coba lagi.");
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    }
    setState("idle");
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="lapor-soal"
      onClick={(e) => { if (e.target === e.currentTarget && state !== "busy") dialog.current?.close(); }}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl bg-white p-0 text-slate-900 backdrop:bg-slate-900/40">
      <div className="p-6">
        <h2 id="lapor-soal" className="text-[16px] font-semibold tracking-tight">{state === "sent" ? "Laporan terkirim" : `Laporkan soal ${number}`}</h2>
        {state === "sent" ? (
          <>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-600">Terima kasih. Tim editor akan memeriksa soal ini.</p>
            <button type="button" onClick={() => dialog.current?.close()} className="mt-5 h-11 w-full rounded-full bg-maroon-600 text-[14px] font-semibold text-white hover:bg-maroon-700">Tutup</button>
          </>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap gap-2">
              {PRESETS.map((preset) => (
                <button key={preset} type="button" aria-pressed={reason === preset} onClick={() => setReason(preset)}
                  className={`min-h-9 rounded-full border px-3 text-[12.5px] ${reason === preset ? "border-maroon-600 text-maroon-700" : "border-slate-200 text-slate-600 hover:border-slate-400"}`}>
                  {preset}
                </button>
              ))}
            </div>
            <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Kendala soal" placeholder="Tulis kendalanya"
              className="mt-3 w-full rounded-xl border border-slate-200 p-3 text-base focus:border-maroon-600 focus:outline-none sm:text-[13.5px]" />
            {error && <p role="alert" className="mt-2 text-[13px] text-maroon-700">{error}</p>}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" disabled={state === "busy"} onClick={() => dialog.current?.close()} className="h-11 rounded-full border border-slate-300 text-[14px] font-semibold hover:bg-slate-50 disabled:opacity-60">Batal</button>
              <button type="button" disabled={state === "busy" || reason.trim().length < 5} onClick={() => void send()} className="h-11 rounded-full bg-maroon-600 text-[14px] font-semibold text-white hover:bg-maroon-700 disabled:opacity-50">
                {state === "busy" ? "Mengirim…" : "Kirim"}
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
