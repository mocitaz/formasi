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
    if (isTarget) return router.push("/dashboard?tab=profil&section=target");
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
      router.push("/dashboard?tab=profil&section=target");
    } catch {
      setError("Gagal menyimpan target. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  const Icon = busy ? Loader2 : isTarget ? Check : Armchair;
  return (
    <span className="inline-flex flex-col items-end">
      <button
        type="button"
        onClick={onClick}
        disabled={busy}
        title={isTarget ? "Lihat posisi kursi di Profil & Target" : "Jadikan formasi ini target latihan"}
        className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-all duration-200 ease-out active:scale-[0.97] disabled:opacity-60 ${
          isTarget
            ? "border-emerald-200 bg-emerald-50/95 text-emerald-800 shadow-[0_2px_8px_-4px_rgba(5,150,105,0.2)] hover:border-emerald-600 hover:bg-emerald-600 hover:text-white"
            : "border-ink/12 bg-white/90 text-ink shadow-[0_2px_8px_-4px_rgba(15,23,42,0.18)] backdrop-blur-sm hover:-translate-y-0.5 hover:border-ink hover:bg-ink hover:text-white hover:shadow-[0_12px_24px_-10px_rgba(15,23,42,0.55)]"
        }`}
      >
        <Icon aria-hidden className={`size-3.5 shrink-0 ${busy ? "animate-spin" : ""}`} />
        <span>{isTarget ? "Target Saya" : "Jadikan Target"}</span>
      </button>
      {error && (
        <span role="alert" className="mt-1 text-[11px] font-medium text-[#B91C1C]">
          {error}
        </span>
      )}
    </span>
  );
}
