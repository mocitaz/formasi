"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, ClipboardCheck, Copy, Hourglass, Trophy, Wallet } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { num, tanggal, tanggalJam } from "@/lib/format";
import type { ParticipantDetail } from "@/lib/admin/participant";
import { JALUR_LABEL, ORDER_LABEL, ROLE_LABEL, TIER_LABEL } from "./labels";
import { AttemptButtons, ParticipantConfirm, type ParticipantAction } from "./ParticipantActions";
import { Button, callApi, Empty, Panel, Segmented, type Notify } from "./ui";
import { ListLoading } from "./Loading";
import { StatCards, StatusText, TabLabel } from "./page";
import { CredentialDialog, LoginMethods, ManageUser, type Credential } from "./Users";

type Tab = "activity" | "attempts" | "orders" | "progress";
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
    <Button size="sm" variant="ghost" className="-ml-2.5" onClick={onBack}>
      <ArrowLeft aria-hidden className="size-3.5" /> Semua pengguna
    </Button>
  );
  if (!data) {
    return (
      <div className="mx-auto max-w-[1160px] space-y-3">
        {back}
        {error ? <Panel><Empty title={error} /></Panel> : <ListLoading />}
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
  const list = (title: string, rows: [string, React.ReactNode][]) => (
    <section>
      <h2 className="text-[13.5px] font-semibold text-slate-900">{title}</h2>
      <dl className="mt-1.5 divide-y divide-slate-100 text-[12.5px]">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4 py-2.5">
            <dt className="shrink-0 text-slate-500">{label}</dt>
            <dd className="min-w-0 text-right text-slate-900 wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
  const meta = "text-[12px] text-slate-400";

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      {back}

      <header className="flex flex-wrap items-center gap-x-4 gap-y-4">
        <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="lg" tone="soft" className="size-14!" />
        <div className="min-w-0 flex-1 basis-60 text-[13px] text-slate-500">
          <h1 title={user.name} className="line-clamp-2 text-[20px] leading-tight font-semibold tracking-[-0.02em] text-slate-900 [overflow-wrap:anywhere]">{user.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <button type="button" aria-label="Salin email" className="inline-flex max-w-full items-center gap-1.5 hover:text-slate-900"
              onClick={() => void navigator.clipboard?.writeText(user.email).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}>
              <span className="truncate">{user.email}</span> {copied ? <Check className="size-3.5 shrink-0" /> : <Copy className="size-3.5 shrink-0" />}
            </button>
            <StatusText tone={user.status === "SUSPENDED" ? "red" : "green"}>{user.status === "SUSPENDED" ? "Nonaktif" : "Aktif"}</StatusText>
            <span>{user.role === "USER" ? TIER_LABEL[user.activeTier] : ROLE_LABEL[user.role]}</span>
          </p>
        </div>
        <Button onClick={() => setManage(true)}>Kelola akun</Button>
      </header>

      <StatCards items={[
        { label: "Tryout selesai", value: num(attempts.length), note: passed ? `${num(passed)} lolos PG` : "belum ada lolos PG", icon: ClipboardCheck, tone: "blue", active: tab === "attempts", onClick: () => setTab("attempts") },
        { label: "Skor tertinggi", value: attempts.length ? num(best) : "–", note: attempts.length ? `rata-rata ${num(average)}` : "belum ada", icon: Trophy, tone: "amber", active: tab === "progress", onClick: () => setTab("progress") },
        { label: "Total bayar", value: `Rp${num(paid)}`, note: `${num(orders.filter((o) => o.status === "PAID").length)} transaksi lunas`, icon: Wallet, tone: "green", active: tab === "orders", onClick: () => setTab("orders") },
        { label: "Belum dikumpulkan", value: num(openSessions.length), note: openSessions.length ? "ada sesi terbuka" : "tidak ada", icon: Hourglass, tone: "red" },
      ]} />

      <div className="grid items-start gap-3 sm:gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel>
          <div className="overflow-x-auto p-4 pb-2 sm:p-5 sm:pb-2">
            <Segmented label="Riwayat peserta" value={tab} onChange={setTab} options={[
              { value: "activity", label: "Aktivitas" },
              { value: "attempts", label: <TabLabel n={num(attempts.length)}>Tryout</TabLabel> },
              { value: "orders", label: <TabLabel n={num(orders.length)}>Pesanan</TabLabel> },
              { value: "progress", label: "Skor" },
            ]} />
          </div>

          {tab === "activity" && (
            <ol className="max-h-[560px] overflow-y-auto px-6 pt-3 pb-6 sm:px-7">
              {activity.map((item, i) => (
                <li key={`${item.at}-${i}`} className="relative border-l border-slate-200 pb-5 pl-5 last:pb-0">
                  <span aria-hidden className="absolute top-1.5 -left-[3.5px] size-1.5 rounded-full bg-maroon-600" />
                  <p className="text-[13px] text-slate-900">{item.title}</p>
                  <p className={`mt-0.5 ${meta}`}>{tanggalJam(item.at)}{item.note && ` · ${item.note}`}</p>
                </li>
              ))}
            </ol>
          )}

          {tab === "attempts" && (attempts.length + openSessions.length === 0 ? <Empty title="Belum ada tryout" /> : (
            <ul className="divide-y divide-slate-100 px-5 pb-3 sm:px-6">
              {openSessions.map((s) => (
                <li key={s.packageId} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="text-[13px] text-slate-900">{s.packageTitle}</p>
                    <p className={`mt-0.5 ${meta}`}><StatusText tone="amber">Belum dikumpulkan</StatusText> · mulai {tanggalJam(s.startedAt)} · batas {tanggalJam(s.expiresAt)}</p>
                  </div>
                  <Button size="sm" onClick={() => setAction({ action: "reopen", email: user.email, packageId: s.packageId, name: user.name, packageTitle: s.packageTitle })}>Ulang dari awal</Button>
                </li>
              ))}
              {attempts.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
                  <b className="w-10 shrink-0 text-[15px] font-semibold text-slate-900 tabular-nums">{a.scoreTotal}</b>
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="text-[13px] text-slate-900">{a.packageTitle}</p>
                    <p className={`mt-0.5 ${meta}`}>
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
            <ul className="divide-y divide-slate-100 px-5 pb-3 sm:px-6">
              {orders.map((o) => (
                <li key={o.orderCode} className="flex items-center justify-between gap-4 py-3.5 text-[13px]">
                  <div className="min-w-0">
                    <p className="truncate text-slate-900">{o.productTitle}</p>
                    <p className={`mt-0.5 ${meta}`}>{o.orderCode} · {tanggal(o.createdAt)}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-medium text-slate-900 tabular-nums">Rp{num(o.amount)}</p>
                    <p className="mt-0.5 text-[12px]"><StatusText tone={o.status === "PAID" ? "green" : o.status === "PENDING" ? "amber" : "slate"}>{ORDER_LABEL[o.status as keyof typeof ORDER_LABEL] ?? o.status}</StatusText></p>
                  </div>
                </li>
              ))}
            </ul>
          ))}

          {tab === "progress" && (trend.length === 0 ? <Empty title="Belum ada skor" /> : (
            <div className="space-y-9 px-5 pt-3 pb-7 sm:px-6">
              <section>
                <h2 className="text-[13.5px] font-semibold text-slate-900">Skor dari waktu ke waktu</h2>
                <p className="mt-0.5 text-[12.5px] text-slate-500">14 tryout terakhir. Hijau berarti lolos ambang batas.</p>
                <div className="mt-5 flex items-end gap-2 border-b border-slate-100">
                  {trend.map((a) => (
                    <div key={a.id} className="flex h-40 min-w-0 flex-1 flex-col items-center justify-end gap-1.5" title={`${a.packageTitle} · ${a.scoreTotal}`}>
                      <span className="text-[11.5px] text-slate-700 tabular-nums">{a.scoreTotal}</span>
                      <span className={`w-full max-w-9 rounded-t ${a.passedPg ? "bg-emerald-600" : "bg-maroon-600"}`} style={{ height: `${Math.max(2, (a.scoreTotal / Math.max(1, best)) * 82)}%` }} />
                    </div>
                  ))}
                </div>
              </section>
              <section>
                <h2 className="text-[13.5px] font-semibold text-slate-900">SKD penuh terakhir</h2>
                <p className="mt-0.5 text-[12.5px] text-slate-500">{lastSkd ? `${lastSkd.packageTitle} · ${tanggal(lastSkd.submittedAt)}` : "Belum pernah mengerjakan paket 110 soal."}</p>
                {lastSkd && (
                  <div className="mt-5 space-y-4">
                    {([["TWK", lastSkd.twk, 150, 65], ["TIU", lastSkd.tiu, 175, 80], ["TKP", lastSkd.tkp, 225, 166]] as const).map(([k, v, max, min]) => {
                      const threshold = user.jalurKebutuhan === "UMUM" ? min : null;
                      return (
                        <div key={k}>
                          <span className="flex justify-between text-[12.5px]"><span className="text-slate-900">{k}</span>
                            <span className="text-slate-500 tabular-nums"><b className={`font-semibold ${threshold && v < threshold ? "text-maroon-600" : "text-slate-900"}`}>{v}</b> / {max}{threshold ? ` · ambang ${threshold}` : ""}</span>
                          </span>
                          <span className="relative mt-2 block h-1.5 rounded-full bg-slate-100">
                            <span className="block h-full rounded-full bg-maroon-600" style={{ width: `${Math.min(100, (v / max) * 100)}%` }} />
                            {threshold && <span aria-hidden className="absolute -top-0.5 h-2.5 w-0.5 rounded bg-slate-900" style={{ left: `${(threshold / max) * 100}%` }} />}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          ))}
        </Panel>

        <Panel className="space-y-7 p-5 sm:p-6">
          {list("Akun", accountRows)}
          {list("Profil seleksi", profileRows)}
        </Panel>
      </div>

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
