"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, BookOpenCheck, Check, CreditCard, FileCheck2, History, KeyRound, LogOut, RotateCcw, Save, ShieldCheck, Sparkles, Target } from "lucide-react";
import type { SessionUser } from "@/lib/auth/session";
import type { AttemptSummary } from "@/lib/tryout/attempt-summary";
import type { SandboxOrder } from "@/lib/tryout/runtime";
import { num } from "@/lib/format";
import { InstansiLogo } from "./InstansiLogo";

type InstansiOption = { slug: string; nama: string; singkatan: string; logo: string | null };

const JALUR_INFO: Record<
  SessionUser["jalurKebutuhan"],
  { label: string; pg: string; detail: string }
> = {
  UMUM: {
    label: "Kebutuhan Umum",
    pg: "TWK ≥ 65 · TIU ≥ 80 · TKP ≥ 166",
    detail: "Semua sub-tes wajib memenuhi ambang batas sekaligus (KepmenPANRB 674/2026).",
  },
  CUMLAUDE: {
    label: "Lulusan Terbaik (Cumlaude)",
    pg: "Kumulatif ≥ 311 · TIU ≥ 85",
    detail: "Fokus nilai kumulatif SKD minimal 311 dengan TIU minimal 85.",
  },
  DIASPORA: {
    label: "Diaspora",
    pg: "Kumulatif ≥ 311 · TIU ≥ 85",
    detail: "Fokus nilai kumulatif SKD minimal 311 dengan TIU minimal 85.",
  },
  DISABILITAS: {
    label: "Penyandang Disabilitas",
    pg: "Kumulatif ≥ 286 · TIU ≥ 60",
    detail: "Durasi 130 menit untuk penyandang disabilitas sensorik netra di jalur ini.",
  },
  PAPUA: {
    label: "Putra/Putri Papua",
    pg: "Kumulatif ≥ 286 · TIU ≥ 60",
    detail: "Fokus nilai kumulatif SKD minimal 286 dengan TIU minimal 60.",
  },
};

