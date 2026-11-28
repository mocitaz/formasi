"use client";

import { useState } from "react";
import { Check, Copy, Download, Image as ImageIcon, X } from "lucide-react";

type Props = {
  formasiId: string;
  jabatan: string;
  instansi: string;
  kuota: number;
  gaji: string | null;
  lokasi: string;
};

export function ShareCardButton({ formasiId, jabatan, instansi, kuota, gaji, lokasi }: Props) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const imgUrl = `/formasi/${formasiId}/opengraph-image`;

  const copySummary = async () => {
    const lines = [
      `Formasi CASN 2026: ${jabatan}`,
      `Instansi: ${instansi}`,
      `Kuota: ${kuota.toLocaleString("id-ID")} · Lokasi: ${lokasi}`,
      gaji ? `Penghasilan: ${gaji}/bulan` : null,
      `Detail formasi: ${window.location.href}`,
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* abaikan */
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-medium text-ink transition-colors hover:border-ink/40"
      >
        <ImageIcon aria-hidden className="size-4" />
        <span>Kartu</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Bagikan kartu ringkasan">
          <button type="button" aria-label="Tutup" className="absolute inset-0 bg-ink/40 animate-fade" onClick={() => setOpen(false)} />
          <div className="relative z-10 w-full max-w-2xl rounded-xl border border-line bg-white p-5 shadow-xl animate-fade">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-ink">Kartu ringkasan formasi</h2>
                <p className="text-xs text-muted">Siap diunduh (PNG 1200×630) untuk dibagikan ke WhatsApp, X, atau Telegram.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="rounded-md p-1 text-muted hover:bg-surface hover:text-ink" aria-label="Tutup">
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-lg border border-line bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imgUrl} alt={`Kartu ringkasan ${jabatan}`} className="aspect-[1200/630] w-full object-cover" />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={copySummary}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink hover:border-ink/40"
              >
                {copied ? <Check aria-hidden className="size-4 text-success" /> : <Copy aria-hidden className="size-4" />}
                {copied ? "Ringkasan tersalin" : "Salin teks ringkas"}
              </button>
              <a
                href={imgUrl}
                download={`formasi-${formasiId.slice(0, 8)}.png`}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#B91C1C] px-4 text-sm font-medium text-white hover:bg-[#991B1B]"
              >
                <Download aria-hidden className="size-4" />
                Unduh gambar (PNG)
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
