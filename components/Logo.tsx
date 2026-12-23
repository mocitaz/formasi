type SymbolProps = { size?: number; mono?: "black" | "white"; className?: string; title?: string };

/** Simbol: grid 3×3 titik, titik kanan-bawah merah — "dari ribuan formasi, satu kursi untukmu". */
export function LogoSymbol({ size = 20, mono, className, title }: SymbolProps) {
  const dot = mono === "white" ? "#FFFFFF" : mono === "black" ? "#0F172A" : "var(--color-muted, #64748B)";
  const accent = mono === "white" ? "#FFFFFF" : mono === "black" ? "#0F172A" : "var(--color-accent, #a6333c)";
  const pos = [4, 12, 20];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {pos.flatMap((y) =>
        pos.map((x) => {
          const last = x === 20 && y === 20;
          return <circle key={`${x}-${y}`} cx={x} cy={y} r={last ? 2.9 : 2.4} fill={last ? accent : dot} />;
        }),
      )}
    </svg>
  );
}

type LogoProps = { size?: "sm" | "md" | "lg"; mono?: "black" | "white"; className?: string };

/** Lockup horizontal: simbol + wordmark "Portal CPNS". */
export function Logo({ size = "md", mono, className = "" }: LogoProps) {
  const s = { sm: [16, "text-[15px]"], md: [20, "text-[18px]"], lg: [28, "text-2xl"] } as const;
  const [px, text] = s[size];
  const color = mono === "white" ? "text-white" : "text-ink";
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoSymbol size={px} mono={mono} />
      <span className={`${text} ${color} font-semibold leading-none tracking-[-0.02em]`}>Portal CPNS</span>
    </span>
  );
}
