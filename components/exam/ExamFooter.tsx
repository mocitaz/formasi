import Link from "next/link";

export function ExamFooter({ compact = false, compactPadding = compact }: { compact?: boolean; /** Ruang kosong untuk bar tombol yang menempel di bawah layar HP. */ compactPadding?: boolean }) {
  return (
    <footer className={`mt-auto border-t border-slate-200/80 bg-white/90 ${compactPadding ? (compact ? "pb-20 lg:pb-0" : "pb-28 lg:pb-0") : ""}`}>
      <div className={`mx-auto flex ${compactPadding && !compact ? "max-w-[1040px]" : "max-w-[1300px]"} flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3.5 text-[12px] text-slate-500 sm:px-6`}>
        <div className="flex flex-wrap items-center gap-2">
          <svg aria-hidden viewBox="0 0 18 18" className="size-3.5 shrink-0">
            <circle cx="3" cy="3" r="1.7" fill="#0F172A" />
            <circle cx="9" cy="3" r="1.7" fill="#0F172A" />
            <circle cx="15" cy="3" r="1.7" fill="#0F172A" />
            <circle cx="3" cy="9" r="1.7" fill="#0F172A" />
            <circle cx="9" cy="9" r="1.7" fill="#0F172A" />
            <circle cx="15" cy="9" r="1.7" fill="#0F172A" />
            <circle cx="3" cy="15" r="1.7" fill="#0F172A" />
            <circle cx="9" cy="15" r="1.7" fill="#0F172A" />
            <circle cx="15" cy="15" r="1.7" fill="#a6333c" />
          </svg>
          <span className="font-semibold text-ink">Portal CPNS · Simulasi CAT 2026</span>
          <span className="text-slate-300">·</span>
          <span>Acuan PermenPANRB 18/2026 &amp; KepmenPANRB 674/2026</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px]">
          {compact ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <span aria-hidden className="size-1.5 rounded-full bg-emerald-500" />
              Auto-save aktif di perangkat
            </span>
          ) : (
            <>
              <Link href="/tryout" className="transition-colors hover:text-ink">
                Katalog Tryout
              </Link>
              <Link href="/dashboard" className="transition-colors hover:text-ink">
                Dashboard
              </Link>
              <Link href="/informasi" className="transition-colors hover:text-ink">
                Jadwal CPNS
              </Link>
            </>
          )}
          <span className="text-slate-400">© 2026 portalcpns.com</span>
        </div>
      </div>
    </footer>
  );
}
