import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ExamConfirm } from "@/components/exam/ExamConfirm";
import { ExamLoading, LOADING_MS } from "@/components/exam/ExamLoading";
import type { ExamPackage, ExamQuota, ExamUser, QuestionOutline, ActiveExamSession, InstansiChoice, ExamMode } from "@/components/exam/types";
import { type JalurKebutuhan, extendedDurationMinutes } from "@/lib/tryout/taxonomy";
import { JALUR_META } from "@/components/exam/rules";
import { ArrowLeft, Building2 } from "lucide-react";
import { ExamSelect } from "@/components/exam/ExamSelect";
import { InstansiLogo } from "@/components/InstansiLogo";
import { Composition, ExamRules, PackageHero, briefingHeading, briefingPanel } from "@/components/exam/briefing";
import { UserAvatar } from "@/components/UserAvatar";
import { fmtClock } from "@/components/exam/clock";
import { ExamFooter } from "@/components/exam/ExamFooter";

type Props = {
  pkg: ExamPackage;
  quota: ExamQuota;
  defaultUser: ExamUser;
  isSkb: boolean;
  copyBlockedNotice: boolean;
  outline: QuestionOutline[];
  activeSession: ActiveExamSession | null;
  instansiOptions: InstansiChoice[];
  mode: ExamMode;
  setMode: (mode: ExamMode) => void;
  jalur: JalurKebutuhan;
  setJalur: (jalur: JalurKebutuhan) => void;
  netraExtra: boolean;
  setNetraExtra: (value: boolean) => void;
  userName: string;
  instansiSlug: string;
  setInstansiSlug: (slug: string) => void;
  starting: boolean;
  startError: string | null;
  beginExam: () => Promise<void>;
};

