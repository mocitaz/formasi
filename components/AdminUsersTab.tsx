"use client";

import { useMemo, useState } from "react";
import { Ban, CheckCircle2, KeyRound, Plus, Search, Trash2, UserCheck, Users, X } from "lucide-react";
import type { ManagedUser } from "@/lib/tryout/runtime";
import { UserAvatar } from "./UserAvatar";

export function AdminUsersTab({
  users,
  currentUserId,
  onUsersChange,
  onNotify,
}: {
  users: ManagedUser[];
  currentUserId?: string;
  onUsersChange: (next: ManagedUser[]) => void;
  onNotify: (msg: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | ManagedUser["role"]>("ALL");
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ManagedUser["role"]>("USER");
  const [tier, setTier] = useState<ManagedUser["activeTier"]>("FREE");
  const [tempPwdInfo, setTempPwdInfo] = useState<{ email: string; pwd: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ManagedUser | null>(null);
  const [busy, setBusy] = useState(false);

  const stats = useMemo(() => {
    const active = users.filter((u) => u.status === "ACTIVE").length;
    const suspended = users.filter((u) => u.status === "SUSPENDED").length;
    const paid = users.filter((u) => u.activeTier !== "FREE").length;
    return { total: users.length, active, suspended, paid };
  }, [users]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.targetInstansiNama?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [users, search, roleFilter]);

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, role, activeTier: tier }),
      });
      const d = await res.json();
      if (!res.ok) {
        onNotify(d.error ?? "Gagal menambah user.");
        return;
      }
      onUsersChange([d.user, ...users]);
      setName("");
      setEmail("");
      setRole("USER");
      setTier("FREE");
      setAddOpen(false);
      onNotify(`User "${d.user.name}" berhasil ditambahkan.`);
    } finally {
      setBusy(false);
    }
  };

  const patchUser = async (id: string, patch: Partial<Pick<ManagedUser, "role" | "status" | "activeTier">>) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "update", ...patch }),
    });
    const d = await res.json();
    if (res.ok) {
      onUsersChange(users.map((u) => (u.id === id ? d.user : u)));
      onNotify(`Data user "${d.user.name}" diperbarui.`);
    }
  };

  const resetPassword = async (u: ManagedUser) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, action: "reset_password" }),
    });
    const d = await res.json();
    if (res.ok) {
      setTempPwdInfo({ email: u.email, pwd: d.tempPassword });
      onNotify(`Password sementara untuk ${u.email} berhasil dibuat.`);
    }
  };

  const confirmDeleteUser = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users?id=${encodeURIComponent(deleteTarget.id)}`, { method: "DELETE" });
      const d = await res.json();
      if (res.ok) {
        onUsersChange(users.filter((x) => x.id !== deleteTarget.id));
        onNotify(`User "${deleteTarget.name}" dihapus.`);
      } else {
        onNotify(d.error ?? "Gagal menghapus user.");
      }
    } finally {
      setBusy(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Statistik User */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#EDEDF0] bg-white p-4">
          <p className="text-[11.5px] font-medium text-muted">Total User</p>
          <p className="mt-1 text-[22px] font-bold text-ink tabular-nums">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-[#EDEDF0] bg-white p-4">
          <p className="text-[11.5px] font-medium text-muted">Akun Aktif</p>
          <p className="mt-1 text-[22px] font-bold text-emerald-700 tabular-nums">{stats.active}</p>
        </div>
        <div className="rounded-2xl border border-[#EDEDF0] bg-white p-4">
          <p className="text-[11.5px] font-medium text-muted">User Berbayar</p>
          <p className="mt-1 text-[22px] font-bold text-[#DC2626] tabular-nums">{stats.paid}</p>
        </div>
        <div className="rounded-2xl border border-[#EDEDF0] bg-white p-4">
          <p className="text-[11.5px] font-medium text-muted">Suspended</p>
          <p className="mt-1 text-[22px] font-bold text-amber-700 tabular-nums">{stats.suspended}</p>
        </div>
      </div>

      {tempPwdInfo && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-950">
          <span>
            Password sementara untuk <strong>{tempPwdInfo.email}</strong>:{" "}
            <code className="rounded bg-white px-2 py-0.5 font-mono font-bold text-ink">{tempPwdInfo.pwd}</code>
          </span>
          <button type="button" onClick={() => setTempPwdInfo(null)} aria-label="Tutup">
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EDEDF0] bg-white p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["ALL", "USER", "EDITOR", "ADMIN"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`h-8 rounded-lg px-3 text-[12px] font-semibold ${
                roleFilter === r ? "bg-ink text-white" : "bg-[#F5F5F7] text-muted hover:text-ink"
              }`}
            >
              {r === "ALL" ? "Semua Role" : r}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex h-9 items-center gap-2 rounded-xl bg-[#F5F5F7] px-3">
            <Search aria-hidden className="size-3.5 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, email, instansi…"
              className="w-48 bg-transparent text-[12.5px] text-ink placeholder:text-muted focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setAddOpen((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#DC2626] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#B91C1C]"
          >
            <Plus aria-hidden className="size-3.5" /> Tambah User
          </button>
        </div>
      </div>

      {/* Form Tambah User */}
      {addOpen && (
        <form onSubmit={onCreate} className="grid grid-cols-1 gap-2.5 rounded-2xl bg-[#F5F5F7] p-4 sm:grid-cols-5">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama lengkap"
            className="h-9 rounded-xl bg-white px-3 text-[13px]"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@contoh.id"
            className="h-9 rounded-xl bg-white px-3 text-[13px]"
          />
          <select value={role} onChange={(e) => setRole(e.target.value as ManagedUser["role"])} className="h-9 rounded-xl bg-white px-2.5 text-[12.5px] font-semibold">
            <option value="USER">USER</option>
            <option value="EDITOR">EDITOR</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          <select value={tier} onChange={(e) => setTier(e.target.value as ManagedUser["activeTier"])} className="h-9 rounded-xl bg-white px-2.5 text-[12.5px]">
            <option value="FREE">Paket: FREE</option>
            <option value="ECERAN">Paket: ECERAN</option>
            <option value="SKD_INTENSIF">Paket: SKD INTENSIF</option>
            <option value="ALL_ACCESS">Paket: ALL-ACCESS</option>
          </select>
          <button type="submit" disabled={busy} className="h-9 rounded-xl bg-ink text-[12.5px] font-semibold text-white hover:bg-ink/85">
            Simpan User
          </button>
        </form>
      )}

      {/* Tabel User */}
      <div className="overflow-x-auto rounded-[24px] border border-[#EDEDF0] bg-white">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-[#F0F0F3] text-[11px] font-semibold uppercase tracking-wider text-muted">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-3 py-3">Role</th>
              <th className="px-3 py-3">Paket Aktif</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3 text-right">Tryout</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5F5F7]">
            {filtered.map((u) => (
              <tr key={u.id} className="hover:bg-[#FAFAFB]">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <UserAvatar name={u.name} avatarUrl={u.avatarUrl} size="sm" tone="soft" className="size-8" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{u.name}</p>
                      <p className="truncate text-[12px] text-muted">
                        {u.email} {u.targetInstansiNama ? `· ${u.targetInstansiNama}` : ""}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <select
                    value={u.role}
                    onChange={(e) => void patchUser(u.id, { role: e.target.value as ManagedUser["role"] })}
                    aria-label={`Ubah role ${u.name}`}
                    className="h-8 rounded-lg bg-[#F5F5F7] px-2 text-[12px] font-semibold text-ink"
                  >
                    <option value="USER">USER</option>
                    <option value="EDITOR">EDITOR</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </td>
                <td className="px-3 py-3">
                  <select
                    value={u.activeTier}
                    onChange={(e) => void patchUser(u.id, { activeTier: e.target.value as ManagedUser["activeTier"] })}
                    aria-label={`Grant paket ${u.name}`}
                    className="h-8 rounded-lg bg-[#F5F5F7] px-2 text-[12px] font-medium text-ink"
                  >
                    <option value="FREE">FREE</option>
                    <option value="ECERAN">ECERAN</option>
                    <option value="SKD_INTENSIF">SKD_INTENSIF</option>
                    <option value="ALL_ACCESS">ALL_ACCESS</option>
                  </select>
                </td>
                <td className="px-3 py-3">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      u.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {u.status === "ACTIVE" ? <CheckCircle2 className="size-3" /> : <Ban className="size-3" />}
                    {u.status}
                  </span>
                </td>
                <td className="px-3 py-3 text-right tabular-nums text-muted">{u.attemptsCount}×</td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void resetPassword(u)}
                      title="Reset password (buat password sementara)"
                      className="inline-flex size-8 items-center justify-center rounded-lg bg-[#F5F5F7] text-ink hover:bg-[#EDEDF0]"
                    >
                      <KeyRound className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={u.id === currentUserId}
                      onClick={() =>
                        void patchUser(u.id, { status: u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" })
                      }
                      title={u.id === currentUserId ? "Tidak bisa menonaktifkan akun sendiri" : u.status === "ACTIVE" ? "Suspend akun" : "Aktifkan akun"}
                      className="inline-flex size-8 items-center justify-center rounded-lg bg-[#F5F5F7] text-ink hover:bg-[#EDEDF0] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {u.status === "ACTIVE" ? <Ban className="size-3.5 text-amber-700" /> : <UserCheck className="size-3.5 text-emerald-700" />}
                    </button>
                    <button
                      type="button"
                      disabled={u.id === currentUserId}
                      onClick={() => setDeleteTarget(u)}
                      title={u.id === currentUserId ? "Tidak bisa menghapus akun sendiri" : "Hapus user"}
                      className="inline-flex size-8 items-center justify-center rounded-lg bg-red-50 text-[#DC2626] hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted">
                  <Users aria-hidden className="mx-auto mb-2 size-6 text-[#C7C7CC]" />
                  Tidak ada user yang cocok.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Konfirmasi Hapus User */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => !busy && setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[16px] font-semibold text-ink">Hapus Akun Pengguna?</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">
                  Akun <strong className="text-ink">{deleteTarget.name}</strong> ({deleteTarget.email}) akan dihapus permanen beserta sesi aktifnya. Aksi ini tidak bisa dibatalkan.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => setDeleteTarget(null)}
                aria-label="Tutup modal"
                className="rounded-lg p-1 text-muted hover:bg-[#F5F5F7] hover:text-ink"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setDeleteTarget(null)}
                className="h-9 rounded-xl bg-[#F5F5F7] px-4 text-[13px] font-semibold text-ink hover:bg-[#EDEDF0]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void confirmDeleteUser()}
                className="h-9 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50"
              >
                {busy ? "Menghapus…" : "Ya, Hapus Akun"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