export function DashboardClient({
  user,
  instansiOptions,
  userOrders = [],
  userAttempts = [],
  packageTitles = {},
}: {
  user: SessionUser;
  instansiOptions: InstansiOption[];
  userOrders?: SandboxOrder[];
  userAttempts?: AttemptSummary[];
  packageTitles?: Record<string, string>;
}) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [jalur, setJalur] = useState<SessionUser["jalurKebutuhan"]>(user.jalurKebutuhan);
  const [targetInstansiSlug, setTargetInstansiSlug] = useState(user.targetInstansiSlug ?? "");
  const [prodiLabel, setProdiLabel] = useState(user.prodiLabel ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Ganti Password Mandiri
  const [pwdOpen, setPwdOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const selectedInstansi = instansiOptions.find((i) => i.slug === targetInstansiSlug);
  const pgRule = JALUR_INFO[jalur];

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setErr(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || user.name,
          jalurKebutuhan: jalur,
          targetInstansiSlug: targetInstansiSlug || null,
          targetInstansiNama: selectedInstansi?.nama ?? null,
          prodiLabel: prodiLabel.trim() || null,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setErr(d.error ?? "Gagal menyimpan profil.");
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setErr("Gagal terhubung ke server.");
    } finally {
      setSaving(false);
    }
  };

  const onChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdBusy(true);
    setPwdMsg(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPwdMsg({ ok: false, text: d.error ?? "Gagal mengganti password." });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setPwdMsg({ ok: true, text: "Password berhasil diperbarui." });
    } catch {
      setPwdMsg({ ok: false, text: "Gagal terhubung ke server." });
    } finally {
      setPwdBusy(false);
    }
  };

  const onLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] border border-[#EDEDF0] bg-white p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-maroon-600">Dashboard Belajar</p>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                user.activeTier === "FREE" ? "bg-[#F5F5F7] text-muted" : "bg-emerald-50 text-emerald-700"
              }`}
            >
              Paket: {user.activeTier.replace("_", " ")}
            </span>
          </div>
          <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.03em] text-ink">Halo, {user.name}</h1>
          <p className="mt-0.5 text-[13px] text-muted">
            {user.email} · {userAttempts.length}× tryout diselesaikan
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(user.role === "ADMIN" || user.role === "EDITOR") && (
            <Link
              href="/admin"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-maroon-50 px-4 text-[13px] font-semibold text-maroon-600 transition-colors hover:bg-maroon-100"
            >
              <ShieldCheck aria-hidden className="size-4" /> Buka Admin Panel
            </Link>
          )}
          {user.activeTier === "FREE" && (
            <Link
              href="/paket"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-maroon-600 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-maroon-700"
            >
              <Sparkles aria-hidden className="size-4" /> Upgrade Paket
            </Link>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-[#FAFAFB] px-4 text-[13px] font-medium text-ink transition-colors hover:bg-[#F0F0F3]"
          >
            <LogOut aria-hidden className="size-4 text-muted" />
            Keluar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Form Target Formasi & Jalur */}
        <form onSubmit={onSave} className="rounded-[24px] border border-[#EDEDF0] bg-white p-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-maroon-50 text-maroon-600">
              <Target aria-hidden className="size-5" />
            </span>
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-ink">Target Formasi &amp; Jalur 2026</h2>
              <p className="text-[12.5px] text-muted">Menentukan passing grade otomatis saat simulasi Tryout SKD.</p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="dash-name" className="mb-1.5 block text-[12px] font-medium text-ink">
                Nama Lengkap (tampil di Leaderboard &amp; Sertifikat)
              </label>
              <input
                id="dash-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 w-full rounded-xl border border-line bg-[#FAFAFB] px-3.5 text-[14px] text-ink focus:border-ink/40 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="dash-jalur" className="mb-1.5 block text-[12px] font-medium text-ink">
                Jalur Kebutuhan
              </label>
              <select
                id="dash-jalur"
                value={jalur}
                onChange={(e) => setJalur(e.target.value as SessionUser["jalurKebutuhan"])}
                className="h-11 w-full rounded-xl border border-line bg-[#FAFAFB] px-3.5 text-[14px] text-ink focus:border-ink/40 focus:bg-white focus:outline-none"
              >
                {(Object.keys(JALUR_INFO) as SessionUser["jalurKebutuhan"][]).map((k) => (
                  <option key={k} value={k}>
                    {JALUR_INFO[k].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dash-instansi" className="mb-1.5 block text-[12px] font-medium text-ink">
                Instansi Target Utama
              </label>
              <select
                id="dash-instansi"
                value={targetInstansiSlug}
                onChange={(e) => setTargetInstansiSlug(e.target.value)}
                className="h-11 w-full rounded-xl border border-line bg-[#FAFAFB] px-3.5 text-[14px] text-ink focus:border-ink/40 focus:bg-white focus:outline-none"
              >
                <option value="">Belum memilih instansi</option>
                {instansiOptions.map((i) => (
                  <option key={i.slug} value={i.slug}>
                    {i.nama} ({i.singkatan})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dash-prodi" className="mb-1.5 block text-[12px] font-medium text-ink">
                Jurusan / Program Studi
              </label>
              <input
                id="dash-prodi"
                type="text"
                value={prodiLabel}
                onChange={(e) => setProdiLabel(e.target.value)}
                placeholder="mis. S-1 Akuntansi, S-1 Ilmu Komputer"
                className="h-11 w-full rounded-xl border border-line bg-[#FAFAFB] px-3.5 text-[14px] text-ink placeholder:text-muted focus:border-ink/40 focus:bg-white focus:outline-none"
              />
            </div>

            {err && <p className="text-[13px] text-maroon-600">{err}</p>}

            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-maroon-600 px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-maroon-700 disabled:opacity-50"
              >
                {saved ? <Check aria-hidden className="size-4 text-emerald-400" /> : <Save aria-hidden className="size-4" />}
                {saving ? "Menyimpan…" : saved ? "Tersimpan" : "Simpan Target"}
              </button>
              {selectedInstansi && (
                <Link
                  href={`/cari?instansi=${selectedInstansi.slug}`}
                  className="text-[13px] font-medium text-maroon-600 hover:underline"
                >
                  Lihat formasi {selectedInstansi.singkatan} →
                </Link>
              )}
            </div>
          </div>
        </form>

        {/* Ringkasan Passing Grade & Aksi Cepat */}
        <div className="space-y-4">
          <div className="rounded-[24px] bg-[#F5F5F7] p-5">
            <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">
              <ShieldCheck aria-hidden className="size-4 text-emerald-600" /> Ambang Batas SKD 2026 Aktif
            </div>
            <p className="mt-2 text-[18px] font-semibold tracking-[-0.02em] text-ink tabular-nums">{pgRule.pg}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">{pgRule.detail}</p>

            {selectedInstansi && (
              <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white p-3.5">
                <InstansiLogo
                  nama={selectedInstansi.nama}
                  logo={selectedInstansi.logo}
                  singkatan={selectedInstansi.singkatan}
                  size={32}
                />
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-semibold text-ink">{selectedInstansi.nama}</p>
                  <p className="text-[12px] text-muted">Instansi targetmu saat ini</p>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/tryout"
              className="flex flex-col justify-between rounded-2xl border border-[#EDEDF0] bg-white p-4 transition-colors hover:border-ink/25"
            >
              <FileCheck2 aria-hidden className="size-5 text-maroon-600" />
              <div className="mt-3">
                <p className="text-[14px] font-semibold text-ink">Tryout CAT</p>
                <p className="text-[12px] text-muted">SKD 110 soal · 100 mnt</p>
              </div>
            </Link>
            <Link
              href="/skb"
              className="flex flex-col justify-between rounded-2xl border border-[#EDEDF0] bg-white p-4 transition-colors hover:border-ink/25"
            >
              <BookOpenCheck aria-hidden className="size-5 text-maroon-600" />
              <div className="mt-3">
                <p className="text-[14px] font-semibold text-ink">SKB 40/60</p>
                <p className="text-[12px] text-muted">Checklist &amp; kalkulator</p>
              </div>
            </Link>
          </div>

          {/* Riwayat Transaksi Saya */}
          {userOrders.length > 0 && (
            <div className="rounded-[24px] border border-[#EDEDF0] bg-white p-4">
              <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-muted">
                <CreditCard aria-hidden className="size-3.5" /> Riwayat Order Saya
              </p>
              <ul className="mt-2.5 divide-y divide-[#F5F5F7] text-[12.5px]">
                {userOrders.slice(0, 4).map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-2 py-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{o.productName}</p>
                      <p className="font-mono text-[11px] text-muted">{o.orderCode}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="block font-semibold tabular-nums text-ink">Rp{num(o.amountIdr)}</span>
                      <span
                        className={`text-[10.5px] font-semibold ${
                          o.status === "PAID" ? "text-emerald-700" : "text-amber-700"
                        }`}
                      >
                        {o.status}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Riwayat Tryout Terakhir Saya */}
      <div className="rounded-[24px] border border-[#EDEDF0] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History aria-hidden className="size-4 text-maroon-600" />
            <h2 className="text-[15.5px] font-semibold tracking-[-0.02em] text-ink">
              Riwayat Tryout Terakhir Saya
            </h2>
          </div>
          <Link href="/tryout" className="text-[12.5px] font-semibold text-maroon-600 hover:underline">
            Lihat semua paket →
          </Link>
        </div>

        {userAttempts.length === 0 ? (
          <div className="mt-4 rounded-2xl bg-[#FAFAFB] p-5 text-center">
            <p className="text-[13.5px] font-medium text-ink">Belum ada riwayat simulasi tryout</p>
            <p className="mt-1 text-[12.5px] text-muted">
              Mulai Tryout SKD Diagnostik gratis untuk melihat skor TWK, TIU, TKP, dan analisis kelemahanmu di sini.
            </p>
            <Link
              href="/tryout"
              className="mt-3.5 inline-flex h-9 items-center rounded-xl bg-maroon-600 px-4 text-[12.5px] font-semibold text-white hover:bg-maroon-700"
            >
              Mulai Tryout Pertama
            </Link>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-[#F5F5F7]">
            {userAttempts.slice(0, 5).map((a) => {
              const title = packageTitles[a.packageSlug] ?? a.packageSlug;
              const isSkbAttempt = a.examType === "SKB" || (a.scoreSkb ?? 0) > 0;
              return (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-[13px]">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-semibold text-ink">{title}</p>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10.5px] font-semibold ${
                          isSkbAttempt
                            ? "bg-amber-50 text-amber-800"
                            : a.passedPg
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-maroon-50 text-maroon-600"
                        }`}
                      >
                        {isSkbAttempt ? "SKB CAT" : a.passedPg ? "Lolos PG" : "Belum PG"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px] text-muted tabular-nums">
                      {isSkbAttempt
                        ? `Skor SKB: ${a.scoreSkb ?? a.scoreTotal}`
                        : `TWK ${a.scoreTwk} · TIU ${a.scoreTiu} · TKP ${a.scoreTkp}`}{" "}
                      · {Math.max(1, Math.round(a.durationSec / 60))} mnt ·{" "}
                      {new Date(a.submittedAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        timeZone: "Asia/Jakarta",
                      })}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <div className="text-right">
                      <p className="text-[10.5px] uppercase tracking-wider text-muted">Total</p>
                      <p className="text-[17px] font-bold leading-tight text-ink tabular-nums">{a.scoreTotal}</p>
                    </div>
                    <Link
                      href={`/dashboard/riwayat/${a.id}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-maroon-50 px-3 text-[12px] font-semibold text-maroon-600 hover:bg-maroon-100"
                    >
                      <Award aria-hidden className="size-3.5" /> Rapor
                    </Link>
                    <Link
                      href={`/tryout/${a.packageSlug}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#F5F5F7] px-3 text-[12px] font-semibold text-ink hover:bg-[#EDEDF0]"
                    >
                      <RotateCcw aria-hidden className="size-3.5" /> Ulangi
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Keamanan Akun & Ganti Password Mandiri */}
      <div className="rounded-[24px] border border-[#EDEDF0] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound aria-hidden className="size-4 text-ink" />
            <h2 className="text-[15px] font-semibold text-ink">Keamanan Akun &amp; Ganti Password</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setPwdOpen((v) => !v);
              setPwdMsg(null);
            }}
            className="h-8 rounded-lg bg-[#F5F5F7] px-3 text-[12px] font-semibold text-ink hover:bg-[#EDEDF0]"
          >
            {pwdOpen ? "Tutup" : "Ubah Password"}
          </button>
        </div>

        {pwdOpen && (
          <form onSubmit={onChangePassword} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Password saat ini"
              className="h-10 rounded-xl border border-line bg-[#FAFAFB] px-3.5 text-[13.5px] text-ink focus:bg-white focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Password baru (min. 8 karakter)"
              className="h-10 rounded-xl border border-line bg-[#FAFAFB] px-3.5 text-[13.5px] text-ink focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={pwdBusy}
              className="h-10 rounded-xl bg-maroon-600 px-4 text-[13px] font-semibold text-white hover:bg-maroon-700 disabled:opacity-50"
            >
              {pwdBusy ? "Menyimpan…" : "Simpan Password Baru"}
            </button>
            {pwdMsg && (
              <p className={`sm:col-span-3 text-[12.5px] font-medium ${pwdMsg.ok ? "text-emerald-700" : "text-maroon-600"}`}>
                {pwdMsg.text}
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
