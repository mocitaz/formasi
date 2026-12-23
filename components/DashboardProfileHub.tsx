"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BannerWaves } from "@/components/dashboard/BannerWaves";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  CircleCheck,
  CircleX,
  Eye,
  EyeOff,
  FileCheck2,
  KeyRound,
  Loader2,
  LogOut,
  Search,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Trash2,
  Upload,
  UserCog,
  X,
} from "lucide-react";
import { PRESET_AVATARS, UserAvatar, withAvatarVersion } from "@/components/UserAvatar";
import type { SessionUser } from "@/lib/auth/session";
import { num } from "@/lib/format";
import type {
  DashboardProdiOption,
} from "@/components/DashboardWorkspace";

type ProfileSection = "biodata" | "preferensi" | "keamanan";

type LocalExtraPrefs = {
  domisili: string;
  birthYear: string;
  targetScore: number;
  dailyGoal: number;
  studySession: "pagi" | "siang" | "malam";
  docs: Record<string, boolean>;
};

const DEFAULT_EXTRA: LocalExtraPrefs = {
  domisili: "",
  birthYear: "",
  targetScore: 420,
  dailyGoal: 10,
  studySession: "pagi",
  docs: {
    ktp: false,
    ijazah: false,
    transkrip: false,
    akreditasi: false,
    pasfoto: false,
    lamaran: false,
  },
};

const DOC_CHECKLIST = [
  { id: "ktp", label: "e-KTP & Kartu Keluarga", desc: "Scan warna asli, jelas terbaca" },
  { id: "ijazah", label: "Ijazah Asli Pendidikan Terakhir", desc: "Sesuai kualifikasi prodi 1-to-1" },
  { id: "transkrip", label: "Transkrip Nilai Asli", desc: "Memenuhi IPK minimal instansi" },
  { id: "akreditasi", label: "Sertifikat Akreditasi Kampus & Prodi", desc: "Sesuai tanggal kelulusan ijazah" },
  { id: "pasfoto", label: "Pas Foto Latar Merah", desc: "Pakaian formal kemeja putih" },
  { id: "lamaran", label: "Surat Lamaran & Pernyataan Instansi", desc: "Sesuai format PDF edaran + e-Meterai" },
] as const;

const JALUR_OPTIONS: Array<{
  key: SessionUser["jalurKebutuhan"];
  label: string;
  pg: string;
}> = [
  { key: "UMUM", label: "Umum", pg: "TWK 65 · TIU 80 · TKP 166" },
  { key: "CUMLAUDE", label: "Cumlaude", pg: "Total ≥ 311 · TIU ≥ 85" },
  { key: "DIASPORA", label: "Diaspora", pg: "Total ≥ 311 · TIU ≥ 85" },
  { key: "DISABILITAS", label: "Disabilitas", pg: "Total ≥ 286 · TIU ≥ 60" },
  { key: "PAPUA", label: "Papua", pg: "Total ≥ 286 · TIU ≥ 60" },
];

const JENJANG_GROUPS = [
  { id: "SLTA", label: "SLTA / SMA / SMK / Sederajat", isCollege: false, match: [] as string[] },
  { id: "D-III", label: "Diploma III (D-III)", isCollege: true, match: ["D-III", "D-II", "D-I"] },
  { id: "S-1/D-IV", label: "Sarjana (S-1) / Diploma IV (D-IV)", isCollege: true, match: ["S-1", "D-IV"] },
  {
    id: "S-2/PROFESI",
    label: "Magister (S-2) / Profesi / Spesialis",
    isCollege: true,
    match: ["S-2", "S-3", "PROFESI", "DOKTER", "SPESIALIS", "SUBSPESIALIS"],
  },
] as const;

type JenjangGroupId = (typeof JENJANG_GROUPS)[number]["id"];

function inferJenjangGroup(prodiLabel: string | null | undefined): JenjangGroupId | "" {
  const s = (prodiLabel ?? "").trim().toUpperCase();
  if (!s) return "";
  if (s.startsWith("SLTA") || s.startsWith("SMA") || s.startsWith("SMK")) return "SLTA";
  if (s.startsWith("D-III") || s.startsWith("D-II") || s.startsWith("D-I")) return "D-III";
  if (s.startsWith("S-2") || s.startsWith("S-3") || s.startsWith("PROFESI") || s.startsWith("SPESIALIS")) {
    return "S-2/PROFESI";
  }
  return "S-1/D-IV";
}

