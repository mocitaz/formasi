"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Copy, Crown, Hourglass, UserPlus, Users } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { num, relatif, tanggal } from "@/lib/format";
import type { ManagedUser } from "@/lib/tryout/runtime";
import { JALUR_LABEL, ROLE_LABEL, TIER_LABEL } from "./labels";
import { Button, buttonClass, callApi, ConfirmDialog, Dialog, Empty, Field, Input, Pagination, Panel, SearchInput, Segmented, Select, type Notify, EMPTY_PROOF, ProofFields, proofReady } from "./ui";

import type { userInsights, userPage } from "@/lib/auth/admin-users";
import { PageHeader, StatCards, StatusText, TabLabel } from "./page";
import { PAGE_SIZE } from "@/lib/admin/page";
import { useAdminPage } from "./useAdminPage";

const COLUMNS = "grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,.8fr)_minmax(0,.8fr)_minmax(0,1fr)_minmax(0,.9fr)_72px]";
export type Credential = { email: string; password: string };

export function UsersView({
  currentUserId,
  notify,
  onDetail,
}: {
  currentUserId?: string;
  notify: Notify;
  onDetail: (id: string) => void;
}) {
  const initial = useSearchParams().get("q") ?? "";
  const [view, setView] = useState<"list" | "stats">("list");
  const [search, setSearch] = useState(initial);
  const [role, setRole] = useState<"ALL" | ManagedUser["role"]>("ALL");
  const [tier, setTier] = useState<"ALL" | "PAID" | ManagedUser["activeTier"]>("ALL");
  const [neverTried, setNeverTried] = useState(false);
  const [pageNo, setPageNo] = useState(1);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [credential, setCredential] = useState<Credential | null>(null);

  const params = new URLSearchParams({ search, role, tier, page: String(pageNo), ...(neverTried ? { tryout: "never" } : {}) });
  const { data, message, refreshing, reload } = useAdminPage<Awaited<ReturnType<typeof userPage>>>("/api/admin/users?" + params, "stats");
  const { data: insights } = useAdminPage<Awaited<ReturnType<typeof userInsights>>>("/api/admin/users/insights");
  if (!data) return message;
  const { users: rows, stats, page, pages, total } = data;
  const selected = rows.find(u => u.id === openId);
  const staff = stats.ADMIN + stats.EDITOR;
  const all = stats.USER + staff;
  const pick = (r: typeof role, t: typeof tier) => {
    setRole(r);
    setTier(t);
    setNeverTried(false);
    setPageNo(1);
    setView("list");
  };
  // Angkanya hanya menghitung peserta, jadi daftarnya juga
  const filterNever = (on: boolean) => {
    setNeverTried(on);
    setRole(on ? "USER" : "ALL");
    setPageNo(1);
  };
  const allUsers = role === "USER" && tier === "ALL" && !neverTried;
  const signups = insights?.signups ?? [];
  const peak = Math.max(1, ...signups.map((d) => d.n));
  const recent = signups.slice(-7).reduce((sum, d) => sum + d.n, 0);

  return (
    <div className="mx-auto max-w-[1080px] space-y-6">
      <PageHeader title="Pengguna" desc={stats.suspended ? `Akun peserta dan tim, ${num(stats.suspended)} nonaktif` : "Akun peserta dan tim"}>
        <a href={`/api/admin/users/csv?${params}`} className={buttonClass("outline")}>Unduh CSV</a>
        <Button variant="primary" onClick={() => setCreating(true)}>Tambah pengguna</Button>
      </PageHeader>

      <StatCards items={[
        { label: "Peserta", value: num(stats.USER), note: `${num(staff)} akun tim`, icon: Users, tone: "blue", active: allUsers, onClick: () => pick(allUsers ? "ALL" : "USER", "ALL") },
        { label: "Berbayar", value: num(stats.paid), note: `${stats.USER ? Math.round((stats.paid * 100) / stats.USER) : 0}% dari peserta`, icon: Crown, tone: "green", active: tier === "PAID", onClick: () => (tier === "PAID" ? pick("ALL", "ALL") : pick("USER", "PAID")) },
        { label: "Pendaftar baru", value: insights ? num(recent) : "…", note: "7 hari terakhir", icon: UserPlus, tone: "violet" },
        { label: "Belum tryout", value: insights ? num(insights.neverTried) : "…", note: "belum pernah mencoba", icon: Hourglass, tone: "amber", active: neverTried, onClick: () => { filterNever(!neverTried); setView("list"); } },
      ]} />

      <Panel>
        <div className="flex flex-wrap items-center gap-2 p-3.5 pb-3 sm:p-4 sm:pb-3">
          <Segmented label="Tampilan" value={view} onChange={setView} options={[
            { value: "list", label: <TabLabel n={num(all)}>Daftar</TabLabel> },
            { value: "stats", label: "Statistik" },
          ]} />
          {view === "list" && (
            <>
              <SearchInput value={search} onChange={(v) => { setSearch(v); setPageNo(1); }} placeholder="Cari nama, email, atau instansi" className="w-full sm:ml-auto sm:w-64" />
              <div className="grid w-full grid-cols-2 gap-2 pt-1 sm:flex">
                <Select aria-label="Peran" value={role} onChange={(e) => { setRole(e.target.value as typeof role); setPageNo(1); }} className="sm:w-44">
                  <option value="ALL">Semua peran</option>
                  <option value="USER">Peserta ({num(stats.USER)})</option>
                  <option value="EDITOR">Editor ({num(stats.EDITOR)})</option>
                  <option value="ADMIN">Admin ({num(stats.ADMIN)})</option>
                </Select>
                <Select aria-label="Paket" value={tier} onChange={(e) => { setTier(e.target.value as typeof tier); setPageNo(1); }} className="sm:w-44">
                  <option value="ALL">Semua paket</option>
                  <option value="PAID">Semua berbayar</option>
                  {Object.entries(TIER_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </Select>
                <Select aria-label="Aktivitas tryout" value={neverTried ? "never" : "all"} onChange={(e) => filterNever(e.target.value === "never")} className="max-sm:col-span-2 sm:w-48">
                  <option value="all">Semua aktivitas</option>
                  <option value="never">Belum pernah tryout{insights && ` (${num(insights.neverTried)})`}</option>
                </Select>
              </div>
            </>
          )}
        </div>

        {view === "stats" ? (
          <div className="grid gap-x-12 gap-y-7 px-4 pt-3 pb-6 sm:px-5 lg:grid-cols-2">
            <section>
              <h2 className="text-[12.5px] font-semibold text-slate-900">Pendaftar 14 hari</h2>
              <p className="mt-0.5 text-[12px] text-slate-500">Peserta baru per hari</p>
              <div className="mt-5 flex h-32 items-end gap-1.5 border-b border-slate-100">
                {signups.map((d) => (
                  <span key={d.date} title={`${tanggal(d.date)} · ${num(d.n)} pendaftar`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                    {d.n > 0 && <span className="text-[11px] text-slate-700 tabular-nums">{num(d.n)}</span>}
                    <span className={`w-full rounded-t ${d.n ? "bg-maroon-600" : "bg-slate-200"}`} style={{ height: `${d.n ? Math.max(6, (d.n / peak) * 82) : 1}%` }} />
                  </span>
                ))}
              </div>
              <div className="mt-2 flex justify-between text-[11px] text-slate-500">
                <span>{signups[0] && tanggal(signups[0].date)}</span>
                <span>{signups.length > 0 && tanggal(signups[signups.length - 1].date)}</span>
              </div>
            </section>
            <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
              <Shares title="Cara masuk" rows={[
                ["Google", insights?.methods.google ?? 0], ["Email", insights?.methods.email ?? 0],
                ["Google dan email", insights?.methods.both ?? 0], ["Belum diatur", insights?.methods.none ?? 0],
              ]} />
              <Shares title="Paket" rows={Object.entries(TIER_LABEL).map(([k, label]) => [label, insights?.tiers[k as ManagedUser["activeTier"]] ?? 0])} />
            </div>
          </div>
        ) : <>
        <div className="admin-rows px-3.5 pb-3 sm:px-4" data-stale={refreshing}>{rows.length === 0 ? (
          <Empty title="Tidak ada pengguna yang cocok" />
        ) : (
          <>
            <div className={`grid ${COLUMNS} min-h-8 items-center gap-x-4 rounded-lg bg-surface px-3 text-[11.5px] text-slate-500`}>
              <span>Pengguna</span>
              <span className="hidden lg:block">Masuk lewat</span>
              <span className="hidden lg:block">Paket</span>
              <span className="hidden lg:block">Tryout</span>
              <span className="hidden lg:block">Terakhir aktif</span>
              <span />
            </div>
            <ul className="divide-y divide-slate-100">
              {rows.map((u) => (
                <li key={u.id} className={`relative grid ${COLUMNS} items-center gap-x-4 rounded-lg px-3 py-2.5 text-[12px] text-slate-500 hover:bg-surface`}>
                  <div className="flex min-w-0 items-center gap-2.5">
                    <UserAvatar name={u.name} avatarUrl={u.avatarUrl} className="size-7!" />
                    <div className="min-w-0">
                      {/* Seluruh baris membuka detail */}
                      <button type="button" onClick={() => onDetail(u.id)} className="block max-w-full truncate text-left text-[12.5px] text-slate-900 after:absolute after:inset-0">{u.name}</button>
                      <p className="truncate text-[11.5px] text-slate-500">
                        {u.status === "SUSPENDED" && <span className="text-maroon-600">Nonaktif · </span>}{u.email}
                      </p>
                    </div>
                  </div>
                  <span className="hidden truncate lg:block"><LoginMethods hasPassword={u.hasPassword} hasGoogle={u.hasGoogle} /></span>
                  <Cell value={u.role === "USER" ? TIER_LABEL[u.activeTier] : ROLE_LABEL[u.role]} note={u.role !== "USER" ? "Tim" : u.paidOrders ? `${num(u.paidOrders)} transaksi` : undefined} />
                  <Cell value={u.attemptsCount ? `${num(u.attemptsCount)} kali` : "Belum"} note={u.targetInstansiNama ?? undefined} />
                  <Cell value={u.lastActiveAt ? relatif(u.lastActiveAt) : "Belum tercatat"} note={`Daftar ${tanggal(u.createdAt)}`} />
                  <Button size="sm" className="relative justify-self-end" aria-label={`Kelola ${u.name}`} onClick={() => setOpenId(u.id)}>Kelola</Button>
                </li>
              ))}
            </ul>
          </>
        )}</div>
        <Pagination page={page} pages={pages} total={total} size={PAGE_SIZE} unit="pengguna" onPage={setPageNo} />
        </>}
      </Panel>

      {creating && (
        <CreateUser
          onClose={() => setCreating(false)}
          onCreated={(u, password) => {
            reload();
            setCreating(false);
            setCredential({ email: u.email, password });
          }}
          notify={notify}
        />
      )}
      {selected && (
        <ManageUser
          onDetail={() => onDetail(selected.id)}
          key={selected.id}
          user={selected}
          isSelf={selected.id === currentUserId}
          onClose={() => setOpenId(null)}
          onSaved={reload}
          onDeleted={() => {
            reload();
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

function Shares({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <section>
      <h2 className="text-[12.5px] font-semibold text-slate-900">{title}</h2>
      <ul className="mt-2 divide-y divide-slate-100 text-[12px]">
        {rows.map(([label, n]) => (
          <li key={label} className="flex justify-between gap-3 py-2">
            <span className="truncate text-slate-500">{label}</span><b className="font-semibold text-slate-900 tabular-nums">{num(n)}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Cell({ value, note }: { value: string; note?: string }) {
  return (
    <div className="hidden min-w-0 lg:block">
      <p className="truncate text-slate-700" suppressHydrationWarning>{value}</p>
      {note && <p className="truncate text-[11.5px] text-slate-500">{note}</p>}
    </div>
  );
}

export function LoginMethods({ hasPassword, hasGoogle }: { hasPassword?: boolean; hasGoogle?: boolean }) {
  return <>{[hasGoogle && "Google", hasPassword && "Email"].filter(Boolean).join(" dan ") || "Belum diatur"}</>;
}

export function CredentialDialog({ credential, onClose }: { credential: Credential; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <Dialog
      title="Password sementara"
      width="max-w-md"
      onClose={onClose}
      footer={
        <Button variant="primary" onClick={onClose}>
          Sudah saya simpan
        </Button>
      }
    >
      <p className="text-[12.5px] text-slate-600">
        Kirim password ini ke <strong className="text-ink">{credential.email}</strong>. Password hanya ditampilkan sekali.
      </p>
      <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-surface py-2 pl-4 pr-2">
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
  const [proof, setProof] = useState(EMPTY_PROOF);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await callApi<{ user: ManagedUser; tempPassword: string }>("/api/admin/users", "POST", { name, email, role, activeTier: role === "USER" ? tier : "FREE", ...proof });
    setBusy(false);
    setProof((p) => ({ ...p, password: "" }));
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
          <Button type="submit" form="form-user" variant="primary" disabled={busy || !proofReady(proof)}>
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
        <div className="-mt-4 sm:col-span-2"><ProofFields value={proof} onChange={setProof} /></div>
      </form>
      <p className="mt-4 text-[12.5px] text-muted">Password sementara dibuat otomatis dan ditampilkan setelah pengguna disimpan.</p>
    </Dialog>
  );
}

export function ManageUser({
  user,
  isSelf,
  onClose,
  onSaved,
  onDeleted,
  onPassword,
  onDetail,
  notify,
}: {
  onDetail?: () => void;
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
  const [confirm, setConfirm] = useState<"save" | "reset" | "status" | "delete" | null>(null);
  const [proof, setProof] = useState(EMPTY_PROOF);
  const roleChanged = role !== user.role;
  // Staf selalu mendapat akses penuh, jadi paketnya tidak diatur dari sini
  const tierChanged = role === "USER" && user.role === "USER" && tier !== user.activeTier;
  const active = user.status === "ACTIVE";

  const closeConfirm = () => {
    setConfirm(null);
    setProof(EMPTY_PROOF);
  };
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    await fn();
    setBusy(false);
  };
  const patch = (body: Record<string, unknown>, message: string) =>
    run(async () => {
      const r = await callApi<{ user: ManagedUser }>("/api/admin/users", "PATCH", { id: user.id, action: "update", ...body, ...proof });
      setProof((p) => ({ ...p, password: "" }));
      if (!r.ok) return notify(r.error, "error");
      onSaved(r.data.user);
      setTier(r.data.user.activeTier);
      closeConfirm();
      notify(message);
    });
  const reset = () =>
    run(async () => {
      const r = await callApi<{ tempPassword: string }>("/api/admin/users", "PATCH", { id: user.id, action: "reset_password", ...proof });
      setProof((p) => ({ ...p, password: "" }));
      if (!r.ok) return notify(r.error, "error");
      onPassword(r.data.tempPassword);
    });
  const remove = () =>
    run(async () => {
      const r = await callApi(`/api/admin/users?id=${encodeURIComponent(user.id)}`, "DELETE", proof);
      setProof((p) => ({ ...p, password: "" }));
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
    ["Terakhir aktif", user.lastActiveAt ? relatif(user.lastActiveAt) : "Belum tercatat"],
  ];

  return (
    <Dialog
      side
      width="max-w-xl"
      title="Kelola pengguna"
      onClose={() => !busy && onClose()}
      footer={
        <>
          {onDetail && <Button className="mr-auto" onClick={onDetail}>Lihat profil lengkap</Button>}
          <Button disabled={busy} onClick={onClose}>Tutup</Button>
          <Button
            variant="primary"
            disabled={busy || (!roleChanged && !tierChanged)}
            onClick={() => setConfirm("save")}
          >
            Simpan
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <div className="flex items-center gap-3.5">
          <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="lg" tone="soft" />
          <div className="min-w-0 flex-1 text-[12px] text-slate-500">
            <p className="truncate text-[13px] font-semibold text-slate-900">{user.name}</p>
            <p className="truncate">{user.email}</p>
            <p className="mt-1">
              <StatusText tone={active ? "green" : "red"}>{active ? "Aktif" : "Nonaktif"}</StatusText> · {ROLE_LABEL[user.role]} · {user.role === "USER" ? TIER_LABEL[user.activeTier] : "Akses penuh"}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200/70 bg-slate-100">
          {facts.map(([k, v]) => (
            <div key={k} className="bg-white px-3.5 py-2.5">
              <dt className="text-[11px] text-slate-500">{k}</dt>
              <dd className="mt-0.5 truncate text-[12.5px] text-slate-900" title={v}>{v}</dd>
            </div>
          ))}
        </dl>

        <section>
          <h3 className="text-[12.5px] font-semibold text-slate-900">Akses</h3>
          <div className="mt-3 grid gap-3.5 sm:grid-cols-2">
            <Field label="Peran" hint={isSelf ? "Peran akun sendiri tidak bisa diubah di sini." : ROLE_HINT[role]}>
              <Select value={role} disabled={isSelf || busy} onChange={(e) => setRole(e.target.value as ManagedUser["role"])}>
                <RoleOptions />
              </Select>
            </Field>
            {role === "USER" && user.role === "USER" ? (
              <Field label="Paket" hint={tierChanged ? "Mengganti akses manual, dihitung dari hari ini. Akses yang dibeli tidak berubah." : "Diubah manual, tanpa pesanan."}>
                <Select value={tier} disabled={busy} onChange={(e) => setTier(e.target.value as ManagedUser["activeTier"])}>
                  <TierOptions />
                </Select>
              </Field>
            ) : (
              <Field label="Paket" hint="Tim otomatis mendapat semua paket.">
                <Select value="staff" disabled><option value="staff">Akses penuh</option></Select>
              </Field>
            )}
          </div>
        </section>

        <section>
          <h3 className="text-[12.5px] font-semibold text-slate-900">Tindakan akun</h3>
          <ul className="mt-1 divide-y divide-slate-100">
            {([
              { id: "reset", title: "Reset password", note: "Buat password sementara, semua perangkat keluar.", label: "Reset", show: true },
              { id: "status", title: active ? "Nonaktifkan akun" : "Aktifkan lagi", note: active ? "Tidak bisa masuk, datanya tetap ada." : "Bisa masuk dengan password yang sama.", label: active ? "Nonaktifkan" : "Aktifkan", show: !isSelf },
              { id: "delete", title: "Hapus akun", note: "Permanen. Ditolak bila ada riwayat ujian atau pembayaran.", label: "Hapus", show: !isSelf },
            ] as const).filter((x) => x.show).map(({ id, title, note, label }) => (
              <li key={id} className="flex items-center gap-4 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] text-slate-900">{title}</span>
                  <span className="block text-[11px] text-slate-500">{note}</span>
                </span>
                <Button size="sm" variant={id === "delete" ? "danger" : "outline"} disabled={busy} onClick={() => setConfirm(id)}>{label}</Button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {confirm === "save" && (
        <ConfirmDialog title="Simpan perubahan akses?" confirmLabel="Simpan" busy={busy} disabled={!proofReady(proof)} onClose={closeConfirm}
          onConfirm={() => void patch({ ...(roleChanged ? { role } : {}), ...(tierChanged ? { activeTier: tier } : {}) }, `Data ${user.name} disimpan.`)}>
          {roleChanged && <p>Peran {user.name}: {ROLE_LABEL[user.role]} menjadi <strong className="text-ink">{ROLE_LABEL[role]}</strong>.</p>}
          {tierChanged && <p>Paket {user.name}: {TIER_LABEL[user.activeTier]} menjadi <strong className="text-ink">{TIER_LABEL[tier]}</strong>.</p>}
          {tierChanged && Boolean(user.paidOrders) && <p className="mt-2">Akun ini punya {num(user.paidOrders ?? 0)} pesanan lunas. Akses yang dibeli hanya bisa dicabut lewat menu Pesanan.</p>}
          <ProofFields value={proof} onChange={setProof} />
        </ConfirmDialog>
      )}
      {confirm === "reset" && (
        <ConfirmDialog title="Reset password?" confirmLabel="Reset password" busy={busy} disabled={!proofReady(proof)} onClose={closeConfirm} onConfirm={() => void reset()}>
          Password lama {user.name} langsung tidak berlaku dan semua perangkatnya keluar.{isSelf && " Kamu juga harus masuk lagi dengan password baru."}
          <ProofFields value={proof} onChange={setProof} />
        </ConfirmDialog>
      )}
      {confirm === "status" && (
        <ConfirmDialog
          title={active ? "Nonaktifkan akun?" : "Aktifkan akun lagi?"}
          confirmLabel={active ? "Nonaktifkan" : "Aktifkan"}
          danger={active}
          busy={busy}
          disabled={!proofReady(proof)}
          onClose={closeConfirm}
          onConfirm={() => void patch({ status: active ? "SUSPENDED" : "ACTIVE" }, `Akun ${user.name} ${active ? "dinonaktifkan" : "aktif lagi"}.`)}
        >
          {active ? `${user.name} langsung keluar dan tidak bisa masuk sampai diaktifkan lagi. Datanya tetap tersimpan.` : `${user.name} bisa masuk lagi dengan password yang sama.`}
          <ProofFields value={proof} onChange={setProof} />
        </ConfirmDialog>
      )}
      {confirm === "delete" && (
        <ConfirmDialog title="Hapus akun ini?" confirmLabel="Hapus akun" danger busy={busy} disabled={!proofReady(proof)} onClose={closeConfirm} onConfirm={() => void remove()}>
          Akun <strong className="text-ink">{user.email}</strong> beserta paket aktif dan formasi tersimpannya dihapus permanen. Kalau hanya ingin memblokir, pilih
          Nonaktifkan.
          <ProofFields value={proof} onChange={setProof} />
        </ConfirmDialog>
      )}
    </Dialog>
  );
}
