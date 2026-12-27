import type React from "react";
import Image from "next/image";
import duoImg from "@/public/hero/cpns-duo-banner.webp";
import korpriDuoImg from "@/public/hero/korpri-duo.webp";
import korpriNgobrolImg from "@/public/hero/korpri-ngobrol.webp";
import korpriTrioImg from "@/public/hero/korpri-trio.webp";
import pesertaImg from "@/public/hero/peserta-cpns.webp";

/** Foto banner; selain "duo", dipakai juga di dashboard peserta. */
const PHOTOS = { duo: duoImg, korpriDuo: korpriDuoImg, korpriNgobrol: korpriNgobrolImg, korpriTrio: korpriTrioImg, peserta: pesertaImg };

/** Lebar foto di versi pendek, supaya gestur dan bahu tidak terpotong. */
const COMPACT_WIDTH: Partial<Record<keyof typeof PHOTOS, string>> = { peserta: "w-[82%]" };

export type BannerCard = {
  icon: React.ReactNode;
  /** Warna kotak ikon, mis. "bg-emerald-500" atau "bg-ink". */
  iconClass: string;
  title: React.ReactNode;
  tag: React.ReactNode;
  /** Warna teks tag, mis. "text-emerald-700". */
  tagClass: string;
  foot?: [React.ReactNode, React.ReactNode];
};

type Props = {
  eyebrow: React.ReactNode;
  title: React.ReactNode;
  desc?: React.ReactNode;
  /** Konten di bawah judul (tombol aksi, kotak cari, link cepat, dst.). */
  children?: React.ReactNode;
  /** Prop kompatibilitas — kartu mengambang dihilangkan agar banner bersih & tidak penuh teks. */
  card?: BannerCard;
  /** Prop kompatibilitas. */
  card2?: Omit<BannerCard, "foot">;
  /** Ringkasan teks polos opsional untuk layar kecil. */
  mobileStats?: React.ReactNode;
  /** Sembunyikan aset orang jika halaman ingin fokus 100% tipografi. */
  hidePortrait?: boolean;
  /** Tampilkan dalam wrapper container-page framed. */
  fullBleed?: boolean;
  titleId?: string;
  photo?: keyof typeof PHOTOS;
  /** Versi pendek untuk halaman formasi dan instansi. */
  compact?: boolean;
  /** Logo instansi di kiri judul (hanya di versi pendek). */
  logo?: React.ReactNode;
};

/**
 * Banner halaman utama Portal CPNS — Light editorial terang, ringkas,
 * dengan aset kandidat CPNS di sisi kanan tanpa kartu metrik menumpuk.
 */
