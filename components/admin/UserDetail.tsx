"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, Copy, Settings2 } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { num, relatif, tanggal, tanggalJam } from "@/lib/format";
import type { ParticipantDetail } from "@/lib/admin/participant";
import { JALUR_LABEL, ORDER_LABEL, ORDER_TONE, ROLE_LABEL, TIER_LABEL } from "./labels";
import { AttemptButtons, ParticipantConfirm, type ParticipantAction } from "./ParticipantActions";
import { Badge, Button, callApi, Empty, Panel, PanelHeader, Segmented, type Notify } from "./ui";
import { PageLoading } from "./Loading";
import { heroPrimary, statSize } from "./PageHero";
import { CredentialDialog, LoginMethods, ManageUser, type Credential } from "./Users";

type Tab = "activity" | "attempts" | "orders";
const SIGNUP = { google: "Daftar lewat Google", email: "Daftar lewat email", admin: "Dibuatkan Admin" };

/** Satu peserta dalam satu halaman: siapa, masuk lewat apa, dan apa yang sudah dilakukan. */
export function UserDetail({ id, currentUserId, onBack, notify }: { id: string; currentUserId?: string; onBack: () => void; notify: Notify }) {
  const [data, setData] = useState<ParticipantDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<ParticipantAction | null>(null);
  const [tab, setTab] = useState<Tab>("activity");
  const [manage, setManage] = useState(false);
  const [credential, setCredential] = useState<Credential | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const r = await callApi<ParticipantDetail>(`/api/admin/participants?id=${encodeURIComponent(id)}`);
    if (r.ok) setData(r.data);
    else setError(r.error);
  }, [id]);
  useEffect(() => void load(), [load]);

  const back = (
    <Button size="sm" variant="ghost" onClick={onBack}>
      <ArrowLeft aria-hidden className="size-3.5" /> Semua pengguna
    </Button>
  );
  if (!data) {
    return (
      <div className="space-y-3">
        {back}
        {error ? <Panel><Empty title={error} /></Panel> : <PageLoading />}
      </div>
    );
  }
  const { user, account, attempts, openSessions, orders, archive } = data;
  const paid = orders.filter((o) => o.status === "PAID").reduce((sum, o) => sum + o.amount, 0);
  const trend = attempts.slice(0, 14).reverse();
  const lastSkd = attempts.find((a) => a.examType === "SKD" && a.full);
  const best = Math.max(0, ...attempts.map((a) => a.scoreTotal));
  const average = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.scoreTotal, 0) / attempts.length) : 0;
  const passed = attempts.filter((a) => a.passedPg).length;

  const activity = [
    { at: user.createdAt, title: account.signup ? SIGNUP[account.signup] : "Akun dibuat", note: user.email },
    ...account.logins.filter((e) => !e.registered).map((e) => ({ at: e.createdAt, title: `Masuk lewat ${e.method === "google" ? "Google" : "email"}`, note: "" })),
    ...attempts.map((a) => ({ at: a.submittedAt, title: `Mengumpulkan ${a.packageTitle}`, note: `Skor ${a.scoreTotal}` })),
    ...orders.map((o) => ({ at: o.createdAt, title: `Pesanan ${o.productTitle}`, note: `Rp${num(o.amount)} · ${ORDER_LABEL[o.status as keyof typeof ORDER_LABEL] ?? o.status}` })),
    ...archive.map((a) => ({ at: a.archivedAt, title: `Percobaan dibuka ulang: ${a.packageTitle}`, note: `${a.actor} · ${a.reason}` })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const accountRows: [string, React.ReactNode][] = [
    ["Cara daftar", account.signup ? SIGNUP[account.signup] : "Tidak tercatat"],
    ["Bisa masuk dengan", <LoginMethods key="m" hasPassword={account.hasPassword} hasGoogle={account.hasGoogle} />],
    ["Email", account.emailVerifiedAt ? `Terverifikasi ${tanggal(account.emailVerifiedAt)}` : account.hasGoogle ? "Diverifikasi Google" : "Belum terverifikasi"],
    ["Terdaftar", tanggalJam(user.createdAt)],
    ["Masuk terakhir", account.lastLoginAt ? tanggalJam(account.lastLoginAt) : "Belum tercatat"],
    ["Sesi aktif", account.activeSessions ? `${num(account.activeSessions)} sesi` : "Tidak sedang masuk"],
  ];
  const filled = [user.targetInstansiNama, user.prodiLabel, user.jenjang, user.avatarUrl].filter(Boolean).length;
  const profileRows: [string, React.ReactNode][] = [
    ["Target instansi", user.targetInstansiNama || "Belum dipilih"],
    ["Program studi", user.prodiLabel || "Belum diisi"],
    ["Jenjang", user.jenjang || "Belum diisi"],
    ["Jalur", JALUR_LABEL[user.jalurKebutuhan]],
    ["Paket", user.role === "USER" ? TIER_LABEL[user.activeTier] : "Akses penuh (tim)"],
    ["Kelengkapan profil", `${filled} dari 4 terisi`],
  ];
  const list = (rows: [string, React.ReactNode][]) => (
    <dl className="divide-y divide-black/[0.05] px-5 pb-2 text-[12.5px]">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-start justify-between gap-4 py-2.5">
          <dt className="shrink-0 text-slate-500">{label}</dt>
          <dd className="text-right font-medium text-slate-900">{value}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      {back}

      <div className="grid items-stretch gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="relative flex items-center overflow-hidden rounded-[20px] bg-maroon-800 p-5 text-white sm:min-h-[264px] sm:p-7">
          <div aria-hidden className="absolute inset-y-0 right-0 w-[44%] bg-maroon-600 [clip-path:polygon(24%_0,100%_0,100%_100%,0_100%)]" />
          <div className="relative flex w-full flex-wrap items-center gap-x-5 gap-y-4">
            <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="lg" tone="soft" className="size-20! ring-4 ring-white/25" />
            <div className="min-w-0 flex-1 basis-52">
              <p className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                {[ROLE_LABEL[user.role], user.role === "USER" ? TIER_LABEL[user.activeTier] : "Akses penuh", ...(user.status === "SUSPENDED" ? ["Nonaktif"] : [])].map((x) => (
                  <span key={x} className="rounded-full bg-black/25 px-2.5 py-0.5">{x}</span>
                ))}
              </p>
              <h1 title={user.name} className="mt-2 line-clamp-2 pb-0.5 text-[clamp(20px,2.4vw,27px)] leading-[1.15] font-bold tracking-[-0.035em] [overflow-wrap:anywhere]">{user.name}</h1>
              <button type="button" aria-label="Salin email" className="mt-0.5 inline-flex max-w-full items-center gap-1.5 text-[13px] text-maroon-50 hover:text-white"
                onClick={() => void navigator.clipboard?.writeText(user.email).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}>
                <span className="truncate">{user.email}</span> {copied ? <Check className="size-3.5 shrink-0" /> : <Copy className="size-3.5 shrink-0" />}
              </button>
              <p className="mt-1 text-[12px] text-maroon-100" suppressHydrationWarning>
                Bergabung {relatif(user.createdAt)}{account.lastLoginAt && ` · masuk terakhir ${relatif(account.lastLoginAt)}`}
              </p>
              <button type="button" className={`${heroPrimary} mt-4`} onClick={() => setManage(true)}><Settings2 aria-hidden className="size-4" /> Kelola akun</button>
            </div>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[20px] bg-slate-100 shadow-[0_3px_18px_#401a2008]">
          {[
            ["Tryout selesai", num(attempts.length), passed ? `${num(passed)} lolos PG` : "belum ada lolos PG"],
            ["Skor tertinggi", attempts.length ? num(best) : "–", attempts.length ? `rata-rata ${num(average)}` : "belum ada"],
            ["Total bayar", `Rp${num(paid)}`, `${num(orders.filter((o) => o.status === "PAID").length)} transaksi lunas`],
            ["Belum dikumpulkan", num(openSessions.length), openSessions.length ? "ada sesi terbuka" : "tidak ada"],
          ].map(([label, value, note]) => (
            <div key={label} className="flex min-w-0 flex-col justify-center bg-white px-5 py-4">
              <dt className="text-[12px] text-slate-500">{label}</dt>
              <dd className={`mt-1.5 leading-none font-semibold tracking-[-0.03em] text-slate-900 tabular-nums ${statSize(value)}`}>{value}</dd>
              <dd className="mt-1.5 text-[11.5px] text-slate-500">{note}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="grid items-stretch gap-4 sm:gap-5 xl:grid-cols-2">
        <Panel><PanelHeader title="Akun dan login" desc="Cara daftar dan sesi yang masih aktif." />{list(accountRows)}</Panel>
        <Panel><PanelHeader title="Profil seleksi" desc="Diisi peserta di halaman Profil." />{list(profileRows)}</Panel>
        <Panel className="flex flex-col">
          <PanelHeader title="Skor dari waktu ke waktu" desc="14 percobaan terakhir." />
          {trend.length === 0 ? <Empty title="Belum ada percobaan" /> : (
            <div className="flex flex-1 items-end gap-2 px-5 pt-4 pb-5">
              {trend.map((a) => (
                <div key={a.id} className="flex h-40 min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${a.packageTitle} · ${a.scoreTotal}`}>
                  <span className="text-[10.5px] text-slate-500 tabular-nums">{a.scoreTotal}</span>
                  <span className={`w-full max-w-10 rounded-t-md ${a.passedPg ? "bg-emerald-600" : "bg-maroon-600"}`} style={{ height: `${Math.max(3, (a.scoreTotal / Math.max(1, best)) * 82)}%` }} />
                </div>
              ))}
            </div>
          )}
        </Panel>
        <Panel className="flex flex-col">
          <PanelHeader title="SKD penuh terakhir" desc={lastSkd ? `${lastSkd.packageTitle} · ${tanggal(lastSkd.submittedAt)}` : "Paket 110 soal."} />
          {!lastSkd ? <Empty title="Belum pernah SKD penuh" /> : (
            <div className="flex flex-1 flex-col justify-center gap-4 px-5 py-4">
              {([["TWK", lastSkd.twk, 150, 65], ["TIU", lastSkd.tiu, 175, 80], ["TKP", lastSkd.tkp, 225, 166]] as const).map(([k, v, max, min]) => {
                const threshold = user.jalurKebutuhan === "UMUM" ? min : null;
                return (
                  <div key={k}>
                    <span className="flex justify-between text-[12.5px]"><b className="text-slate-900">{k}</b>
                      <span className="text-slate-500 tabular-nums"><b className={threshold && v < threshold ? "text-maroon-700" : "text-slate-900"}>{v}</b> / {max}{threshold ? ` · ambang ${threshold}` : ""}</span>
                    </span>
                    <span className="relative mt-1.5 block h-2 rounded-full bg-slate-100">
                      <span className="block h-full rounded-full bg-maroon-600" style={{ width: `${Math.min(100, (v / max) * 100)}%` }} />
                      {threshold && <span aria-hidden className="absolute -top-0.5 h-3 w-0.5 rounded bg-slate-900" style={{ left: `${(threshold / max) * 100}%` }} />}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </div>

          {openSessions.length > 0 && (
            <Panel>
              <PanelHeader title="Belum dikumpulkan" />
              <ul className="divide-y divide-black/[0.05]">
                {openSessions.map((s) => (
                  <li key={s.packageId} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-[13px]">
                    <div>
                      <p className="font-medium text-slate-900">{s.packageTitle}</p>
                      <p className="text-[11.5px] text-slate-500">Mulai {tanggalJam(s.startedAt)} · batas {tanggalJam(s.expiresAt)}</p>
                    </div>
                    <Button size="sm" onClick={() => setAction({ action: "reopen", email: user.email, packageId: s.packageId, name: user.name, packageTitle: s.packageTitle })}>
                      Ulang dari awal
                    </Button>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel>
            <div className="border-b border-black/[0.05] p-4">
              <Segmented
                label="Riwayat peserta"
                value={tab}
                onChange={setTab}
                options={[
                  { value: "activity", label: "Aktivitas" },
                  { value: "attempts", label: `Percobaan ${num(attempts.length)}` },
                  { value: "orders", label: `Pesanan ${num(orders.length)}` },
                ]}
              />
            </div>

            {tab === "activity" && (
              <ol className="max-h-[520px] overflow-y-auto px-5 py-4">
                {activity.map((item, i) => (
                  <li key={`${item.at}-${i}`} className="relative border-l border-black/[0.08] pb-4 pl-4 last:pb-0">
                    <span aria-hidden className="absolute top-1.5 -left-[3.5px] size-1.5 rounded-full bg-maroon-600" />
                    <p className="text-[13px] font-medium text-slate-900">{item.title}</p>
                    <p className="text-[11.5px] text-slate-500">{tanggalJam(item.at)}{item.note && ` · ${item.note}`}</p>
                  </li>
                ))}
              </ol>
            )}

            {tab === "attempts" && (attempts.length === 0 ? <Empty title="Belum ada tryout yang dikumpulkan" /> : (
              <ul className="divide-y divide-black/[0.05]">
                {attempts.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 text-[13px]">
                    <b className="grid h-10 w-12 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-900 tabular-nums">{a.scoreTotal}</b>
                    <div className="min-w-0 flex-1 basis-56">
                      <p className="font-medium text-slate-900">{a.packageTitle}</p>
                      <p className="text-[11.5px] text-slate-500">
                        {tanggalJam(a.submittedAt)} · {Math.round(a.durationSec / 60)} menit
                        {a.tabSwitches !== null && ` · pindah tab ${a.tabSwitches}×`}
                        {a.rankExcluded ? " · dikeluarkan dari peringkat" : a.ranked ? " · masuk peringkat" : ""}
                      </p>
                    </div>
                    <AttemptButtons
                      ranked={a.ranked}
                      rankExcluded={a.rankExcluded}
                      onReopen={() => setAction({ action: "reopen", email: user.email, packageId: a.packageId, name: user.name, packageTitle: a.packageTitle })}
                      onRank={(excluded) => setAction({ action: "rank", attemptId: a.id, excluded, name: user.name, packageTitle: a.packageTitle })}
                    />
                  </li>
                ))}
              </ul>
            ))}

            {tab === "orders" && (orders.length === 0 ? <Empty title="Belum ada pesanan" /> : (
              <ul className="divide-y divide-black/[0.05]">
                {orders.map((o) => (
                  <li key={o.orderCode} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-[13px]">
                    <div>
                      <p className="font-medium text-slate-900">{o.productTitle}</p>
                      <p className="text-[11.5px] text-slate-500">{o.orderCode} · {tanggal(o.createdAt)}</p>
                    </div>
                    <span className="flex items-center gap-3">
                      <b className="tabular-nums">Rp{num(o.amount)}</b>
                      <Badge tone={ORDER_TONE[o.status as keyof typeof ORDER_TONE] ?? "neutral"}>{ORDER_LABEL[o.status as keyof typeof ORDER_LABEL] ?? o.status}</Badge>
                    </span>
                  </li>
                ))}
              </ul>
            ))}
          </Panel>

      {action && (
        <ParticipantConfirm target={action} notify={notify} onClose={() => setAction(null)} onDone={() => { setAction(null); void load(); }} />
      )}
      {manage && (
        <ManageUser
          user={{ ...user, attemptsCount: attempts.length }}
          isSelf={user.id === currentUserId}
          onClose={() => setManage(false)}
          onSaved={() => void load()}
          onDeleted={onBack}
          onPassword={(password) => { setManage(false); setCredential({ email: user.email, password }); }}
          notify={notify}
        />
      )}
      {credential && <CredentialDialog credential={credential} onClose={() => { setCredential(null); void load(); }} />}
    </div>
  );
}
