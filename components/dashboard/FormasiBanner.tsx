import Link from "next/link";

/** Banner tab Tersimpan dan Bandingkan: gaya dua warna yang sama dengan tab Riwayat dan Target. */
export function FormasiBanner({ active, savedCount, compareCount }: {
  active: "tersimpan" | "bandingkan";
  savedCount: number;
  compareCount: number;
}) {
  return (
    <header className="relative flex min-h-[176px] min-w-0 items-center overflow-hidden rounded-[20px] bg-maroon-800 p-4 text-white sm:min-h-[200px] sm:p-6">
      <div aria-hidden className="absolute inset-y-0 right-0 w-[48%] bg-maroon-600 [clip-path:polygon(26%_0,100%_0,100%_100%,0_100%)]" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/hero/korpri-ngobrol.webp" alt="" className="pointer-events-none absolute right-0 bottom-0 h-[62%] w-[36%] object-contain object-bottom sm:right-4 sm:h-[92%]" />
      <div className="relative w-full min-w-0">
        <h1 className="text-xl leading-tight font-bold tracking-tight sm:text-[28px]">
          {active === "tersimpan" ? "Formasi tersimpan" : "Bandingkan formasi"}
        </h1>
        <p className="mt-1.5 w-[62%] text-xs leading-relaxed text-maroon-50 sm:text-sm">
          {active === "tersimpan" ? "Tandai prioritas dan catat syarat penting." : "Sandingkan kuota, gaji, dan syarat hingga 4 formasi."}
        </p>
        <nav aria-label="Pilihan formasi" className="mt-4 inline-flex gap-1 rounded-full bg-black/20 p-1">
          {(["tersimpan", "bandingkan"] as const).map((id) => (
            <Link key={id} href={`/dashboard?tab=${id}`} aria-current={active === id ? "page" : undefined}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold sm:px-4 ${active === id ? "bg-white text-maroon-700" : "text-white hover:bg-white/10"}`}>
              {id === "tersimpan" ? "Tersimpan" : "Bandingkan"}
              <span className="tabular-nums opacity-70">{id === "tersimpan" ? savedCount : compareCount}</span>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
