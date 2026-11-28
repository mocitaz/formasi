"use client";

import { useEffect, useState } from "react";
import { relatif, tanggalJam } from "@/lib/format";

/** "12 menit lalu", dihitung di klien agar tetap akurat pada halaman statis/ISR. */
export function RelativeTime({ iso, className }: { iso: string | null; className?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  return (
    <time dateTime={iso ?? undefined} title={tanggalJam(iso)} className={className} suppressHydrationWarning>
      {now === null ? tanggalJam(iso) : relatif(iso, now)}
    </time>
  );
}
