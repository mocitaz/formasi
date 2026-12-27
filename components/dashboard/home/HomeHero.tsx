import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

export type HeroSlide = {
  id: string;
  eyebrow: string;
  title: string;
  detail: string;
  action: { label: string; href: string };
  secondary?: { label: string; href: string };
  /** Logo kecil di depan teks detail. */
  mark?: React.ReactNode;
};

const ART: Record<string, string> = {
  fokus: "/hero/korpri-ngobrol.webp",
  jadwal: "/hero/korpri-duo.webp",
  target: "/hero/peserta-cpns.webp",
};
const arrow = "grid size-7 place-items-center rounded-full bg-black/35 text-white backdrop-blur-sm transition-colors hover:bg-black/55";

/** Banner geser manual: tombol, titik, atau usap. Semua slide ditumpuk di satu sel agar tingginya tetap. */
export function HomeHero({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const touchX = useRef<number | null>(null);
  const current = Math.min(index, slides.length - 1);
  const go = (step: number) => setIndex((current + step + slides.length) % slides.length);
  return (
    <section aria-roledescription="carousel" aria-label="Sorotan" className="relative flex h-full flex-col pt-4 sm:pt-6 min-[80rem]:pt-0"
      onTouchStart={e => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={e => {
        const dx = touchX.current === null ? 0 : e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      }}>
      {/* Dua nada datar: bidang miring yang lebih terang menjadi alas foto */}
      <div aria-hidden className="absolute inset-x-0 top-4 bottom-0 overflow-hidden rounded-[20px] bg-maroon-800 sm:top-6 min-[80rem]:top-0">
        <div className="absolute inset-y-0 right-0 w-[52%] bg-maroon-600 [clip-path:polygon(26%_0,100%_0,100%_100%,0_100%)]" />
      </div>
      <div className="relative grid flex-1">
        {slides.map((s, i) => {
          const on = i === current;
          return (
            <div key={s.id} inert={!on} aria-hidden={!on}
              className={`col-start-1 row-start-1 flex min-h-[184px] items-center p-4 pb-11 text-white sm:px-6 sm:pt-5 motion-safe:transition-[opacity,transform] motion-safe:duration-500 sm:min-h-[176px] sm:pb-11 ${on ? "opacity-100" : "pointer-events-none translate-x-4 opacity-0"}`}>
              <div className="relative z-10 w-[60%] sm:w-[62%]">
                <p className="truncate text-xs font-medium text-maroon-100">{s.eyebrow}</p>
                <h1 className="mt-1 line-clamp-3 text-[clamp(18px,5.2vw,22px)] sm:line-clamp-2 min-[80rem]:line-clamp-1 leading-[1.14] font-bold tracking-[-0.035em] text-balance">{s.title}</h1>
                <div className="mt-1.5 flex items-center gap-2">
                  {s.mark}
                  <p className="line-clamp-2 text-xs leading-[18px] text-maroon-50 sm:text-[13px]">{s.detail}</p>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Link href={s.action.href} className="group inline-flex min-h-11 lg:min-h-9 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-semibold text-maroon-700 sm:px-5 shadow-lg shadow-black/10 transition-transform hover:-translate-y-0.5">
                    {s.action.label}<ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                  </Link>
                  {s.secondary && <Link href={s.secondary.href} className="hidden min-h-11 lg:min-h-9 items-center rounded-full border border-white/50 sm:inline-flex px-4 text-[13px] font-semibold text-white transition-colors hover:bg-white/10">
                    {s.secondary.label}
                  </Link>}
                </div>
              </div>
              {/* Mulai layar sedang foto dipotong di pinggang supaya wajahnya lebih besar */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ART[s.id]} alt="" className="pointer-events-none absolute right-0 bottom-0 h-[90%] w-[47%] object-contain object-bottom sm:right-[5%] sm:h-[calc(100%+14px)] sm:w-[264px] sm:object-cover sm:object-top min-[80rem]:h-[calc(100%-6px)]" />
            </div>
          );
        })}
      </div>
      <div className="absolute bottom-1.5 left-3 z-10 flex items-center sm:left-5">
        {slides.map((s, i) => (
          <button key={s.id} type="button" onClick={() => setIndex(i)} aria-label={`Sorotan ${i + 1}: ${s.eyebrow}`} aria-current={i === current} className="grid h-8 min-w-6 place-items-center px-1">
            <span className={`h-1.5 rounded-full transition-all ${i === current ? "w-6 bg-white" : "w-1.5 bg-white/45"}`} />
          </button>
        ))}
        <div className="ml-3 hidden gap-1.5 sm:flex">
          <button type="button" onClick={() => go(-1)} aria-label="Sorotan sebelumnya" className={arrow}><ChevronLeft size={18} /></button>
          <button type="button" onClick={() => go(1)} aria-label="Sorotan berikutnya" className={arrow}><ChevronRight size={18} /></button>
        </div>
      </div>
    </section>
  );
}
