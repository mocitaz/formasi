import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut, X } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { invalidateShortlistAuth } from "@/lib/shortlist";

type Props = {
  name: string;
  email: string;
  avatarUrl: string | null;
  onDismiss: () => void;
};

export function LogoutDialog({ name, email, avatarUrl, onDismiss }: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);

  async function logout() {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      invalidateShortlistAuth(null);
      router.replace("/");
      router.refresh();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="logout-title" aria-describedby="logout-detail"
      onCancel={event => { event.preventDefault(); if (!busy) onDismiss(); }}
      onClick={event => { if (event.target === event.currentTarget && !busy) onDismiss(); }}
      className="dashboard-theme fixed inset-0 m-auto w-[min(404px,calc(100vw-32px))] rounded-[20px] bg-white p-0 text-slate-900 shadow-xl backdrop:bg-black/40 backdrop:backdrop-blur-[2px]">
      <div className="p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-maroon-50 text-maroon-600">
            <LogOut aria-hidden size={20} />
          </span>
          <h2 id="logout-title" className="text-lg font-semibold tracking-tight">Keluar dari akun?</h2>
          <button type="button" disabled={busy} aria-label="Tutup" onClick={onDismiss}
            className="-mr-2 ml-auto grid size-10 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>
        <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
          <UserAvatar name={name} avatarUrl={avatarUrl} />
          <div className="min-w-0 text-sm [overflow-wrap:anywhere]">
            <p className="font-semibold">{name}</p>
            <p className="mt-0.5 text-[13px] text-slate-600">{email}</p>
          </div>
        </div>
        <p id="logout-detail" className="mt-4 text-sm leading-relaxed text-slate-600">
          Riwayat tryout dan formasi yang kamu simpan tetap tersedia saat kamu masuk lagi.
        </p>
        {failed && <p role="alert" className="mt-3 text-sm text-maroon-700">Belum berhasil keluar. Silakan coba lagi.</p>}
        <div className="mt-5 grid grid-cols-2 gap-3 text-sm font-semibold">
          <button type="button" disabled={busy} onClick={onDismiss}
            className="min-h-11 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-60">
            Batal
          </button>
          <button type="button" disabled={busy} onClick={logout}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-maroon-600 text-white hover:bg-maroon-700 disabled:opacity-70">
            {busy && <Loader2 size={16} aria-hidden className="motion-safe:animate-spin" />}
            {busy ? "Keluar…" : "Ya, keluar"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
