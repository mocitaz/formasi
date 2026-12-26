"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Copy, X } from "lucide-react";
import { copyText } from "@/lib/copy-text";

const VOUCHER_CODE = "WELCOME30";
const WELCOME_PROMO_COOKIE = "formasi_welcome_promo";

function consumeLoginPromoFlag(): boolean {
  if (typeof document === "undefined") return false;
  const hasFlag = document.cookie
    .split(";")
    .some((part) => part.trim() === `${WELCOME_PROMO_COOKIE}=1`);
  if (!hasFlag) return false;
  document.cookie = `${WELCOME_PROMO_COOKIE}=; Max-Age=0; path=/; SameSite=Lax`;
  return true;
}

/**
 * Popup interaktif promo WELCOME30 (diskon 30% semua paket).
 * Tampil setiap kali login bagi user gratis yang belum pernah membeli paket, selama vouchernya masih berlaku (dicek di server).
 * Satu kanvas putih menyatu tanpa pembatas warna; foto KORPRI menyatu mulus di kanan.
 */
export function WelcomeVoucherPopup({ eligible }: { eligible: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<"ok" | "gagal" | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!eligible) {
      consumeLoginPromoFlag();
      return;
    }
    if (consumeLoginPromoFlag()) {
      setOpen(true);
    }
  }, [eligible]);

  useEffect(() => {
    const el = dialog.current;
    if (!open || !el) return;
    // showModal mengunci fokus di dalam popup; halaman di belakangnya ikut dikunci supaya tidak tergulir
    el.showModal();
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = overflow;
      el.close();
    };
  }, [open]);

  if (!open) return null;

  const copyCode = async () => {
    setCopied((await copyText(VOUCHER_CODE)) ? "ok" : "gagal");
    window.setTimeout(() => setCopied(null), 2000);
  };

  const handleClaim = () => {
    void copyCode();
    setOpen(false);
    router.push("/paket");
  };

  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        setOpen(false);
      }}
      aria-label="Promo Diskon 30% Semua Paket — Kode Voucher WELCOME30"
      onClick={() => setOpen(false)}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-[2px] backdrop:bg-transparent open:flex print:hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative m-auto w-full max-w-[368px] overflow-hidden rounded-[24px] bg-white shadow-[0_30px_80px_-20px_rgba(15,23,42,0.45)] ring-1 ring-slate-200/90 sm:max-w-[616px]"
      >
        {/* Tombol Tutup */}
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Tutup promo"
          className="absolute right-4 top-4 z-30 inline-flex size-8 items-center justify-center rounded-full bg-white text-slate-500 ring-1 ring-slate-200/80 transition-colors hover:bg-slate-100 hover:text-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
        >
          <X className="size-4" />
        </button>

        {/* Satu Kanvas Putih Menyatu */}
        <div className="relative px-5 pb-5 pt-5 sm:px-8 sm:pb-7 sm:pt-7">
          {/* Brand */}
          <div className="relative z-20 flex items-center gap-2">
            <span aria-hidden className="grid grid-cols-3 gap-[2.5px]">
              {Array.from({ length: 9 }).map((_, idx) => (
                <span
                  key={idx}
                  className={`size-[4.5px] rounded-full ${
                    idx === 8 ? "bg-[#C81E1E]" : "bg-slate-500"
                  }`}
                />
              ))}
            </span>
            <span className="text-[13px] font-extrabold tracking-tight text-slate-900">
              Portal CPNS
            </span>
          </div>

          {/* Hero Copy (+ Portrait Mobile di kanan) */}
          <div className="relative mt-4 sm:mt-5 sm:max-w-[330px]">
            <div className="relative z-20 pr-[126px] sm:pr-0">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-900 sm:text-[11px]">
                Khusus Pembelian Pertama
              </div>

              <h2 className="mt-2.5 text-[27px] font-extrabold leading-[1.04] tracking-[-0.038em] text-slate-950 sm:text-[36px]">
                Diskon <span className="text-[#C81E1E]">30%</span>
                <br />
                Semua Paket.
              </h2>

              <p className="mt-2.5 hidden text-[13.5px] font-medium leading-[1.52] text-slate-600 sm:block">
                Gunakan kode voucher saat checkout untuk hemat di{" "}
                <strong className="font-bold text-slate-900">seluruh paket</strong>.
              </p>
            </div>

            {/* Portrait Mobile: menyatu di kanvas putih tanpa pembatas */}
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-2 -right-4 z-10 w-[150px] mix-blend-multiply sm:hidden"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/promo/welcome30-person.webp"
                alt=""
                width={520}
                height={650}
                className="block h-auto w-full select-none object-contain"
                style={{
                  WebkitMaskImage:
                    "linear-gradient(to bottom, #000 0%, #000 72%, transparent 100%)",
                  maskImage:
                    "linear-gradient(to bottom, #000 0%, #000 72%, transparent 100%)",
                }}
              />
            </div>
          </div>

          {/* Subjudul Mobile: lebar penuh, rapi 2 baris */}
          <p className="relative z-20 mt-3 text-[13px] font-medium leading-[1.5] text-slate-600 sm:hidden">
            Gunakan kode voucher saat checkout untuk hemat di{" "}
            <strong className="font-bold text-slate-900">seluruh paket</strong>.
          </p>

          {/* Voucher Bar & CTA */}
          <div className="relative z-20 mt-4 sm:mt-5 sm:max-w-[330px]">
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/75 px-4 py-3.5">
              <div className="flex items-center justify-between text-[10.5px] font-bold">
                <span className="uppercase tracking-[0.1em] text-slate-500">
                  Kode Voucher
                </span>
                <span className="text-slate-900">1× klaim per akun</span>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="select-all font-mono text-[24px] font-extrabold leading-none tracking-[0.08em] text-slate-950 sm:text-[26px]">
                  {VOUCHER_CODE}
                </span>

                <button
                  type="button"
                  onClick={() => void copyCode()}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-bold shadow-xs ring-1 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                    copied === "ok"
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                      : "bg-white text-slate-900 ring-slate-200/90 hover:bg-slate-100"
                  }`}
                >
                  {copied === "ok" ? (
                    <>
                      <Check className="size-3.5" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" />
                      <span aria-live="polite">{copied ? "Gagal disalin" : "Salin"}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClaim}
              className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#B91C1C] px-4 text-[13.5px] font-bold text-white shadow-[0_12px_24px_-12px_rgba(185,28,28,0.55)] transition-all hover:bg-[#991B1B] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] focus-visible:ring-offset-2 sm:h-12 sm:text-[14px]"
            >
              <span>Salin Kode &amp; Pilih Paket</span>
              <ArrowRight className="size-4" />
            </button>

            <p className="mt-3 text-center text-[11px] font-medium text-slate-400 sm:text-left">
              <strong className="font-bold text-slate-700">#WaktunyaCPNS</strong> · Berlaku untuk semua paket belajar
            </p>
          </div>

          {/* Portrait Desktop: besar, proporsional, menyatu mulus di kanvas putih tanpa garis pemisah */}
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-2 -right-5 z-10 hidden w-[308px] mix-blend-multiply sm:block"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/promo/welcome30-person.webp"
              alt="Peserta ASN berbatik KORPRI"
              width={520}
              height={650}
              className="block h-auto w-full select-none object-contain"
            />
          </div>
        </div>
      </div>
    </dialog>
  );
}
