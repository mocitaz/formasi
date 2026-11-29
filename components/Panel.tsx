/** Kartu panel standar dashboard: latar abu, judul + keterangan, isi di kartu putih. */
export function Panel({
  title,
  aside,
  children,
  className = "",
  bodyClass = "",
  plain = false,
}: {
  title: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClass?: string;
  /** true: isi tidak dibungkus kartu putih (mis. grid kartu sendiri). */
  plain?: boolean;
}) {
  return (
    <section className={`flex flex-col rounded-[24px] bg-[#F5F5F7] p-3 ${className}`}>
      <div className="flex items-baseline justify-between gap-3 px-2 pb-2.5 pt-1">
        <h2 className="min-w-0 text-[15px] font-semibold tracking-[-0.02em] text-ink">{title}</h2>
        {aside && <span className="shrink-0 truncate text-[12px] text-muted">{aside}</span>}
      </div>
      {plain ? children : <div className={`flex-1 overflow-hidden rounded-2xl bg-white ${bodyClass}`}>{children}</div>}
    </section>
  );
}