function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      reject(new Error("Format foto harus JPG, PNG, atau WebP."));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error("Ukuran file maksimal 5 MB."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file foto."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("File bukan gambar yang valid."));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Browser tidak mendukung kompresi gambar."));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        let dataUrl = canvas.toDataURL("image/webp", 0.84);
        if (!dataUrl.startsWith("data:image/webp")) {
          dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

type Props = {
  user: SessionUser;
  tierShort: string;
  tierLabel: string;
  prodiOptions: DashboardProdiOption[];
  initialSection?: ProfileSection;
  onProfileUpdated: (patch: {
    name?: string;
    avatarUrl?: string | null;
    jalurKebutuhan?: SessionUser["jalurKebutuhan"];
    prodiLabel?: string;
  }) => void;
  onRequestLogout: () => void;
};

export function DashboardProfileHub({
  user,
  tierShort,
  tierLabel,
  prodiOptions,
  initialSection = "biodata",
  onProfileUpdated,
  onRequestLogout,
}: Props) {
  const router = useRouter();
  const section = initialSection;

  // Core profile state (DB-persisted)
  const [name, setName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.avatarUrl ?? null);
  const [jalur, setJalur] = useState<SessionUser["jalurKebutuhan"]>(user.jalurKebutuhan);
  const [eduGroup, setEduGroup] = useState<JenjangGroupId | "">(() => inferJenjangGroup(user.prodiLabel));
  const [prodiLabel, setProdiLabel] = useState(user.prodiLabel ?? "");

  // Extra study & document prefs (persisted per user in localStorage)
  const extraKey = `formasi_profile_extra_v1:${user.email.toLowerCase()}`;
  const [extra, setExtra] = useState<LocalExtraPrefs>(DEFAULT_EXTRA);
  const [extraLoaded, setExtraLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(extraKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LocalExtraPrefs>;
        setExtra({
          ...DEFAULT_EXTRA,
          ...parsed,
          docs: { ...DEFAULT_EXTRA.docs, ...(parsed.docs ?? {}) },
        });
      }
    } catch {
      /* ignore */
    } finally {
      setExtraLoaded(true);
    }
  }, [extraKey]);

  const updateExtra = (patch: Partial<LocalExtraPrefs>) => {
    setExtra((prev) => {
      const next = { ...prev, ...patch };
      if (extraLoaded) {
        try {
          localStorage.setItem(extraKey, JSON.stringify(next));
        } catch {
          /* ignore */
        }
      }
      return next;
    });
  };

  // UI controls + click-outside refs for reliable dropdowns
  const eduRef = useRef<HTMLDivElement | null>(null);
  const prodiRef = useRef<HTMLDivElement | null>(null);
  const [eduOpen, setEduOpen] = useState(false);
  const [prodiOpen, setProdiOpen] = useState(false);
  const [prodiSearch, setProdiSearch] = useState("");

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (eduRef.current && target && !eduRef.current.contains(target)) {
        setEduOpen(false);
      }
      if (prodiRef.current && target && !prodiRef.current.contains(target)) {
        setProdiOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  // Avatar & save state
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [avatarMsg, setAvatarMsg] = useState<{ type: "ok" | "err" | "info"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Password state + live current-password verification
  const [currentPassword, setCurrentPassword] = useState("");
  const [currentPwdCheck, setCurrentPwdCheck] = useState<"idle" | "checking" | "match" | "mismatch" | "no_local">("idle");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurPwd, setShowCurPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfPwd, setShowConfPwd] = useState(false);
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Debounced live check for current password
  useEffect(() => {
    if (section !== "keamanan") return;
    if (currentPassword.length < 4) {
      setCurrentPwdCheck("idle");
      return;
    }
    setCurrentPwdCheck("checking");
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/auth/verify-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ currentPassword }),
          signal: controller.signal,
        });
        if (!res.ok) {
          setCurrentPwdCheck("idle");
          return;
        }
        const data = (await res.json()) as { matched?: boolean; hasLocalPassword?: boolean };
        if (data.hasLocalPassword === false) {
          setCurrentPwdCheck("no_local");
        } else {
          setCurrentPwdCheck(data.matched ? "match" : "mismatch");
        }
      } catch {
        /* aborted or network error */
      }
    }, 450);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [currentPassword, section]);

  const pwdRules = useMemo(
    () => ({
      minLen: newPassword.length >= 8,
      hasUpper: /[A-Z]/.test(newPassword),
      hasLower: /[a-z]/.test(newPassword),
      hasNumber: /[0-9]/.test(newPassword),
    }),
    [newPassword],
  );

  const pwdRuleCount =
    Number(pwdRules.minLen) + Number(pwdRules.hasUpper) + Number(pwdRules.hasLower) + Number(pwdRules.hasNumber);
  const allPwdRulesMet = pwdRuleCount === 4;
  const confirmMatches = confirmPassword.length > 0 && newPassword === confirmPassword;
  const canSubmitPassword =
    !pwdBusy &&
    currentPassword.length > 0 &&
    currentPwdCheck !== "mismatch" &&
    currentPwdCheck !== "no_local" &&
    allPwdRulesMet &&
    confirmMatches;

  const activeEduMeta = useMemo(
    () => JENJANG_GROUPS.find((g) => g.id === eduGroup) ?? null,
    [eduGroup],
  );

  const filteredProdi = useMemo(() => {
    if (!activeEduMeta || !activeEduMeta.isCollege) return [];
    const allowed = new Set<string>(activeEduMeta.match);
    const q = prodiSearch.trim().toLowerCase();
    return prodiOptions
      .filter((p) => {
        if (!allowed.has(p.jenjang)) return false;
        if (q && !p.label.toLowerCase().includes(q) && !p.nama.toLowerCase().includes(q)) return false;
        return true;
      })
      .slice(0, 40);
  }, [activeEduMeta, prodiOptions, prodiSearch]);

  const hasChanges =
    name.trim() !== user.name ||
    jalur !== user.jalurKebutuhan ||
    prodiLabel.trim() !== (user.prodiLabel ?? "");

  const completeness = useMemo(() => {
    let done = 0;
    if (name.trim().length >= 2) done += 1;
    if (prodiLabel.trim().length >= 2) done += 1;
    if (extra.domisili.trim()) done += 1;
    return Math.round((done / 3) * 100);
  }, [name, prodiLabel, extra.domisili]);

  const docsDoneCount = useMemo(
    () => DOC_CHECKLIST.filter((d) => extra.docs[d.id]).length,
    [extra.docs],
  );

  const computedAge = useMemo(() => {
    const yr = Number(extra.birthYear);
    if (!yr || yr < 1960 || yr > 2012) return null;
    return new Date().getFullYear() - yr;
  }, [extra.birthYear]);

  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setErr(null);
    setSaved(false);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          jalurKebutuhan: jalur,
          prodiLabel: prodiLabel.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error ?? "Gagal menyimpan perubahan.");
        return;
      }
      setSaved(true);
      onProfileUpdated({
        name: name.trim(),
        jalurKebutuhan: jalur,
        prodiLabel: prodiLabel.trim(),
      });
      router.refresh();
    } catch {
      setErr("Koneksi bermasalah. Coba lagi.");
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 3000);
    return () => clearTimeout(timer);
  }, [saved]);

  const handleResetChanges = () => {
    setName(user.name);
    setJalur(user.jalurKebutuhan);
    setProdiLabel(user.prodiLabel ?? "");
    setEduGroup(inferJenjangGroup(user.prodiLabel));
    setSaved(false);
    setErr(null);
  };

  const updateAvatar = async (nextUrl: string | null, successText: string) => {
    setAvatarBusy(true);
    setAvatarMsg(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: nextUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAvatarMsg({ type: "err", text: data.error ?? "Gagal memperbarui foto profil." });
        return;
      }
      const finalUrl = data.user?.avatarUrl ?? nextUrl;
      setAvatarUrl(finalUrl);
      onProfileUpdated({ avatarUrl: finalUrl });
      setAvatarMsg({ type: "ok", text: successText });
      router.refresh();
    } catch {
      setAvatarMsg({ type: "err", text: "Gagal terhubung ke server." });
    } finally {
      setAvatarBusy(false);
    }
  };

  const processAvatarFile = async (file: File) => {
    setAvatarBusy(true);
    setAvatarMsg(null);
    try {
      const dataUrl = await compressAvatarFile(file);
      await updateAvatar(dataUrl, "Foto profil diperbarui.");
    } catch (error) {
      setAvatarMsg({
        type: "err",
        text: error instanceof Error ? error.message : "Gagal memproses foto.",
      });
      setAvatarBusy(false);
    }
  };

  const handleUseGoogleAvatar = async () => {
    if (user.googleAvatarUrl) {
      await updateAvatar(user.googleAvatarUrl, "Foto profil Google dipasang.");
      return;
    }
    setAvatarMsg({
      type: "info",
      text: "Foto Google otomatis tersedia saat masuk menggunakan akun Google.",
    });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);
    if (!allPwdRulesMet) {
      setPwdMsg({ ok: false, text: "Pastikan password baru memenuhi semua syarat huruf besar, huruf kecil, angka, dan minimal 8 karakter." });
      return;
    }
    if (!confirmMatches) {
      setPwdMsg({ ok: false, text: "Konfirmasi password baru tidak sama." });
      return;
    }
    setPwdBusy(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwdMsg({ ok: false, text: data.error ?? "Gagal mengubah password." });
        return;
      }
      setCurrentPassword("");
      setCurrentPwdCheck("idle");
      setNewPassword("");
      setConfirmPassword("");
      setPwdMsg({ ok: true, text: "Kata sandi berhasil diperbarui." });
    } catch {
      setPwdMsg({ ok: false, text: "Koneksi bermasalah." });
    } finally {
      setPwdBusy(false);
    }
  };

  const upcoming = !prodiLabel.trim() ? "Lengkapi program studi" : !extra.domisili.trim() ? "Isi domisili" :
    name.trim().length < 2 ? "Lengkapi nama" : "Profil sudah lengkap";
  return (
    <div className="min-w-0 space-y-4 sm:space-y-5 [overflow-wrap:anywhere] max-sm:[&_input]:text-base">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void processAvatarFile(file);
                }}
                className="hidden"
              />

        <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
          <header className="flex min-w-0 items-center gap-4 rounded-[18px] bg-maroon-600 relative isolate overflow-hidden px-4 py-6 text-white sm:gap-5 sm:p-6">
            <BannerWaves />
            <div className="relative shrink-0">
              <UserAvatar
                name={name.trim() || user.name}
                avatarUrl={avatarUrl}
                size="xl"
                className="size-16 rounded-full ring-[3px] ring-white/80 shadow-[0_8px_22px_-10px_rgba(15,23,42,0.22)] sm:size-[84px]"
              />
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => avatarInputRef.current?.click()}
                title="Ganti foto profil"
                aria-label="Ganti foto profil"
                className="absolute bottom-0 right-0 inline-flex size-9 items-center justify-center rounded-full border-2 border-white bg-white text-maroon-600 shadow-xs transition-colors hover:bg-maroon-50 disabled:opacity-50"
              >
                <Camera aria-hidden className="size-3.5" />
              </button>
            </div>

            <div className="min-w-0">
              <p className="text-xs font-medium text-maroon-100">Profil peserta · {tierShort}</p>
              <h1 className="mt-1 text-xl leading-tight font-semibold tracking-tight sm:text-[24px]">{name.trim() || user.name}</h1>
              <p className="mt-1 text-xs text-maroon-50 sm:text-sm">{user.email}</p>
            </div>
          </header>
          <section className="flex items-center gap-4 rounded-[18px] bg-white p-4 sm:gap-5 sm:p-5">
            <div className="relative grid size-[68px] shrink-0 place-items-center sm:size-20">
              <svg viewBox="0 0 80 80" className="absolute size-full -rotate-90" fill="none" strokeWidth={7} aria-hidden>
                <circle cx="40" cy="40" r="35" className="stroke-maroon-50" />
                <circle cx="40" cy="40" r="35" className="stroke-maroon-600" pathLength="100" strokeLinecap="round" strokeDasharray={`${completeness} 100`} />
              </svg>
              <strong className="font-semibold tabular-nums">{completeness}%</strong>
            </div>
            <div className="min-w-0">
              <h2 className="font-semibold tracking-tight">Kelengkapan profil</h2>
              <p className="mt-0.5 text-[13px] text-slate-500">{upcoming}</p>
              <Link href="/dashboard?tab=transaksi" className="mt-1 inline-flex items-center gap-1 py-1 text-[13px] font-semibold text-maroon-600">Paket &amp; tagihan <ArrowRight size={15} /></Link>
            </div>
          </section>
        </div>

      <nav aria-label="Pengaturan akun" className="grid grid-cols-3 gap-1 rounded-[18px] bg-white p-1.5">
        {([
          ["biodata", "Biodata", UserCog],
          ["preferensi", "Belajar", SlidersHorizontal],
          ["keamanan", "Keamanan", KeyRound],
        ] as const).map(([key, label, Icon]) => (
          <button key={key} type="button" aria-current={section === key ? "page" : undefined}
            onClick={() => router.push(`/dashboard?tab=profil&section=${key}`, { scroll: false })}
            className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-medium transition-colors sm:flex-row sm:gap-2 sm:text-sm ${section === key ? "bg-maroon-50 font-semibold text-maroon-700" : "text-slate-600 hover:bg-slate-50"}`}>
            <Icon size={17} aria-hidden /> {label}
          </button>
        ))}
      </nav>
      <div className="space-y-4 sm:space-y-5">
        {err ? (
          <p role="alert" className="mt-4 rounded-2xl bg-amber-50 px-4 py-2.5 text-[12.5px] font-medium text-amber-900">{err}</p>
        ) : null}

        {/* ================= SUB-TAB 1: BIODATA & PRODI ================= */}
        {section === "biodata" ? (
          <form id="participant-profile" onSubmit={handleSaveProfile} className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-4">
            {/* Row 1: Profil Peserta */}
            <div className="grid min-w-0 grid-cols-1 gap-4 rounded-[18px] bg-white p-4 sm:p-5">
              <div>
                <h3 className="text-[17px] tracking-tight font-semibold text-slate-900">Profil Peserta</h3>
                <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">
                  Identitas ini tampil di kartu ujian CAT dan papan peringkat simulasi.
                </p>
              </div>
              <div className="grid min-w-0 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-name" className="block text-[13px] font-medium text-slate-700">
                    Nama Lengkap
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setSaved(false);
                    }}
                    className="mt-1.5 h-11 min-w-0 w-full rounded-xl border border-slate-200/90 bg-white px-3.5 text-[13px] text-slate-900 focus:border-maroon-600 focus:outline-none focus:ring-2 focus:ring-maroon-600/10"
                  />
                </div>
                <div>
                  <label htmlFor="prof-email" className="block text-[13px] font-medium text-slate-700">
                    Email Akun
                  </label>
                  <input
                    id="prof-email"
                    type="email"
                    disabled
                    value={user.email}
                    className="mt-1.5 h-11 min-w-0 w-full rounded-xl border border-slate-200/70 bg-slate-50 px-3.5 text-[13px] text-slate-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <span className="block text-[13px] font-medium text-slate-700">Jalur Kebutuhan (PG BKN 2026)</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {JALUR_OPTIONS.map((opt) => {
                      const active = jalur === opt.key;
                      return (
                        <button
                          key={opt.key}
                          aria-pressed={active}
                          type="button"
                          onClick={() => {
                            setJalur(opt.key);
                            setSaved(false);
                          }}
                          className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[13px] font-medium transition-all ${
                            active
                              ? "bg-maroon-50 text-maroon-700 ring-1 ring-maroon-300"
                              : "bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                          }`}
                        >
                          <span>{opt.label}</span>
                          {active ? <Check aria-hidden className="size-3.5" /> : null}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[11.5px] text-slate-500">
                    Ambang batas aktif:{" "}
                    <span className="font-medium text-slate-900">
                      {JALUR_OPTIONS.find((j) => j.key === jalur)?.pg}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Row 2: Pendidikan & Prodi (dipindah ke atas agar dropdown selalu terbuka penuh & tidak terpotong) */}
            <div className="grid min-w-0 grid-cols-1 gap-4 rounded-[18px] bg-white p-4 sm:p-5">
              <div>
                <h3 className="text-[17px] tracking-tight font-semibold text-slate-900">Pendidikan &amp; Jurusan</h3>
                <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">
                  Dipakai untuk mencocokkan formasi 1-to-1 sesuai ijazah resmi SSCASN.
                </p>
              </div>
              <div className="grid min-w-0 gap-3.5 sm:grid-cols-2">
                <div ref={eduRef} className="relative">
                  <span className="block text-[13px] font-medium text-slate-700">Jenjang Terakhir</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEduOpen((v) => !v);
                      setProdiOpen(false);
                    }}
                    className="mt-1.5 flex h-11 min-w-0 w-full items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white px-3.5 text-left text-[13px] text-slate-900 hover:border-slate-300"
                  >
                    <span className={`truncate ${activeEduMeta ? "text-slate-900" : "text-slate-400"}`}>
                      {activeEduMeta ? activeEduMeta.label : "Pilih jenjang…"}
                    </span>
                    <ChevronDown
                      aria-hidden
                      className={`size-4 shrink-0 text-slate-500 transition-transform ${eduOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  {eduOpen ? (
                    <div className="absolute left-0 right-0 z-40 mt-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-[0_16px_36px_rgba(15,23,42,0.14)]">
                      {JENJANG_GROUPS.map((g) => {
                        const selected = eduGroup === g.id;
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setEduGroup(g.id);
                              setEduOpen(false);
                              setSaved(false);
                              setProdiSearch("");
                              if (!g.isCollege) {
                                setProdiLabel("SLTA / Sederajat");
                                setProdiOpen(false);
                              } else {
                                if (inferJenjangGroup(prodiLabel) !== g.id) setProdiLabel("");
                                setProdiOpen(true);
                              }
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] transition-colors ${
                              selected
                                ? "bg-maroon-50 font-medium text-maroon-700"
                                : "text-slate-900 hover:bg-slate-100"
                            }`}
                          >
                            <span>{g.label}</span>
                            {selected ? <Check aria-hidden className="size-3.5 shrink-0" /> : null}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>

                {activeEduMeta && !activeEduMeta.isCollege ? (
                  <div className="flex items-end">
                    <div className="flex h-11 min-w-0 w-full items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50 px-3.5 text-[12.5px] text-slate-500">
                      <span>SLTA / Sederajat</span>
                      <span className="text-[11px] text-slate-400">Semua jurusan</span>
                    </div>
                  </div>
                ) : activeEduMeta && activeEduMeta.isCollege ? (
                  <div ref={prodiRef} className="relative">
                    <label htmlFor="prof-prodi-input" className="block text-[13px] font-medium text-slate-700">
                      Program Studi (BKN)
                    </label>
                    <button
                      id="prof-prodi-input"
                      type="button"
                      onClick={() => {
                        setProdiOpen((v) => !v);
                        setEduOpen(false);
                      }}
                      className="mt-1.5 flex h-11 min-w-0 w-full items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white px-3.5 text-left text-[13px] text-slate-900 hover:border-slate-300"
                    >
                      <span className={`truncate ${prodiLabel ? "text-slate-900" : "text-slate-400"}`}>
                        {prodiLabel || `Pilih prodi ${activeEduMeta.label}…`}
                      </span>
                      <ChevronDown
                        aria-hidden
                        className={`size-4 shrink-0 text-slate-500 transition-transform ${prodiOpen ? "rotate-180" : ""}`}
                      />
                    </button>
                    {prodiOpen ? (
                      <div className="absolute left-0 right-0 z-40 mt-1.5 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-[0_18px_40px_rgba(15,23,42,0.16)]">
                        <div className="relative mb-2">
                          <Search
                            aria-hidden
                            className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400"
                          />
                          <input
                            type="text"
                            autoFocus
                            value={prodiSearch}
                            onChange={(e) => setProdiSearch(e.target.value)}
                            placeholder={`Ketik nama prodi ${activeEduMeta.label}…`}
                            className="h-9 w-full rounded-xl bg-slate-100 pl-8.5 pr-3 text-[12.5px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-maroon-600/15"
                          />
                        </div>
                        <div className="max-h-56 overflow-y-auto space-y-0.5">
                          {filteredProdi.length === 0 ? (
                            <p className="px-3 py-4 text-center text-[12px] text-slate-500">Jurusan tidak ditemukan.</p>
                          ) : (
                            filteredProdi.map((p) => {
                              const selected = prodiLabel === p.label;
                              return (
                                <button
                                  key={p.label}
                                  type="button"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => {
                                    setProdiLabel(p.label);
                                    setProdiSearch("");
                                    setProdiOpen(false);
                                    setSaved(false);
                                  }}
                                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] transition-colors ${
                                    selected
                                      ? "bg-maroon-50 font-medium text-maroon-700"
                                      : "text-slate-900 hover:bg-slate-100"
                                  }`}
                                >
                                  <span className="truncate">{p.label}</span>
                                  <span
                                    className={`shrink-0 text-[11px] tabular-nums ${
                                      selected ? "text-maroon-600" : "text-slate-400"
                                    }`}
                                  >
                                    {num(p.totalKuota)}
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>

            </div>
            <div className="min-w-0 space-y-4">
            {/* Row 3: Foto Profil */}
            <div className="grid min-w-0 grid-cols-1 gap-4 rounded-[18px] bg-white p-4 sm:p-5">
              <div>
                <h3 className="text-[17px] tracking-tight font-semibold text-slate-900">Foto Profil</h3>
                <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">
                  Unggah foto formal atau kasual (JPG, PNG, WebP maks. 5 MB).
                </p>
              </div>
              <div className="min-w-0 space-y-3">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) void processAvatarFile(file);
                  }}
                  onClick={() => !avatarBusy && avatarInputRef.current?.click()}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-5 py-6 text-center transition-colors ${
                    dragOver
                      ? "border-slate-900 bg-slate-100"
                      : "border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  <span className="inline-flex size-10 items-center justify-center rounded-full bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/80">
                    <Upload aria-hidden className="size-4" />
                  </span>
                  <p className="mt-2.5 text-[13px] text-slate-600">
                    <span className="font-semibold text-slate-900 underline decoration-slate-300 underline-offset-2">
                      {avatarBusy ? "Mengunggah foto…" : "Klik untuk unggah"}
                    </span>{" "}
                    atau seret file ke sini
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-slate-400">JPG, PNG, atau WebP (otomatis dipotong persegi)</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={avatarBusy}
                    onClick={() => setAvatarModalOpen(true)}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-maroon-600 px-4 text-[12px] font-medium text-white transition-colors hover:bg-maroon-700 disabled:opacity-50"
                  >
                    <Camera aria-hidden className="size-3.5" />
                    Pilih Avatar ({PRESET_AVATARS.length})
                  </button>
                  <button
                    type="button"
                    disabled={avatarBusy}
                    onClick={() => {
                      const others = PRESET_AVATARS.filter((u) => u !== avatarUrl);
                      const pick = others[Math.floor(Math.random() * others.length)] ?? PRESET_AVATARS[0];
                      void updateAvatar(pick, "Avatar acak dipasang.");
                    }}
                    className="inline-flex h-11 items-center gap-1.5 rounded-full bg-maroon-50 px-3.5 text-[12px] font-medium text-maroon-600 ring-1 ring-maroon-100/80 transition-colors hover:bg-maroon-100 disabled:opacity-50"
                  >
                    <Shuffle aria-hidden className="size-3.5" />
                    Acak Avatar
                  </button>
                  <button
                    type="button"
                    disabled={avatarBusy}
                    onClick={() => void handleUseGoogleAvatar()}
                    className="inline-flex h-11 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-[12px] font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                  >
                    Pakai Foto Google
                  </button>
                  {avatarUrl ? (
                    <button
                      type="button"
                      disabled={avatarBusy}
                      onClick={() => void updateAvatar(null, "Foto profil dikembalikan ke avatar acak otomatis.")}
                      className="inline-flex h-11 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-[12px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                    >
                      <Trash2 aria-hidden className="size-3.5" />
                      Reset
                    </button>
                  ) : null}
                </div>

                {avatarMsg ? (
                  <p
                    className={`rounded-xl px-3.5 py-2 text-[12px] font-medium ${
                      avatarMsg.type === "ok"
                        ? "bg-emerald-50 text-emerald-700"
                        : avatarMsg.type === "err"
                          ? "bg-amber-50 text-amber-900"
                          : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {avatarMsg.text}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Row 4: Domisili & Tahun Lahir */}
            <div className="grid min-w-0 grid-cols-1 gap-4 rounded-[18px] bg-white p-4 sm:p-5">
              <div>
                <h3 className="text-[17px] tracking-tight font-semibold text-slate-900">Domisili &amp; Usia</h3>
                <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">
                  Membantu cek kelayakan batas usia CPNS (18–35 th) dan preferensi penempatan.
                </p>
              </div>
              <div className="grid min-w-0 gap-3.5 sm:grid-cols-2 xl:grid-cols-1">
                <div>
                  <label htmlFor="prof-domisili" className="block text-[13px] font-medium text-slate-700">
                    Kota / Provinsi Domisili
                  </label>
                  <input
                    id="prof-domisili"
                    type="text"
                    value={extra.domisili}
                    onChange={(e) => updateExtra({ domisili: e.target.value })}
                    placeholder="Contoh: Bandung, Jawa Barat"
                    className="mt-1.5 h-11 min-w-0 w-full rounded-xl border border-slate-200/90 bg-white px-3.5 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-maroon-600 focus:outline-none focus:ring-2 focus:ring-maroon-600/10"
                  />
                </div>
                <div>
                  <label htmlFor="prof-birthyear" className="block text-[13px] font-medium text-slate-700">
                    Tahun Lahir
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      id="prof-birthyear"
                      type="number"
                      min={1960}
                      max={2010}
                      value={extra.birthYear}
                      onChange={(e) => updateExtra({ birthYear: e.target.value })}
                      placeholder="1999"
                      className="h-11 min-w-0 w-full rounded-xl border border-slate-200/90 bg-white px-3.5 text-[13px] tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-maroon-600 focus:outline-none focus:ring-2 focus:ring-maroon-600/10"
                    />
                    {computedAge !== null ? (
                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-[11.5px] font-medium tabular-nums ${
                          computedAge >= 18 && computedAge <= 35
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {computedAge} th
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
            </div>
          </form>
        ) : null}

        {/* ================= SUB-TAB 3: PREFERENSI & BERKAS CPNS ================= */}
        {section === "preferensi" ? (
          <div className="space-y-4">
            {/* Target Skor SKD Pribadi */}
            <div className="grid min-w-0 grid-cols-1 gap-4 rounded-[18px] bg-white p-4 sm:p-5">
              <div>
                <h3 className="text-[17px] tracking-tight font-semibold text-slate-900">Target Skor SKD</h3>
                <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">
                  Tetapkan target skor pribadi di atas ambang minimal 311 agar lebih aman ke SKB.
                </p>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap gap-2">
                  {[350, 400, 420, 450, 480].map((val) => {
                    const active = extra.targetScore === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => updateExtra({ targetScore: val })}
                        className={`rounded-full px-4 py-1.5 text-[12.5px] font-medium tabular-nums transition-all ${
                          active
                            ? "bg-maroon-50 text-maroon-700 ring-1 ring-maroon-300"
                            : "bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                        }`}
                      >
                        {val} poin
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[12px] text-slate-500">
                  Target aktif: <strong className="font-semibold text-slate-900">{extra.targetScore} / 550</strong>
                </p>
              </div>
            </div>

            {/* Preferensi Sesi & Latihan */}
            <div className="grid min-w-0 grid-cols-1 gap-4 rounded-[18px] bg-white p-4 sm:p-5">
              <div>
                <h3 className="text-[17px] tracking-tight font-semibold text-slate-900">Ritme Belajar</h3>
                <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">
                  Pilih jumlah soal mini-drill harian dan waktu belajar favoritmu.
                </p>
              </div>
              <div className="min-w-0 space-y-4">
                <div>
                  <span className="block text-[13px] font-medium text-slate-700">Target Mini-Drill Harian</span>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {[10, 20, 30].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => updateExtra({ dailyGoal: n })}
                        className={`rounded-full px-4 py-1.5 text-[12.5px] font-medium tabular-nums transition-all ${
                          extra.dailyGoal === n
                            ? "bg-maroon-50 text-maroon-700 ring-1 ring-maroon-300"
                            : "bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                        }`}
                      >
                        {n} soal / hari
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[13px] font-medium text-slate-700">Preferensi Sesi Belajar</span>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {(
                      [
                        ["pagi", "Pagi Fresh (06.00–09.00)"],
                        ["siang", "Siang Simulasi Ramadhan (13.00–15.00)"],
                        ["malam", "Malam Fokus (19.30–22.00)"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => updateExtra({ studySession: id })}
                        className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-all ${
                          extra.studySession === id
                            ? "bg-maroon-50 text-maroon-700 ring-1 ring-maroon-300"
                            : "bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Checklist Pemberkasan SSCASN 2026 */}
            <div className="grid min-w-0 grid-cols-1 gap-4 rounded-[18px] bg-white p-4 sm:p-5">
              <div>
                <h3 className="text-[17px] tracking-tight font-semibold text-slate-900">Checklist Berkas SSCASN</h3>
                <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">
                  Pantau kesiapan dokumen wajib sebelum submit agar aman dari TMS.
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11.5px] font-medium text-slate-900 tabular-nums">
                  <FileCheck2 aria-hidden className="size-3.5 text-slate-600" />
                  {docsDoneCount} / {DOC_CHECKLIST.length} siap
                </p>
              </div>
              <div className="grid max-w-2xl gap-2.5 sm:grid-cols-2">
                {DOC_CHECKLIST.map((doc) => {
                  const checked = Boolean(extra.docs[doc.id]);
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() =>
                        updateExtra({
                          docs: { ...extra.docs, [doc.id]: !checked },
                        })
                      }
                      className={`flex items-start gap-3 rounded-2xl px-3.5 py-3 text-left transition-all ${
                        checked
                          ? "bg-emerald-50/75 ring-1 ring-emerald-200/80"
                          : "bg-slate-50 ring-1 ring-slate-200/70 hover:bg-slate-100"
                      }`}
                    >
                      <span
                        className={`mt-0.5 inline-flex size-4.5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          checked
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {checked ? <Check aria-hidden className="size-3" /> : null}
                      </span>
                      <span className="min-w-0">
                        <span
                          className={`block text-[12.5px] font-medium ${
                            checked ? "text-emerald-950 line-through opacity-80" : "text-slate-900"
                          }`}
                        >
                          {doc.label}
                        </span>
                        <span className="block text-[11px] text-slate-500">{doc.desc}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        {/* ================= SUB-TAB 4: KEAMANAN (LIVE PASSWORD CHECK + RULES) ================= */}
        {section === "keamanan" ? (
          <div className="space-y-4">
            <form
              onSubmit={handleChangePassword}
              className="grid grid-cols-1 gap-5 rounded-[18px] bg-white p-4 sm:p-5 md:grid-cols-[200px_minmax(0,1fr)]"
            >
              <div>
                <div className="inline-flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
                  <ShieldCheck aria-hidden className="size-4.5" />
                </div>
                <h3 className="mt-2.5 text-[14px] font-semibold text-slate-900">Ubah Kata Sandi</h3>
                <p className="mt-1 text-[12px] leading-relaxed text-slate-500">
                  Verifikasi password saat ini secara langsung, lalu buat kombinasi huruf besar, huruf kecil, dan angka.
                </p>
              </div>

              <div className="max-w-lg space-y-4">
                {/* 1. Password Saat Ini + Live Match Verification */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="pwd-cur" className="block text-[12px] font-medium text-slate-700">
                      Password Saat Ini
                    </label>
                    {currentPwdCheck === "checking" ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                        <Loader2 aria-hidden className="size-3 animate-spin" />
                        Memeriksa…
                      </span>
                    ) : currentPwdCheck === "match" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                        <CircleCheck aria-hidden className="size-3" />
                        Sesuai
                      </span>
                    ) : currentPwdCheck === "mismatch" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                        <CircleX aria-hidden className="size-3" />
                        Belum sesuai
                      </span>
                    ) : currentPwdCheck === "no_local" ? (
                      <span className="text-[11px] font-medium text-amber-700">Akun login Google</span>
                    ) : null}
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="pwd-cur"
                      type={showCurPwd ? "text" : "password"}
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Password saat ini"
                      className={`h-10.5 w-full rounded-xl border bg-white pl-3.5 pr-10 text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                        currentPwdCheck === "match"
                          ? "border-emerald-400 focus:border-emerald-500 focus:ring-emerald-500/15"
                          : currentPwdCheck === "mismatch"
                            ? "border-amber-400 focus:border-amber-500 focus:ring-amber-500/15"
                            : "border-slate-200/90 focus:border-maroon-600 focus:ring-maroon-600/10"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurPwd((v) => !v)}
                      aria-label="Toggle password"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-900"
                    >
                      {showCurPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                {/* 2. Password Baru + Live Rule Pills */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="pwd-new" className="block text-[12px] font-medium text-slate-700">
                      Password Baru
                    </label>
                    {newPassword ? (
                      <span
                        className={`text-[11px] font-medium ${
                          allPwdRulesMet ? "text-emerald-700" : "text-slate-500"
                        }`}
                      >
                        {pwdRuleCount}/4 syarat terpenuhi
                      </span>
                    ) : null}
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="pwd-new"
                      type={showNewPwd ? "text" : "password"}
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Password baru"
                      className="h-10.5 w-full rounded-xl border border-slate-200/90 bg-white pl-3.5 pr-10 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-maroon-600 focus:outline-none focus:ring-2 focus:ring-maroon-600/10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPwd((v) => !v)}
                      aria-label="Toggle password baru"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-900"
                    >
                      {showNewPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>

                  {/* Strength Bar */}
                  <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((lv) => (
                      <span
                        key={lv}
                        className={`h-1 rounded-full transition-colors ${
                          lv <= pwdRuleCount
                            ? pwdRuleCount === 4
                              ? "bg-emerald-500"
                              : pwdRuleCount >= 2
                                ? "bg-amber-500"
                                : "bg-slate-400"
                            : "bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>

                  {/* Interactive 4-Rule Checklist */}
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {(
                      [
                        [pwdRules.minLen, "Minimal 8 karakter"],
                        [pwdRules.hasUpper, "Huruf besar (A–Z)"],
                        [pwdRules.hasLower, "Huruf kecil (a–z)"],
                        [pwdRules.hasNumber, "Angka (0–9)"],
                      ] as const
                    ).map(([ok, label]) => (
                      <div
                        key={label}
                        className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[11.5px] font-medium transition-all ${
                          ok
                            ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/80"
                            : "bg-surface text-slate-500"
                        }`}
                      >
                        <span
                          className={`inline-flex size-4 shrink-0 items-center justify-center rounded-full transition-colors ${
                            ok ? "bg-emerald-600 text-white" : "bg-slate-200 text-transparent"
                          }`}
                        >
                          <Check aria-hidden className="size-2.5" />
                        </span>
                        <span>{label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. Konfirmasi Password Baru + Live Match */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="pwd-confirm" className="block text-[12px] font-medium text-slate-700">
                      Konfirmasi Password Baru
                    </label>
                    {confirmPassword ? (
                      confirmMatches ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                          <CircleCheck aria-hidden className="size-3" />
                          Cocok
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                          <CircleX aria-hidden className="size-3" />
                          Belum cocok
                        </span>
                      )
                    ) : null}
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="pwd-confirm"
                      type={showConfPwd ? "text" : "password"}
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi password"
                      className={`h-10.5 w-full rounded-xl border bg-white pl-3.5 pr-10 text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                        confirmPassword
                          ? confirmMatches
                            ? "border-emerald-400 focus:border-emerald-500 focus:ring-emerald-500/15"
                            : "border-amber-400 focus:border-amber-500 focus:ring-amber-500/15"
                          : "border-slate-200/90 focus:border-maroon-600 focus:ring-maroon-600/10"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfPwd((v) => !v)}
                      aria-label="Toggle konfirmasi password"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-900"
                    >
                      {showConfPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                {pwdMsg ? (
                  <p
                    className={`rounded-xl px-3.5 py-2.5 text-[12px] font-medium ${
                      pwdMsg.ok ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-900"
                    }`}
                  >
                    {pwdMsg.text}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={!canSubmitPassword}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-maroon-600 px-5 text-[12.5px] font-medium text-white transition-colors hover:bg-maroon-700 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {pwdBusy ? <Loader2 aria-hidden className="size-3.5 animate-spin" /> : <KeyRound aria-hidden className="size-3.5" />}
                  <span>{pwdBusy ? "Memperbarui…" : "Perbarui Kata Sandi"}</span>
                </button>
              </div>
            </form>

            {/* Status Akun & Sesi */}
            <div className="grid min-w-0 grid-cols-1 gap-4 rounded-[18px] bg-white p-4 sm:p-5">
              <div>
                <h3 className="text-[17px] tracking-tight font-semibold text-slate-900">Sesi &amp; Status Akun</h3>
                <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">
                  Informasi paket aktif dan kontrol sesi perangkat saat ini.
                </p>
              </div>
              <div className="flex max-w-lg flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3.5 ring-1 ring-slate-200/75">
                <div>
                  <p className="text-[13px] font-semibold text-slate-900">{tierLabel}</p>
                  <p className="text-[12px] text-slate-500">Masuk sebagai {user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={onRequestLogout}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-[12px] font-medium text-slate-900 transition-colors hover:bg-slate-900 hover:text-white"
                >
                  <LogOut aria-hidden className="size-3.5" />
                  Keluar Akun
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {(hasChanges || saving || saved) && (
        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 flex flex-wrap items-center justify-end gap-2 rounded-2xl border border-maroon-100 bg-white p-2 shadow-lg lg:bottom-4">
          <p role="status" className="mr-auto px-2 text-sm text-slate-600">{saving ? "Menyimpan…" : hasChanges ? "Perubahan belum disimpan" : "Profil tersimpan"}</p>
          {hasChanges && <>
            <button type="button" disabled={saving} onClick={handleResetChanges} className="h-11 rounded-xl px-4 text-sm text-slate-600 hover:bg-slate-100">Batal</button>
            <button type="button" disabled={saving} onClick={() => void handleSaveProfile()} className="inline-flex h-11 items-center gap-2 rounded-xl bg-maroon-600 px-4 text-sm font-semibold text-white disabled:opacity-50">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Simpan
            </button>
          </>}
        </div>
      )}

      {/* POP-UP MODAL: PILIH 30 AVATAR KARAKTER */}
      {avatarModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="avatar-picker-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
          onClick={() => setAvatarModalOpen(false)}
        >
          <div
            className="max-h-[90dvh] w-full max-w-[540px] overflow-y-auto rounded-[18px] bg-white p-5 shadow-[0_24px_64px_-24px_rgba(15,23,42,0.4)] ring-1 ring-black/[0.06] sm:p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="avatar-picker-title" className="text-[16px] font-semibold tracking-[-0.015em] text-slate-900">
                  Pilih Avatar Karakter
                </h3>
                <p className="mt-0.5 text-[12.5px] text-slate-500">
                  {PRESET_AVATARS.length} pilihan karakter — klik salah satu untuk langsung dipasang.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAvatarModalOpen(false)}
                aria-label="Tutup pilihan avatar"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900"
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>

            <div className="mt-4 grid max-h-[60vh] grid-cols-5 gap-2.5 overflow-y-auto p-1 sm:grid-cols-6">
              {PRESET_AVATARS.map((url, i) => {
                const active = avatarUrl === url;
                return (
                  <button
                    key={url}
                    type="button"
                    disabled={avatarBusy}
                    onClick={async () => {
                      await updateAvatar(url, `Avatar #${i + 1} berhasil dipasang.`);
                      setAvatarModalOpen(false);
                    }}
                    title={`Pilih avatar #${i + 1}`}
                    className={`group relative flex aspect-square items-center justify-center rounded-2xl p-1.5 transition-all hover:-translate-y-0.5 disabled:opacity-50 ${
                      active
                        ? "bg-maroon-50 ring-2 ring-maroon-600"
                        : "bg-surface ring-1 ring-black/[0.04] hover:bg-slate-200"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={withAvatarVersion(url)}
                      alt={`Avatar ${i + 1}`}
                      loading="lazy"
                      className="size-full rounded-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                    {active ? (
                      <span className="absolute bottom-1 right-1 inline-flex size-4.5 items-center justify-center rounded-full bg-maroon-600 text-white shadow-xs">
                        <Check aria-hidden className="size-2.5" />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={avatarBusy}
                onClick={async () => {
                  const others = PRESET_AVATARS.filter((u) => u !== avatarUrl);
                  const pick = others[Math.floor(Math.random() * others.length)] ?? PRESET_AVATARS[0];
                  await updateAvatar(pick, "Avatar acak dipasang.");
                  setAvatarModalOpen(false);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-maroon-50 px-4 text-[12.5px] font-medium text-maroon-600 transition-colors hover:bg-maroon-100 disabled:opacity-50"
              >
                <Shuffle aria-hidden className="size-3.5" />
                Acak Avatar
              </button>
              <button
                type="button"
                onClick={() => setAvatarModalOpen(false)}
                className="inline-flex h-9 items-center rounded-full bg-slate-100 px-4 text-[12.5px] font-medium text-slate-900 transition-colors hover:bg-slate-200"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
