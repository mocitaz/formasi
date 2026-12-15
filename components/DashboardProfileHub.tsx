"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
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
  MapPin,
  Pencil,
  Search,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Target,
  Trash2,
  Upload,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { InstansiLogo } from "@/components/InstansiLogo";
import { PRESET_AVATARS, UserAvatar, withAvatarVersion } from "@/components/UserAvatar";
import type { SessionUser } from "@/lib/auth/session";
import { num } from "@/lib/format";
import { prettyJabatan } from "@/lib/normalize";
import type { SeatStanding } from "@/lib/tryout/seat";
import type {
  DashboardInstansiOption,
  DashboardProdiOption,
  DashboardSeatInfo,
} from "@/components/DashboardWorkspace";

type ProfileSection = "biodata" | "target" | "preferensi" | "keamanan";

type FormasiPickerItem = {
  id: string;
  jabatan: { nama: string; slug: string };
  instansi: { nama: string; slug: string };
  lokasi: { nama: string };
  jumlah: number;
  gaji?: { min: number | null; max: number | null };
  prodi: Array<{ label: string; slug: string; jenjang: string }>;
  terbukaSemuaJurusan: string[];
};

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

function seatConclusion(s: SeatStanding, quota: number): {
  title: string;
  body: string;
  tone: "emerald" | "amber" | "neutral";
} {
  if (s.rank === null) {
    return {
      title: "Belum ada skor simulasi",
      body: "Selesaikan satu simulasi SKD penuh (110 soal) untuk melihat peringkatmu di formasi ini.",
      tone: "neutral",
    };
  }
  if (s.zone === "BELUM_LOLOS_PG") {
    return {
      title: "Belum lolos ambang batas",
      body: "Peringkat baru dihitung setelah TWK, TIU, dan TKP melewati ambang batas jalurmu.",
      tone: "amber",
    };
  }
  if (s.zone === null) {
    return {
      title: "Sampel pesaing masih kecil",
      body: `Baru ${num(s.scored)} peserta yang memiliki skor. Zona tampil setelah jumlah pesaing melebihi kuota.`,
      tone: "neutral",
    };
  }
  if (s.zone === "KURSI") {
    return {
      title: "Masuk dalam kuota kursi",
      body: `Kamu masuk ${num(quota)} besar di antara peserta Portal CPNS yang mengincar formasi ini.`,
      tone: "emerald",
    };
  }
  if (s.zone === "SKB") {
    return {
      title: "Masuk zona SKB (3× kuota)",
      body: `Kamu masuk ${num(quota * 3)} besar, selangkah lagi menuju kuota utama.`,
      tone: "amber",
    };
  }
  return {
    title: "Di luar zona SKB",
    body:
      s.skbCutoff !== null && s.myScore !== null
        ? `Batas 3× kuota saat ini di skor ${num(s.skbCutoff)}, sementara skormu ${num(s.myScore)}.`
        : "Tingkatkan skor simulasi SKD untuk menembus 3× kuota.",
    tone: "amber",
  };
}

function fmtGaji(min: number | null, max: number | null): string | null {
  if (!min && !max) return null;
  const toJt = (v: number) => `${(v / 1_000_000).toFixed(1).replace(/\.0$/, "").replace(".", ",")} jt`;
  if (min && max && min !== max) return `Rp ${toJt(min)}–${toJt(max)}`;
  return `Rp ${toJt(max ?? min ?? 0)}`;
}

type Props = {
  user: SessionUser;
  tierShort: string;
  tierLabel: string;
  instansiOptions: DashboardInstansiOption[];
  prodiOptions: DashboardProdiOption[];
  seatInfo: DashboardSeatInfo | null;
  initialSection?: ProfileSection;
  onProfileUpdated: (patch: {
    name?: string;
    avatarUrl?: string | null;
    jalurKebutuhan?: SessionUser["jalurKebutuhan"];
    targetInstansiSlug?: string;
    prodiLabel?: string;
  }) => void;
  onRequestLogout: () => void;
};