export function ExamLobby({
  pkg, quota, defaultUser, isSkb, copyBlockedNotice, outline,
  activeSession, instansiOptions, mode, setMode, jalur,
  setJalur, netraExtra, setNetraExtra, userName, instansiSlug,
  setInstansiSlug, starting, startError, beginExam,
}: Props) {
  const effectiveDuration = !isSkb && netraExtra ? extendedDurationMinutes(pkg.durationMinutes) : pkg.durationMinutes;
  const timeIsUp = activeSession !== null && activeSession.remainingSec <= 0;
  const startLabel = timeIsUp ? "Kumpulkan jawaban" : activeSession ? "Lanjutkan ujian" : "Mulai simulasi";
  const startNote = activeSession
    ? "Waktu mengikuti jam mulai di server."
    : `1 kali kesempatan${quota ? ` · Sisa jatah ${quota.left} dari ${quota.total} ${quota.type}` : ""}`;
  const [confirming, setConfirming] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const prepareTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Jeda transisi ada sebelum soal diminta, karena server menghitung waktu sejak permintaan itu.
  const prepareExam = () => {
    if (preparing || starting) return;
    setPreparing(true);
    prepareTimer.current = setTimeout(() => void beginExam().finally(() => setPreparing(false)), LOADING_MS);
  };
  useEffect(() => () => clearTimeout(prepareTimer.current), []);
  // Sesi yang sudah berjalan langsung dilanjutkan; ujian baru dikonfirmasi dulu karena kesempatannya hanya satu
  const requestStart = () => {
    if (activeSession) void beginExam();
    else {
      // Entri riwayat sendiri supaya tombol Kembali browser balik ke pengaturan, bukan keluar halaman
      window.history.pushState({ examConfirm: true }, "");
      setConfirming(true);
    }
  };
  useEffect(() => {
    if (!confirming) return;
    const back = () => {
      // Kembali selama transisi membatalkan ujian yang belum diminta ke server
      clearTimeout(prepareTimer.current);
      setPreparing(false);
      setConfirming(false);
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [confirming]);
  const jalurMeta = JALUR_META[jalur];
  const targetInstansi = instansiOptions.find((i) => i.slug === instansiSlug);

  const composition = (
    <Composition questions={outline} isSkb={isSkb}
      passing={outline.length >= 100 ? { TWK: String(jalurMeta.twk), TIU: String(jalurMeta.tiu), TKP: String(jalurMeta.tkp) } : undefined}
      note={!isSkb && <>{jalurMeta.label} · {jalurMeta.note}</>} />
  );

  if (preparing) return <ExamLoading slug={pkg.slug} isSkb={isSkb} title={pkg.title} heading="Menyiapkan ujianmu"
    steps={["Memeriksa pilihanmu", `Menyiapkan ${outline.length} soal`, "Membuka ruang ujian"]} note="Waktu mulai berjalan saat soal terbuka." />;

  if (confirming) {
    return (
      <ExamConfirm
          slug={pkg.slug}
          isSkb={isSkb}
          strict={mode === "EXAM"}
          title={pkg.title}
          composition={composition}
          minutes={effectiveDuration}
          quota={quota}
          choices={[
            { label: "Peserta", value: defaultUser?.name || userName || "Peserta" },
            { label: "Mode", value: mode === "EXAM" ? "Simulasi Ketat" : "Belajar Santai" },
            ...(isSkb ? [] : [{ label: "Jalur", value: jalurMeta.label, note: jalurMeta.shortPg }]),
            targetInstansi
              ? { label: "Instansi", value: targetInstansi.singkatan, note: targetInstansi.nama,
                  icon: <InstansiLogo nama={targetInstansi.nama} logo={targetInstansi.logo ?? null} singkatan={targetInstansi.singkatan} size={28} /> }
              : { label: "Instansi", value: "Umum / Nasional" },
            ...(!isSkb && netraExtra ? [{ label: "Akses", value: "Waktu tambahan netra" }] : []),
          ]}
          starting={starting}
          error={startError}
          onBack={() => window.history.back()}
          onConfirm={prepareExam}
      />
    );
  }

  return (
    <div
      className="flex min-h-dvh select-none flex-col bg-white text-slate-900 print:hidden"
      style={{ WebkitTouchCallout: "none" }}
    >
      {copyBlockedNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-[12.5px] font-medium text-white shadow-lg ring-1 ring-white/15 lg:bottom-6"
        >
          Menyalin soal &amp; klik kanan dinonaktifkan selama ujian berlangsung.
        </div>
      )}

      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/tryout"
            className="inline-flex -ml-2.5 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink"
          >
            <ArrowLeft aria-hidden className="size-3.5" />
            <span>Daftar Tryout</span>
          </Link>

          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              href="/dashboard"
              className="hidden rounded-full px-3 py-1.5 text-[12px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-ink sm:inline-flex"
            >
              Dashboard
            </Link>
            <div className="flex items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50 py-1 pl-1.5 pr-3">
              <UserAvatar name={defaultUser?.name || userName || "Peserta"} avatarUrl={defaultUser?.avatarUrl} size="xs" tone="dark" />
              <span className="max-w-[130px] truncate text-[12px] font-semibold text-ink">
                {defaultUser?.name || userName || "Peserta"}
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1040px] flex-1 px-4 pt-7 pb-14 sm:px-6 sm:pt-12">
        {activeSession && (
          <div role="status" className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-900">
            <p className="font-semibold">{timeIsUp ? "Waktu ujian sudah habis" : `Ujian masih berjalan, sisa ${fmtClock(activeSession.remainingSec)}`}</p>
            <p>
              {activeSession.answeredCount} dari {outline.length} jawaban tersimpan.{" "}
              {timeIsUp ? "Kumpulkan sekarang agar skor dan pembahasan tersimpan." : "Jawaban di perangkat ini diperiksa saat kamu melanjutkan."}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr] lg:gap-x-16">
          <div className="min-w-0 space-y-8">
            <PackageHero slug={pkg.slug} title={pkg.title} description={pkg.description} isSkb={isSkb}
              access={pkg.isFree ? "Gratis" : pkg.isScheduled ? "Nasional" : "Premium"}
              questionCount={outline.length} minutes={effectiveDuration} />

            {composition}
          </div>

          {/* Semua pilihan dan tombol mulai dalam satu panel */}
          <aside className={`min-w-0 lg:sticky lg:top-20 lg:row-span-2 ${briefingPanel}`}>
            <h2 className={briefingHeading}>Pengaturan ujian</h2>
            <div className="mt-4 space-y-4">
              <div>
                <span id="exam-mode" className="mb-1.5 block text-[12.5px] font-medium text-slate-600">Mode</span>
                <div role="group" aria-labelledby="exam-mode" className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                  {([["EXAM", "Simulasi Ketat"], ["STUDY", "Belajar Santai"]] as const).map(([value, label]) => (
                    <button key={value} type="button" aria-pressed={mode === value} disabled={activeSession !== null} onClick={() => setMode(value)}
                      className={`min-h-10 rounded-lg px-2 text-[13px] font-medium transition-colors lg:min-h-9 ${mode === value ? "bg-white text-maroon-700 shadow-sm" : "text-slate-500 enabled:hover:text-ink"}`}>
                      {label}
                    </button>
                  ))}
                </div>
                <p aria-live="polite" className="mt-2 text-[12px] leading-relaxed text-slate-500">
                  {mode === "EXAM" ? "Seperti hari-H, pembahasan setelah selesai." : "Pembahasan bisa dibuka di tiap soal."}
                </p>
              </div>

              {!isSkb && (
                <ExamSelect label="Jalur kebutuhan" value={jalur} onChange={(v) => setJalur(v as JalurKebutuhan)}
                  options={(Object.keys(JALUR_META) as JalurKebutuhan[]).map((key) => ({
                    value: key,
                    label: JALUR_META[key].label,
                    note: key === "UMUM" ? `PG ${JALUR_META[key].shortPg}` : JALUR_META[key].shortPg,
                  }))} />
              )}

              <ExamSelect label="Instansi target" value={instansiSlug} onChange={setInstansiSlug} searchPlaceholder="Cari instansi…"
                options={[
                  { value: "", label: "Umum / Nasional", note: "Tanpa instansi target", icon: <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500"><Building2 aria-hidden className="size-4" /></span> },
                  ...instansiOptions.map((i) => ({
                    value: i.slug,
                    label: i.singkatan,
                    note: i.nama,
                    icon: <span className="grid size-8 shrink-0 place-items-center"><InstansiLogo nama={i.nama} logo={i.logo ?? null} singkatan={i.singkatan} size={28} /></span>,
                  })),
                ]} />

              {!isSkb && !activeSession && (
                <label className="flex min-h-8 cursor-pointer items-center gap-2.5 text-[12.5px] text-slate-600">
                  <input type="checkbox" checked={netraExtra} onChange={(e) => setNetraExtra(e.target.checked)} className="size-4 shrink-0 accent-maroon-600" />
                  <span>Disabilitas netra, waktu {extendedDurationMinutes(pkg.durationMinutes)} menit</span>
                </label>
              )}
            </div>

            {/* Di HP dan tablet tombol mulai menempel di bawah layar */}
            <div className="mt-5 max-lg:hidden">
              <button type="button" onClick={requestStart} disabled={starting}
                className="inline-flex h-11 w-full items-center justify-center rounded-full bg-maroon-600 px-6 text-[14px] font-semibold text-white transition-colors hover:bg-maroon-700 disabled:opacity-60">
                {starting ? "Menyiapkan soal…" : startLabel}
              </button>
              <p className="mt-2.5 text-center text-[12px] text-slate-500 tabular-nums">{startNote}</p>
              {startError && <p role="alert" className="mt-2 text-center text-[12.5px] text-maroon-700">{startError}</p>}
            </div>
          </aside>

          <ExamRules isSkb={isSkb} />
        </div>
      </div>
      <ExamFooter compactPadding />

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
        <div className="mx-auto max-w-[560px]">
          {startError && (
            <p role="alert" className="mb-2 text-center text-[12.5px] text-maroon-700">{startError}</p>
          )}
          <p className="mb-2 text-center text-[12px] text-slate-500 tabular-nums">{startNote}</p>
          <button
            type="button"
            onClick={requestStart}
            disabled={starting}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-maroon-600 px-6 text-[14px] font-semibold text-white transition-colors hover:bg-maroon-700 disabled:opacity-60"
          >
            {starting ? "Menyiapkan soal…" : startLabel}
          </button>
        </div>
      </div>

    </div>
  );
}
