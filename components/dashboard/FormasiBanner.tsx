import Link from "next/link";

/** Banner tab Tersimpan dan Bandingkan: gaya dua warna yang sama dengan tab Riwayat dan Target. */
export function FormasiBanner({ active, savedCount, compareCount }: {
  active: "tersimpan" | "bandingkan";
  savedCount: number;
  compareCount: number;
}) {
  return (
    <header className="relative flex min-h-[104px] min-w-0 items-center overflow-hidden rounded-[20px] bg-maroon-800 p-4 text-white sm:px-6">
      <div aria-hidden className="absolute inset-y-0 right-0 w-[48%] bg-maroon-600 [clip-path:polygon(26%_0,100%_0,100%_100%,0_100%)]" />
      <div className="relative flex w-full min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-xl leading-tight font-bold tracking-tight sm:text-[22px]">
            {active === "tersimpan" ? "Formasi tersimpan" : "Bandingkan formasi"}
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-maroon-50 sm:text-sm">
            {active === "tersimpan" ? "Tandai prioritas dan catat syarat penting." : "Sandingkan kuota, gaji, dan syarat hingga 4 formasi."}
          </p>
        </div>
        <nav aria-label="Pilihan formasi" className="inline-flex gap-1 rounded-full bg-black/20 p-1">
          {(["tersimpan", "bandingkan"] as const).map((id) => (
            <Link key={id} href={`/dashboard?tab=${id}`} aria-current={active === id ? "page" : undefined}
              className={`inline-flex min-h-10 lg:min-h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold sm:px-4 ${active === id ? "bg-white text-maroon-700" : "text-white hover:bg-white/10"}`}>
              {id === "tersimpan" ? "Tersimpan" : "Bandingkan"}
              <span className="tabular-nums opacity-70">{id === "tersimpan" ? savedCount : compareCount}</span>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