export function PageBanner({
  eyebrow,
  title,
  desc,
  children,
  mobileStats,
  hidePortrait = false,
  fullBleed = false,
  titleId,
  photo = "duo",
  compact = false,
  logo,
}: Props) {
  const inner = (
    <section className="relative z-30 rounded-[24px] border border-slate-200/80 bg-[#EFF5FD] text-ink sm:rounded-[28px]">
      {/* Latar ter-clip rounded-[28px] agar dropdown SearchBox tetap bebas keluar */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px] sm:rounded-[28px]"
      >
        {/* Gradien langit biru muda yang cukup kontras agar kemeja putih subjek tidak nyaru */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(65% 110% at 86% 45%, rgba(147, 197, 253, 0.55) 0%, rgba(191, 219, 254, 0.36) 46%, transparent 78%), radial-gradient(45% 85% at 6% 100%, rgba(254, 226, 226, 0.32) 0%, transparent 64%), linear-gradient(105deg, #F8FAFD 0%, #EEF4FC 55%, #E0ECFC 100%)",
          }}
        />
      </div>

      <div className={`relative z-20 grid grid-cols-1 lg:items-center ${compact ? "md:min-h-[180px] md:grid-cols-[1fr_auto]" : "lg:grid-cols-[1.2fr_0.8fr]"}`}>
        {/* Kiri: Breadcrumb, Judul, Deskripsi ringkas, Aksi / Search */}
        <div className={compact ? "min-w-0 px-5 py-5 sm:px-8 sm:py-6" : "max-w-2xl px-6 py-7 sm:px-9 sm:py-9 lg:pr-4"}>
          <div className="flex flex-wrap items-center gap-2 text-[12px] font-medium text-muted">
            {eyebrow}
          </div>
          <div className={compact ? "mt-3.5 flex items-center gap-4" : "contents"}>
          {logo && <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white">{logo}</span>}
          <div className={compact ? "min-w-0" : "contents"}>
          <h1
            id={titleId}
            className={compact ? "text-[20px] leading-snug font-semibold tracking-tight text-ink sm:text-[25px]" : "mt-2.5 text-[25px] font-semibold leading-[1.12] tracking-[-0.03em] text-ink sm:text-[34px] lg:text-[38px]"}
          >
            {title}
          </h1>
          {desc && (
            <p className={compact ? "mt-1 text-[13px] leading-relaxed text-slate-600" : "mt-2 max-w-lg text-[13.5px] leading-relaxed text-slate-600 sm:text-[14.5px]"}>
              {desc}
            </p>
          )}
          </div>
          </div>
          {children}
          {mobileStats && (
            <p className="mt-3.5 text-[12.5px] text-muted lg:hidden">{mobileStats}</p>
          )}
        </div>

        {/* Kanan: Aset Orang + Lengkungan Halus Bersih (Tanpa Garis Putus-Putus Berantakan) */}
        {/* Versi pendek: foto diperbesar dan dipotong setinggi dada supaya wajahnya jelas */}
        {!hidePortrait && compact && (
          <div className="relative hidden w-[290px] self-stretch overflow-hidden rounded-r-[28px] md:block lg:mr-8 lg:w-[370px]">
            <Image src={PHOTOS[photo]} alt="Peserta CPNS 2026 siap menghadapi seleksi" priority unoptimized draggable={false}
              className={`pointer-events-none absolute top-3 right-0 h-auto max-w-none select-none ${COMPACT_WIDTH[photo] ?? "w-full"}`} />
          </div>
        )}
        {!hidePortrait && !compact && (
          <div className="hidden items-end justify-end self-end overflow-hidden rounded-br-[28px] pr-8 lg:flex lg:pr-12 xl:pr-16">
            <div className="relative flex items-end justify-center">
              <div
                aria-hidden
                className="pointer-events-none absolute bottom-0 left-1/2 h-[186px] w-[300px] -translate-x-1/2 rounded-t-full border border-b-0 border-white/75 bg-gradient-to-b from-[#BFDBFE]/70 via-[#DBEAFE]/45 to-transparent xl:h-[202px] xl:w-[330px]"
              />
              <Image
                src={PHOTOS[photo]}
                alt="Peserta CPNS 2026 siap menghadapi seleksi"
                priority
                unoptimized
                draggable={false}
                className="pointer-events-none relative z-10 mt-5 h-[212px] w-auto select-none object-contain object-bottom drop-shadow-[0_10px_22px_rgba(30,58,138,0.14)] xl:h-[228px]"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );

  if (fullBleed) {
    return <div className="container-page pt-2">{inner}</div>;
  }

  return inner;
}

/** Deretan link teks bergaya "Coba cepat" di dalam PageBanner terang. */
export function BannerLinks({ label, children }: { label: string; children: React.ReactNode[] }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-1 gap-y-2 text-[12.5px]">
      <span className="mr-1 font-medium text-muted">{label}</span>
      {children.map((c, i) => (
        <span key={i} className="inline-flex items-center">
          {i > 0 && <span aria-hidden className="mx-1.5 text-ink/20">/</span>}
          {c}
        </span>
      ))}
    </div>
  );
}
