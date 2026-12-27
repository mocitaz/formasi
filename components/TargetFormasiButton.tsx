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
    if (isTarget) return router.push("/dashboard?tab=target");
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
      router.push("/dashboard?tab=target");
    } catch {
      setError("Gagal menyimpan target. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  const Icon = busy ? Loader2 : isTarget ? Check : Armchair;
  return (
    <span className="flex flex-col">
      <button
        type="button"
        onClick={onClick}
        disabled={busy}
        title={isTarget ? "Lihat posisi kursi di Target Saya" : "Jadikan formasi ini target latihan"}
        className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border px-5 text-sm font-medium transition-colors disabled:opacity-60 ${
          isTarget ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100" : "border-slate-300 bg-white text-ink hover:bg-slate-50"
        }`}
      >
        <Icon aria-hidden className={`size-4 shrink-0 ${busy ? "animate-spin" : ""}`} />
        <span>{isTarget ? "Lihat target saya" : "Jadikan target"}</span>
      </button>
      {error && (
        <span role="alert" className="mt-1.5 text-center text-[12px] font-medium text-maroon-700">
          {error}
        </span>
      )}
    </span>
  );
}