export function DashboardProfileHub({
  user,
  tierShort,
  tierLabel,
  instansiOptions,
  prodiOptions,
  seatInfo,
  initialSection = "biodata",
  onProfileUpdated,
  onRequestLogout,
}: Props) {
  const router = useRouter();
  const [section, setSection] = useState<ProfileSection>(initialSection);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  // Core profile state (DB-persisted)
  const [name, setName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.avatarUrl ?? null);
  const [jalur, setJalur] = useState<SessionUser["jalurKebutuhan"]>(user.jalurKebutuhan);
  const [eduGroup, setEduGroup] = useState<JenjangGroupId | "">(() => inferJenjangGroup(user.prodiLabel));
  const [prodiLabel, setProdiLabel] = useState(user.prodiLabel ?? "");
  const [targetInstansiSlug, setTargetInstansiSlug] = useState(user.targetInstansiSlug ?? "");
  const [targetFormasiId, setTargetFormasiId] = useState<string>(user.targetFormasiId ?? "");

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
  const [instansiSearch, setInstansiSearch] = useState("");
  const [formasiSearch, setFormasiSearch] = useState("");
  const [matchProdiOnly, setMatchProdiOnly] = useState(false);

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

  // Live formasi list for selected instansi + collapsible picker when target already chosen
  const [editingTarget, setEditingTarget] = useState<boolean>(() => !seatInfo);
  const [instansiFormasi, setInstansiFormasi] = useState<FormasiPickerItem[]>([]);
  const [formasiLoading, setFormasiLoading] = useState(false);
  const [savingTargetId, setSavingTargetId] = useState<string | null>(null);
  const [targetMsg, setTargetMsg] = useState<{ ok: boolean; text: string } | null>(null);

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

  const selectedInstansi = useMemo(
    () => instansiOptions.find((i) => i.slug === targetInstansiSlug) ?? null,
    [instansiOptions, targetInstansiSlug],
  );

  // Fetch formasi list whenever user picks an instansi on the Target tab (only when picker is open)
  useEffect(() => {
    if (section !== "target" || !editingTarget || !targetInstansiSlug) {
      setInstansiFormasi([]);
      return;
    }
    let alive = true;
    setFormasiLoading(true);
    fetch(`/api/formasi?instansi=${encodeURIComponent(targetInstansiSlug)}&limit=250`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!alive) return;
        const rows = Array.isArray(json?.data) ? (json.data as FormasiPickerItem[]) : [];
        setInstansiFormasi(rows);
      })
      .catch(() => {
        if (alive) setInstansiFormasi([]);
      })
      .finally(() => {
        if (alive) setFormasiLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [section, editingTarget, targetInstansiSlug]);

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

  const filteredInstansi = useMemo(() => {
    const q = instansiSearch.trim().toLowerCase();
    const list = q
      ? instansiOptions.filter(
          (i) => i.nama.toLowerCase().includes(q) || i.singkatan.toLowerCase().includes(q),
        )
      : [...instansiOptions].sort((a, b) => b.totalKuota - a.totalKuota);
    return list.slice(0, 9);
  }, [instansiOptions, instansiSearch]);

  const filteredFormasi = useMemo(() => {
    const q = formasiSearch.trim().toLowerCase();
    const userProdiLower = prodiLabel.trim().toLowerCase();
    return instansiFormasi
      .filter((f) => {
        if (matchProdiOnly && userProdiLower) {
          const matchesProdi = f.prodi.some((p) => p.label.toLowerCase().includes(userProdiLower));
          const isAllSlta = userProdiLower.includes("slta") && f.terbukaSemuaJurusan.includes("SLTA");
          if (!matchesProdi && !isAllSlta) return false;
        }
        if (q) {
          const hit =
            f.jabatan.nama.toLowerCase().includes(q) ||
            f.lokasi.nama.toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .slice(0, 30);
  }, [instansiFormasi, formasiSearch, matchProdiOnly, prodiLabel]);

  const hasChanges =
    name.trim() !== user.name ||
    jalur !== user.jalurKebutuhan ||
    targetInstansiSlug !== (user.targetInstansiSlug ?? "") ||
    prodiLabel.trim() !== (user.prodiLabel ?? "");

  const completeness = useMemo(() => {
    let done = 0;
    if (name.trim().length >= 2) done += 1;
    if (prodiLabel.trim().length >= 2) done += 1;
    if (targetInstansiSlug) done += 1;
    if (targetFormasiId) done += 1;
    if (extra.domisili.trim()) done += 1;
    return Math.round((done / 5) * 100);
  }, [name, prodiLabel, targetInstansiSlug, targetFormasiId, extra.domisili]);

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
          targetInstansiSlug: targetInstansiSlug || null,
          targetInstansiNama: selectedInstansi?.nama ?? null,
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
        targetInstansiSlug,
        prodiLabel: prodiLabel.trim(),
      });
      router.refresh();
    } catch {
      setErr("Koneksi bermasalah. Coba lagi.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetChanges = () => {
    setName(user.name);
    setJalur(user.jalurKebutuhan);
    setTargetInstansiSlug(user.targetInstansiSlug ?? "");
    setProdiLabel(user.prodiLabel ?? "");
    setEduGroup(inferJenjangGroup(user.prodiLabel));
    setSaved(false);
    setErr(null);
  };

  const handleSelectTargetFormasi = async (f: FormasiPickerItem) => {
    setSavingTargetId(f.id);
    setTargetMsg(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetFormasiId: f.id,
          targetInstansiSlug: f.instansi.slug,
          targetInstansiNama: f.instansi.nama,
        }),
      });
      if (!res.ok) {
        setTargetMsg({ ok: false, text: "Gagal menyimpan formasi target." });
        return;
      }
      setTargetFormasiId(f.id);
      setTargetInstansiSlug(f.instansi.slug);
      setEditingTarget(false);
      onProfileUpdated({ targetInstansiSlug: f.instansi.slug });
      setTargetMsg({
        ok: true,
        text: `Target aktif diubah ke ${prettyJabatan(f.jabatan.nama)}.`,
      });
      router.refresh();
    } catch {
      setTargetMsg({ ok: false, text: "Koneksi bermasalah." });
    } finally {
      setSavingTargetId(null);
    }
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

  const seatSummary = seatInfo ? seatConclusion(seatInfo.standing, seatInfo.kuota) : null;
  const toneBox: Record<"emerald" | "amber" | "neutral", string> = {
    emerald: "border-emerald-200/80 bg-emerald-50/70 text-emerald-950",
    amber: "border-amber-200/80 bg-amber-50/70 text-amber-950",
    neutral: "border-slate-200/80 bg-[#F5F6F8] text-[#0F172A]",
  };

  return (
    <div className="rounded-[24px] bg-white shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]">
      {/* 1. CLEAN FORMASI-STYLE SOFT BANNER (halus tanpa bulat-bulat dekoratif) */}
      <div className="p-3 sm:p-4">
        <div
          className="h-28 w-full rounded-[20px] border border-[#E2EAF6]/80 bg-gradient-to-br from-[#F8FAFC] via-[#F2F7FE] to-[#E6F0FD] sm:h-34"
        />
      </div>

      {/* 2. OVERLAPPING CIRCULAR AVATAR (tanpa kotak putih) + IDENTITY + SAVE/CANCEL */}
      <div className="px-5 pb-6 sm:px-7">
        <div className="-mt-11 flex flex-col gap-4 sm:-mt-12 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-end gap-4">
            <div className="relative shrink-0">
              <UserAvatar
                name={name.trim() || user.name}
                avatarUrl={avatarUrl}
                size="xl"
                className="size-[76px] rounded-full ring-4 ring-white shadow-[0_8px_22px_-10px_rgba(15,23,42,0.22)] sm:size-[84px]"
              />
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => avatarInputRef.current?.click()}
                title="Ganti foto profil"
                aria-label="Ganti foto profil"
                className="absolute bottom-0 right-0 inline-flex size-7 items-center justify-center rounded-full border-2 border-white bg-[#0F172A] text-white shadow-xs transition-colors hover:bg-[#334155] disabled:opacity-50"
              >
                <Camera aria-hidden className="size-3.5" />
              </button>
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
            </div>

            <div className="min-w-0 pb-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="truncate text-[18px] font-semibold tracking-[-0.02em] text-[#0F172A] sm:text-[20px]">
                  {name.trim() || user.name}
                </h2>
                {/* Instagram-style solid verified badge (#0095F6) */}
                <svg
                  aria-label="Akun terverifikasi"
                  viewBox="0 0 24 24"
                  className="size-[18px] shrink-0"
                  fill="none"
                >
                  <path
                    d="M12 1.75L14.68 3.36L17.8 3.22L19.16 6.02L21.86 7.56L21.52 10.67L23.25 13.28L21.38 15.79L21.52 18.91L18.67 20.14L17.01 22.77L13.92 22.28L11.24 23.88L8.8 21.91L5.69 21.91L4.57 19L2.01 17.24L2.64 14.18L1.15 11.43L3.22 9.08L3.35 5.96L6.3 4.97L8.17 2.48L11.2 3.24L12 1.75Z"
                    fill="#0095F6"
                  />
                  <path
                    d="M8.6 12.6L10.85 14.85L15.6 9.85"
                    stroke="#FFFFFF"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[11px] font-medium text-[#374151]">
                  {tierShort}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[12.5px] text-[#64748B]">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pb-1">
            {hasChanges ? (
              <button
                type="button"
                onClick={handleResetChanges}
                className="inline-flex h-9 items-center rounded-full border border-slate-200 bg-white px-4 text-[12.5px] font-medium text-[#475569] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A]"
              >
                Batal
              </button>
            ) : null}
            <button
              type="button"
              disabled={saving || !hasChanges}
              onClick={() => void handleSaveProfile()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F172A] px-4.5 text-[12.5px] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)] transition-colors hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {saving ? <Loader2 aria-hidden className="size-3.5 animate-spin" /> : null}
              <span>{saving ? "Menyimpan…" : saved ? "Tersimpan" : "Simpan Perubahan"}</span>
            </button>
          </div>
        </div>

        {/* 3. HORIZONTAL SUB-TAB BAR (Red active tab per request) */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex flex-wrap items-center gap-1 rounded-full bg-[#F4F5F7] p-1">
            {(
              [
                ["biodata", "Biodata & Prodi", UserCog],
                ["target", "Target Formasi & Kursi", Target],
                ["preferensi", "Preferensi & Berkas", SlidersHorizontal],
                ["keamanan", "Keamanan", KeyRound],
              ] as const
            ).map(([key, label, Icon]) => {
              const active = section === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSection(key)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium transition-all ${
                    active
                      ? "bg-[#DC2626] text-white shadow-[0_6px_16px_-10px_rgba(220,38,38,0.7)]"
                      : "text-[#64748B] hover:text-[#0F172A]"
                  }`}
                >
                  <Icon aria-hidden className={`size-3.5 ${active ? "text-white" : "text-[#94A3B8]"}`} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-[12px] text-[#64748B]">
            <span>Kelengkapan</span>
            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#E5E7EB]">
              <div
                className="h-full rounded-full bg-[#2563EB] transition-all"
                style={{ width: `${completeness}%` }}
              />
            </div>
            <span className="font-semibold tabular-nums text-[#0F172A]">{completeness}%</span>
          </div>
        </div>

        {err ? (
          <p className="mt-4 rounded-2xl bg-amber-50 px-4 py-2.5 text-[12.5px] font-medium text-amber-900">{err}</p>
        ) : null}

        {/* ================= SUB-TAB 1: BIODATA & PRODI ================= */}
        {section === "biodata" ? (
          <form onSubmit={handleSaveProfile} className="divide-y divide-slate-100">
            {/* Row 1: Profil Peserta */}
            <div className="grid grid-cols-1 gap-4 py-6 md:grid-cols-[240px_1fr]">
              <div>
                <h3 className="text-[13.5px] font-semibold text-[#0F172A]">Profil Peserta</h3>
                <p className="mt-0.5 text-[12px] leading-relaxed text-[#64748B]">
                  Identitas ini tampil di kartu ujian CAT dan papan peringkat simulasi.
                </p>
              </div>
              <div className="grid max-w-xl gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-name" className="block text-[12px] font-medium text-[#475569]">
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
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-200/90 bg-white px-3.5 text-[13px] text-[#0F172A] focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/10"
                  />
                </div>
                <div>
                  <label htmlFor="prof-email" className="block text-[12px] font-medium text-[#475569]">
                    Email Akun
                  </label>
                  <input
                    id="prof-email"
                    type="email"
                    disabled
                    value={user.email}
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-200/70 bg-[#F8FAFC] px-3.5 text-[13px] text-[#64748B]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <span className="block text-[12px] font-medium text-[#475569]">Jalur Kebutuhan (PG BKN 2026)</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {JALUR_OPTIONS.map((opt) => {
                      const active = jalur === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => {
                            setJalur(opt.key);
                            setSaved(false);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-all ${
                            active
                              ? "bg-white text-[#0F172A] shadow-[0_2px_8px_-4px_rgba(15,23,42,0.18)] ring-1.5 ring-[#0F172A]"
                              : "bg-[#F4F5F7] text-[#64748B] hover:bg-[#EAECEF] hover:text-[#0F172A]"
                          }`}
                        >
                          <span>{opt.label}</span>
                          {active ? <Check aria-hidden className="size-3.5" /> : null}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[11.5px] text-[#64748B]">
                    Ambang batas aktif:{" "}
                    <span className="font-medium text-[#0F172A]">
                      {JALUR_OPTIONS.find((j) => j.key === jalur)?.pg}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Row 2: Pendidikan & Prodi (dipindah ke atas agar dropdown selalu terbuka penuh & tidak terpotong) */}
            <div className="grid grid-cols-1 gap-4 py-6 md:grid-cols-[240px_1fr]">
              <div>
                <h3 className="text-[13.5px] font-semibold text-[#0F172A]">Pendidikan &amp; Jurusan</h3>
                <p className="mt-0.5 text-[12px] leading-relaxed text-[#64748B]">
                  Dipakai untuk mencocokkan formasi 1-to-1 sesuai ijazah resmi SSCASN.
                </p>
              </div>
              <div className="grid max-w-xl gap-3.5 sm:grid-cols-2">
                <div ref={eduRef} className="relative">
                  <span className="block text-[12px] font-medium text-[#475569]">Jenjang Terakhir</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEduOpen((v) => !v);
                      setProdiOpen(false);
                    }}
                    className="mt-1.5 flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white px-3.5 text-left text-[13px] text-[#0F172A] hover:border-slate-300"
                  >
                    <span className={`truncate ${activeEduMeta ? "text-[#0F172A]" : "text-[#94A3B8]"}`}>
                      {activeEduMeta ? activeEduMeta.label : "Pilih jenjang…"}
                    </span>
                    <ChevronDown
                      aria-hidden
                      className={`size-4 shrink-0 text-[#64748B] transition-transform ${eduOpen ? "rotate-180" : ""}`}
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
                                ? "bg-[#FEF2F2] font-medium text-[#DC2626]"
                                : "text-[#0F172A] hover:bg-[#F4F5F7]"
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
                    <div className="flex h-10 w-full items-center justify-between rounded-xl border border-slate-200/70 bg-[#F8FAFC] px-3.5 text-[12.5px] text-[#64748B]">
                      <span>SLTA / Sederajat</span>
                      <span className="text-[11px] text-[#94A3B8]">Semua jurusan</span>
                    </div>
                  </div>
                ) : activeEduMeta && activeEduMeta.isCollege ? (
                  <div ref={prodiRef} className="relative">
                    <label htmlFor="prof-prodi-input" className="block text-[12px] font-medium text-[#475569]">
                      Program Studi (BKN)
                    </label>
                    <button
                      id="prof-prodi-input"
                      type="button"
                      onClick={() => {
                        setProdiOpen((v) => !v);
                        setEduOpen(false);
                      }}
                      className="mt-1.5 flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white px-3.5 text-left text-[13px] text-[#0F172A] hover:border-slate-300"
                    >
                      <span className={`truncate ${prodiLabel ? "text-[#0F172A]" : "text-[#94A3B8]"}`}>
                        {prodiLabel || `Pilih prodi ${activeEduMeta.label}…`}
                      </span>
                      <ChevronDown
                        aria-hidden
                        className={`size-4 shrink-0 text-[#64748B] transition-transform ${prodiOpen ? "rotate-180" : ""}`}
                      />
                    </button>
                    {prodiOpen ? (
                      <div className="absolute left-0 right-0 z-40 mt-1.5 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-[0_18px_40px_rgba(15,23,42,0.16)]">
                        <div className="relative mb-2">
                          <Search
                            aria-hidden
                            className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#94A3B8]"
                          />
                          <input
                            type="text"
                            autoFocus
                            value={prodiSearch}
                            onChange={(e) => setProdiSearch(e.target.value)}
                            placeholder={`Ketik nama prodi ${activeEduMeta.label}…`}
                            className="h-9 w-full rounded-xl bg-[#F4F5F7] pl-8.5 pr-3 text-[12.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15"
                          />
                        </div>
                        <div className="max-h-56 overflow-y-auto space-y-0.5">
                          {filteredProdi.length === 0 ? (
                            <p className="px-3 py-4 text-center text-[12px] text-[#64748B]">Jurusan tidak ditemukan.</p>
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
                                      ? "bg-[#FEF2F2] font-medium text-[#DC2626]"
                                      : "text-[#0F172A] hover:bg-[#F4F5F7]"
                                  }`}
                                >
                                  <span className="truncate">{p.label}</span>
                                  <span
                                    className={`shrink-0 text-[11px] tabular-nums ${
                                      selected ? "text-[#DC2626]" : "text-[#94A3B8]"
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

            {/* Row 3: Foto Profil */}
            <div className="grid grid-cols-1 gap-4 py-6 md:grid-cols-[240px_1fr]">
              <div>
                <h3 className="text-[13.5px] font-semibold text-[#0F172A]">Foto Profil</h3>
                <p className="mt-0.5 text-[12px] leading-relaxed text-[#64748B]">
                  Unggah foto formal atau kasual (JPG, PNG, WebP maks. 5 MB).
                </p>
              </div>
              <div className="max-w-xl space-y-3">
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
                      ? "border-[#0F172A] bg-[#F4F5F7]"
                      : "border-slate-200 bg-[#FAFAFB] hover:border-slate-300 hover:bg-[#F4F5F7]"
                  }`}
                >
                  <span className="inline-flex size-10 items-center justify-center rounded-full bg-white text-[#0F172A] shadow-2xs ring-1 ring-slate-200/80">
                    <Upload aria-hidden className="size-4" />
                  </span>
                  <p className="mt-2.5 text-[13px] text-[#475569]">
                    <span className="font-semibold text-[#0F172A] underline decoration-slate-300 underline-offset-2">
                      {avatarBusy ? "Mengunggah foto…" : "Klik untuk unggah"}
                    </span>{" "}
                    atau seret file ke sini
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[#94A3B8]">JPG, PNG, atau WebP (otomatis dipotong persegi)</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={avatarBusy}
                    onClick={() => setAvatarModalOpen(true)}
                    className="inline-flex h-8.5 items-center gap-1.5 rounded-full bg-[#0F172A] px-4 text-[12px] font-medium text-white transition-colors hover:bg-[#1E293B] disabled:opacity-50"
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
                    className="inline-flex h-8.5 items-center gap-1.5 rounded-full bg-[#FEF2F2] px-3.5 text-[12px] font-medium text-[#DC2626] ring-1 ring-[#FECACA]/80 transition-colors hover:bg-[#FEE2E2] disabled:opacity-50"
                  >
                    <Shuffle aria-hidden className="size-3.5" />
                    Acak Avatar
                  </button>
                  <button
                    type="button"
                    disabled={avatarBusy}
                    onClick={() => void handleUseGoogleAvatar()}
                    className="inline-flex h-8.5 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-[12px] font-medium text-[#334155] transition-colors hover:bg-[#F8FAFC] disabled:opacity-50"
                  >
                    Pakai Foto Google
                  </button>
                  {avatarUrl ? (
                    <button
                      type="button"
                      disabled={avatarBusy}
                      onClick={() => void updateAvatar(null, "Foto profil dikembalikan ke avatar acak otomatis.")}
                      className="inline-flex h-8.5 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-[12px] font-medium text-[#64748B] transition-colors hover:bg-[#F4F5F7] hover:text-[#0F172A] disabled:opacity-50"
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
                          : "bg-[#F4F5F7] text-[#475569]"
                    }`}
                  >
                    {avatarMsg.text}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Row 4: Domisili & Tahun Lahir */}
            <div className="grid grid-cols-1 gap-4 py-6 md:grid-cols-[240px_1fr]">
              <div>
                <h3 className="text-[13.5px] font-semibold text-[#0F172A]">Domisili &amp; Usia</h3>
                <p className="mt-0.5 text-[12px] leading-relaxed text-[#64748B]">
                  Membantu cek kelayakan batas usia CPNS (18–35 th) dan preferensi penempatan.
                </p>
              </div>
              <div className="grid max-w-xl gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-domisili" className="block text-[12px] font-medium text-[#475569]">
                    Kota / Provinsi Domisili
                  </label>
                  <input
                    id="prof-domisili"
                    type="text"
                    value={extra.domisili}
                    onChange={(e) => updateExtra({ domisili: e.target.value })}
                    placeholder="Contoh: Bandung, Jawa Barat"
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-200/90 bg-white px-3.5 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/10"
                  />
                </div>
                <div>
                  <label htmlFor="prof-birthyear" className="block text-[12px] font-medium text-[#475569]">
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
                      className="h-10 w-full rounded-xl border border-slate-200/90 bg-white px-3.5 text-[13px] tabular-nums text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/10"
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
          </form>
        ) : null}

        {/* ================= SUB-TAB 2: TARGET FORMASI & KURSI ================= */}
        {section === "target" ? (
          <div className="space-y-6 py-6">
            {/* A. Posisi Simulasi Kursi Saat Ini (dengan Logo Kementerian resmi & layout presisi) */}
            {seatInfo && seatSummary ? (
              (() => {
                const targetInstMeta = instansiOptions.find((i) => i.slug === seatInfo.instansiSlug) ?? null;
                return (
                  <div className="rounded-[22px] border border-slate-200/80 bg-[#FAFAFB] p-5 sm:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3.5">
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white p-1.5 shadow-2xs ring-1 ring-slate-200/80">
                          <InstansiLogo
                            logo={targetInstMeta?.logo ?? null}
                            nama={seatInfo.instansiNama}
                            singkatan={targetInstMeta?.singkatan ?? seatInfo.instansiNama}
                            size={36}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[12px] font-medium text-[#64748B]">{seatInfo.instansiNama}</p>
                          <Link
                            href={`/formasi/${seatInfo.formasiId}`}
                            className="mt-0.5 inline-flex items-center gap-1.5 text-[17px] font-semibold leading-snug tracking-[-0.015em] text-[#0F172A] transition-colors hover:text-[#DC2626]"
                          >
                            <span className="truncate">{seatInfo.jabatan}</span>
                            <ArrowRight aria-hidden className="size-4 shrink-0 text-[#94A3B8]" />
                          </Link>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#64748B]">
                            <span className="inline-flex items-center gap-1">
                              <MapPin aria-hidden className="size-3.5 text-[#94A3B8]" />
                              {seatInfo.lokasi}
                            </span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Users aria-hidden className="size-3.5 text-[#94A3B8]" />
                              {num(seatInfo.standing.targeting)} peserta mengincar
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingTarget((v) => !v)}
                          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#0F172A] px-4 text-[12px] font-medium text-white transition-colors hover:bg-[#1E293B]"
                        >
                          <Pencil aria-hidden className="size-3.5" />
                          {editingTarget ? "Tutup Pilihan" : "Ganti Formasi"}
                        </button>
                        <Link
                          href={`/formasi/${seatInfo.formasiId}`}
                          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-[12px] font-medium text-[#0F172A] transition-colors hover:bg-[#F4F5F7]"
                        >
                          Detail Lowongan
                        </Link>
                      </div>
                    </div>

                    {/* 4 Presisi Neutral Metric Cards */}
                    <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        [
                          "Peringkatmu",
                          seatInfo.standing.rank ? `#${num(seatInfo.standing.rank)}` : "–",
                          seatInfo.standing.rank ? `dari ${num(seatInfo.standing.scored)} peserta` : "Belum ada skor",
                        ],
                        [
                          "Skor Terbaik",
                          seatInfo.standing.myScore !== null ? num(seatInfo.standing.myScore) : "–",
                          "SKD penuh (maks 550)",
                        ],
                        ["Kuota Formasi", num(seatInfo.kuota), "Kursi tersedia"],
                        ["Zona SKB 3×", num(seatInfo.kuota * 3), "Batas aman lolos SKD"],
                      ].map(([label, value, sub]) => (
                        <div
                          key={label}
                          className="rounded-[18px] bg-white px-4 py-3.5 ring-1 ring-slate-200/80"
                        >
                          <dt className="text-[11.5px] font-medium text-[#64748B]">{label}</dt>
                          <dd className="mt-1 text-[21px] font-semibold leading-none tracking-[-0.025em] text-[#0F172A] tabular-nums">
                            {value}
                          </dd>
                          <p className="mt-1.5 truncate text-[11px] text-[#94A3B8]">{sub}</p>
                        </div>
                      ))}
                    </dl>

                    <div className={`mt-4 rounded-2xl border px-4 py-3 ${toneBox[seatSummary.tone]}`}>
                      <p className="text-[13px] font-semibold">{seatSummary.title}</p>
                      <p className="mt-0.5 text-[12.5px] opacity-85">{seatSummary.body}</p>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="rounded-[20px] border border-dashed border-slate-200 bg-[#FAFAFB] px-5 py-5">
                <p className="text-[13.5px] font-semibold text-[#0F172A]">Belum ada lowongan target</p>
                <p className="mt-0.5 text-[12.5px] text-[#64748B]">
                  Pilih instansi di bawah terlebih dahulu, lalu tentukan lowongan formasi yang kamu incar untuk melihat
                  simulasi posisi kursimu.
                </p>
              </div>
            )}

            {targetMsg ? (
              <p
                className={`rounded-2xl px-4 py-2.5 text-[12.5px] font-medium ${
                  targetMsg.ok ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-900"
                }`}
              >
                {targetMsg.text}
              </p>
            ) : null}

            {/* B & C. Picker Instansi & Lowongan (hanya tampil jika belum punya target atau user klik Ganti Formasi) */}
            {editingTarget || !seatInfo ? (
              <>
                {/* B. Langkah 1: Cari & Pilih Instansi */}
                <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 md:grid-cols-[240px_1fr]">
                  <div>
                    <h3 className="text-[13.5px] font-semibold text-[#0F172A]">1. Pilih Instansi</h3>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-[#64748B]">
                      Cari kementerian atau lembaga tujuanmu terlebih dahulu.
                    </p>
                  </div>
                  <div>
                    <div className="relative">
                      <Search
                        aria-hidden
                        className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-[#94A3B8]"
                      />
                      <input
                        type="search"
                        value={instansiSearch}
                        onChange={(e) => setInstansiSearch(e.target.value)}
                        placeholder="Cari nama instansi (mis. Keuangan, Kehutanan, BPS)…"
                        className="h-10 w-full rounded-xl border border-slate-200/90 bg-white pl-9 pr-4 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/10"
                      />
                    </div>

                    <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {filteredInstansi.map((inst) => {
                        const active = targetInstansiSlug === inst.slug;
                        return (
                          <button
                            key={inst.slug}
                            type="button"
                            onClick={() => {
                              setTargetInstansiSlug(inst.slug);
                              setFormasiSearch("");
                              setSaved(false);
                            }}
                            className={`flex items-center justify-between gap-2.5 rounded-2xl px-3 py-2.5 text-left transition-all ${
                              active
                                ? "bg-white text-[#0F172A] shadow-[0_4px_14px_-8px_rgba(15,23,42,0.18)] ring-1.5 ring-[#0F172A]"
                                : "bg-[#F5F6F8] text-[#0F172A] ring-1 ring-slate-200/60 hover:bg-[#ECEEF2]"
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <InstansiLogo
                                logo={inst.logo}
                                nama={inst.nama}
                                singkatan={inst.singkatan}
                                size={28}
                              />
                              <div className="min-w-0">
                                <p className="truncate text-[12.5px] font-medium text-[#0F172A]">
                                  {inst.singkatan || inst.nama}
                                </p>
                                <p className="truncate text-[11px] tabular-nums text-[#64748B]">
                                  {num(inst.totalKuota)} kuota
                                </p>
                              </div>
                            </div>
                            {active ? <Check aria-hidden className="size-4 shrink-0 text-[#0F172A]" /> : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* C. Langkah 2: Pilih Lowongan / Formasi di Instansi Terpilih */}
                <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 md:grid-cols-[240px_1fr]">
                  <div>
                    <h3 className="text-[13.5px] font-semibold text-[#0F172A]">2. Pilih Lowongan Formasi</h3>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-[#64748B]">
                      {selectedInstansi
                        ? `Menampilkan daftar lowongan aktif di ${selectedInstansi.singkatan || selectedInstansi.nama}.`
                        : "Pilih instansi di langkah 1 untuk melihat daftar lowongannya."}
                    </p>
                  </div>

                  <div>
                    {!selectedInstansi ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 bg-[#FAFAFB] px-4 py-6 text-center text-[12.5px] text-[#64748B]">
                        Klik salah satu instansi di atas untuk memilih formasi target.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <div className="relative min-w-[200px] flex-1">
                            <Search
                              aria-hidden
                              className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-[#94A3B8]"
                            />
                            <input
                              type="search"
                              value={formasiSearch}
                              onChange={(e) => setFormasiSearch(e.target.value)}
                              placeholder={`Cari jabatan atau lokasi di ${selectedInstansi.singkatan || selectedInstansi.nama}…`}
                              className="h-9.5 w-full rounded-xl border border-slate-200/90 bg-white pl-9 pr-4 text-[12.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/10"
                            />
                          </div>

                          {prodiLabel ? (
                            <button
                              type="button"
                              onClick={() => setMatchProdiOnly((v) => !v)}
                              className={`inline-flex h-9.5 items-center gap-1.5 rounded-xl px-3.5 text-[12px] font-medium transition-colors ${
                                matchProdiOnly
                                  ? "bg-white text-[#0F172A] shadow-2xs ring-1.5 ring-[#0F172A]"
                                  : "bg-[#F4F5F7] text-[#64748B] hover:bg-[#EAECEF]"
                              }`}
                            >
                              <Briefcase aria-hidden className="size-3.5" />
                              Sesuai Prodi Saya
                            </button>
                          ) : null}
                        </div>

                        {formasiLoading ? (
                          <div className="flex items-center justify-center gap-2 rounded-2xl bg-[#F5F6F8] py-8 text-[12.5px] text-[#64748B]">
                            <Loader2 aria-hidden className="size-4 animate-spin text-[#0F172A]" />
                            Memuat daftar formasi…
                          </div>
                        ) : filteredFormasi.length === 0 ? (
                          <div className="rounded-2xl bg-[#F5F6F8] px-4 py-6 text-center text-[12.5px] text-[#64748B]">
                            Tidak ada lowongan yang cocok dengan pencarianmu.
                          </div>
                        ) : (
                          <div className="max-h-[400px] divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200/80 bg-white">
                            {filteredFormasi.map((f) => {
                              const isCurrent = targetFormasiId === f.id;
                              const gaji = fmtGaji(f.gaji?.min ?? null, f.gaji?.max ?? null);
                              return (
                                <div
                                  key={f.id}
                                  className={`flex flex-col gap-3 px-4 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                                    isCurrent ? "bg-[#ECFDF5]/45" : "hover:bg-[#FAFAFB]"
                                  }`}
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-[13.5px] font-semibold text-[#0F172A]">
                                      {prettyJabatan(f.jabatan.nama)}
                                    </p>
                                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#64748B]">
                                      <span className="inline-flex min-w-0 items-center gap-1">
                                        <MapPin aria-hidden className="size-3 shrink-0 text-[#94A3B8]" />
                                        <span className="truncate">{f.lokasi.nama}</span>
                                      </span>
                                      <span className="shrink-0 font-medium text-[#0F172A] tabular-nums">
                                        {num(f.jumlah)} kuota
                                      </span>
                                      {gaji ? <span className="shrink-0 tabular-nums">{gaji}</span> : null}
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    disabled={savingTargetId === f.id || isCurrent}
                                    onClick={() => void handleSelectTargetFormasi(f)}
                                    className={`inline-flex h-8.5 min-w-[118px] shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 text-[12px] font-medium transition-colors ${
                                      isCurrent
                                        ? "bg-emerald-600 text-white"
                                        : "border border-slate-200 bg-white text-[#0F172A] hover:border-[#0F172A] hover:bg-[#0F172A] hover:text-white"
                                    }`}
                                  >
                                    {savingTargetId === f.id ? (
                                      <Loader2 aria-hidden className="size-3 animate-spin" />
                                    ) : isCurrent ? (
                                      <Check aria-hidden className="size-3.5" />
                                    ) : null}
                                    <span>{isCurrent ? "Target Aktif" : "Jadikan Target"}</span>
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : null}
          </div>
        ) : null}

        {/* ================= SUB-TAB 3: PREFERENSI & BERKAS CPNS ================= */}
        {section === "preferensi" ? (
          <div className="divide-y divide-slate-100">
            {/* Target Skor SKD Pribadi */}
            <div className="grid grid-cols-1 gap-4 py-6 md:grid-cols-[240px_1fr]">
              <div>
                <h3 className="text-[13.5px] font-semibold text-[#0F172A]">Target Skor SKD</h3>
                <p className="mt-0.5 text-[12px] leading-relaxed text-[#64748B]">
                  Tetapkan target skor pribadi di atas ambang minimal 311 agar lebih aman ke SKB.
                </p>
              </div>
              <div className="max-w-xl">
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
                            ? "bg-white text-[#0F172A] shadow-[0_2px_8px_-4px_rgba(15,23,42,0.18)] ring-1.5 ring-[#0F172A]"
                            : "bg-[#F4F5F7] text-[#64748B] hover:bg-[#EAECEF] hover:text-[#0F172A]"
                        }`}
                      >
                        {val} poin
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[12px] text-[#64748B]">
                  Target aktif: <strong className="font-semibold text-[#0F172A]">{extra.targetScore} / 550</strong>
                </p>
              </div>
            </div>

            {/* Preferensi Sesi & Latihan */}
            <div className="grid grid-cols-1 gap-4 py-6 md:grid-cols-[240px_1fr]">
              <div>
                <h3 className="text-[13.5px] font-semibold text-[#0F172A]">Ritme Belajar</h3>
                <p className="mt-0.5 text-[12px] leading-relaxed text-[#64748B]">
                  Pilih jumlah soal mini-drill harian dan waktu belajar favoritmu.
                </p>
              </div>
              <div className="max-w-xl space-y-4">
                <div>
                  <span className="block text-[12px] font-medium text-[#475569]">Target Mini-Drill Harian</span>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {[10, 20, 30].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => updateExtra({ dailyGoal: n })}
                        className={`rounded-full px-4 py-1.5 text-[12.5px] font-medium tabular-nums transition-all ${
                          extra.dailyGoal === n
                            ? "bg-white text-[#0F172A] shadow-[0_2px_8px_-4px_rgba(15,23,42,0.18)] ring-1.5 ring-[#0F172A]"
                            : "bg-[#F4F5F7] text-[#64748B] hover:bg-[#EAECEF] hover:text-[#0F172A]"
                        }`}
                      >
                        {n} soal / hari
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[12px] font-medium text-[#475569]">Preferensi Sesi Belajar</span>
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
                            ? "bg-white text-[#0F172A] shadow-[0_2px_8px_-4px_rgba(15,23,42,0.18)] ring-1.5 ring-[#0F172A]"
                            : "bg-[#F4F5F7] text-[#64748B] hover:bg-[#EAECEF] hover:text-[#0F172A]"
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
            <div className="grid grid-cols-1 gap-4 py-6 md:grid-cols-[240px_1fr]">
              <div>
                <h3 className="text-[13.5px] font-semibold text-[#0F172A]">Checklist Berkas SSCASN</h3>
                <p className="mt-0.5 text-[12px] leading-relaxed text-[#64748B]">
                  Pantau kesiapan dokumen wajib sebelum submit agar aman dari TMS.
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#F4F5F7] px-2.5 py-0.5 text-[11.5px] font-medium text-[#0F172A] tabular-nums">
                  <FileCheck2 aria-hidden className="size-3.5 text-[#475569]" />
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
                          : "bg-[#F8F9FA] ring-1 ring-slate-200/70 hover:bg-[#F1F3F5]"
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
                            checked ? "text-emerald-950 line-through opacity-80" : "text-[#0F172A]"
                          }`}
                        >
                          {doc.label}
                        </span>
                        <span className="block text-[11px] text-[#64748B]">{doc.desc}</span>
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
          <div className="divide-y divide-slate-100">
            <form
              onSubmit={handleChangePassword}
              className="grid grid-cols-1 gap-5 py-6 md:grid-cols-[240px_1fr]"
            >
              <div>
                <div className="inline-flex size-9 items-center justify-center rounded-xl bg-[#F4F5F7] text-[#0F172A]">
                  <ShieldCheck aria-hidden className="size-4.5" />
                </div>
                <h3 className="mt-2.5 text-[14px] font-semibold text-[#0F172A]">Ubah Kata Sandi</h3>
                <p className="mt-1 text-[12px] leading-relaxed text-[#64748B]">
                  Verifikasi password saat ini secara langsung, lalu buat kombinasi huruf besar, huruf kecil, dan angka.
                </p>
              </div>

              <div className="max-w-lg space-y-4">
                {/* 1. Password Saat Ini + Live Match Verification */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="pwd-cur" className="block text-[12px] font-medium text-[#334155]">
                      Password Saat Ini
                    </label>
                    {currentPwdCheck === "checking" ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#64748B]">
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
                      placeholder="Masukkan password saat ini…"
                      className={`h-10.5 w-full rounded-xl border bg-white pl-3.5 pr-10 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 ${
                        currentPwdCheck === "match"
                          ? "border-emerald-400 focus:border-emerald-500 focus:ring-emerald-500/15"
                          : currentPwdCheck === "mismatch"
                            ? "border-amber-400 focus:border-amber-500 focus:ring-amber-500/15"
                            : "border-slate-200/90 focus:border-[#0F172A] focus:ring-[#0F172A]/10"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurPwd((v) => !v)}
                      aria-label="Toggle password"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A]"
                    >
                      {showCurPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                {/* 2. Password Baru + Live Rule Pills */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="pwd-new" className="block text-[12px] font-medium text-[#334155]">
                      Password Baru
                    </label>
                    {newPassword ? (
                      <span
                        className={`text-[11px] font-medium ${
                          allPwdRulesMet ? "text-emerald-700" : "text-[#64748B]"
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
                      placeholder="Buat password baru yang kuat…"
                      className="h-10.5 w-full rounded-xl border border-slate-200/90 bg-white pl-3.5 pr-10 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPwd((v) => !v)}
                      aria-label="Toggle password baru"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A]"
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
                            : "bg-[#F5F6F8] text-[#64748B]"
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
                    <label htmlFor="pwd-confirm" className="block text-[12px] font-medium text-[#334155]">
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
                      placeholder="Ketik ulang password baru…"
                      className={`h-10.5 w-full rounded-xl border bg-white pl-3.5 pr-10 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 ${
                        confirmPassword
                          ? confirmMatches
                            ? "border-emerald-400 focus:border-emerald-500 focus:ring-emerald-500/15"
                            : "border-amber-400 focus:border-amber-500 focus:ring-amber-500/15"
                          : "border-slate-200/90 focus:border-[#0F172A] focus:ring-[#0F172A]/10"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfPwd((v) => !v)}
                      aria-label="Toggle konfirmasi password"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A]"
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
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0F172A] px-5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {pwdBusy ? <Loader2 aria-hidden className="size-3.5 animate-spin" /> : <KeyRound aria-hidden className="size-3.5" />}
                  <span>{pwdBusy ? "Memperbarui…" : "Perbarui Kata Sandi"}</span>
                </button>
              </div>
            </form>

            {/* Status Akun & Sesi */}
            <div className="grid grid-cols-1 gap-4 py-6 md:grid-cols-[240px_1fr]">
              <div>
                <h3 className="text-[13.5px] font-semibold text-[#0F172A]">Sesi &amp; Status Akun</h3>
                <p className="mt-0.5 text-[12px] leading-relaxed text-[#64748B]">
                  Informasi paket aktif dan kontrol sesi perangkat saat ini.
                </p>
              </div>
              <div className="flex max-w-lg flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F8F9FA] px-4 py-3.5 ring-1 ring-slate-200/75">
                <div>
                  <p className="text-[13px] font-semibold text-[#0F172A]">{tierLabel}</p>
                  <p className="text-[12px] text-[#64748B]">Masuk sebagai {user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={onRequestLogout}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-[12px] font-medium text-[#0F172A] transition-colors hover:bg-[#0F172A] hover:text-white"
                >
                  <LogOut aria-hidden className="size-3.5" />
                  Keluar Akun
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* POP-UP MODAL: PILIH 30 AVATAR KARAKTER */}
      {avatarModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="avatar-picker-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]"
          onClick={() => setAvatarModalOpen(false)}
        >
          <div
            className="w-full max-w-[540px] rounded-[24px] bg-white p-5 shadow-[0_24px_64px_-24px_rgba(15,23,42,0.4)] ring-1 ring-black/[0.06] sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="avatar-picker-title" className="text-[16px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                  Pilih Avatar Karakter
                </h3>
                <p className="mt-0.5 text-[12.5px] text-[#64748B]">
                  {PRESET_AVATARS.length} pilihan karakter — klik salah satu untuk langsung dipasang.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAvatarModalOpen(false)}
                aria-label="Tutup pilihan avatar"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#F4F5F7] text-[#475569] transition-colors hover:bg-[#E5E7EB] hover:text-[#0F172A]"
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
                        ? "bg-[#FEF2F2] ring-2 ring-[#DC2626]"
                        : "bg-[#F5F6F8] ring-1 ring-black/[0.04] hover:bg-[#ECEEF2]"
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
                      <span className="absolute bottom-1 right-1 inline-flex size-4.5 items-center justify-center rounded-full bg-[#DC2626] text-white shadow-xs">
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
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#FEF2F2] px-4 text-[12.5px] font-medium text-[#DC2626] transition-colors hover:bg-[#FEE2E2] disabled:opacity-50"
              >
                <Shuffle aria-hidden className="size-3.5" />
                Acak Avatar
              </button>
              <button
                type="button"
                onClick={() => setAvatarModalOpen(false)}
                className="inline-flex h-9 items-center rounded-full bg-[#F4F5F7] px-4 text-[12.5px] font-medium text-[#0F172A] transition-colors hover:bg-[#E5E7EB]"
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
