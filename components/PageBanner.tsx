import Image from "next/image";
import portraitImg from "@/public/hero/portrait-cutout.webp";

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
  /** Konten di bawah judul (kotak cari, link cepat, progres, dst.). */
  children?: React.ReactNode;
  /** Kartu mengambang utama (kanan atas, desktop). */
  card: BannerCard;
  /** Kartu kecil kedua (kanan bawah, layar lebar). */
  card2?: Omit<BannerCard, "foot">;
  /** Ringkasan teks polos untuk layar kecil (pengganti kartu). */
  mobileStats?: React.ReactNode;
  titleId?: string;
};

/** Banner halaman yang selaras dengan hero beranda: mesh pastel, potret dalam arch, kartu UI mengambang. */
export function PageBanner({ eyebrow, title, desc, children, card, card2, mobileStats, titleId }: Props) {
  return (
    <section className="relative z-30 rounded-[24px] border border-line/80 shadow-[0_30px_70px_-34px_rgba(15,23,42,0.28)] sm:rounded-[32px]">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px] sm:rounded-[32px]">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 80% at 4% 20%, rgba(217, 249, 157, 0.95) 0%, transparent 60%), radial-gradient(45% 70% at 98% 10%, rgba(167, 243, 208, 0.85) 0%, transparent 60%), radial-gradient(50% 70% at 85% 110%, rgba(196, 181, 253, 0.75) 0%, transparent 60%), radial-gradient(45% 60% at 50% 0%, rgba(224, 242, 254, 1) 0%, transparent 70%), linear-gradient(135deg, #f7fee7 0%, #f0f9ff 50%, #eef2ff 100%)",
          }}
        />
        <div className="absolute inset-y-0 right-0 hidden w-[520px] lg:block">
          <svg viewBox="0 0 520 340" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
            <circle cx="145" cy="360" r="190" fill="none" stroke="#ffffff" strokeOpacity="0.9" strokeWidth="1.5" />
            <circle cx="145" cy="360" r="260" fill="none" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1.25" strokeDasharray="2 7" />
            <circle cx="145" cy="360" r="335" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1" />
          </svg>
          <div className="absolute bottom-0 left-[30px] h-[284px] w-[230px]">
            <div className="absolute inset-x-0 bottom-0 top-9 rounded-t-full border-2 border-white bg-gradient-to-b from-white/90 via-white/60 to-white/25 shadow-[0_-20px_60px_-30px_rgba(15,23,42,0.25)]" />
            <Image
              src={portraitImg}
              alt=""
              priority
              className="absolute bottom-0 left-1/2 h-[284px] w-auto -translate-x-1/2 object-contain object-bottom drop-shadow-[0_20px_30px_rgba(15,23,42,0.22)]"
              style={{ maskImage: "linear-gradient(to bottom, #000 70%, transparent 100%)", WebkitMaskImage: "linear-gradient(to bottom, #000 70%, transparent 100%)" }}
            />
          </div>
        </div>
      </div>

      <div className="float-slow absolute right-6 top-6 z-10 hidden w-[230px] rounded-2xl border border-white bg-white/90 p-3.5 shadow-[0_16px_36px_-16px_rgba(15,23,42,0.28)] backdrop-blur-md lg:block">
        <div className="flex items-center gap-3">
          <span className={`inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-white ${card.iconClass}`}>{card.icon}</span>
          <div className="min-w-0">
            <div className="text-[13px] font-semibold leading-tight text-ink">{card.title}</div>
            <div className={`mt-0.5 text-[11px] font-semibold uppercase tracking-wide ${card.tagClass}`}>{card.tag}</div>
          </div>
        </div>
        {card.foot && (
          <div className="mt-3 flex justify-between gap-2 border-t border-line/80 pt-2.5 text-[11px] text-muted">
            <span>{card.foot[0]}</span>
            <span>{card.foot[1]}</span>
          </div>
        )}
      </div>
      {card2 && (
        <div className="float-slow-delayed absolute bottom-6 right-6 z-10 hidden w-[200px] rounded-2xl border border-white bg-white/90 p-3 shadow-[0_16px_36px_-16px_rgba(15,23,42,0.28)] backdrop-blur-md xl:block">
          <div className="flex items-center gap-2.5">
            <span className={`inline-flex size-8 shrink-0 items-center justify-center rounded-xl text-white ${card2.iconClass}`}>{card2.icon}</span>
            <div className="min-w-0">
              <div className="text-[12px] font-semibold leading-tight text-ink">{card2.title}</div>
              <div className={`mt-0.5 text-[10.5px] font-semibold uppercase tracking-wide ${card2.tagClass}`}>{card2.tag}</div>
            </div>
          </div>
        </div>
      )}

      <div className="relative z-20 flex flex-col justify-center px-5 py-6 sm:px-8 sm:py-8 lg:min-h-[316px] lg:max-w-[600px]">
        <div className="flex items-center gap-2 text-[12px] font-medium text-ink/70">
          {eyebrow}
        </div>
        <h1 id={titleId} className="mt-2.5 text-[26px] font-semibold leading-[1.1] tracking-[-0.035em] text-ink sm:text-[36px]">
          {title}
        </h1>
        {desc && <p className="mt-3 max-w-lg text-[14px] leading-relaxed text-ink/65">{desc}</p>}
        {children}
        {mobileStats && <p className="mt-4 text-[13px] text-ink/70 lg:hidden">{mobileStats}</p>}
      </div>
    </section>
  );
}

/** Deretan link teks bergaya "Coba cepat" beranda: label, lalu item dipisah "/". */
export function BannerLinks({ label, children }: { label: string; children: React.ReactNode[] }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-1 gap-y-2 text-[13px]">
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
