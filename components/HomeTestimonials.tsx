"use client";

import { useRef } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";

type TestimonialCard = {
  id: string;
  name: string;
  role: string;
  quote: string;
  variant: "amber" | "photo" | "cobalt" | "obsidian";
  photo?: string;
};

const TESTIMONIALS: TestimonialCard[] = [
  {
    id: "raka",
    name: "Raka Pratama",
    role: "PELAMAR S-1 AKUNTANSI · BANDUNG",
    quote:
      "Enak banget nyari formasi di sini, jurusan S-1 Akuntansi langsung kebaca rapi per instansi tanpa harus buka puluhan PDF satu-satu. Hemat waktu banget pas lagi mepet daftar.",
    variant: "amber",
  },
  {
    id: "nadia",
    name: "Nadia Kusuma",
    role: "APARATUR SIPIL NEGARA · SURABAYA",
    quote:
      "Pas adik mau daftar sempat bingung bedain syarat tiap kementerian. Di sini rangkuman 23 edaran sama batas usianya udah dirapikan, jadi lebih tenang sebelum klik submit.",
    variant: "photo",
    photo: "/testimonials/t1-asn.webp",
  },
  {
    id: "dimas",
    name: "Dimas Wibowo",
    role: "PELAMAR D-III STATISTIKA · YOGYAKARTA",
    quote:
      "Fitur statistik pelamar sama kurva tren peringkatnya kepake banget. Bisa lihat rasio persaingan tiap instansi dari tanggal ke tanggal sebelum mutusin daftar, nggak asal tebak lagi.",
    variant: "cobalt",
  },
  {
    id: "aulia",
    name: "Aulia Rahma",
    role: "PELAMAR S-1 INFORMATIKA · JAKARTA",
    quote:
      "Kalau lagi ragu soal syarat dokumen atau akreditasi prodi, tinggal tanya di chat langsung diarahkan ke informasi resminya. Tampilannya juga ringan dan nggak bikin pusing.",
    variant: "photo",
    photo: "/testimonials/t2-casual-woman.webp",
  },
  {
    id: "fajar",
    name: "Fajar Nugroho",
    role: "PELAMAR SLTA · SEMARANG",
    quote:
      "Baru nyoba tryout SKD gratisnya yang 110 soal, tampilannya mirip CAT beneran dan langsung kelihatan subtes mana yang masih kurang. Nggak ribet harus share ke grup dulu.",
    variant: "obsidian",
  },
  {
    id: "bagas",
    name: "Bagas Mahendra",
    role: "PELAMAR S-1 HUKUM · MEDAN",
    quote:
      "Biasanya cuma sempat latihan 10–15 menit sepulang kerja. Mini-drill harian sama buku salahnya ngebantu banget biar nggak ngulangin salah yang sama pas simulasi penuh.",
    variant: "photo",
    photo: "/testimonials/t3-casual-man.webp",
  },
];

export function HomeTestimonials() {
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const slide = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 350, behavior: "smooth" });
  };

  return (
    <section aria-label="Testimoni pengguna Portal CPNS">
      {/* Header Editorial Dua Tone */}
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-[28px] font-medium leading-[1.12] tracking-[-0.03em] sm:text-[36px] lg:text-[42px]">
            <span className="block text-ink/35">Cerita Mereka yang</span>
            <span className="block text-ink">Bersiap di CPNS 2026</span>
          </h2>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <p className="text-[13px] text-muted sm:text-right">
            Cerita singkat pengguna Portal CPNS.
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => slide(-1)}
              aria-label="Geser testimoni ke kiri"
              className="inline-flex size-9 items-center justify-center rounded-full border border-slate-200 bg-white text-ink transition-colors hover:border-ink/40 hover:bg-slate-50"
            >
              <ArrowLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => slide(1)}
              aria-label="Geser testimoni ke kanan"
              className="inline-flex size-9 items-center justify-center rounded-full border border-slate-200 bg-white text-ink transition-colors hover:border-ink/40 hover:bg-slate-50"
            >
              <ArrowRight className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Slideable Cards */}
      <div
        ref={scrollerRef}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:none] sm:-mx-7 sm:px-7 lg:-mx-9 lg:px-9 [&::-webkit-scrollbar]:hidden"
      >
        {TESTIMONIALS.map((t) => {
          const isPhoto = t.variant === "photo";
          const isDark = t.variant === "obsidian" || isPhoto;

          return (
            <article
              key={t.id}
              className={`relative flex h-[395px] w-[300px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[22px] p-6 sm:h-[425px] sm:w-[330px] sm:p-7 ${
                t.variant === "obsidian"
                  ? "bg-[#101729] text-white"
                  : isPhoto
                    ? "bg-[#171923] text-white"
                    : t.variant === "amber"
                      ? "border border-slate-200/80 bg-[#FAFAFA] text-ink"
                      : "border border-slate-200/80 bg-[#F8FAFD] text-ink"
              }`}
            >
              {/* Soft mesh gradient backgrounds (warm amber + blue/navy Portal CPNS palette) */}
              {t.variant === "amber" && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(95% 68% at 92% 76%, rgba(251, 176, 59, 0.72) 0%, rgba(249, 115, 22, 0.34) 42%, transparent 74%), radial-gradient(70% 55% at 12% 100%, rgba(254, 215, 170, 0.55) 0%, transparent 70%)",
                  }}
                />
              )}

              {t.variant === "cobalt" && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(95% 68% at 88% 82%, rgba(37, 99, 235, 0.42) 0%, rgba(30, 120, 255, 0.24) 44%, transparent 75%), radial-gradient(85% 60% at 14% 76%, rgba(147, 197, 253, 0.52) 0%, transparent 72%)",
                  }}
                />
              )}

              {t.variant === "obsidian" && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(100% 62% at 24% 96%, rgba(59, 130, 246, 0.52) 0%, rgba(37, 99, 235, 0.28) 45%, transparent 76%), radial-gradient(72% 48% at 90% 88%, rgba(56, 189, 248, 0.26) 0%, transparent 72%)",
                  }}
                />
              )}

              {isPhoto && t.photo && (
                <>
                  <Image
                    src={t.photo}
                    alt={t.name}
                    fill
                    sizes="340px"
                    className="pointer-events-none select-none object-cover object-top grayscale contrast-[1.06]"
                  />
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(180deg, rgba(11, 15, 25, 0.52) 0%, rgba(11, 15, 25, 0.08) 38%, rgba(11, 15, 25, 0.58) 68%, rgba(11, 15, 25, 0.92) 100%)",
                    }}
                  />
                </>
              )}

              {/* Header nama & peran */}
              <div className="relative z-10">
                <p
                  className={`text-[15.5px] font-semibold tracking-[-0.015em] ${
                    isDark ? "text-white" : "text-ink"
                  }`}
                >
                  {t.name}
                </p>
                <p
                  className={`mt-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] ${
                    isDark ? "text-white/65" : "text-muted"
                  }`}
                >
                  {t.role}
                </p>
              </div>

              {/* Kutipan */}
              <blockquote
                className={`relative z-10 text-[14.5px] leading-[1.52] tracking-[-0.01em] sm:text-[15px] ${
                  isDark ? "text-white/95" : "text-ink"
                }`}
              >
                &ldquo;{t.quote}&rdquo;
              </blockquote>
            </article>
          );
        })}
      </div>
    </section>
  );
}
