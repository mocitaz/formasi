import { useEffect, useRef } from "react";
import { Ban, Camera, MonitorX } from "lucide-react";
import type { ViolationKind } from "@/components/exam/violations";

const COPY: Record<ViolationKind, { icon: typeof Ban; title: string; body: string }> = {
  leave: { icon: MonitorX, title: "Kamu keluar dari layar ujian", body: "Jangan membuka tab, jendela, atau aplikasi lain sampai ujian selesai." },
  screenshot: { icon: Camera, title: "Tangkapan layar terdeteksi", body: "Soal ujian tidak boleh difoto, direkam, atau dibagikan." },
  copy: { icon: Ban, title: "Soal tidak boleh disalin", body: "Menyalin, menyimpan, dan mencetak soal dimatikan selama ujian." },
};

/** Peringatan di tengah layar. Soal tertutup sampai peserta menekan tombolnya. */
export function ViolationNotice({ kind, count, onClose }: { kind: ViolationKind; count: number; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    if (!el || el.open) return;
    // Safari di bawah 15.4 belum mengenal showModal
    if (typeof el.showModal === "function") el.showModal();
    else el.setAttribute("open", "");
  }, []);
  const { icon: Icon, title, body } = COPY[kind];
  return (
    <dialog ref={dialog} role="alertdialog" aria-labelledby="pelanggaran-judul" aria-describedby="pelanggaran-isi" onClose={onClose}
      className="m-auto w-[min(23rem,calc(100%-2.5rem))] rounded-3xl bg-white p-7 text-center text-ink shadow-2xl backdrop:bg-white/70 backdrop:backdrop-blur-xl motion-safe:animate-[exam-rise_.25s_ease-out]">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-maroon-50 text-maroon-700"><Icon aria-hidden className="size-6" /></span>
      <h2 id="pelanggaran-judul" className="mt-4 text-[18px] leading-snug font-semibold tracking-tight">{title}</h2>
      <p id="pelanggaran-isi" className="mt-2 text-[13.5px] leading-relaxed text-slate-500">{body}</p>
      <p className="mt-5 text-[13.5px] font-semibold text-maroon-700 tabular-nums">Pelanggaran ke-{count}</p>
      <button type="button" autoFocus onClick={onClose}
        className="mt-3 h-11 w-full rounded-full bg-maroon-600 text-[14px] font-semibold text-white hover:bg-maroon-700">
        Lanjutkan ujian
      </button>
      <p className="mt-3 text-[12px] text-slate-500">Waktu ujian tetap berjalan.</p>
    </dialog>
  );
}
