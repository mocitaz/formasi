"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Armchair, Check, Loader2 } from "lucide-react";

type Props = { formasiId: string; instansiSlug: string; instansiNama: string };

/** Jadikan formasi ini target, lalu buka Kursi Saya. Status diambil di browser karena halaman formasi di-cache untuk semua orang. */
export function TargetFormasiButton({ formasiId, instansiSlug, instansiNama }: Props) {
  const router = useRouter();
  const [isTarget, setIsTarget] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive) setIsTarget(d?.user?.targetFormasiId === formasiId);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [formasiId]);

  const onClick = async () => {
    if (isTarget) return router.push("/dashboard/kursi-saya");
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetFormasiId: formasiId, targetInstansiSlug: instansiSlug, targetInstansiNama: instansiNama }),
      });
      if (res.status === 401) return router.push(`/masuk?next=${encodeURIComponent(`/formasi/${formasiId}`)}`);
      if (!res.ok) throw new Error();
      router.push("/dashboard/kursi-saya");
    } catch {
      setError("Gagal menyimpan target. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  const Icon = busy ? Loader2 : isTarget ? Check : Armchair;
  return (
    <div>
      <button
        type="button"
        onClick={onClick}
        disabled={busy}
        className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-[13px] font-semibold text-white transition-colors hover:bg-ink/85 disabled:opacity-60"
      >
        <Icon aria-hidden className={`size-4 ${busy ? "animate-spin" : ""}`} />
        {isTarget ? "Lihat Kursi Saya" : "Jadikan target"}
      </button>
      {error && (
        <p role="alert" className="mt-1.5 text-[12px] text-[#B91C1C]">
          {error}
        </p>
      )}
    </div>
  );
}
