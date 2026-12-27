import Link from "next/link";

export type FormasiTab = "tersimpan" | "bandingkan";

/** Banner tunggal halaman Formasi Saya, gaya dua warna yang sama dengan tab Riwayat dan Target. */
export function FormasiBanner() {
  return (
    <header className="relative flex min-h-[104px] min-w-0 items-center overflow-hidden rounded-[20px] bg-maroon-800 p-4 text-white sm:px-6">
      <div aria-hidden className="absolute inset-y-0 right-0 w-[48%] bg-maroon-600 [clip-path:polygon(26%_0,100%_0,100%_100%,0_100%)]" />
      <div className="relative">
        <h1 className="text-xl leading-tight font-bold tracking-tight sm:text-[22px]">Formasi saya</h1>
        <p className="mt-1 text-xs leading-relaxed text-maroon-50 sm:text-sm">Simpan formasi incaranmu, lalu bandingkan sampai 4.</p>
      </div>
    </header>
  );
}

/** Dua tab dalam satu halaman. Alamatnya tetap berganti supaya bisa dibuka langsung. */
export function FormasiTabs({ active, counts }: { active: FormasiTab; counts: Record<FormasiTab, number> }) {
  return (
    <nav aria-label="Formasi saya" className="flex gap-7 border-b border-slate-200 px-4 sm:px-5">
      {(["tersimpan", "bandingkan"] as const).map((id) => (
        <Link key={id} href={`/dashboard?tab=${id}`} aria-current={active === id ? "page" : undefined}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            // Datanya sudah ada di browser, jadi pindah tab tidak perlu memuat ulang dashboard
            e.preventDefault();
            window.history.pushState(null, "", `/dashboard?tab=${id}`);
          }}
          className={`-mb-px inline-flex min-h-12 items-center gap-2 border-b-2 text-[14px] font-semibold transition-colors ${
            active === id ? "border-maroon-600 text-maroon-700" : "border-transparent text-slate-500 hover:text-ink"
          }`}>
          {id === "tersimpan" ? "Tersimpan" : "Bandingkan"}
          <span className="text-[12.5px] font-medium text-slate-400 tabular-nums">{counts[id]}</span>
        </Link>
      ))}
    </nav>
  );
}
