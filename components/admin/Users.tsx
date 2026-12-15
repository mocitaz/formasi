"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Crown, Plus, ShieldCheck, UserCheck, Users, UserX } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { num, tanggal } from "@/lib/format";
import type { ManagedUser } from "@/lib/tryout/runtime";
import { Figures } from "./Figures";
import { JALUR_LABEL, ROLE_LABEL, TIER_LABEL } from "./labels";
import { Badge, Button, callApi, ConfirmDialog, Dialog, Empty, Field, Input, paginate, Pagination, Panel, SearchInput, Segmented, Select, TD, TH, type Notify } from "./ui";

const PAGE_SIZE = 25;
type Credential = { email: string; password: string };

export function UsersView({
  users,
  currentUserId,
  onChange,
  notify,
}: {
  users: ManagedUser[];
  currentUserId?: string;
  onChange: (u: ManagedUser[]) => void;
  notify: Notify;
}) {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<"ALL" | ManagedUser["role"]>("ALL");
  const [tier, setTier] = useState<"ALL" | "PAID" | ManagedUser["activeTier"]>("ALL");
  const [pageNo, setPageNo] = useState(1);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [credential, setCredential] = useState<Credential | null>(null);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return users.filter(
      (u) =>
        (role === "ALL" || u.role === role) &&
        (tier === "ALL" || (tier === "PAID" ? u.activeTier !== "FREE" : u.activeTier === tier)) &&
        (!s || u.name.toLowerCase().includes(s) || u.email.toLowerCase().includes(s) || Boolean(u.targetInstansiNama?.toLowerCase().includes(s))),
    );
  }, [users, search, role, tier]);
  const { rows, page, pages } = paginate(filtered, pageNo, PAGE_SIZE);
  const selected = users.find((u) => u.id === openId);
  const count = (r: ManagedUser["role"]) => num(users.filter((u) => u.role === r).length);
  const regularUsers = users.filter((u) => u.role === "USER").length;
  const paidUsers = users.filter((u) => u.role === "USER" && u.activeTier !== "FREE").length;
  const staffCount = users.filter((u) => u.role === "ADMIN" || u.role === "EDITOR").length;
  const suspendedCount = users.filter((u) => u.status === "SUSPENDED").length;

  return (
    <div className="space-y-5">
      <Figures
        items={[
          {
            label: "Total Pengguna",
            value: num(users.length),
            note: `${num(regularUsers)} akun peserta`,
            icon: Users,
            hero: true,
            onClick: () => {
              setRole("ALL");
              setTier("ALL");
              setPageNo(1);
            },
          },
          {
            label: "Akun Berbayar",
            value: num(paidUsers),
            note: "paket aktif / intensif",
            tone: "emerald",
            icon: Crown,
            onClick: () => {
              setRole("USER");
              setTier("PAID");
              setPageNo(1);
            },
          },
          {
            label: "Tim Admin & Editor",
            value: num(staffCount),
            note: `${count("ADMIN")} admin · ${count("EDITOR")} editor`,
            icon: ShieldCheck,
            onClick: () => {
              setRole("EDITOR");
              setTier("ALL");
              setPageNo(1);
            },
          },
          {
            label: "Status Akun",
            value: num(suspendedCount),
            note: suspendedCount > 0 ? "akun dinonaktifkan" : "semua akun aktif",
            tone: suspendedCount > 0 ? "crimson" : "emerald",
            icon: suspendedCount > 0 ? UserX : UserCheck,
          },
        ]}
      />

      <Panel>
        <div className="space-y-3.5 border-b border-black/[0.05] p-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Segmented
              label="Peran"
              value={role}
              onChange={(v) => {
                setRole(v);
                setPageNo(1);
              }}
              options={[
                { value: "ALL" as const, label: `Semua ${num(users.length)}` },
                { value: "USER" as const, label: `Peserta ${count("USER")}` },
                { value: "EDITOR" as const, label: `Editor ${count("EDITOR")}` },
                { value: "ADMIN" as const, label: `Admin ${count("ADMIN")}` },
              ]}
            />
            <Button variant="dark" onClick={() => setCreating(true)}>
              <Plus aria-hidden className="size-3.5" /> Tambah Pengguna
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPageNo(1);
              }}
              placeholder="Cari nama, email, atau target instansi..."
              className="min-w-60 flex-1"
            />
            <Select
              aria-label="Paket"
              value={tier}
              onChange={(e) => {
                setTier(e.target.value as typeof tier);
                setPageNo(1);
              }}
              className="sm:!w-48"
            >
              <option value="ALL">Semua paket</option>
              <option value="PAID">Semua berbayar</option>
              {Object.entries(TIER_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {rows.length === 0 ? (
          <Empty title="Tidak ada pengguna yang cocok" />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[840px] table-fixed text-[13px]">
              <colgroup>
                <col className="w-[34%]" />
                <col className="w-[13%]" />
                <col className="w-[18%]" />
                <col className="w-[12%]" />
                <col className="w-[14%]" />
                <col className="w-[9%]" />
              </colgroup>
              <thead className="border-b border-black/[0.05] bg-[#F8F9FA]">
                <tr>
                  <th className={`${TH} !pl-6`}>Pengguna</th>
                  <th className={`${TH} !px-4`}>Peran</th>
                  <th className={`${TH} !px-4`}>Paket</th>
                  <th className={`${TH} !px-4 !text-center`}>Tryout</th>
                  <th className={`${TH} !px-5`}>Terdaftar</th>
                  <th className={`${TH} !pr-6 !text-right`}>
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {rows.map((u) => (
                  <tr key={u.id} className="group transition-colors hover:bg-[#F8F9FA]">
                    <td className={`${TD} !py-3.5 !pl-6`}>
                      <div className="flex items-center gap-3">
                        <UserAvatar name={u.name} avatarUrl={u.avatarUrl} size="sm" />
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 font-semibold text-[#0F172A]">
                            <span className="truncate">{u.name}</span>
                            {u.status === "SUSPENDED" && <Badge tone="red">Nonaktif</Badge>}
                          </p>
                          <p className="mt-0.5 truncate text-[11.5px] text-[#64748B]">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className={`${TD} !px-4 !py-3.5`}>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          u.role === "ADMIN"
                            ? "bg-[#0F172A] text-white"
                            : u.role === "EDITOR"
                              ? "bg-[#FEF2F2] text-[#DC2626]"
                              : "bg-[#F4F5F7] text-[#475569]"
                        }`}
                      >
                        {ROLE_LABEL[u.role]}
                      </span>
                    </td>
                    <td className={`${TD} !px-4 !py-3.5`}>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${
                          u.activeTier === "FREE"
                            ? "bg-[#F4F5F7] text-[#64748B]"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        <span
                          className={`size-1.5 rounded-full ${u.activeTier === "FREE" ? "bg-[#94A3B8]" : "bg-emerald-500"}`}
                        />
                        {TIER_LABEL[u.activeTier]}
                      </span>
                    </td>
                    <td className={`${TD} !px-4 !py-3.5 text-center tabular-nums`}>
                      <span
                        className={`inline-flex min-w-10 items-center justify-center rounded-lg px-2.5 py-1 text-[12px] font-semibold ${
                          u.attemptsCount > 0 ? "bg-[#F4F5F7] text-[#0F172A]" : "text-[#94A3B8]"
                        }`}
                      >
                        {num(u.attemptsCount)}×
                      </span>
                    </td>
                    <td className={`${TD} !px-5 !py-3.5 whitespace-nowrap text-[12.5px] text-[#64748B] tabular-nums`}>
                      {tanggal(u.createdAt)}
                    </td>
                    <td className={`${TD} !py-3.5 !pr-6 text-right`}>
                      <Button size="sm" variant="outline" aria-label={`Kelola ${u.name}`} onClick={() => setOpenId(u.id)}>
                        Kelola
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={pages} total={filtered.length} size={PAGE_SIZE} unit="pengguna" onPage={setPageNo} />
      </Panel>

      {creating && (
        <CreateUser
          onClose={() => setCreating(false)}
          onCreated={(u, password) => {
            onChange([u, ...users]);
            setCreating(false);
            setCredential({ email: u.email, password });
          }}
          notify={notify}
        />
      )}
      {selected && (
        <ManageUser
          key={selected.id}
          user={selected}
          isSelf={selected.id === currentUserId}
          onClose={() => setOpenId(null)}
          onSaved={(u) => onChange(users.map((x) => (x.id === u.id ? u : x)))}
          onDeleted={() => {
            onChange(users.filter((x) => x.id !== selected.id));
            setOpenId(null);
          }}
          onPassword={(password) => {
            setOpenId(null);
            setCredential({ email: selected.email, password });
          }}
          notify={notify}
        />
      )}
      {credential && <CredentialDialog credential={credential} onClose={() => setCredential(null)} />}
    </div>
  );
}

function CredentialDialog({ credential, onClose }: { credential: Credential; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <Dialog
      title="Password sementara"
      width="max-w-md"
      onClose={onClose}
      footer={
        <Button variant="dark" onClick={onClose}>
          Sudah saya simpan
        </Button>
      }
    >
      <p className="text-sm text-slate-600">
        Kirim password ini ke <strong className="text-ink">{credential.email}</strong>. Password hanya ditampilkan sekali.
      </p>
      <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface py-2 pl-4 pr-2">
        <code className="num text-base font-semibold text-ink select-all">{credential.password}</code>
        <Button
          size="sm"
          onClick={() =>
            void navigator.clipboard
              ?.writeText(credential.password)
              .then(() => setCopied(true))
              .catch(() => setCopied(false))
          }
        >
          {copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
          {copied ? "Tersalin" : "Salin"}
        </Button>
      </div>
    </Dialog>
  );
}

function RoleOptions() {
  return Object.entries(ROLE_LABEL).map(([v, l]) => (
    <option key={v} value={v}>
      {l}
    </option>
  ));
}
function TierOptions() {
  return Object.entries(TIER_LABEL).map(([v, l]) => (
    <option key={v} value={v}>
      {l}
    </option>
  ));
}

const ROLE_HINT: Record<ManagedUser["role"], string> = {
  USER: "Hanya halaman peserta.",
  EDITOR: "Menulis dan mengajukan soal, mengubah judul paket, dan menangani laporan soal.",
  ADMIN: "Semua menu, termasuk pesanan, harga, dan pengguna.",
};

function CreateUser({ onClose, onCreated, notify }: { onClose: () => void; onCreated: (u: ManagedUser, password: string) => void; notify: Notify }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ManagedUser["role"]>("USER");
  const [tier, setTier] = useState<ManagedUser["activeTier"]>("FREE");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await callApi<{ user: ManagedUser; tempPassword: string }>("/api/admin/users", "POST", { name, email, role, activeTier: role === "USER" ? tier : "FREE" });
    setBusy(false);
    if (!r.ok) return notify(r.error, "error");
    notify(`${r.data.user.name} ditambahkan.`);
    onCreated(r.data.user, r.data.tempPassword);
  };

  return (
    <Dialog
      title="Tambah pengguna"
      onClose={() => !busy && onClose()}
      footer={
        <>
          <Button disabled={busy} onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="form-user" variant="primary" disabled={busy}>
            {busy ? "Menyimpan…" : "Tambah pengguna"}
          </Button>
        </>
      }
    >
      <form id="form-user" onSubmit={(e) => void submit(e)} className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama" className="sm:col-span-2">
          <Input required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Email" className="sm:col-span-2">
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Peran" hint={ROLE_HINT[role]}>
          <Select value={role} onChange={(e) => setRole(e.target.value as ManagedUser["role"])}>
            <RoleOptions />
          </Select>
        </Field>
        {role === "USER" && (
          <Field label="Paket">
            <Select value={tier} onChange={(e) => setTier(e.target.value as ManagedUser["activeTier"])}>
              <TierOptions />
            </Select>
          </Field>
        )}
      </form>
      <p className="mt-4 text-[13px] text-muted">Password sementara dibuat otomatis dan ditampilkan setelah pengguna disimpan.</p>
    </Dialog>
  );
}

function ManageUser({
  user,
  isSelf,
  onClose,
  onSaved,
  onDeleted,
  onPassword,
  notify,
}: {
  user: ManagedUser;
  isSelf: boolean;
  onClose: () => void;
  onSaved: (u: ManagedUser) => void;
  onDeleted: () => void;
  onPassword: (password: string) => void;
  notify: Notify;
}) {
  const [role, setRole] = useState(user.role);
  const [tier, setTier] = useState(user.activeTier);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"reset" | "status" | "delete" | null>(null);
  const roleChanged = role !== user.role;
  // Staf selalu mendapat akses penuh, jadi paketnya tidak diatur dari sini
  const tierChanged = role === "USER" && user.role === "USER" && tier !== user.activeTier;
  const active = user.status === "ACTIVE";

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    await fn();
    setBusy(false);
  };
  const patch = (body: Record<string, unknown>, message: string) =>
    run(async () => {
      const r = await callApi<{ user: ManagedUser }>("/api/admin/users", "PATCH", { id: user.id, action: "update", ...body });
      if (!r.ok) return notify(r.error, "error");
      onSaved(r.data.user);
      setTier(r.data.user.activeTier);
      setConfirm(null);
      notify(message);
    });
  const reset = () =>
    run(async () => {
      const r = await callApi<{ tempPassword: string }>("/api/admin/users", "PATCH", { id: user.id, action: "reset_password" });
      if (!r.ok) return notify(r.error, "error");
      onPassword(r.data.tempPassword);
    });
  const remove = () =>
    run(async () => {
      const r = await callApi(`/api/admin/users?id=${encodeURIComponent(user.id)}`, "DELETE");
      if (!r.ok) return notify(r.error, "error");
      notify(`Akun ${user.name} dihapus.`);
      onDeleted();
    });

  const facts: [string, string][] = [
    ["Terdaftar", tanggal(user.createdAt)],
    ["Tryout dikerjakan", num(user.attemptsCount)],
    ["Jalur", JALUR_LABEL[user.jalurKebutuhan]],
    ["Instansi target", user.targetInstansiNama ?? "Belum dipilih"],
    ["Jurusan", user.prodiLabel ?? "Belum dipilih"],
  ];

  return (
    <Dialog side width="max-w-md" title="Kelola pengguna" onClose={() => !busy && onClose()}>
      <div className="flex items-center gap-3">
        <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="lg" tone="soft" />
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
            {user.name} {!active && <Badge tone="red">Dinonaktifkan</Badge>}
          </p>
          <p className="text-[13px] text-muted wrap-anywhere">{user.email}</p>
        </div>
      </div>
      <dl className="mt-5 divide-y divide-line border-y border-line text-[13.5px]">
        {facts.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2">
            <dt className="text-muted">{k}</dt>
            <dd className="text-right text-ink">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 space-y-4">
        <Field label="Peran" hint={isSelf ? "Peran akun sendiri tidak bisa diubah di sini." : ROLE_HINT[role]}>
          <Select value={role} disabled={isSelf || busy} onChange={(e) => setRole(e.target.value as ManagedUser["role"])}>
            <RoleOptions />
          </Select>
        </Field>
        {role === "USER" && user.role === "USER" ? (
          <Field label="Paket" hint={tierChanged ? "Menggantikan paket yang sedang berjalan. Masa aktif dihitung ulang dari hari ini." : undefined}>
            <Select value={tier} disabled={busy} onChange={(e) => setTier(e.target.value as ManagedUser["activeTier"])}>
              <TierOptions />
            </Select>
          </Field>
        ) : (
          <p className="text-[13px] text-muted">{user.role === "USER" ? "Staf otomatis mendapat akses ke semua paket." : "Akun staf mendapat akses ke semua paket."}</p>
        )}
        <Button
          variant="dark"
          disabled={busy || (!roleChanged && !tierChanged)}
          onClick={() => void patch({ ...(roleChanged ? { role } : {}), ...(tierChanged ? { activeTier: tier } : {}) }, `Data ${user.name} disimpan.`)}
        >
          Simpan perubahan
        </Button>
      </div>

      <div className="mt-7 flex flex-wrap gap-2 border-t border-line pt-5">
        <Button disabled={busy} onClick={() => setConfirm("reset")}>
          Reset password
        </Button>
        {!isSelf && (
          <>
            <Button disabled={busy} onClick={() => setConfirm("status")}>
              {active ? "Nonaktifkan" : "Aktifkan lagi"}
            </Button>
            <Button variant="danger" disabled={busy} onClick={() => setConfirm("delete")}>
              Hapus akun
            </Button>
          </>
        )}
      </div>

      {confirm === "reset" && (
        <ConfirmDialog title="Reset password?" confirmLabel="Reset password" busy={busy} onClose={() => setConfirm(null)} onConfirm={() => void reset()}>
          Password lama {user.name} langsung tidak berlaku dan semua perangkatnya keluar.{isSelf && " Anda juga harus masuk lagi dengan password baru."}
        </ConfirmDialog>
      )}
      {confirm === "status" && (
        <ConfirmDialog
          title={active ? "Nonaktifkan akun?" : "Aktifkan akun lagi?"}
          confirmLabel={active ? "Nonaktifkan" : "Aktifkan"}
          danger={active}
          busy={busy}
          onClose={() => setConfirm(null)}
          onConfirm={() => void patch({ status: active ? "SUSPENDED" : "ACTIVE" }, `Akun ${user.name} ${active ? "dinonaktifkan" : "aktif lagi"}.`)}
        >
          {active ? `${user.name} langsung keluar dan tidak bisa masuk sampai diaktifkan lagi. Datanya tetap tersimpan.` : `${user.name} bisa masuk lagi dengan password yang sama.`}
        </ConfirmDialog>
      )}
      {confirm === "delete" && (
        <ConfirmDialog title="Hapus akun ini?" confirmLabel="Hapus akun" danger busy={busy} onClose={() => setConfirm(null)} onConfirm={() => void remove()}>
          Akun <strong className="text-ink">{user.email}</strong> beserta paket aktif dan formasi tersimpannya dihapus permanen. Kalau hanya ingin memblokir, pilih
          Nonaktifkan.
        </ConfirmDialog>
      )}
    </Dialog>
  );
}
